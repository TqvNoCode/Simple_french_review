import type {
  ExerciseSectionId,
  GrammarReference,
  PassageData,
  PracticeCategoryId,
  StudyQuestion,
  StudySet,
  VocabCategory,
} from '../types/french';
import { ex1Set } from './sets/ex1';

export const studySets: StudySet[] = [ex1Set];

export const allQuestions: StudyQuestion[] = studySets.flatMap((set) => set.questions);

export const combinedGrammar: GrammarReference = {
  tenses: studySets.flatMap((set) => set.grammar.tenses),
  futurGeneralRule: studySets[0].grammar.futurGeneralRule,
  futurIrregulars: studySets.flatMap((set) => set.grammar.futurIrregulars),
  imparfaitSpecial: studySets[0].grammar.imparfaitSpecial,
  passeComposeEtre: studySets[0].grammar.passeComposeEtre,
  irregularParticiples: studySets.flatMap((set) => set.grammar.irregularParticiples),
  traps: studySets.flatMap((set) => set.grammar.traps),
};

export const combinedVocabulary: VocabCategory[] = studySets.flatMap((set) => set.vocabulary);

export const PRACTICE_CATEGORY_META: Array<{ id: PracticeCategoryId; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'mcq', label: 'Trắc nghiệm' },
  { id: 'fill', label: 'Điền từ' },
  { id: 'error-correction', label: 'Tìm lỗi sai' },
];

const SECTION_TO_CATEGORY: Record<ExerciseSectionId, Exclude<PracticeCategoryId, 'all'>> = {
  b1: 'mcq',
  b2: 'mcq',
  b3a: 'fill',
  b3b: 'fill',
  b4: 'fill',
  b5: 'error-correction',
};

export function getPracticeCategory(
  question: StudyQuestion,
): Exclude<PracticeCategoryId, 'all'> {
  return SECTION_TO_CATEGORY[question.sectionId];
}

export function getPassageById(passageId?: string): PassageData | undefined {
  if (!passageId) return undefined;
  for (const set of studySets) {
    const found = set.passages.find((p) => p.id === passageId);
    if (found) return found;
  }
  return undefined;
}

export function getQuestionById(questionId: string): StudyQuestion | undefined {
  return allQuestions.find((q) => q.id === questionId);
}
