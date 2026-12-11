import { useMemo } from 'react';
import { CheckCircle2, Circle, XCircle } from 'lucide-react';
import type { StudyProgress } from '../../lib/practiceEngine';
import { computeCategoryStats } from '../../lib/stats';
import type { StudyQuestion } from '../../types/french';

interface StatsViewProps {
  questions: readonly StudyQuestion[];
  progress: StudyProgress;
}

const DONUT_RADIUS = 50;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

function calcSegmentDash(count: number, total: number): number {
  if (total <= 0 || count <= 0) return 0;
  return (count / total) * DONUT_CIRCUMFERENCE;
}

function calcWidthPct(count: number, total: number): string {
  if (total <= 0 || count <= 0) return '0%';
  return `${((count / total) * 100).toFixed(2)}%`;
}

export function StatsView({ questions, progress }: StatsViewProps) {
  const stats = useMemo(() => computeCategoryStats(questions, progress), [questions, progress]);

  const achievedDash = calcSegmentDash(stats.achieved, stats.total);
  const failedDash = calcSegmentDash(stats.failed, stats.total);

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="heading-stats-overview"
        className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6"
      >
        <div className="border-b border-border-subtle pb-3">
          <h2 id="heading-stats-overview" className="font-serif text-xl font-medium text-ink">
            Thống kê kết quả &amp; tỷ lệ ôn tập
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Số câu làm sai sẽ vào nhóm Chưa đạt (và Hàng đợi lỗi sai) cho tới khi trả lời đúng 2 lần liên tiếp.
          </p>
        </div>

        <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
            <svg
              viewBox="0 0 132 132"
              className="h-36 w-36 -rotate-90"
              role="img"
              data-testid="stats-donut-chart"
              aria-label={`Biểu đồ tỷ lệ: ${stats.achieved} câu đạt (${stats.achievedPct}%), ${stats.failed} câu chưa đạt (${stats.failedPct}%), ${stats.untouched} câu chưa làm (${stats.untouchedPct}%)`}
            >
              <circle
                cx="66"
                cy="66"
                r={DONUT_RADIUS}
                fill="none"
                stroke="#E5E0D5"
                strokeWidth="16"
              />
              {failedDash > 0 && (
                <circle
                  cx="66"
                  cy="66"
                  r={DONUT_RADIUS}
                  fill="none"
                  stroke="#B91C1C"
                  strokeWidth="16"
                  strokeDasharray={`${failedDash} ${DONUT_CIRCUMFERENCE}`}
                  strokeDashoffset={-achievedDash}
                />
              )}
              {achievedDash > 0 && (
                <circle
                  cx="66"
                  cy="66"
                  r={DONUT_RADIUS}
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="16"
                  strokeDasharray={`${achievedDash} ${DONUT_CIRCUMFERENCE}`}
                />
              )}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-2xl font-semibold tabular-nums text-ink">
                {stats.achievedPct}%
              </span>
              <span className="text-xs text-ink-muted">đã đạt</span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-success/35 bg-success-soft p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Đạt</span>
                </div>
                <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-success">
                  {stats.achieved}
                  <span className="ml-1.5 text-xs font-normal text-ink-muted">
                    ({stats.achievedPct}%)
                  </span>
                </p>
              </div>

              <div className="rounded-md border border-danger/35 bg-danger-soft p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-danger">
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Chưa đạt</span>
                </div>
                <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-danger">
                  {stats.failed}
                  <span className="ml-1.5 text-xs font-normal text-ink-muted">
                    ({stats.failedPct}%)
                  </span>
                </p>
              </div>

              <div className="rounded-md border border-border-editorial bg-paper p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Circle className="h-4 w-4" aria-hidden="true" />
                  <span>Chưa làm</span>
                </div>
                <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-ink">
                  {stats.untouched}
                  <span className="ml-1.5 text-xs font-normal text-ink-muted">
                    ({stats.untouchedPct}%)
                  </span>
                </p>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs text-ink-muted">
                <span>Thanh tỷ lệ tổng ({stats.total} câu)</span>
                <span className="font-mono tabular-nums">
                  {stats.achieved} đạt / {stats.failed} chưa đạt / {stats.untouched} chưa làm
                </span>
              </div>
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-border-editorial"
                aria-hidden="true"
              >
                <div
                  className="bg-success"
                  style={{ width: calcWidthPct(stats.achieved, stats.total) }}
                />
                <div
                  className="bg-danger"
                  style={{ width: calcWidthPct(stats.failed, stats.total) }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="heading-stats-table"
        data-testid="stats-table"
        className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6"
      >
        <h2 id="heading-stats-table" className="font-serif text-lg font-medium text-ink">
          Chi tiết theo dạng bài
        </h2>

        <div className="mt-4">
          <table className="block w-full text-left text-sm sm:table sm:border-collapse">
            <thead className="hidden sm:table-header-group">
              <tr className="border-b border-border-editorial text-xs font-medium text-ink-muted">
                <th className="py-2.5 pr-3">Dạng bài</th>
                <th className="w-44 px-3 py-2.5">Tỷ lệ</th>
                <th className="px-2 py-2.5 text-right text-success">Đạt</th>
                <th className="px-2 py-2.5 text-right text-danger">Chưa đạt</th>
                <th className="px-2 py-2.5 text-right">Chưa làm</th>
                <th className="py-2.5 pl-2 text-right">Tổng</th>
              </tr>
            </thead>
            <tbody className="block divide-y divide-border-subtle sm:table-row-group">
              {stats.rows.map((row) => (
                <tr key={row.categoryId} className="block py-3.5 first:pt-1 sm:table-row sm:py-0">
                  <td className="block pb-2 font-medium text-ink sm:table-cell sm:py-3 sm:pr-3">
                    {row.label}
                  </td>
                  <td className="block pb-2 sm:table-cell sm:px-3 sm:py-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-border-editorial"
                        aria-hidden="true"
                      >
                        <div
                          className="bg-success"
                          style={{ width: calcWidthPct(row.achieved, row.total) }}
                        />
                        <div
                          className="bg-danger"
                          style={{ width: calcWidthPct(row.failed, row.total) }}
                        />
                      </div>
                      <span className="w-9 text-right font-mono text-xs tabular-nums text-ink-muted">
                        {row.achievedPct}%
                      </span>
                    </div>
                  </td>
                  <td className="inline-block pr-4 text-left font-mono text-xs font-medium tabular-nums text-success sm:table-cell sm:px-2 sm:py-3 sm:text-right sm:text-sm">
                    <span className="text-ink-muted sm:hidden">Đạt: </span>
                    {row.achieved}
                  </td>
                  <td className="inline-block pr-4 text-left font-mono text-xs font-medium tabular-nums text-danger sm:table-cell sm:px-2 sm:py-3 sm:text-right sm:text-sm">
                    <span className="text-ink-muted sm:hidden">Chưa đạt: </span>
                    {row.failed}
                  </td>
                  <td className="inline-block pr-4 text-left font-mono text-xs tabular-nums text-ink-muted sm:table-cell sm:px-2 sm:py-3 sm:text-right sm:text-sm">
                    <span className="sm:hidden">Chưa làm: </span>
                    {row.untouched}
                  </td>
                  <td className="inline-block text-left font-mono text-xs tabular-nums text-ink sm:table-cell sm:py-3 sm:pl-2 sm:text-right sm:text-sm">
                    <span className="text-ink-muted sm:hidden">Tổng: </span>
                    {row.total}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="block border-t border-border-editorial pt-3 sm:table-footer-group sm:pt-0">
              <tr className="block font-medium sm:table-row">
                <td className="block pb-1.5 text-ink sm:table-cell sm:pt-3 sm:pr-3 sm:pb-0">
                  Tổng cộng
                </td>
                <td className="block pb-2 font-mono text-xs tabular-nums text-ink-muted sm:table-cell sm:px-3 sm:pt-3 sm:pb-0">
                  {stats.achievedPct}% đạt · {stats.failedPct}% chưa đạt
                </td>
                <td className="inline-block pr-4 font-mono text-xs tabular-nums text-success sm:table-cell sm:px-2 sm:pt-3 sm:text-right sm:text-sm">
                  <span className="text-ink-muted sm:hidden">Đạt: </span>
                  <span data-testid="stats-total-achieved">{stats.achieved}</span>
                </td>
                <td className="inline-block pr-4 font-mono text-xs tabular-nums text-danger sm:table-cell sm:px-2 sm:pt-3 sm:text-right sm:text-sm">
                  <span className="text-ink-muted sm:hidden">Chưa đạt: </span>
                  <span data-testid="stats-total-failed">{stats.failed}</span>
                </td>
                <td className="inline-block pr-4 font-mono text-xs tabular-nums text-ink-muted sm:table-cell sm:px-2 sm:pt-3 sm:text-right sm:text-sm">
                  <span className="sm:hidden">Chưa làm: </span>
                  {stats.untouched}
                </td>
                <td className="inline-block font-mono text-xs tabular-nums text-ink sm:table-cell sm:pt-3 sm:pl-2 sm:text-right sm:text-sm">
                  <span className="text-ink-muted sm:hidden">Tổng: </span>
                  {stats.total}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
