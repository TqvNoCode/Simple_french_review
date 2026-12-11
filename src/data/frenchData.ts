import type {
  ExerciseSectionId,
  GrammarReference,
  PassageData,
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

export const SECTION_META: Array<{ id: ExerciseSectionId | 'all'; label: string; shortLabel: string }> = [
  { id: 'all', label: 'Tất cả bài tập', shortLabel: 'Tất cả' },
  { id: 'b1', label: 'Bài 1 · Ngữ pháp', shortLabel: 'Bài 1' },
  { id: 'b2', label: 'Bài 2 · Từ vựng', shortLabel: 'Bài 2' },
  { id: 'b3a', label: 'Bài 3A · Chia ĐT (Tương lai)', shortLabel: 'Bài 3A' },
  { id: 'b3b', label: 'Bài 3B · Chia ĐT (Quá khứ)', shortLabel: 'Bài 3B' },
  { id: 'b4', label: 'Bài 4 · Điền từ đoạn văn', shortLabel: 'Bài 4' },
  { id: 'b5', label: 'Bài 5 · Tìm & sửa lỗi sai', shortLabel: 'Bài 5' },
];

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
