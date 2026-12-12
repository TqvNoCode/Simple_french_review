import type { PracticeCategoryId, QuestionOption } from '../types/french';
import type { AttemptState, AttemptStatus, MistakeEntry, StudyProgress } from './practiceEngine';
import { type PracticeSession, VALID_PRACTICE_CATEGORIES } from './practiceSession';

export const STORAGE_KEY = 'french_study_progress_v1';
export const SESSION_STORAGE_KEY = 'french_study_session_v1';

const VALID_ATTEMPT_STATUSES = new Set<AttemptStatus>([
  'idle',
  'accent-warning',
  'hint-retry',
  'correct',
  'revealed',
]);

const VALID_OPTION_KEYS = new Set<QuestionOption['key']>(['A', 'B', 'C', 'D']);

const VALID_CATEGORY_SET = new Set<PracticeCategoryId>(VALID_PRACTICE_CATEGORIES);

export function createInitialProgress(): StudyProgress {
  return {
    version: 1,
    solvedIds: [],
    graduatedIds: [],
    mistakeQueue: {},
    userAnswers: {},
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isValidMistakeEntry(value: unknown): value is MistakeEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.questionId === 'string' &&
    typeof entry.consecutiveCorrect === 'number' &&
    Number.isFinite(entry.consecutiveCorrect) &&
    typeof entry.wrongCount === 'number' &&
    Number.isFinite(entry.wrongCount) &&
    typeof entry.lastAttemptAt === 'string'
  );
}

function sanitizeProgress(raw: unknown): StudyProgress {
  if (!raw || typeof raw !== 'object') {
    return createInitialProgress();
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    return createInitialProgress();
  }

  const solvedIds = isStringArray(obj.solvedIds) ? obj.solvedIds : [];
  const graduatedIds = isStringArray(obj.graduatedIds) ? obj.graduatedIds : [];

  const mistakeQueue: Record<string, MistakeEntry> = {};
  if (obj.mistakeQueue && typeof obj.mistakeQueue === 'object') {
    for (const [key, val] of Object.entries(obj.mistakeQueue as Record<string, unknown>)) {
      if (isValidMistakeEntry(val)) {
        mistakeQueue[key] = val;
      }
    }
  }

  const userAnswers: Record<string, string> = {};
  if (obj.userAnswers && typeof obj.userAnswers === 'object') {
    for (const [key, val] of Object.entries(obj.userAnswers as Record<string, unknown>)) {
      if (typeof val === 'string') {
        userAnswers[key] = val;
      }
    }
  }

  return {
    version: 1,
    solvedIds,
    graduatedIds,
    mistakeQueue,
    userAnswers,
  };
}

export function loadProgress(
  storage: Pick<Storage, 'getItem'> | undefined = getBrowserStorage(),
): StudyProgress {
  if (!storage) return createInitialProgress();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(
  progress: StudyProgress,
  storage: Pick<Storage, 'setItem'> | undefined = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function resetProgress(
  storage: Pick<Storage, 'removeItem'> | undefined = getBrowserStorage(),
): StudyProgress {
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      return createInitialProgress();
    }
  }
  return createInitialProgress();
}

function isValidAttemptState(value: unknown): value is AttemptState {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  if (
    typeof a.attempts !== 'number' ||
    !Number.isFinite(a.attempts) ||
    a.attempts < 0 ||
    typeof a.accentWarnings !== 'number' ||
    !Number.isFinite(a.accentWarnings) ||
    a.accentWarnings < 0 ||
    typeof a.status !== 'string' ||
    !VALID_ATTEMPT_STATUSES.has(a.status as AttemptStatus) ||
    typeof a.showHint !== 'boolean' ||
    typeof a.lastInput !== 'string' ||
    !Array.isArray(a.eliminatedOptions) ||
    !isStringArray(a.mismatchedBaseChars)
  ) {
    return false;
  }
  return a.eliminatedOptions.every(
    (opt) => typeof opt === 'string' && VALID_OPTION_KEYS.has(opt as QuestionOption['key']),
  );
}

function sanitizePracticeSession(raw: unknown): PracticeSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) return null;
  if (!isStringArray(obj.deckIds) || obj.deckIds.length === 0) return null;

  const selectedCategory: PracticeCategoryId =
    typeof obj.selectedCategory === 'string' &&
    VALID_CATEGORY_SET.has(obj.selectedCategory as PracticeCategoryId)
      ? (obj.selectedCategory as PracticeCategoryId)
      : 'all';

  const indexByCategory: Partial<Record<PracticeCategoryId, number>> = {};
  if (obj.indexByCategory && typeof obj.indexByCategory === 'object') {
    for (const [key, val] of Object.entries(obj.indexByCategory as Record<string, unknown>)) {
      if (
        VALID_CATEGORY_SET.has(key as PracticeCategoryId) &&
        typeof val === 'number' &&
        Number.isFinite(val) &&
        val >= 0
      ) {
        indexByCategory[key as PracticeCategoryId] = Math.floor(val);
      }
    }
  }

  const attemptsByQuestion: Record<string, AttemptState> = {};
  if (obj.attemptsByQuestion && typeof obj.attemptsByQuestion === 'object') {
    for (const [key, val] of Object.entries(obj.attemptsByQuestion as Record<string, unknown>)) {
      if (isValidAttemptState(val)) {
        attemptsByQuestion[key] = val;
      }
    }
  }

  const inputsByQuestion: Record<string, string> = {};
  if (obj.inputsByQuestion && typeof obj.inputsByQuestion === 'object') {
    for (const [key, val] of Object.entries(obj.inputsByQuestion as Record<string, unknown>)) {
      if (typeof val === 'string') {
        inputsByQuestion[key] = val;
      }
    }
  }

  return {
    version: 1,
    deckIds: obj.deckIds,
    selectedCategory,
    indexByCategory,
    attemptsByQuestion,
    inputsByQuestion,
  };
}

export function loadPracticeSession(
  storage: Pick<Storage, 'getItem'> | undefined = getBrowserStorage(),
): PracticeSession | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return sanitizePracticeSession(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function savePracticeSession(
  session: PracticeSession,
  storage: Pick<Storage, 'setItem'> | undefined = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

export function clearPracticeSession(
  storage: Pick<Storage, 'removeItem'> | undefined = getBrowserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(SESSION_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

function getBrowserStorage(): Storage | undefined {
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    try {
      return globalThis.localStorage;
    } catch {
      return undefined;
    }
  }
  return undefined;
}
