import { describe, expect, it } from 'vitest';
import { getQuestionById } from '../src/data/frenchData';
import { evaluateAnswer, normalizeFrench, stripDiacritics } from '../src/lib/answerEvaluator';

describe('answerEvaluator', () => {
  it('normalizes whitespace, curly apostrophes, and French casing', () => {
    expect(normalizeFrench("  Si   j’ai  ")).toBe("si j'ai");
    expect(stripDiacritics('achèterai étages Noël ç')).toBe('acheterai etages Noel c');
  });

  it('evaluates MCQ questions by option key or text', () => {
    const q1 = getQuestionById('ex1-b1-q01')!;
    expect(evaluateAnswer('B', q1)).toEqual({ status: 'exact', matchedAnswer: 'B' });
    expect(evaluateAnswer('b', q1)).toEqual({ status: 'exact', matchedAnswer: 'B' });
    expect(evaluateAnswer('va', q1)).toEqual({ status: 'exact', matchedAnswer: 'va' });
    expect(evaluateAnswer('A', q1)).toEqual({ status: 'wrong' });
    expect(evaluateAnswer('   ', q1)).toEqual({ status: 'wrong' });
  });

  it('detects accent-only mismatch separately from wrong answers', () => {
    const acheteQ = getQuestionById('ex1-b4-q01')!; // achèterai
    const etageQ = getQuestionById('ex1-b4-q04')!; // étages
    const amerQ = getQuestionById('ex1-b4-q06')!; // américaine
    const freineQ = getQuestionById('ex1-b3b-q06')!; // a freiné
    const b5Q5 = getQuestionById('ex1-b5-q05')!; // est allée

    expect(evaluateAnswer('acheterai', acheteQ)).toEqual({
      status: 'accent-mismatch',
      mismatchedBaseChars: ['e'],
    });
    expect(evaluateAnswer('etages', etageQ)).toEqual({
      status: 'accent-mismatch',
      mismatchedBaseChars: ['e'],
    });
    expect(evaluateAnswer('americaine', amerQ)).toEqual({
      status: 'accent-mismatch',
      mismatchedBaseChars: ['e'],
    });
    expect(evaluateAnswer('a freine', freineQ)).toEqual({
      status: 'accent-mismatch',
      mismatchedBaseChars: ['e'],
    });
    expect(evaluateAnswer('est allee', b5Q5)).toEqual({
      status: 'accent-mismatch',
      mismatchedBaseChars: ['e'],
    });

    // Wrong stem is still 'wrong', not 'accent-mismatch'
    expect(evaluateAnswer('achetera', acheteQ)).toEqual({ status: 'wrong' });
  });

  it('accepts valid alternative conjugations and full-sentence error corrections', () => {
    const q3a5 = getQuestionById('ex1-b3a-q05')!; // vais partir | partirai
    expect(evaluateAnswer('vais partir', q3a5).status).toBe('exact');
    expect(evaluateAnswer('partirai', q3a5).status).toBe('exact');

    const q3b1 = getQuestionById('ex1-b3b-q01')!; // suis sorti(e)
    expect(evaluateAnswer('suis sorti', q3b1).status).toBe('exact');
    expect(evaluateAnswer('suis sortie', q3b1).status).toBe('exact');

    const q5_1 = getQuestionById('ex1-b5-q01')!;
    expect(evaluateAnswer("Si j’ai", q5_1).status).toBe('exact');
    expect(
      evaluateAnswer("Si j'ai assez d'argent l'année prochaine, j'achèterai un vélo électrique", q5_1)
        .status,
    ).toBe('exact');

    const q5_2 = getQuestionById('ex1-b5-q02')!;
    expect(evaluateAnswer('on va fermer', q5_2).status).toBe('exact');
    expect(evaluateAnswer('ils vont fermer', q5_2).status).toBe('exact');

    const q5_3 = getQuestionById('ex1-b5-q03')!;
    expect(evaluateAnswer("n'allons pas pouvoir", q5_3).status).toBe('exact');
    expect(evaluateAnswer('ne pourrons pas', q5_3).status).toBe('exact');
  });

  it('handles extreme-length, emoji, and punctuation edge cases safely', () => {
    const q4 = getQuestionById('ex1-b4-q01')!;
    expect(evaluateAnswer('a'.repeat(500), q4)).toEqual({ status: 'wrong' });
    expect(evaluateAnswer('🇫🇷 achèterai 😅', q4)).toEqual({ status: 'wrong' });

    const q5_1 = getQuestionById('ex1-b5-q01')!;
    expect(
      evaluateAnswer("Si j'ai assez d'argent l'année prochaine, j'achèterai un vélo électrique!", q5_1)
        .status,
    ).toBe('exact');
  });
});
