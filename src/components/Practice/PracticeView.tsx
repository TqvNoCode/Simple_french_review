import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Shuffle } from 'lucide-react';
import { getPassageById, getPracticeCategory, PRACTICE_CATEGORY_META } from '../../data/frenchData';
import {
  createAttemptState,
  isResolvedStatus,
  submitAttempt,
  toggleHint,
  type AttemptState,
  type StudyProgress,
} from '../../lib/practiceEngine';
import { shuffleArray } from '../../lib/shuffle';
import type { PracticeCategoryId, StudyQuestion } from '../../types/french';
import { PassagePanel } from './PassagePanel';
import { QuestionCard } from './QuestionCard';

interface PracticeViewProps {
  questions: readonly StudyQuestion[];
  progress: StudyProgress;
  onRecordAttempt: (question: StudyQuestion, attempt: AttemptState) => void;
}

export function PracticeView({ questions, progress, onRecordAttempt }: PracticeViewProps) {
  const [shuffledPool, setShuffledPool] = useState<StudyQuestion[]>(() => shuffleArray(questions));
  const [selectedCategory, setSelectedCategory] = useState<PracticeCategoryId>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [attemptsByQuestion, setAttemptsByQuestion] = useState<Record<string, AttemptState>>({});
  const [inputsByQuestion, setInputsByQuestion] = useState<Record<string, string>>({});

  const filteredQuestions = useMemo(() => {
    if (selectedCategory === 'all') return shuffledPool;
    return shuffledPool.filter((q) => getPracticeCategory(q) === selectedCategory);
  }, [selectedCategory, shuffledPool]);

  const safeIndex = Math.min(currentIndex, Math.max(0, filteredQuestions.length - 1));
  const currentQuestion = filteredQuestions[safeIndex];
  const currentAttempt = currentQuestion
    ? attemptsByQuestion[currentQuestion.id] ?? createAttemptState()
    : createAttemptState();
  const currentInput = currentQuestion ? inputsByQuestion[currentQuestion.id] ?? '' : '';

  const passage = getPassageById(currentQuestion?.passageId);

  const filledAnswersForPassage = useMemo(() => {
    const map: Record<number, string> = {};
    if (!passage) return map;
    for (const q of questions) {
      if (q.passageId === passage.id && q.blankNumber !== undefined) {
        const stored = progress.userAnswers[q.id];
        if (stored) {
          map[q.blankNumber] = stored;
        }
      }
    }
    return map;
  }, [passage, progress.userAnswers, questions]);

  const categoryCounts = useMemo(() => {
    const counts: Record<PracticeCategoryId, number> = {
      all: questions.length,
      mcq: 0,
      fill: 0,
      'error-correction': 0,
    };
    for (const q of questions) {
      const cat = getPracticeCategory(q);
      counts[cat] += 1;
    }
    return counts;
  }, [questions]);

  if (!currentQuestion) {
    return null;
  }

  const handleSelectCategory = (cat: PracticeCategoryId) => {
    setSelectedCategory(cat);
    setCurrentIndex(0);
  };

  const handleReshuffle = () => {
    setShuffledPool(shuffleArray(questions));
    setCurrentIndex(0);
  };

  const handleChangeInput = (val: string) => {
    setInputsByQuestion((prev) => ({ ...prev, [currentQuestion.id]: val }));
  };

  const handleSubmit = (overrideInput?: string) => {
    const raw = overrideInput ?? currentInput;
    const nextAttempt = submitAttempt(currentAttempt, raw, currentQuestion);
    setAttemptsByQuestion((prev) => ({ ...prev, [currentQuestion.id]: nextAttempt }));
    if (nextAttempt.status === 'hint-retry' || isResolvedStatus(nextAttempt.status)) {
      onRecordAttempt(currentQuestion, nextAttempt);
    }
  };

  const handleToggleHint = () => {
    setAttemptsByQuestion((prev) => ({
      ...prev,
      [currentQuestion.id]: toggleHint(currentAttempt),
    }));
  };

  const handleNext = () => {
    if (safeIndex < filteredQuestions.length - 1) {
      setCurrentIndex(safeIndex + 1);
    } else {
      setCurrentIndex(0);
    }
  };

  const handlePrev = () => {
    if (safeIndex > 0) {
      setCurrentIndex(safeIndex - 1);
    }
  };

  return (
    <div className="space-y-5">
      <div className="print-hide space-y-3 border-b border-border-editorial pb-3.5">
        <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {PRACTICE_CATEGORY_META.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              aria-pressed={selectedCategory === cat.id}
              className={`min-h-11 shrink-0 rounded-md border px-3 py-1.5 text-sm sm:min-h-9 sm:px-2.5 ${
                selectedCategory === cat.id
                  ? 'border-border-editorial bg-surface font-medium text-ink'
                  : 'border-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {cat.label} ({categoryCounts[cat.id]})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-xs tabular-nums text-ink-muted">
            Câu ngẫu nhiên: <strong className="font-medium text-ink">{safeIndex + 1}</strong> / {filteredQuestions.length}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReshuffle}
              className="inline-flex min-h-11 items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink sm:min-h-8 sm:px-1.5 sm:py-1"
            >
              <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
              Trộn lại
            </button>
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={handlePrev}
              className="inline-flex min-h-11 items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-8 sm:px-1.5 sm:py-1"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Trước
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-11 items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink sm:min-h-8 sm:px-1.5 sm:py-1"
            >
              Tiếp
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {passage && (
        <PassagePanel
          passage={passage}
          activeBlankNumber={currentQuestion.blankNumber}
          filledAnswers={filledAnswersForPassage}
          onSelectWordBankWord={
            passage.wordBank && !isResolvedStatus(currentAttempt.status)
              ? handleChangeInput
              : undefined
          }
        />
      )}

      <QuestionCard
        question={currentQuestion}
        attempt={currentAttempt}
        inputValue={currentInput}
        onChangeInput={handleChangeInput}
        onSubmit={handleSubmit}
        onToggleHint={handleToggleHint}
        onNext={handleNext}
        nextLabel={safeIndex < filteredQuestions.length - 1 ? 'Câu tiếp theo' : 'Quay lại câu đầu'}
      />
    </div>
  );
}
