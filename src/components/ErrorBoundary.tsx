import { Component, type ErrorInfo, type ReactNode } from 'react';
import { resetProgress } from '../lib/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled study app error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearAndReload = () => {
    resetProgress();
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="mx-auto flex min-h-screen max-w-xl items-center justify-center px-4 py-12">
        <section
          role="alert"
          className="w-full rounded-lg border border-border-editorial bg-surface p-6 text-ink"
        >
          <h1 className="font-serif text-xl font-medium text-danger">
            Đã xảy ra sự cố hiển thị
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Ứng dụng gặp lỗi không mong muốn. Bạn có thể tải lại trang, hoặc đặt lại dữ liệu lưu
            trữ cục bộ nếu bộ nhớ trình duyệt bị hỏng.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-md border border-accent bg-accent px-4 py-2 text-sm font-medium text-surface hover:opacity-95"
            >
              Tải lại trang
            </button>
            <button
              type="button"
              onClick={this.handleClearAndReload}
              className="rounded-md border border-border-editorial bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-ink-muted"
            >
              Đặt lại dữ liệu lưu trữ
            </button>
          </div>
        </section>
      </main>
    );
  }
}
