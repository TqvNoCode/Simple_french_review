import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Lightbulb, Shuffle } from 'lucide-react';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import {
  buildConjugationDrillQuestion,
  buildConjugationPool,
  CONJUGATION_TENSE_LABELS,
  type ConjugationCombination,
} from '../../lib/conjugationEngine';
import {
  createAttemptState,
  isResolvedStatus,
  submitAttempt,
  toggleHint,
  type AttemptState,
} from '../../lib/practiceEngine';
import { shuffleArray } from '../../lib/shuffle';
import type {
  ConjugationTenseKey,
  PolarityFilter,
  VerbConjugationEntry,
} from '../../types/french';
import { AccentToolbar } from '../Practice/AccentToolbar';
import { QuestionFeedback } from '../Practice/QuestionFeedback';

interface ConjugationDrillViewProps {
  verbs: readonly VerbConjugationEntry[];
}

const TENSE_OPTIONS: Array<{ id: ConjugationTenseKey | 'all'; label: string }> = [
  { id: 'all', label: 'Tất cả 4 thì' },
  { id: 'futur_simple', label: 'Futur simple' },
  { id: 'futur_proche', label: 'Futur proche' },
  { id: 'imparfait', label: 'Imparfait' },
  { id: 'passe_compose', label: 'Passé composé' },
];

const POLARITY_OPTIONS: Array<{ id: PolarityFilter; label: string }> = [
  { id: 'all', label: 'Cả 2 thể' },
  { id: 'affirmative', label: 'Khẳng định' },
  { id: 'negative', label: 'Phủ định' },
];

export function ConjugationDrillView({ verbs }: ConjugationDrillViewProps) {
  const [tenseFilter, setTenseFilter] = useState<ConjugationTenseKey | 'all'>('all');
  const [polarityFilter, setPolarityFilter] = useState<PolarityFilter>('all');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [inputValue, setInputValue] = useState('');
  const [attempt, setAttempt] = useState<AttemptState>(() => createAttemptState());
  const [stats, setStats] = useState({ correct: 0, wrong: 0, streak: 0 });

  const inputRef = useRef<HTMLInputElement>(null);
  const pendingCaretRef = useRef<number | null>(null);

  const deck = useMemo<ConjugationCombination[]>(() => {
    void shuffleSeed;
    return shuffleArray(buildConjugationPool(verbs, tenseFilter, polarityFilter));
  }, [polarityFilter, shuffleSeed, tenseFilter, verbs]);

  const safeIndex = deck.length > 0 ? currentIndex % deck.length : 0;
  const currentSpec = deck[safeIndex];
  const currentQuestion = useMemo(
    () => (currentSpec ? buildConjugationDrillQuestion(currentSpec) : null),
    [currentSpec]
  );

  const resolved = isResolvedStatus(attempt.status);

  useLayoutEffect(() => {
    if (pendingCaretRef.current !== null && inputRef.current) {
      const pos = pendingCaretRef.current;
      pendingCaretRef.current = null;
      inputRef.current.focus();
      inputRef.current.setSelectionRange(pos, pos);
    }
  }, [inputValue]);

  const resetCardState = () => {
    setInputValue('');
    setAttempt(createAttemptState());
  };

  const handleSelectTense = (nextTense: ConjugationTenseKey | 'all') => {
    setTenseFilter(nextTense);
    setCurrentIndex(0);
    resetCardState();
  };

  const handleSelectPolarity = (nextPolarity: PolarityFilter) => {
    setPolarityFilter(nextPolarity);
    setCurrentIndex(0);
    resetCardState();
  };

  const handleReshuffle = () => {
    setShuffleSeed((s) => s + 1);
    setCurrentIndex(0);
    resetCardState();
  };

  const handleNext = () => {
    setCurrentIndex((i) => (i + 1) % Math.max(1, deck.length));
    resetCardState();
  };

  const handleSubmit = () => {
    if (!currentQuestion || !inputValue.trim() || resolved) return;
    const nextAttempt = submitAttempt(attempt, inputValue, currentQuestion);
    setAttempt(nextAttempt);
    if (nextAttempt.status === 'correct') {
      setStats((s) => ({ correct: s.correct + 1, wrong: s.wrong, streak: s.streak + 1 }));
    } else if (nextAttempt.status === 'revealed') {
      setStats((s) => ({ correct: s.correct, wrong: s.wrong + 1, streak: 0 }));
    }
  };

  const handleInsertAccent = (char: string) => {
    const el = inputRef.current;
    if (!el) {
      setInputValue((v) => v + char);
      return;
    }
    const start = el.selectionStart ?? inputValue.length;
    const end = el.selectionEnd ?? inputValue.length;
    const nextValue = inputValue.slice(0, start) + char + inputValue.slice(end);
    pendingCaretRef.current = start + char.length;
    setInputValue(nextValue);
  };

  useKeyboardShortcuts({
    enabled: Boolean(currentQuestion),
    isMcq: false,
    onSelectMcqOption: () => {},
    onEnter: () => (resolved ? handleNext() : handleSubmit()),
    onToggleHint: () => setAttempt((prev) => toggleHint(prev)),
  });

  if (!currentSpec || !currentQuestion) return null;

  return (
    <section
      id="panel-conjugation"
      role="tabpanel"
      aria-labelledby="tab-conjugation"
      className="space-y-5"
    >
      <div className="rounded-lg border border-border-editorial bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-medium text-ink">
              Luyện chia {verbs.length} động từ trọng tâm
            </h2>
            <p className="text-xs text-ink-muted">
              Chọn thì và thể để luyện phản xạ chia động từ, lược âm j&apos;/n&apos; và hợp giống/số.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
            <span className="text-success">Đúng: {stats.correct}</span>
            <span className="text-danger">Sai: {stats.wrong}</span>
            <span className="text-accent">Chuỗi: {stats.streak}</span>
            <button
              type="button"
              onClick={handleReshuffle}
              className="inline-flex min-h-9 items-center gap-1.5 rounded border border-border-editorial bg-paper px-2.5 py-1 text-xs font-sans font-medium text-ink hover:border-accent hover:text-accent"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              Trộn mới
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 border-t border-border-subtle pt-3.5">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo thì">
            {TENSE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={tenseFilter === opt.id}
                onClick={() => handleSelectTense(opt.id)}
                className={`min-h-9 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  tenseFilter === opt.id
                    ? 'border-accent bg-accent text-surface'
                    : 'border-border-editorial bg-paper text-ink hover:border-accent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc theo thể">
            {POLARITY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={polarityFilter === opt.id}
                onClick={() => handleSelectPolarity(opt.id)}
                className={`min-h-9 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  polarityFilter === opt.id
                    ? 'border-ink bg-ink text-surface'
                    : 'border-border-editorial bg-paper text-ink-muted hover:border-ink hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <article className="rounded-lg border border-border-editorial bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded border border-border-editorial bg-paper px-2 py-0.5 font-mono text-ink">
              {CONJUGATION_TENSE_LABELS[currentSpec.tense]}
            </span>
            <span
              className={`rounded border px-2 py-0.5 font-medium ${
                currentSpec.polarity === 'negative'
                  ? 'border-danger/35 bg-danger-soft text-danger'
                  : 'border-accent/30 bg-accent-soft text-accent'
              }`}
            >
              {currentSpec.polarity === 'negative' ? 'Phủ định (ne ... pas)' : 'Khẳng định'}
            </span>
            <span className="font-mono tabular-nums text-ink-muted">
              Câu {safeIndex + 1}/{deck.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAttempt((prev) => toggleHint(prev))}
            className="inline-flex min-h-9 items-center gap-1 rounded border border-border-editorial bg-paper px-2.5 py-1 text-xs font-medium text-ink-muted hover:border-accent hover:text-accent"
          >
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            Gợi ý
          </button>
        </div>

        <div className="mt-5 space-y-2">
          <p className="font-serif text-xl leading-relaxed text-ink sm:text-2xl">
            <span lang="fr" className="font-medium text-accent">
              {currentSpec.subject}
            </span>{' '}
            <span aria-hidden="true" className="text-ink-muted">
              ______
            </span>{' '}
            <span className="text-base text-ink-muted">
              (<strong lang="fr" className="font-medium text-ink">{currentSpec.verb.infinitive}</strong>
              {' — '}
              {currentSpec.verb.meaning})
            </span>
          </p>
        </div>

        <div className="mt-5 space-y-3">
          <label htmlFor="conjugation-drill-input" className="block text-xs font-medium text-ink-muted">
            Nhập dạng chia đúng (có thể gõ kèm chủ ngữ như <span lang="fr" className="font-serif">j&apos;irai / je n&apos;irai pas</span> hoặc chỉ phần động từ):
          </label>
          <input
            ref={inputRef}
            id="conjugation-drill-input"
            type="text"
            lang="fr"
            maxLength={120}
            disabled={resolved}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={`Ví dụ: ${currentSpec.subject} ...`}
            autoComplete="off"
            spellCheck={false}
            className="w-full min-w-0 rounded-md border border-border-editorial bg-paper px-3.5 py-2.5 font-serif text-lg text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface disabled:bg-surface-muted disabled:text-ink-muted"
          />
          <AccentToolbar onInsertAccent={handleInsertAccent} disabled={resolved} />
        </div>

        <div className="mt-4">
          <QuestionFeedback question={currentQuestion} attempt={attempt} />
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="hidden font-mono text-xs text-ink-muted sm:block">
            Phím tắt: Enter kiểm tra / câu tiếp · Alt+H gợi ý
          </p>
          <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
            {!resolved ? (
              <button
                type="button"
                disabled={!inputValue.trim()}
                onClick={handleSubmit}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border border-accent bg-accent px-4 py-2 text-sm font-medium text-surface hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-10 sm:w-auto"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Kiểm tra
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border border-accent bg-accent px-4 py-2 text-sm font-medium text-surface hover:opacity-95 sm:min-h-10 sm:w-auto"
              >
                Câu tiếp theo
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </article>
    </section>
  );
}
