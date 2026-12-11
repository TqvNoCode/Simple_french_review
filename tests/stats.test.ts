import { describe, expect, it } from 'vitest';
import { allQuestions, verbConjugationDb } from '../src/data/frenchData';
import { generateRandomConjugationSet } from '../src/lib/conjugationEngine';
import { computeCategoryStats } from '../src/lib/stats';
import { createInitialProgress } from '../src/lib/storage';

describe('computeCategoryStats', () => {
  it('starts with 0 achieved, 0 failed, and 93 untouched across 4 practice categories', () => {
    const deck = [...allQuestions, ...generateRandomConjugationSet(verbConjugationDb, () => 0.25)];
    const stats = computeCategoryStats(deck, createInitialProgress());
    expect(stats.total).toBe(93);
    expect(stats.achieved).toBe(0);
    expect(stats.failed).toBe(0);
    expect(stats.untouched).toBe(93);
    expect(stats.achievedPct).toBe(0);
    expect(stats.failedPct).toBe(0);
    expect(stats.untouchedPct).toBe(100);

    expect(stats.rows.map((r) => [r.categoryId, r.total])).toEqual([
      ['mcq', 40],
      ['fill', 30],
      ['error-correction', 5],
      ['conjugation', 18],
    ]);
  });

  it('computes achieved, failed, untouched, and percentages per grouped category including conjugation', () => {
    const conjQuestions = generateRandomConjugationSet(verbConjugationDb, () => 0.1);
    const firstConj = conjQuestions[0];
    const secondConj = conjQuestions[1];
    const deck = [...allQuestions, ...conjQuestions];

    const progress = {
      ...createInitialProgress(),
      solvedIds: ['ex1-b1-q01', 'ex1-b2-q01', 'ex1-b4-q01', 'ex1-b5-q01', firstConj.id],
      mistakeQueue: {
        'ex1-b1-q02': {
          questionId: 'ex1-b1-q02',
          consecutiveCorrect: 0,
          wrongCount: 1,
          lastAttemptAt: '2026-12-11T10:00:00Z',
        },
        'ex1-b3a-q01': {
          questionId: 'ex1-b3a-q01',
          consecutiveCorrect: 0,
          wrongCount: 1,
          lastAttemptAt: '2026-12-11T10:00:00Z',
        },
        [secondConj.id]: {
          questionId: secondConj.id,
          consecutiveCorrect: 0,
          wrongCount: 1,
          lastAttemptAt: '2026-12-11T10:00:00Z',
        },
      },
    };

    const stats = computeCategoryStats(deck, progress);
    expect(stats.achieved).toBe(5);
    expect(stats.failed).toBe(3);
    expect(stats.untouched).toBe(85);

    const mcq = stats.rows.find((r) => r.categoryId === 'mcq')!;
    expect(mcq.achieved).toBe(2);
    expect(mcq.failed).toBe(1);
    expect(mcq.untouched).toBe(37);
    expect(mcq.achievedPct).toBe(5);
    expect(mcq.failedPct).toBe(3);

    const fill = stats.rows.find((r) => r.categoryId === 'fill')!;
    expect(fill.achieved).toBe(1);
    expect(fill.failed).toBe(1);
    expect(fill.untouched).toBe(28);

    const err = stats.rows.find((r) => r.categoryId === 'error-correction')!;
    expect(err.achieved).toBe(1);
    expect(err.failed).toBe(0);
    expect(err.untouched).toBe(4);
    expect(err.achievedPct).toBe(20);

    const conj = stats.rows.find((r) => r.categoryId === 'conjugation')!;
    expect(conj.achieved).toBe(1);
    expect(conj.failed).toBe(1);
    expect(conj.untouched).toBe(16);
    expect(conj.achievedPct).toBe(6);
    expect(conj.failedPct).toBe(6);
  });
});
