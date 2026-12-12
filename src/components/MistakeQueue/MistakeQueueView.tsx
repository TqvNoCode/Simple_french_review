import { useMemo } from 'react';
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
import type { MistakeTabState } from '../../lib/practiceSession';
import type { StudyQuestion } from '../../types/french';
import { PassagePanel } from '../Practice/PassagePanel';
import { QuestionCard } from '../Practice/QuestionCard';

interface MistakeQueueViewProps {
  progress: StudyProgress;
  tabState: MistakeTabState;
  onChangeTabState: (updater: (prev: MistakeTabState) => MistakeTabState) => void;
  onCompleteMistakeAttempt: (question: StudyQuestion, attempt: AttemptState) => boolean;
  onGoToPractice: () => void;
}

export function MistakeQueueView({
  progress,
  tabState,
  onChangeTabState,
  onCompleteMistakeAttempt,
  onGoToPractice,
}: MistakeQueueViewProps) {
  const queuedItems = useMemo(() => {
    return Object.values(progress.mistakeQueue)
      .map((entry) => {
        const question = getQuestionById(entry.questionId);
        return question ? { entry, question } : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [progress.mistakeQueue]);

  const safeIndex = Math.min(tabState.activeIndex, Math.max(0, queuedItems.length - 1));
  const currentItem = queuedItems[safeIndex];
  const isStaleQuestion =
    tabState.activeQuestionId !== null &&
    currentItem !== undefined &&
    tabState.activeQuestionId !== currentItem.question.id &&
    !tabState.graduatedNotice;

  const attempt = isStaleQuestion ? createAttemptState() : tabState.attempt;
  const inputValue = isStaleQuestion ? '' : tabState.inputValue;
  const passage = getPassageById(currentItem?.question.passageId);

  const handleChangeInput = (val: string) => {
    if (!currentItem) return;
    onChangeTabState((prev) => ({
      ...prev,
      activeIndex: safeIndex,
      activeQuestionId: currentItem.question.id,
      attempt: isStaleQuestion ? createAttemptState() : prev.attempt,
      inputValue: val,
    }));
  };

  const handleSubmit = (overrideInput?: string) => {
    if (!currentItem) return;
    const raw = overrideInput ?? inputValue;
    const nextAttempt = submitAttempt(attempt, raw, currentItem.question);
    let nextNotice: string | null = null;

    if (isResolvedStatus(nextAttempt.status)) {
      const graduated = onCompleteMistakeAttempt(currentItem.question, nextAttempt);
      if (graduated) {
        nextNotice = `Câu ${currentItem.question.indexInSection} (${currentItem.question.sectionTitle}) đã đúng ${MISTAKE_MASTERY_TARGET}/${MISTAKE_MASTERY_TARGET} lần liên tiếp và tốt nghiệp khỏi hàng đợi.`;
      }
    }

    onChangeTabState((prev) => ({
      ...prev,
      activeIndex: safeIndex,
      activeQuestionId: currentItem.question.id,
      attempt: nextAttempt,
      inputValue: overrideInput ?? inputValue,
      graduatedNotice: isResolvedStatus(nextAttempt.status) ? nextNotice : prev.graduatedNotice,
    }));
  };

  const handleToggleHint = () => {
    if (!currentItem) return;
    onChangeTabState((prev) => ({
      ...prev,
      activeIndex: safeIndex,
      activeQuestionId: currentItem.question.id,
      attempt: toggleHint(attempt),
      inputValue,
    }));
  };

  const handleNext = () => {
    const nextIndex = queuedItems.length > 1 ? (safeIndex + 1) % queuedItems.length : 0;
    onChangeTabState(() => ({
      activeIndex: nextIndex,
      activeQuestionId: null,
      attempt: createAttemptState(),
      inputValue: '',
      graduatedNotice: null,
    }));
  };

  if (queuedItems.length === 0) {
    return (
      <div className="space-y-4">
        {tabState.graduatedNotice && (
          <div role="status" className="flex items-center gap-2.5 rounded-lg border border-success/35 bg-success-soft p-4 text-sm text-ink">
            <Award className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            <span>{tabState.graduatedNotice}</span>
          </div>
        )}
        <section role="status" className="rounded-lg border border-border-editorial bg-surface p-8 text-center">
          <BookCheck className="mx-auto h-9 w-9 text-success" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-xl font-medium text-ink">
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
      {tabState.graduatedNotice && (
        <div role="status" className="flex items-center gap-2.5 rounded-lg border border-success/35 bg-success-soft p-4 text-sm text-ink">
          <Award className="h-5 w-5 shrink-0 text-success" aria-hidden="true" />
          <span>{tabState.graduatedNotice}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 border-b border-border-editorial pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-lg font-medium text-ink">
            Ôn lại lỗi sai ({queuedItems.length} câu đang chờ)
          </h2>
          <p className="text-xs text-ink-muted">
            Trả lời đúng 2 lần liên tiếp ngay từ lần đầu để đưa câu hỏi ra khỏi hàng đợi.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs text-ink-muted">Chuỗi đúng liên tiếp:</span>
          <div className="flex items-center gap-1.5" data-testid="mistake-streak">
            {[0, 1].map((slot) => (
              <span
                key={slot}
                aria-hidden="true"
                className={`h-2.5 w-2.5 rounded-full border ${
                  slot < currentStreak ? 'border-success bg-success' : 'border-ink-muted/60 bg-surface'
                }`}
              />
            ))}
            <span className="ml-1 font-mono text-sm font-medium tabular-nums text-ink">
              {currentStreak}/{MISTAKE_MASTERY_TARGET}
            </span>
          </div>
        </div>
      </div>

      {passage && (
        <PassagePanel passage={passage} activeBlankNumber={currentItem.question.blankNumber} filledAnswers={{}} />
      )}

      <QuestionCard
        question={currentItem.question}
        attempt={attempt}
        inputValue={inputValue}
        onChangeInput={handleChangeInput}
        onSubmit={handleSubmit}
        onToggleHint={handleToggleHint}
        onNext={handleNext}
        nextLabel="Ôn câu tiếp trong hàng đợi"
      />
    </div>
  );
}
