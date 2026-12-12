import { describe, expect, it } from 'vitest';
import { createAttemptState } from '../src/lib/practiceEngine';
import { createPracticeSession } from '../src/lib/practiceSession';
import {
  clearPracticeSession,
  createInitialProgress,
  loadPracticeSession,
  loadProgress,
  resetProgress,
  savePracticeSession,
  saveProgress,
  SESSION_STORAGE_KEY,
  STORAGE_KEY,
} from '../src/lib/storage';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe('storage', () => {
  it('saves, loads, sanitizes, and resets StudyProgress cleanly', () => {
    const mem = makeMemoryStorage();
    expect(loadProgress(mem)).toEqual(createInitialProgress());

    const sample = {
      version: 1 as const,
      solvedIds: ['ex1-b1-q01'],
      graduatedIds: [],
      mistakeQueue: {
        'ex1-b1-q02': {
          questionId: 'ex1-b1-q02',
          consecutiveCorrect: 1,
          wrongCount: 1,
          lastAttemptAt: '2026-12-11T10:00:00Z',
        },
      },
      userAnswers: { 'ex1-b1-q01': 'B' },
    };

    saveProgress(sample, mem);
    expect(loadProgress(mem)).toEqual(sample);

    // Corrupt JSON falls back safely
    mem.setItem(STORAGE_KEY, '{bad json');
    expect(loadProgress(mem)).toEqual(createInitialProgress());

    // Wrong version falls back safely
    mem.setItem(STORAGE_KEY, JSON.stringify({ version: 99, solvedIds: ['x'] }));
    expect(loadProgress(mem)).toEqual(createInitialProgress());

    // Reset clears key
    saveProgress(sample, mem);
    const afterReset = resetProgress(mem);
    expect(afterReset).toEqual(createInitialProgress());
    expect(mem.getItem(STORAGE_KEY)).toBeNull();
  });

  it('handles storage errors and malformed nested entries gracefully', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };

    expect(loadProgress(throwingStorage)).toEqual(createInitialProgress());
    expect(saveProgress(createInitialProgress(), throwingStorage)).toBe(false);
    expect(resetProgress(throwingStorage)).toEqual(createInitialProgress());

    const mem = makeMemoryStorage();
    mem.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        solvedIds: ['ok', 123],
        graduatedIds: 'bad',
        mistakeQueue: {
          valid: {
            questionId: 'valid',
            consecutiveCorrect: 1,
            wrongCount: 2,
            lastAttemptAt: '2026-12-11T10:00:00Z',
          },
          nanStreak: {
            questionId: 'nanStreak',
            consecutiveCorrect: Number.NaN,
            wrongCount: 1,
            lastAttemptAt: '2026-12-11T10:00:00Z',
          },
        },
        userAnswers: { q1: 'sera', bad: 99 },
      }),
    );

    const sanitized = loadProgress(mem);
    expect(sanitized.solvedIds).toEqual([]);
    expect(sanitized.graduatedIds).toEqual([]);
    expect(Object.keys(sanitized.mistakeQueue)).toEqual(['valid']);
    expect(sanitized.userAnswers).toEqual({ q1: 'sera' });
  });

  it('saves, loads, sanitizes, and clears PracticeSession cleanly', () => {
    const mem = makeMemoryStorage();
    expect(loadPracticeSession(mem)).toBeNull();

    const session = {
      ...createPracticeSession(['ex1-b1-q01', 'ex1-b4-q01'], 'mcq'),
      indexByCategory: { all: 3, mcq: 1 },
      attemptsByQuestion: {
        'ex1-b1-q01': {
          ...createAttemptState(),
          status: 'correct' as const,
          lastInput: 'B',
        },
      },
      inputsByQuestion: { 'ex1-b4-q01': 'achè' },
    };

    expect(savePracticeSession(session, mem)).toBe(true);
    expect(loadPracticeSession(mem)).toEqual(session);

    // Clear removes key
    expect(clearPracticeSession(mem)).toBe(true);
    expect(mem.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(loadPracticeSession(mem)).toBeNull();

    // Corrupt JSON, wrong version, or empty deckIds -> null
    mem.setItem(SESSION_STORAGE_KEY, '{broken');
    expect(loadPracticeSession(mem)).toBeNull();

    mem.setItem(SESSION_STORAGE_KEY, JSON.stringify({ version: 2, deckIds: ['q1'] }));
    expect(loadPracticeSession(mem)).toBeNull();

    mem.setItem(SESSION_STORAGE_KEY, JSON.stringify({ version: 1, deckIds: [] }));
    expect(loadPracticeSession(mem)).toBeNull();

    // Sanitizes invalid nested fields safely
    mem.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        deckIds: ['q1'],
        selectedCategory: 'invalid-cat',
        indexByCategory: { all: 3.8, mcq: -2, bad: 1 },
        attemptsByQuestion: {
          q1: {
            attempts: 1,
            accentWarnings: 0,
            status: 'hint-retry',
            eliminatedOptions: ['A'],
            showHint: true,
            lastInput: 'A',
            mismatchedBaseChars: [],
          },
          badStatus: {
            attempts: 0,
            accentWarnings: 0,
            status: 'unknown',
            eliminatedOptions: [],
            showHint: false,
            lastInput: '',
            mismatchedBaseChars: [],
          },
          badOpt: {
            attempts: 0,
            accentWarnings: 0,
            status: 'idle',
            eliminatedOptions: ['Z'],
            showHint: false,
            lastInput: '',
            mismatchedBaseChars: [],
          },
        },
        inputsByQuestion: { q1: 'draft', q2: 123 },
      }),
    );

    const sanitized = loadPracticeSession(mem)!;
    expect(sanitized.selectedCategory).toBe('all');
    expect(sanitized.indexByCategory).toEqual({ all: 3 });
    expect(Object.keys(sanitized.attemptsByQuestion)).toEqual(['q1']);
    expect(sanitized.inputsByQuestion).toEqual({ q1: 'draft' });

    // Storage errors fallback safely
    const throwingStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(loadPracticeSession(throwingStorage)).toBeNull();
    expect(savePracticeSession(session, throwingStorage)).toBe(false);
    expect(clearPracticeSession(throwingStorage)).toBe(false);
  });
});
