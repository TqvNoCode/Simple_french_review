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
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs tracking-wider text-ink-muted uppercase">
                Tiếng Pháp A1–A2 · Leçons 30–36
              </p>
              <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Sổ tay ôn thi cuối kỳ Tiếng Pháp
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-ink-muted">
                <span>Bộ đề:</span>
                <select
                  aria-label="Chọn bộ đề ôn tập"
                  value={activeSetId}
                  onChange={(e) => onSelectSet(e.target.value)}
                  className="rounded-md border border-border-editorial bg-paper px-2.5 py-1.5 text-sm font-medium text-ink focus:border-accent focus:outline-none"
                >
                  {studySets.map((set) => (
                    <option key={set.id} value={set.id}>
                      {set.label}
                    </option>
                  ))}
                </select>
              </label>

              <div
                className="flex items-center gap-1.5 rounded-md border border-border-editorial bg-paper px-3 py-1.5 text-sm"
                aria-label="Tiến độ hoàn thành"
              >
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                <span className="font-mono font-medium text-ink">
                  {solvedCount}/{totalCount}
                </span>
                <span className="text-ink-muted">câu đạt</span>
              </div>

              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetClick}
                    className="rounded-md border border-danger bg-danger px-2.5 py-1.5 text-xs font-medium text-surface hover:opacity-90"
                  >
                    Xác nhận xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-md border border-border-editorial bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleResetClick}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border-editorial bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:border-ink-muted hover:text-ink"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Đặt lại
                </button>
              )}
            </div>
          </div>

          <nav aria-label="Chế độ học" className="mt-5">
            <div role="tablist" className="flex flex-wrap gap-2 border-t border-border-editorial pt-4">
              <button
                type="button"
                role="tab"
                id="tab-cheatsheet"
                aria-selected={activeTab === 'cheatsheet'}
                onClick={() => onSelectTab('cheatsheet')}
                className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'cheatsheet'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border-editorial bg-surface text-ink-muted hover:text-ink'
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
                className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'practice'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border-editorial bg-surface text-ink-muted hover:text-ink'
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
                className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors ${
                  activeTab === 'mistakes'
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border-editorial bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Hàng đợi lỗi sai</span>
                {mistakeCount > 0 && (
                  <span
                    data-testid="mistake-badge"
                    className="rounded-full bg-danger px-2 py-0.5 font-mono text-xs font-semibold text-surface"
                  >
                    {mistakeCount}
                  </span>
                )}
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
