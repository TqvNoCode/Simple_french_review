import { SECTION_META } from '../data/frenchData';
import type { ExerciseSectionId, StudyQuestion } from '../types/french';
import type { StudyProgress } from './practiceEngine';

export interface SectionStatRow {
  sectionId: ExerciseSectionId;
  label: string;
  total: number;
  achieved: number;
  unachieved: number;
  inMistakeQueue: number;
}

export interface PracticeStatsSummary {
  rows: SectionStatRow[];
  total: number;
  achieved: number;
  unachieved: number;
  inMistakeQueue: number;
}

export function computeSectionStats(
  questions: readonly StudyQuestion[],
  progress: StudyProgress,
): PracticeStatsSummary {
  const solvedSet = new Set(progress.solvedIds);
  const mistakeSet = new Set(Object.keys(progress.mistakeQueue));

  const sectionDefs = SECTION_META.filter(
    (meta): meta is { id: ExerciseSectionId; label: string; shortLabel: string } =>
      meta.id !== 'all',
  );

  const rows: SectionStatRow[] = sectionDefs
    .map((sec) => {
      const secQuestions = questions.filter((q) => q.sectionId === sec.id);
      const total = secQuestions.length;
      const achieved = secQuestions.filter((q) => solvedSet.has(q.id)).length;
      const inMistakeQueue = secQuestions.filter((q) => mistakeSet.has(q.id)).length;

      return {
        sectionId: sec.id,
        label: sec.label,
        total,
        achieved,
        unachieved: total - achieved,
        inMistakeQueue,
      };
    })
    .filter((row) => row.total > 0);

  const total = questions.length;
  const achieved = questions.filter((q) => solvedSet.has(q.id)).length;
  const inMistakeQueue = questions.filter((q) => mistakeSet.has(q.id)).length;

  return {
    rows,
    total,
    achieved,
    unachieved: total - achieved,
    inMistakeQueue,
  };
}
