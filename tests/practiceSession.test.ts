import { describe, expect, it } from 'vitest';
import { allQuestions, getQuestionById, verbConjugationDb } from '../src/data/frenchData';
import { generateRandomConjugationSet } from '../src/lib/conjugationEngine';
import { createAttemptState } from '../src/lib/practiceEngine';
import {
  createInitialCheatSheetTabState,
  createInitialMistakeTabState,
  createPracticeSession,
  getCategoryIndex,
  restorePracticeDeck,
  selectSessionCategory,
  setSessionCategoryIndex,
  setSessionQuestionAttempt,
  setSessionQuestionInput,
} from '../src/lib/practiceSession';

describe('practiceSession', () => {
  it('tracks category selection, per-category indices, inputs, and attempts immutably', () => {
    let session = createPracticeSession(['ex1-b1-q01', 'ex1-b4-q01']);
    expect(getCategoryIndex(session)).toBe(0);

    session = setSessionCategoryIndex(session, 'all', 3);
    expect(getCategoryIndex(session, 'all')).toBe(3);

    session = selectSessionCategory(session, 'mcq');
    expect(session.selectedCategory).toBe('mcq');
    expect(getCategoryIndex(session, 'mcq')).toBe(0);
    expect(getCategoryIndex(session, 'all')).toBe(3);

    session = setSessionCategoryIndex(session, 'mcq', -5);
    expect(getCategoryIndex(session, 'mcq')).toBe(0);
    session = setSessionCategoryIndex(session, 'mcq', Number.NaN);
    expect(getCategoryIndex(session, 'mcq')).toBe(0);
    session = setSessionCategoryIndex(session, 'mcq', 2.9);
    expect(getCategoryIndex(session, 'mcq')).toBe(2);

    session = setSessionQuestionInput(session, 'ex1-b1-q01', 'B');
    expect(session.inputsByQuestion['ex1-b1-q01']).toBe('B');

    const attempt = { ...createAttemptState(), showHint: true };
    session = setSessionQuestionAttempt(session, 'ex1-b1-q01', attempt);
    expect(session.attemptsByQuestion['ex1-b1-q01']).toEqual(attempt);

    expect(createInitialMistakeTabState()).toMatchObject({
      activeIndex: 0,
      activeQuestionId: null,
      inputValue: '',
      graduatedNotice: null,
    });
    expect(createInitialCheatSheetTabState()).toEqual({
      section: 'tenses',
      activeRecall: false,
      revealedKeys: [],
    });
  });

  it('restores exact saved deck order for static and dynamic conjugation questions', () => {
    const conjQuestions = generateRandomConjugationSet(verbConjugationDb, () => 0.35);
    const fullDeck = [...conjQuestions, ...allQuestions].reverse();
    const savedIds = fullDeck.map((q) => q.id);

    const restored = restorePracticeDeck(
      savedIds,
      allQuestions,
      verbConjugationDb,
      getQuestionById,
      (pinned) => generateRandomConjugationSet(verbConjugationDb, () => 0.1, pinned),
    );

    expect(restored.map((q) => q.id)).toEqual(savedIds);
    expect(restored).toHaveLength(allQuestions.length + verbConjugationDb.length);
  });

  it('skips invalid/duplicate IDs and fills missing static and conjugation questions', () => {
    const conj = generateRandomConjugationSet(verbConjugationDb, () => 0.2);
    const partialIds = ['ex1-b1-q01', 'ex1-b1-q01', 'non-existent-id', conj[0].id];

    const restored = restorePracticeDeck(
      partialIds,
      allQuestions,
      verbConjugationDb,
      getQuestionById,
      (pinned) => generateRandomConjugationSet(verbConjugationDb, () => 0.2, pinned),
    );

    expect(restored[0].id).toBe('ex1-b1-q01');
    expect(restored[1].id).toBe(conj[0].id);
    expect(restored).toHaveLength(allQuestions.length + verbConjugationDb.length);
  });

  it('falls back to a complete fresh deck when savedDeckIds yields no valid questions', () => {
    const restored = restorePracticeDeck(
      ['unknown-id-1', 'unknown-id-2'],
      allQuestions,
      verbConjugationDb,
      getQuestionById,
      (pinned) => generateRandomConjugationSet(verbConjugationDb, () => 0.5, pinned),
    );

    expect(restored).toHaveLength(allQuestions.length + verbConjugationDb.length);
  });
});
