import type { StudyQuestion } from '../types/french';

export const FRENCH_ACCENT_CHARS = ['é', 'è', 'ê', 'à', 'ù', 'ç', 'ô', 'î'] as const;

export type EvaluationResult =
  | { status: 'exact'; matchedAnswer: string }
  | { status: 'accent-mismatch'; mismatchedBaseChars: string[] }
  | { status: 'wrong' };

export function normalizeFrench(input: string): string {
  return input
    .normalize('NFC')
    .trim()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\s*'\s*/g, "'")
    .toLocaleLowerCase('fr-FR');
}

export function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normalizeForComparison(input: string, stripTrailingPunctuation: boolean): string {
  const base = normalizeFrench(input);
  if (!stripTrailingPunctuation) return base;
  return base.replace(/[.!?]+$/g, '').trim();
}

function findMismatchedBaseChars(userNorm: string, candidateNorm: string): string[] {
  const uChars = Array.from(userNorm);
  const cChars = Array.from(candidateNorm);
  const baseChars: string[] = [];

  const maxLen = Math.min(uChars.length, cChars.length);
  for (let i = 0; i < maxLen; i += 1) {
    const u = uChars[i];
    const c = cChars[i];
    if (u !== c && stripDiacritics(u) === stripDiacritics(c)) {
      const base = stripDiacritics(c);
      if (!baseChars.includes(base)) {
        baseChars.push(base);
      }
    }
  }
  return baseChars;
}

export function evaluateAnswer(userInput: string, question: StudyQuestion): EvaluationResult {
  const normInput = normalizeFrench(userInput);
  if (!normInput) {
    return { status: 'wrong' };
  }

  if (question.type === 'mcq') {
    const matched = question.acceptedAnswers.find((ans) => normalizeFrench(ans) === normInput);
    if (matched) {
      return { status: 'exact', matchedAnswer: matched };
    }
    return { status: 'wrong' };
  }

  const allowTrailingPunctuation = question.type === 'error-correction';
  const comparableInput = normalizeForComparison(userInput, allowTrailingPunctuation);

  for (const candidate of question.acceptedAnswers) {
    const comparableCandidate = normalizeForComparison(candidate, allowTrailingPunctuation);
    if (comparableInput === comparableCandidate) {
      return { status: 'exact', matchedAnswer: candidate };
    }
  }

  const strippedInput = stripDiacritics(comparableInput);
  for (const candidate of question.acceptedAnswers) {
    const comparableCandidate = normalizeForComparison(candidate, allowTrailingPunctuation);
    if (strippedInput === stripDiacritics(comparableCandidate)) {
      const mismatchedBaseChars = findMismatchedBaseChars(comparableInput, comparableCandidate);
      return { status: 'accent-mismatch', mismatchedBaseChars };
    }
  }

  return { status: 'wrong' };
}
