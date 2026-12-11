import { describe, expect, it } from 'vitest';
import { createInitialProgress, loadProgress, resetProgress, saveProgress, STORAGE_KEY } from '../src/lib/storage';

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
});
