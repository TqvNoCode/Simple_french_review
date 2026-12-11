import { describe, expect, it } from 'vitest';
import { allQuestions } from '../src/data/frenchData';
import { createInitialProgress } from '../src/lib/storage';
import { computeSectionStats } from '../src/lib/stats';

describe('computeSectionStats', () => {
  it('computes initial achieved=0 and unachieved=total across all sections', () => {
    const stats = computeSectionStats(allQuestions, createInitialProgress());
    expect(stats.total).toBe(60);
    expect(stats.achieved).toBe(0);
    expect(stats.unachieved).toBe(60);
    expect(stats.inMistakeQueue).toBe(0);
    expect(stats.rows).toHaveLength(6);
  });

  it('accurately counts achieved, unachieved, and mistake queue items per section', () => {
    const progress = {
      ...createInitialProgress(),
      solvedIds: ['ex1-b1-q01', 'ex1-b1-q02', 'ex1-b4-q01'],
      mistakeQueue: {
        'ex1-b2-q01': {
          questionId: 'ex1-b2-q01',
          consecutiveCorrect: 0,
          wrongCount: 1,
          lastAttemptAt: '2026-12-11T10:00:00Z',
        },
      },
    };

    const stats = computeSectionStats(allQuestions, progress);
    expect(stats.achieved).toBe(3);
    expect(stats.unachieved).toBe(57);
    expect(stats.inMistakeQueue).toBe(1);

    const b1 = stats.rows.find((r) => r.sectionId === 'b1')!;
    expect(b1.total).toBe(15);
    expect(b1.achieved).toBe(2);
    expect(b1.unachieved).toBe(13);

    const b2 = stats.rows.find((r) => r.sectionId === 'b2')!;
    expect(b2.achieved).toBe(0);
    expect(b2.unachieved).toBe(10);
    expect(b2.inMistakeQueue).toBe(1);

    const b4 = stats.rows.find((r) => r.sectionId === 'b4')!;
    expect(b4.achieved).toBe(1);
    expect(b4.unachieved).toBe(9);
  });
});
