import { useState, type ReactNode } from 'react';
import { BookOpen, CheckCircle2, PenLine, RotateCcw } from 'lucide-react';
import type { StudySet } from '../types/french';

export type ActiveTab = 'cheatsheet' | 'practice' | 'mistakes';

interface AppShellProps {
  studySets: StudySet[];
  activeSetId: string;
  onSelectSet: (setId: string) => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  solvedCount: number;
  totalCount: number;
  mistakeCount: number;
  onResetProgress: () => void;
  children: ReactNode;
}

export function AppShell({
  studySets,
  activeSetId,
  onSelectSet,
  activeTab,
  onSelectTab,
  solvedCount,
  totalCount,
  mistakeCount,
  onResetProgress,
  children,
}: AppShellProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetProgress();
    setConfirmReset(false);
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-border-editorial bg-surface">
        <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-baseline sm:justify-between">
            <h1 className="font-serif text-2xl font-medium tracking-tight text-ink sm:text-[1.75rem]">
              Sổ tay ôn thi cuối kỳ Tiếng Pháp
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-1.5 text-ink-muted">
                <span>Bộ đề:</span>
                <select
                  aria-label="Chọn bộ đề ôn tập"
                  value={activeSetId}
                  onChange={(e) => onSelectSet(e.target.value)}
                  className="rounded border border-border-editorial bg-paper px-2 py-1 text-sm font-medium text-ink focus:border-accent"
                >
                  {studySets.map((set) => (
                    <option key={set.id} value={set.id}>
                      {set.label}
                    </option>
                  ))}
                </select>
              </label>

              <div
                className="flex items-center gap-1.5 text-ink-muted"
                aria-label="Tiến độ hoàn thành"
              >
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                <span className="font-mono font-medium tabular-nums text-ink">
                  {solvedCount}/{totalCount}
                </span>
                <span>câu đạt</span>
              </div>

              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetClick}
                    className="rounded border border-danger bg-danger px-2.5 py-1 text-xs font-medium text-surface hover:opacity-90"
                  >
                    Xác nhận xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-1 text-xs font-medium text-ink-muted hover:text-ink"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleResetClick}
                  className="inline-flex items-center gap-1 py-1 text-xs font-medium text-ink-muted hover:text-ink"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Đặt lại
                </button>
              )}
            </div>
          </div>

          <nav aria-label="Chế độ học" className="mt-5">
            <div role="tablist" className="flex flex-wrap gap-6 border-t border-border-subtle pt-3">
              <button
                type="button"
                role="tab"
                id="tab-cheatsheet"
                aria-selected={activeTab === 'cheatsheet'}
                onClick={() => onSelectTab('cheatsheet')}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-3 text-sm ${
                  activeTab === 'cheatsheet'
                    ? 'border-accent font-medium text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Tra cứu nhanh
              </button>

              <button
                type="button"
                role="tab"
                id="tab-practice"
                aria-selected={activeTab === 'practice'}
                onClick={() => onSelectTab('practice')}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-3 text-sm ${
                  activeTab === 'practice'
                    ? 'border-accent font-medium text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Luyện tập có hướng dẫn
              </button>

              <button
                type="button"
                role="tab"
                id="tab-mistakes"
                aria-selected={activeTab === 'mistakes'}
                onClick={() => onSelectTab('mistakes')}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 pb-3 text-sm ${
                  activeTab === 'mistakes'
                    ? 'border-accent font-medium text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Hàng đợi lỗi sai</span>
                {mistakeCount > 0 && (
                  <span
                    data-testid="mistake-badge"
                    className="rounded-full border border-danger/25 bg-danger-soft px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-danger"
                  >
                    {mistakeCount}
                  </span>
                )}
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-7 sm:px-6">{children}</main>
    </div>
  );
}
