import type { PracticeCategoryId, StudyQuestion, VerbConjugationEntry } from '../types/french';
import { parseConjugationQuestionId } from './conjugationEngine';
import { createAttemptState, type AttemptState } from './practiceEngine';

export type CheatSheetSection = 'tenses' | 'irregulars' | 'traps' | 'vocabulary';

export interface CheatSheetTabState {
  section: CheatSheetSection;
  activeRecall: boolean;
  revealedKeys: string[];
}

export function createInitialCheatSheetTabState(): CheatSheetTabState {
  return {
    section: 'tenses',
    activeRecall: false,
    revealedKeys: [],
  };
}

export interface MistakeTabState {
  activeIndex: number;
  activeQuestionId: string | null;
  attempt: AttemptState;
  inputValue: string;
  graduatedNotice: string | null;
}

export function createInitialMistakeTabState(): MistakeTabState {
  return {
    activeIndex: 0,
    activeQuestionId: null,
    attempt: createAttemptState(),
    inputValue: '',
    graduatedNotice: null,
  };
}

export interface PracticeSession {
  version: 1;
  deckIds: string[];
  selectedCategory: PracticeCategoryId;
  indexByCategory: Partial<Record<PracticeCategoryId, number>>;
  attemptsByQuestion: Record<string, AttemptState>;
  inputsByQuestion: Record<string, string>;
}

export const VALID_PRACTICE_CATEGORIES: readonly PracticeCategoryId[] = [
  'all',
  'conjugation',
  'mcq',
  'fill',
  'error-correction',
];

/**
 * Creates a clean PracticeSession for the given shuffled question IDs.
 */
export function createPracticeSession(
  deckIds: readonly string[],
  selectedCategory: PracticeCategoryId = 'all',
): PracticeSession {
  return {
    version: 1,
    deckIds: [...deckIds],
    selectedCategory,
    indexByCategory: {},
    attemptsByQuestion: {},
    inputsByQuestion: {},
  };
}

/**
 * Reads the persisted 0-based index for a practice category (defaults to 0).
 */
export function getCategoryIndex(
  session: PracticeSession,
  category: PracticeCategoryId = session.selectedCategory,
): number {
  const idx = session.indexByCategory[category];
  if (typeof idx !== 'number' || !Number.isFinite(idx) || idx < 0) {
    return 0;
  }
  return Math.floor(idx);
}

/**
 * Switches the active category while preserving each category's saved position.
 */
export function selectSessionCategory(
  session: PracticeSession,
  category: PracticeCategoryId,
): PracticeSession {
  return {
    ...session,
    selectedCategory: category,
  };
}

/**
 * Updates the saved index for a specific practice category.
 */
export function setSessionCategoryIndex(
  session: PracticeSession,
  category: PracticeCategoryId,
  index: number,
): PracticeSession {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  return {
    ...session,
    indexByCategory: {
      ...session.indexByCategory,
      [category]: safeIndex,
    },
  };
}

/**
 * Stores the current input/draft value for a specific question ID.
 */
export function setSessionQuestionInput(
  session: PracticeSession,
  questionId: string,
  value: string,
): PracticeSession {
  return {
    ...session,
    inputsByQuestion: {
      ...session.inputsByQuestion,
      [questionId]: value,
    },
  };
}

/**
 * Stores the current AttemptState for a specific question ID.
 */
export function setSessionQuestionAttempt(
  session: PracticeSession,
  questionId: string,
  attempt: AttemptState,
): PracticeSession {
  return {
    ...session,
    attemptsByQuestion: {
      ...session.attemptsByQuestion,
      [questionId]: attempt,
    },
  };
}

/**
 * Rebuilds the exact saved question deck order from persisted IDs while
 * gracefully skipping invalid IDs and appending any newly added questions.
 */
export function restorePracticeDeck(
  savedDeckIds: readonly string[],
  staticQuestions: readonly StudyQuestion[],
  verbs: readonly VerbConjugationEntry[],
  resolveById: (id: string) => StudyQuestion | undefined,
  generateFreshConjugations: (pinnedIds: readonly string[]) => StudyQuestion[],
): StudyQuestion[] {
  const seenIds = new Set<string>();
  const resolved: StudyQuestion[] = [];

  for (const id of savedDeckIds) {
    if (seenIds.has(id)) continue;
    const question = resolveById(id);
    if (!question) continue;
    seenIds.add(question.id);
    resolved.push(question);
  }

  if (resolved.length === 0) {
    return [...staticQuestions, ...generateFreshConjugations([])];
  }

  for (const sq of staticQuestions) {
    if (!seenIds.has(sq.id)) {
      seenIds.add(sq.id);
      resolved.push(sq);
    }
  }

  const coveredInfinitives = new Set<string>();
  const existingConjIds: string[] = [];

  for (const q of resolved) {
    if (q.sectionId !== 'conj') continue;
    const parsed = parseConjugationQuestionId(q.id, verbs);
    if (parsed) {
      coveredInfinitives.add(parsed.verb.infinitive);
      existingConjIds.push(q.id);
    }
  }

  if (coveredInfinitives.size < verbs.length) {
    const generated = generateFreshConjugations(existingConjIds);
    for (const cq of generated) {
      const parsed = parseConjugationQuestionId(cq.id, verbs);
      if (parsed && !coveredInfinitives.has(parsed.verb.infinitive) && !seenIds.has(cq.id)) {
        coveredInfinitives.add(parsed.verb.infinitive);
        seenIds.add(cq.id);
        resolved.push(cq);
      }
    }
  }

  return resolved;
}
