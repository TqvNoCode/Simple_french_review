import type { QuestionOption, StudyQuestion } from '../types/french';
import { evaluateAnswer } from './answerEvaluator';

export type AttemptStatus = 'idle' | 'accent-warning' | 'hint-retry' | 'correct' | 'revealed';

export interface AttemptState {
  attempts: number;
  accentWarnings: number;
  status: AttemptStatus;
  eliminatedOptions: Array<QuestionOption['key']>;
  showHint: boolean;
  lastInput: string;
  mismatchedBaseChars: string[];
}

export interface MistakeEntry {
  questionId: string;
  consecutiveCorrect: number;
  wrongCount: number;
  lastAttemptAt: string;
}

export interface StudyProgress {
  version: 1;
  solvedIds: string[];
  graduatedIds: string[];
  mistakeQueue: Record<string, MistakeEntry>;
  userAnswers: Record<string, string>;
}

export const MISTAKE_MASTERY_TARGET = 2;

export function createAttemptState(): AttemptState {
  return {
    attempts: 0,
    accentWarnings: 0,
    status: 'idle',
    eliminatedOptions: [],
    showHint: false,
    lastInput: '',
    mismatchedBaseChars: [],
  };
}

export function isResolvedStatus(status: AttemptStatus): boolean {
  return status === 'correct' || status === 'revealed';
}

export function submitAttempt(
  state: AttemptState,
  userInput: string,
  question: StudyQuestion,
): AttemptState {
  if (isResolvedStatus(state.status)) {
    return state;
  }

  const trimmed = userInput.trim();
  if (!trimmed) {
    return state;
  }

  const result = evaluateAnswer(trimmed, question);

  if (result.status === 'exact') {
    return {
      ...state,
      status: 'correct',
      lastInput: trimmed,
      mismatchedBaseChars: [],
    };
  }

  if (result.status === 'accent-mismatch') {
    return {
      ...state,
      accentWarnings: state.accentWarnings + 1,
      status: 'accent-warning',
      lastInput: trimmed,
      mismatchedBaseChars: result.mismatchedBaseChars,
    };
  }

  const nextEliminated = [...state.eliminatedOptions];
  if (question.type === 'mcq' && question.options) {
    const upper = trimmed.toUpperCase();
    const option = question.options.find(
      (o) => o.key === upper || o.text.toLowerCase() === trimmed.toLowerCase(),
    );
    if (option && !nextEliminated.includes(option.key)) {
      nextEliminated.push(option.key);
    }
  }

  const nextAttempts = state.attempts + 1;
  if (nextAttempts === 1) {
    return {
      ...state,
      attempts: 1,
      status: 'hint-retry',
      showHint: true,
      eliminatedOptions: nextEliminated,
      lastInput: trimmed,
      mismatchedBaseChars: [],
    };
  }

  return {
    ...state,
    attempts: nextAttempts,
    status: 'revealed',
    showHint: true,
    eliminatedOptions: nextEliminated,
    lastInput: trimmed,
    mismatchedBaseChars: [],
  };
}

export function toggleHint(state: AttemptState): AttemptState {
  return {
    ...state,
    showHint: !state.showHint,
  };
}

export type PracticeMode = 'guided' | 'mistake-queue';

export interface OutcomeResult {
  progress: StudyProgress;
  graduatedNow: boolean;
}

export function recordPracticeOutcome(
  progress: StudyProgress,
  question: StudyQuestion,
  attemptState: AttemptState,
  mode: PracticeMode,
  nowIso: string = new Date().toISOString(),
): OutcomeResult {
  const isGuidedRetry = mode === 'guided' && attemptState.status === 'hint-retry';
  if (!isResolvedStatus(attemptState.status) && !isGuidedRetry) {
    return { progress, graduatedNow: false };
  }

  const qId = question.id;
  const cleanFirstTryCorrect = attemptState.status === 'correct' && attemptState.attempts === 0;
  const hadMistake = attemptState.attempts > 0 || attemptState.status === 'revealed';

  const solvedSet = new Set(progress.solvedIds);
  const graduatedSet = new Set(progress.graduatedIds);
  const nextQueue: Record<string, MistakeEntry> = { ...progress.mistakeQueue };
  const nextAnswers: Record<string, string> = { ...progress.userAnswers };

  if (isResolvedStatus(attemptState.status)) {
    nextAnswers[qId] =
      attemptState.status === 'correct' ? attemptState.lastInput : question.correctAnswer;
  }

  let graduatedNow = false;

  if (mode === 'guided') {
    if (cleanFirstTryCorrect) {
      const existing = nextQueue[qId];
      if (existing) {
        const nextStreak = existing.consecutiveCorrect + 1;
        if (nextStreak >= MISTAKE_MASTERY_TARGET) {
          delete nextQueue[qId];
          graduatedSet.add(qId);
          solvedSet.add(qId);
          graduatedNow = true;
        } else {
          nextQueue[qId] = {
            ...existing,
            consecutiveCorrect: nextStreak,
            lastAttemptAt: nowIso,
          };
        }
      } else {
        solvedSet.add(qId);
      }
    } else if (hadMistake) {
      solvedSet.delete(qId);
      graduatedSet.delete(qId);
      const existing = nextQueue[qId];
      const shouldIncrementWrong = isGuidedRetry || !existing;
      nextQueue[qId] = {
        questionId: qId,
        consecutiveCorrect: 0,
        wrongCount: shouldIncrementWrong ? (existing?.wrongCount ?? 0) + 1 : existing.wrongCount,
        lastAttemptAt: nowIso,
      };
    }
  } else {
    const existing = nextQueue[qId] ?? {
      questionId: qId,
      consecutiveCorrect: 0,
      wrongCount: 1,
      lastAttemptAt: nowIso,
    };

    if (cleanFirstTryCorrect) {
      const nextStreak = existing.consecutiveCorrect + 1;
      if (nextStreak >= MISTAKE_MASTERY_TARGET) {
        delete nextQueue[qId];
        graduatedSet.add(qId);
        solvedSet.add(qId);
        graduatedNow = true;
      } else {
        nextQueue[qId] = {
          ...existing,
          consecutiveCorrect: nextStreak,
          lastAttemptAt: nowIso,
        };
      }
    } else {
      nextQueue[qId] = {
        ...existing,
        consecutiveCorrect: 0,
        wrongCount: existing.wrongCount + 1,
        lastAttemptAt: nowIso,
      };
    }
  }

  return {
    graduatedNow,
    progress: {
      version: 1,
      solvedIds: Array.from(solvedSet),
      graduatedIds: Array.from(graduatedSet),
      mistakeQueue: nextQueue,
      userAnswers: nextAnswers,
    },
  };
}
