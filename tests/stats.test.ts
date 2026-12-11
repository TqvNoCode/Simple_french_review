import { describe, expect, it } from 'vitest';
import { allQuestions } from '../src/data/frenchData';
import { computeCategoryStats } from '../src/lib/stats';
import { createInitialProgress } from '../src/lib/storage';

describe('computeCategoryStats', () => {
  it('starts with 0 achieved, 0 failed, and 60 untouched across 3 grouped categories', () => {
    const stats = computeCategoryStats(allQuestions, createInitialProgress());
    expect(stats.total).toBe(60);
    expect(stats.achieved).toBe(0);
    expect(stats.failed).toBe(0);
    expect(stats.untouched).toBe(60);
    expect(stats.achievedPct).toBe(0);
    expect(stats.failedPct).toBe(0);
    expect(stats.untouchedPct).toBe(100);

    expect(stats.rows.map((r) => [r.categoryId, r.total])).toEqual([
      ['mcq', 25],
      ['fill', 30],
      ['error-correction', 5],
    ]);
  });

  it('computes achieved, failed, untouched, and percentages per grouped category', () => {
    const progress = {
      ...createInitialProgress(),
      solvedIds: ['ex1-b1-q01', 'ex1-b2-q01', 'ex1-b4-q01', 'ex1-b5-q01'],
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
      },
    };

    const stats = computeCategoryStats(allQuestions, progress);
    expect(stats.achieved).toBe(4);
    expect(stats.failed).toBe(2);
    expect(stats.untouched).toBe(54);

    const mcq = stats.rows.find((r) => r.categoryId === 'mcq')!;
    expect(mcq.achieved).toBe(2);
    expect(mcq.failed).toBe(1);
    expect(mcq.untouched).toBe(22);
    expect(mcq.achievedPct).toBe(8);
    expect(mcq.failedPct).toBe(4);

    const fill = stats.rows.find((r) => r.categoryId === 'fill')!;
    expect(fill.achieved).toBe(1);
    expect(fill.failed).toBe(1);
    expect(fill.untouched).toBe(28);

    const err = stats.rows.find((r) => r.categoryId === 'error-correction')!;
    expect(err.achieved).toBe(1);
    expect(err.failed).toBe(0);
    expect(err.untouched).toBe(4);
    expect(err.achievedPct).toBe(20);
  });
});
