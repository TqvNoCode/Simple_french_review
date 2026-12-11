import { AlertTriangle, CheckCircle2, Lightbulb, XCircle } from 'lucide-react';
import type { AttemptState } from '../../lib/practiceEngine';
import type { StudyQuestion } from '../../types/french';

interface QuestionFeedbackProps {
  question: StudyQuestion;
  attempt: AttemptState;
}

export function QuestionFeedback({ question, attempt }: QuestionFeedbackProps) {
  const showManualHint =
    attempt.showHint && attempt.status !== 'correct' && attempt.status !== 'revealed';

  const resolvedAnswerLabel =
    question.type === 'mcq' && question.options
      ? `${question.correctAnswer}. ${
          question.options.find((o) => o.key === question.correctAnswer)?.text ?? ''
        }`
      : question.correctAnswer;

  return (
    <div className="space-y-3" aria-live="polite">
      {attempt.status === 'accent-warning' && (
        <div
          role="status"
          data-testid="accent-warning-banner"
          className="flex items-start gap-2.5 rounded-md border border-warn/35 bg-warn-soft p-3.5 text-sm text-ink"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
          <div>
            <p className="font-medium text-warn">Đúng gốc từ nhưng sai dấu</p>
            <p className="mt-0.5 leading-relaxed text-ink">
              Bạn đã viết đúng mặt chữ nhưng thiếu hoặc sai dấu tiếng Pháp
              {attempt.mismatchedBaseChars.length > 0
                ? ` (kiểm tra ký tự: ${attempt.mismatchedBaseChars.join(', ')})`
                : ''}
              . Hãy dùng thanh dấu bên dưới để sửa lại và kiểm tra tiếp.
            </p>
          </div>
        </div>
      )}

      {showManualHint && (
        <div
          role="status"
          data-testid="guided-hint-banner"
          className="flex items-start gap-2.5 rounded-md border border-accent/30 bg-accent-soft p-3.5 text-sm text-ink"
        >
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <div>
            <p className="font-medium text-accent">
              {attempt.status === 'hint-retry'
                ? 'Chưa chính xác (Lần 1) — Gợi ý tư duy ngữ pháp để tự sửa:'
                : 'Gợi ý tư duy ngữ pháp:'}
            </p>
            <p className="mt-1 leading-relaxed text-ink">{question.guidedHint}</p>
          </div>
        </div>
      )}

      {attempt.status === 'correct' && (
        <div
          role="status"
          data-testid="correct-banner"
          className="flex items-start gap-2.5 rounded-md border border-success/35 bg-success-soft p-3.5 text-sm text-ink"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
          <div>
            <p className="font-medium text-success">
              Chính xác — Đáp án: <span className="font-serif">{resolvedAnswerLabel}</span>
            </p>
            <p className="mt-1 leading-relaxed text-ink">{question.explanation}</p>
          </div>
        </div>
      )}

      {attempt.status === 'revealed' && (
        <div
          role="status"
          data-testid="revealed-banner"
          className="flex items-start gap-2.5 rounded-md border border-danger/35 bg-danger-soft p-3.5 text-sm text-ink"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
          <div>
            <p className="font-medium text-danger">
              Chưa đúng sau 2 lần thử — Đáp án chuẩn:{' '}
              <span className="font-serif underline decoration-1">{resolvedAnswerLabel}</span>
            </p>
            <p className="mt-1 leading-relaxed text-ink">{question.explanation}</p>
            <p className="mt-1 text-xs text-ink-muted">
              Câu này đã được đưa vào Hàng đợi lỗi sai để bạn ôn lại đến khi đạt 2 lần đúng liên tiếp.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
