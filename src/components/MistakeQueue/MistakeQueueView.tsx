import { useMemo, useState } from 'react';
import { Award, BookCheck } from 'lucide-react';
import { getPassageById, getQuestionById } from '../../data/frenchData';
import {
  createAttemptState,
  isResolvedStatus,
  MISTAKE_MASTERY_TARGET,
  submitAttempt,
  toggleHint,
  type AttemptState,
  type StudyProgress,
} from '../../lib/practiceEngine';
import type { StudyQuestion } from '../../types/french';
import { PassagePanel } from '../Practice/PassagePanel';
import { QuestionCard } from '../Practice/QuestionCard';

interface MistakeQueueViewProps {
  progress: StudyProgress;
  onCompleteMistakeAttempt: (question: StudyQuestion, attempt: AttemptState) => boolean;
  onGoToPractice: () => void;
}

export function MistakeQueueView({
  progress,
  onCompleteMistakeAttempt,
  onGoToPractice,
}: MistakeQueueViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [attempt, setAttempt] = useState<AttemptState>(() => createAttemptState());
  const [inputValue, setInputValue] = useState('');
  const [graduatedNotice, setGraduatedNotice] = useState<string | null>(null);

  const queuedItems = useMemo(() => {
    return Object.values(progress.mistakeQueue)
      .map((entry) => {
        const question = getQuestionById(entry.questionId);
        return question ? { entry, question } : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [progress.mistakeQueue]);

  const safeIndex = Math.min(activeIndex, Math.max(0, queuedItems.length - 1));
  const currentItem = queuedItems[safeIndex];
  const passage = getPassageById(currentItem?.question.passageId);

  const handleSubmit = (overrideInput?: string) => {
    if (!currentItem) return;
    const raw = overrideInput ?? inputValue;
    const nextAttempt = submitAttempt(attempt, raw, currentItem.question);
    setAttempt(nextAttempt);

    if (isResolvedStatus(nextAttempt.status)) {
      const graduated = onCompleteMistakeAttempt(currentItem.question, nextAttempt);
      if (graduated) {
        setGraduatedNotice(
          `Câu ${currentItem.question.indexInSection} (${currentItem.question.sectionTitle}) đã đúng ${MISTAKE_MASTERY_TARGET}/${MISTAKE_MASTERY_TARGET} lần liên tiếp và tốt nghiệp khỏi hàng đợi.`,
        );
      } else {
        setGraduatedNotice(null);
      }
    }
  };

  const handleNext = () => {
    setAttempt(createAttemptState());
    setInputValue('');
    if (queuedItems.length > 1) {
      setActiveIndex((prev) => (prev + 1) % queuedItems.length);
    } else {
      setActiveIndex(0);
    }
  };

  if (queuedItems.length === 0) {
    return (
      <div className="space-y-4">
        {graduatedNotice && (
          <div role="status" className="flex items-center gap-2.5 rounded-lg border border-success bg-success-soft p-4 text-sm text-ink">
            <Award className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            <span>{graduatedNotice}</span>
          </div>
        )}
        <section
          role="status"
          className="rounded-lg border border-border-editorial bg-surface p-8 text-center"
        >
          <BookCheck className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-ink">
            Không có lỗi sai nào trong hàng đợi
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Mỗi câu làm sai trong lúc luyện tập sẽ tự động gom về đây để bạn ôn đến khi đạt 2 lần đúng liên tiếp.
          </p>
          <button
            type="button"
            onClick={onGoToPractice}
            className="mt-5 rounded-md border border-accent bg-accent px-4 py-2 text-sm font-medium text-surface hover:opacity-95"
          >
            Chuyển sang Luyện tập có hướng dẫn
          </button>
        </section>
      </div>
    );
  }

  const currentStreak = currentItem.entry.consecutiveCorrect;

  return (
    <div className="space-y-5">
      {graduatedNotice && (
        <div role="status" className="flex items-center gap-2.5 rounded-lg border border-success bg-success-soft p-4 text-sm text-ink">
          <Award className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
          <span>{graduatedNotice}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-lg border border-border-editorial bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-lg font-semibold text-ink">
            Ôn lại lỗi sai ({queuedItems.length} câu đang chờ)
          </h2>
          <p className="text-xs text-ink-muted">
            Trả lời đúng 2 lần liên tiếp ngay từ lần đầu để đưa câu hỏi ra khỏi hàng đợi.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-md border border-border-editorial bg-paper px-3 py-2">
          <span className="text-xs font-medium text-ink-muted">Chuỗi đúng liên tiếp:</span>
          <div className="flex items-center gap-1.5" data-testid="mistake-streak">
            {[0, 1].map((slot) => (
              <span
                key={slot}
                aria-hidden="true"
                className={`h-3 w-3 rounded-full border ${
                  slot < currentStreak
                    ? 'border-success bg-success'
                    : 'border-ink-muted bg-surface'
                }`}
              />
            ))}
            <span className="ml-1 font-mono text-sm font-semibold text-ink">
              {currentStreak}/{MISTAKE_MASTERY_TARGET}
            </span>
          </div>
        </div>
      </div>

      {passage && (
        <PassagePanel
          passage={passage}
          activeBlankNumber={currentItem.question.blankNumber}
          filledAnswers={{}}
        />
      )}

      <QuestionCard
        question={currentItem.question}
        attempt={attempt}
        inputValue={inputValue}
        onChangeInput={setInputValue}
        onSubmit={handleSubmit}
        onToggleHint={() => setAttempt((prev) => toggleHint(prev))}
        onNext={handleNext}
        nextLabel="Ôn câu tiếp trong hàng đợi"
      />
    </div>
  );
}
