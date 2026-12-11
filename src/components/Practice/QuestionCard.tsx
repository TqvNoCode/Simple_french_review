import { useLayoutEffect, useRef } from 'react';
import { ArrowRight, Check, Lightbulb } from 'lucide-react';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { isResolvedStatus, type AttemptState } from '../../lib/practiceEngine';
import type { StudyQuestion } from '../../types/french';
import { AccentToolbar } from './AccentToolbar';
import { HighlightedSentence } from './HighlightedSentence';
import { McqOptionList } from './McqOptionList';
import { QuestionFeedback } from './QuestionFeedback';

interface QuestionCardProps {
  question: StudyQuestion;
  attempt: AttemptState;
  inputValue: string;
  onChangeInput: (val: string) => void;
  onSubmit: (overrideInput?: string) => void;
  onToggleHint: () => void;
  onNext: () => void;
  nextLabel?: string;
  shortcutsEnabled?: boolean;
}

export function QuestionCard({
  question,
  attempt,
  inputValue,
  onChangeInput,
  onSubmit,
  onToggleHint,
  onNext,
  nextLabel = 'Câu tiếp theo',
  shortcutsEnabled = true,
}: QuestionCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaretRef = useRef<number | null>(null);
  const resolved = isResolvedStatus(attempt.status);
  const shouldHighlight = attempt.showHint || attempt.status === 'hint-retry' || attempt.status === 'revealed';

  useLayoutEffect(() => {
    if (pendingCaretRef.current !== null && inputRef.current) {
      const pos = pendingCaretRef.current;
      pendingCaretRef.current = null;
      inputRef.current.focus();
      inputRef.current.setSelectionRange(pos, pos);
    }
  }, [inputValue]);

  useKeyboardShortcuts({
    enabled: shortcutsEnabled,
    isMcq: question.type === 'mcq',
    onSelectMcqOption: (key) => {
      if (resolved || attempt.eliminatedOptions.includes(key)) return;
      onChangeInput(key);
    },
    onEnter: () => {
      if (resolved) {
        onNext();
      } else {
        onSubmit();
      }
    },
    onToggleHint,
  });

  const handleInsertAccent = (char: string) => {
    const el = inputRef.current;
    if (!el) {
      onChangeInput(inputValue + char);
      return;
    }
    const start = el.selectionStart ?? inputValue.length;
    const end = el.selectionEnd ?? inputValue.length;
    const nextValue = inputValue.slice(0, start) + char + inputValue.slice(end);
    pendingCaretRef.current = start + char.length;
    onChangeInput(nextValue);
  };

  return (
    <section
      aria-label={`Câu hỏi ${question.indexInSection}`}
      className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          <span className="font-medium text-ink-muted">{question.sectionTitle}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-ink">Câu {question.indexInSection}</span>
          {question.verbInfinitive && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-serif italic text-ink">
                Động từ: <strong lang="fr" className="font-medium">{question.verbInfinitive}</strong>
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleHint}
          aria-pressed={attempt.showHint}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium sm:min-h-8 sm:px-2 sm:py-1 ${
            attempt.showHint
              ? 'bg-accent-soft text-accent'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          {attempt.showHint ? 'Ẩn gợi ý' : 'Xem gợi ý (H)'}
        </button>
      </div>

      <div className="mt-5">
        <HighlightedSentence text={question.prompt} keywords={question.signalKeywords} highlight={shouldHighlight} />
        {question.type === 'error-correction' && (
          <p className="mt-2 text-xs text-ink-muted">
            Tìm 1 lỗi sai trong câu trên và nhập phần đã sửa (hoặc gõ lại cả câu đã sửa đúng).
          </p>
        )}
      </div>

      {question.type === 'mcq' && question.options ? (
        <McqOptionList
          options={question.options}
          selectedValue={inputValue}
          eliminatedOptions={attempt.eliminatedOptions}
          correctAnswer={question.correctAnswer}
          resolved={resolved}
          onSelect={onChangeInput}
        />
      ) : (
        <div className="mt-5 space-y-3">
          <label htmlFor={`answer-input-${question.id}`} className="block text-xs font-medium text-ink-muted">
            Đáp án tiếng Pháp của bạn:
          </label>
          <input
            ref={inputRef}
            id={`answer-input-${question.id}`}
            type="text"
            lang="fr"
            maxLength={240}
            disabled={resolved}
            value={inputValue}
            onChange={(e) => onChangeInput(e.target.value)}
            placeholder="Nhập đáp án tiếng Pháp..."
            autoComplete="off"
            spellCheck={false}
            className="w-full min-w-0 rounded-md border border-border-editorial bg-paper px-3.5 py-2.5 font-serif text-lg text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface disabled:bg-surface-muted disabled:text-ink-muted"
          />
          <AccentToolbar onInsertAccent={handleInsertAccent} disabled={resolved} />
        </div>
      )}

      <div className="mt-4">
        <QuestionFeedback question={question} attempt={attempt} />
      </div>

      <div className="mt-5 flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="hidden font-mono text-xs text-ink-muted sm:block">
          {question.type === 'mcq'
            ? 'Phím tắt: 1–4 chọn · Enter kiểm tra / câu tiếp · H gợi ý'
            : 'Phím tắt: Enter kiểm tra / câu tiếp · Alt+H gợi ý'}
        </p>

        <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
          {!resolved ? (
            <button
              type="button"
              disabled={!inputValue.trim()}
              onClick={() => onSubmit()}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border border-accent bg-accent px-4 py-2 text-sm font-medium text-surface hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-10 sm:w-auto"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Kiểm tra
            </button>
          ) : (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border border-accent bg-accent px-4 py-2 text-sm font-medium text-surface hover:opacity-95 sm:min-h-10 sm:w-auto"
            >
              {nextLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
