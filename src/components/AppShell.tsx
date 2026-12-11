import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { BarChart3, BookOpen, CheckCircle2, Github, PenLine, RotateCcw, XCircle } from 'lucide-react';

export type ActiveTab = 'practice' | 'mistakes' | 'stats' | 'cheatsheet';

const TAB_ORDER: ActiveTab[] = ['practice', 'mistakes', 'stats', 'cheatsheet'];

interface AppShellProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  solvedCount: number;
  failedCount: number;
  mistakeCount: number;
  onResetProgress: () => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onSelectTab,
  solvedCount,
  failedCount,
  mistakeCount,
  onResetProgress,
  children,
}: AppShellProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const tabRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
    practice: null,
    mistakes: null,
    stats: null,
    cheatsheet: null,
  });

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetProgress();
    setConfirmReset(false);
  };

  const handleTabListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const idx = TAB_ORDER.indexOf(activeTab);
    let nextIdx: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIdx = (idx + 1) % TAB_ORDER.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = TAB_ORDER.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      const nextTab = TAB_ORDER[nextIdx];
      onSelectTab(nextTab);
      tabRefs.current[nextTab]?.focus();
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:border focus:border-accent focus:bg-surface focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-accent"
      >
        Chuyển tới nội dung chính
      </a>

      <header className="border-b border-border-editorial bg-surface">
        <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
            <h1 className="font-serif text-xl font-medium tracking-tight text-ink sm:text-2xl">
              Nội dung ôn tập chỉ dùng để luyện tập tư duy!
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div
                className="flex items-center gap-3"
                aria-label="Tiến độ hoàn thành"
              >
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                  <span>
                    Đạt:{' '}
                    <strong
                      data-testid="header-achieved-count"
                      className="font-mono font-medium tabular-nums text-success"
                    >
                      {solvedCount}
                    </strong>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <XCircle className="h-4 w-4 text-danger" aria-hidden="true" />
                  <span>
                    Chưa đạt:{' '}
                    <strong
                      data-testid="header-failed-count"
                      className="font-mono font-medium tabular-nums text-danger"
                    >
                      {failedCount}
                    </strong>
                  </span>
                </span>
              </div>

              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetClick}
                    className="min-h-11 rounded border border-danger bg-danger px-3 py-1.5 text-xs font-medium text-surface hover:opacity-90 sm:min-h-8 sm:px-2.5 sm:py-1"
                  >
                    Xác nhận xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-11 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink sm:min-h-8 sm:px-2 sm:py-1"
                  >
                    Hủy
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleResetClick}
                  className="inline-flex min-h-11 items-center gap-1 px-2 py-1.5 text-xs font-medium text-ink-muted hover:text-ink sm:min-h-8 sm:px-1 sm:py-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Đặt lại
                </button>
              )}

              <a
                href="https://github.com/TqvNoCode/Simple_french_review"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Xem mã nguồn trên GitHub (mở tab mới)"
                className="print-hide inline-flex min-h-11 items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink sm:min-h-8 sm:px-1.5 sm:py-1"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>GitHub</span>
              </a>
            </div>
          </div>

          <nav aria-label="Chế độ học" className="mt-4 sm:mt-5">
            <div
              role="tablist"
              onKeyDown={handleTabListKeyDown}
              className="flex flex-wrap gap-x-3.5 gap-y-1 border-t border-border-subtle pt-2 sm:flex-nowrap sm:gap-6 sm:pt-3"
            >
              <button
                ref={(el) => {
                  tabRefs.current.practice = el;
                }}
                type="button"
                role="tab"
                id="tab-practice"
                aria-controls="panel-practice"
                aria-selected={activeTab === 'practice'}
                tabIndex={activeTab === 'practice' ? 0 : -1}
                onClick={() => onSelectTab('practice')}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 pb-2 text-xs transition-colors duration-150 sm:-mb-px sm:min-h-0 sm:pb-3 sm:text-sm ${
                  activeTab === 'practice'
                    ? 'border-accent font-medium text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <PenLine
                  className={`hidden h-4 w-4 sm:inline-block ${activeTab === 'practice' ? 'text-accent' : 'opacity-70'}`}
                  aria-hidden="true"
                />
                Luyện tập có hướng dẫn
              </button>

              <button
                ref={(el) => {
                  tabRefs.current.mistakes = el;
                }}
                type="button"
                role="tab"
                id="tab-mistakes"
                aria-controls="panel-mistakes"
                aria-selected={activeTab === 'mistakes'}
                tabIndex={activeTab === 'mistakes' ? 0 : -1}
                onClick={() => onSelectTab('mistakes')}
                className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 pb-2 text-xs transition-colors duration-150 sm:-mb-px sm:min-h-0 sm:gap-2 sm:pb-3 sm:text-sm ${
                  activeTab === 'mistakes'
                    ? 'border-accent font-medium text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <RotateCcw
                  className={`hidden h-4 w-4 sm:inline-block ${activeTab === 'mistakes' ? 'text-accent' : 'opacity-70'}`}
                  aria-hidden="true"
                />
                <span>Hàng đợi lỗi sai</span>
                {mistakeCount > 0 && (
                  <span
                    data-testid="mistake-badge"
                    className="rounded-full border border-danger/20 bg-danger-soft px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-danger"
                  >
                    {mistakeCount}
                  </span>
                )}
              </button>

              <button
                ref={(el) => {
                  tabRefs.current.stats = el;
                }}
                type="button"
                role="tab"
                id="tab-stats"
                aria-controls="panel-stats"
                aria-selected={activeTab === 'stats'}
                tabIndex={activeTab === 'stats' ? 0 : -1}
                onClick={() => onSelectTab('stats')}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 pb-2 text-xs transition-colors duration-150 sm:-mb-px sm:min-h-0 sm:pb-3 sm:text-sm ${
                  activeTab === 'stats'
                    ? 'border-accent font-medium text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <BarChart3
                  className={`hidden h-4 w-4 sm:inline-block ${activeTab === 'stats' ? 'text-accent' : 'opacity-70'}`}
                  aria-hidden="true"
                />
                Thống kê
              </button>

              <button
                ref={(el) => {
                  tabRefs.current.cheatsheet = el;
                }}
                type="button"
                role="tab"
                id="tab-cheatsheet"
                aria-controls="panel-cheatsheet"
                aria-selected={activeTab === 'cheatsheet'}
                tabIndex={activeTab === 'cheatsheet' ? 0 : -1}
                onClick={() => onSelectTab('cheatsheet')}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 pb-2 text-xs transition-colors duration-150 sm:-mb-px sm:min-h-0 sm:pb-3 sm:text-sm ${
                  activeTab === 'cheatsheet'
                    ? 'border-accent font-medium text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                <BookOpen
                  className={`hidden h-4 w-4 sm:inline-block ${activeTab === 'cheatsheet' ? 'text-accent' : 'opacity-70'}`}
                  aria-hidden="true"
                />
                Tra cứu nhanh
              </button>
            </div>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-4xl px-4 py-7 sm:px-6">
        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
