import type { ExerciseSectionId, PassageData, StudyQuestion, StudySet } from '../types/french';
import { ex1Set } from './sets/ex1';

export const studySets: StudySet[] = [ex1Set];

export const allQuestions: StudyQuestion[] = studySets.flatMap((set) => set.questions);

export const SECTION_META: Array<{ id: ExerciseSectionId | 'all'; label: string; shortLabel: string }> = [
  { id: 'all', label: 'Tất cả bài tập', shortLabel: 'Tất cả' },
  { id: 'b1', label: 'Bài 1 · Ngữ pháp', shortLabel: 'Bài 1' },
  { id: 'b2', label: 'Bài 2 · Từ vựng', shortLabel: 'Bài 2' },
  { id: 'b3a', label: 'Bài 3A · Chia ĐT (Tương lai)', shortLabel: 'Bài 3A' },
  { id: 'b3b', label: 'Bài 3B · Chia ĐT (Quá khứ)', shortLabel: 'Bài 3B' },
  { id: 'b4', label: 'Bài 4 · Điền từ đoạn văn', shortLabel: 'Bài 4' },
  { id: 'b5', label: 'Bài 5 · Tìm & sửa lỗi sai', shortLabel: 'Bài 5' },
];

export function getStudySetById(setId: string): StudySet {
  return studySets.find((s) => s.id === setId) ?? studySets[0];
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
