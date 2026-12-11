import type { MistakeEntry, StudyProgress } from './practiceEngine';

export const STORAGE_KEY = 'french_study_progress_v1';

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
