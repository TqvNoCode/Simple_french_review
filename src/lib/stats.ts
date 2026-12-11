import { getPracticeCategory, PRACTICE_CATEGORY_META } from '../data/frenchData';
import type { PracticeCategoryId, StudyQuestion } from '../types/french';
import type { StudyProgress } from './practiceEngine';

export interface CategoryStatRow {
  categoryId: Exclude<PracticeCategoryId, 'all'>;
  label: string;
  total: number;
  achieved: number;
  failed: number;
  untouched: number;
  achievedPct: number;
  failedPct: number;
  untouchedPct: number;
}

export interface PracticeStatsSummary {
  rows: CategoryStatRow[];
  total: number;
  achieved: number;
  failed: number;
  untouched: number;
  achievedPct: number;
  failedPct: number;
  untouchedPct: number;
}

function toPct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function summarizeGroup(
  items: readonly StudyQuestion[],
  solvedSet: Set<string>,
  mistakeSet: Set<string>,
) {
  const total = items.length;
  const failed = items.filter((q) => mistakeSet.has(q.id)).length;
  const achieved = items.filter((q) => !mistakeSet.has(q.id) && solvedSet.has(q.id)).length;
  const untouched = Math.max(0, total - achieved - failed);

  return {
    total,
    achieved,
    failed,
    untouched,
    achievedPct: toPct(achieved, total),
    failedPct: toPct(failed, total),
    untouchedPct: toPct(untouched, total),
  };
}

export function computeCategoryStats(
  questions: readonly StudyQuestion[],
  progress: StudyProgress,
): PracticeStatsSummary {
  const solvedSet = new Set(progress.solvedIds);
  const mistakeSet = new Set(Object.keys(progress.mistakeQueue));

  const categoryDefs = PRACTICE_CATEGORY_META.filter(
    (meta): meta is { id: Exclude<PracticeCategoryId, 'all'>; label: string } =>
      meta.id !== 'all',
  );

  const rows: CategoryStatRow[] = categoryDefs
    .map((cat) => {
      const catQuestions = questions.filter((q) => getPracticeCategory(q) === cat.id);
      return {
        categoryId: cat.id,
        label: cat.label,
        ...summarizeGroup(catQuestions, solvedSet, mistakeSet),
      };
    })
    .filter((row) => row.total > 0);

  return {
    rows,
    ...summarizeGroup(questions, solvedSet, mistakeSet),
  };
}
