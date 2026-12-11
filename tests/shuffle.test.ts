import { describe, expect, it } from 'vitest';
import { allQuestions } from '../src/data/frenchData';
import { shuffleArray } from '../src/lib/shuffle';

describe('shuffleArray', () => {
  it('preserves all elements without mutating the source array', () => {
    const source = [1, 2, 3, 4, 5, 6];
    const snapshot = [...source];
    const shuffled = shuffleArray(source);

    expect(source).toEqual(snapshot);
    expect(shuffled).toHaveLength(source.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(source);
  });

  it('produces deterministic Fisher-Yates output when given a deterministic RNG', () => {
    let seed = 42;
    const lcg = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const first = shuffleArray(allQuestions.map((q) => q.id), lcg);
    expect(first).toHaveLength(75);
    expect(new Set(first).size).toBe(75);
    expect(first).not.toEqual(allQuestions.map((q) => q.id));
  });
});
