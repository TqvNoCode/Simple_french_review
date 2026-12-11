import { useMemo } from 'react';
import type { StudyProgress } from '../../lib/practiceEngine';
import { computeSectionStats } from '../../lib/stats';
import type { StudyQuestion } from '../../types/french';

interface StatsTableProps {
  questions: readonly StudyQuestion[];
  progress: StudyProgress;
}

export function StatsTable({ questions, progress }: StatsTableProps) {
  const stats = useMemo(() => computeSectionStats(questions, progress), [questions, progress]);

  return (
    <section
      aria-labelledby="heading-stats"
      data-testid="stats-table"
      className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-subtle pb-3">
        <h2 id="heading-stats" className="font-serif text-lg font-medium text-ink">
          Thống kê số câu đạt &amp; chưa đạt
        </h2>
        <p className="font-mono text-xs tabular-nums text-ink-muted">
          Tổng: <strong className="font-medium text-success">{stats.achieved} đạt</strong> ·{' '}
          <strong className="font-medium text-ink">{stats.unachieved} chưa đạt</strong>
        </p>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-editorial text-xs font-medium text-ink-muted">
              <th className="py-2 pr-3">Dạng bài</th>
              <th className="px-2 py-2 text-right">Tổng</th>
              <th className="px-2 py-2 text-right">Đạt</th>
              <th className="px-2 py-2 text-right">Chưa đạt</th>
              <th className="py-2 pl-2 text-right">Lỗi sai</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {stats.rows.map((row) => (
              <tr key={row.sectionId}>
                <td className="py-2.5 pr-3 font-medium text-ink">{row.label}</td>
                <td className="px-2 py-2.5 text-right font-mono tabular-nums text-ink-muted">
                  {row.total}
                </td>
                <td className="px-2 py-2.5 text-right font-mono font-medium tabular-nums text-success">
                  {row.achieved}
                </td>
                <td className="px-2 py-2.5 text-right font-mono tabular-nums text-ink">
                  {row.unachieved}
                </td>
                <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-danger">
                  {row.inMistakeQueue > 0 ? row.inMistakeQueue : '—'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border-editorial font-medium">
              <td className="pt-3 pr-3 text-ink">Tổng cộng</td>
              <td className="px-2 pt-3 text-right font-mono tabular-nums text-ink-muted">
                {stats.total}
              </td>
              <td
                data-testid="stats-total-achieved"
                className="px-2 pt-3 text-right font-mono tabular-nums text-success"
              >
                {stats.achieved}
              </td>
              <td
                data-testid="stats-total-unachieved"
                className="px-2 pt-3 text-right font-mono tabular-nums text-ink"
              >
                {stats.unachieved}
              </td>
              <td className="pt-3 pl-2 text-right font-mono tabular-nums text-danger">
                {stats.inMistakeQueue > 0 ? stats.inMistakeQueue : '—'}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
