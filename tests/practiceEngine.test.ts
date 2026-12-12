import { describe, expect, it } from 'vitest';
import { getQuestionById } from '../src/data/frenchData';
import {
  createAttemptState,
  recordPracticeOutcome,
  submitAttempt,
  toggleHint,
} from '../src/lib/practiceEngine';
import { createInitialProgress } from '../src/lib/storage';

describe('practiceEngine', () => {
  it('implements 2-step guided hints without spoiling on Attempt 1', () => {
    const q = getQuestionById('ex1-b1-q01')!; // correct is B
    let state = createAttemptState();

    // Empty submit is a no-op
    state = submitAttempt(state, '   ', q);
    expect(state.status).toBe('idle');

    // Attempt 1 wrong -> hint-retry, does not reveal answer
    state = submitAttempt(state, 'A', q);
    expect(state.attempts).toBe(1);
    expect(state.status).toBe('hint-retry');
    expect(state.showHint).toBe(true);
    expect(state.eliminatedOptions).toEqual(['A']);

    // Attempt 2 wrong -> revealed
    state = submitAttempt(state, 'C', q);
    expect(state.attempts).toBe(2);
    expect(state.status).toBe('revealed');
    expect(state.eliminatedOptions).toEqual(['A', 'C']);

    // Further submissions after resolution are ignored
    const afterResolved = submitAttempt(state, 'B', q);
    expect(afterResolved).toBe(state);
  });

  it('records Attempt 1 mistakes immediately without double-counting wrongCount on Attempt 2', () => {
    const q = getQuestionById('ex1-b1-q01')!;
    let progress = createInitialProgress();

    // Attempt 1 wrong -> immediately marks Chưa đạt (mistakeQueue) with wrongCount = 1
    let state = submitAttempt(createAttemptState(), 'A', q);
    progress = recordPracticeOutcome(progress, q, state, 'guided', '2026-12-11T10:00:00Z').progress;
    expect(progress.mistakeQueue[q.id]?.wrongCount).toBe(1);
    expect(progress.solvedIds).not.toContain(q.id);

    // Attempt 2 wrong -> wrongCount remains 1 for the same question attempt
    state = submitAttempt(state, 'C', q);
    progress = recordPracticeOutcome(progress, q, state, 'guided', '2026-12-11T10:00:05Z').progress;
    expect(progress.mistakeQueue[q.id]?.wrongCount).toBe(1);
    expect(progress.userAnswers[q.id]).toBe('B');
  });

  it('allows manual hint toggle and self-correction on Attempt 2', () => {
    const q = getQuestionById('ex1-b1-q03')!; // correct is A
    let state = createAttemptState();

    state = toggleHint(state);
    expect(state.showHint).toBe(true);

    state = submitAttempt(state, 'B', q);
    expect(state.status).toBe('hint-retry');

    state = submitAttempt(state, 'A', q);
    expect(state.status).toBe('correct');
    expect(state.attempts).toBe(1);
  });

  it('gives accent-mismatch warning without spoiling or burning a grammar attempt', () => {
    const q = getQuestionById('ex1-b4-q01')!; // achèterai
    let state = createAttemptState();

    state = submitAttempt(state, 'acheterai', q);
    expect(state.status).toBe('accent-warning');
    expect(state.attempts).toBe(0);
    expect(state.accentWarnings).toBe(1);
    expect(state.mismatchedBaseChars).toEqual(['e']);

    // Fixing accent achieves clean 1st-try correct
    state = submitAttempt(state, 'achèterai', q);
    expect(state.status).toBe('correct');
    expect(state.attempts).toBe(0);
  });

  it('graduates a Mistake Queue item only after 2 consecutive clean correct answers', () => {
    const q = getQuestionById('ex1-b1-q01')!;
    let progress = createInitialProgress();

    // Fail once in guided mode -> enters Mistake Queue with 0/2
    let s1 = submitAttempt(createAttemptState(), 'A', q);
    s1 = submitAttempt(s1, 'B', q); // even self-corrected on attempt 2, attempt 1 was wrong!
    progress = recordPracticeOutcome(progress, q, s1, 'guided', '2026-12-11T10:00:00Z').progress;
    expect(progress.mistakeQueue[q.id]?.consecutiveCorrect).toBe(0);
    expect(progress.mistakeQueue[q.id]?.wrongCount).toBe(1);

    // Mistake queue try #1 clean correct -> 1/2
    const mq1 = submitAttempt(createAttemptState(), 'B', q);
    const out1 = recordPracticeOutcome(progress, q, mq1, 'mistake-queue', '2026-12-11T10:01:00Z');
    progress = out1.progress;
    expect(out1.graduatedNow).toBe(false);
    expect(progress.mistakeQueue[q.id]?.consecutiveCorrect).toBe(1);

    // Oops, fail again in mistake queue -> streak resets to 0/2
    let mqFail = submitAttempt(createAttemptState(), 'C', q);
    mqFail = submitAttempt(mqFail, 'D', q);
    const outFail = recordPracticeOutcome(progress, q, mqFail, 'mistake-queue', '2026-12-11T10:02:00Z');
    progress = outFail.progress;
    expect(progress.mistakeQueue[q.id]?.consecutiveCorrect).toBe(0);
    expect(progress.mistakeQueue[q.id]?.wrongCount).toBe(2);

    // Two consecutive clean answers -> graduates!
    const mq2 = submitAttempt(createAttemptState(), 'B', q);
    progress = recordPracticeOutcome(progress, q, mq2, 'mistake-queue', '2026-12-11T10:03:00Z').progress;
    expect(progress.mistakeQueue[q.id]?.consecutiveCorrect).toBe(1);

    const mq3 = submitAttempt(createAttemptState(), 'B', q);
    const outGrad = recordPracticeOutcome(progress, q, mq3, 'mistake-queue', '2026-12-11T10:04:00Z');
    progress = outGrad.progress;
    expect(outGrad.graduatedNow).toBe(true);
    expect(progress.mistakeQueue[q.id]).toBeUndefined();
    expect(progress.graduatedIds).toContain(q.id);
    expect(progress.solvedIds).toContain(q.id);
  });

  it('enforces 2-streak mistake-queue graduation even when answered cleanly in guided mode after reshuffle', () => {
    const q = getQuestionById('ex1-b1-q02')!;
    let progress = createInitialProgress();

    // Fail once in guided mode -> enters mistakeQueue at 0/2
    const failed = submitAttempt(createAttemptState(), 'A', q);
    progress = recordPracticeOutcome(progress, q, failed, 'guided', '2026-12-11T10:00:00Z').progress;
    expect(progress.mistakeQueue[q.id]?.consecutiveCorrect).toBe(0);

    // After reshuffle, clean 1st-try correct in guided mode -> 1/2 (stays in queue, not yet solved)
    const clean1 = submitAttempt(createAttemptState(), q.correctAnswer, q);
    const out1 = recordPracticeOutcome(progress, q, clean1, 'guided', '2026-12-11T10:01:00Z');
    progress = out1.progress;
    expect(out1.graduatedNow).toBe(false);
    expect(progress.mistakeQueue[q.id]?.consecutiveCorrect).toBe(1);
    expect(progress.solvedIds).not.toContain(q.id);

    // Failing again in guided mode resets streak back to 0/2
    const failAgain = submitAttempt(createAttemptState(), 'A', q);
    progress = recordPracticeOutcome(progress, q, failAgain, 'guided', '2026-12-11T10:02:00Z').progress;
    expect(progress.mistakeQueue[q.id]?.consecutiveCorrect).toBe(0);
    expect(progress.mistakeQueue[q.id]?.wrongCount).toBe(2);

    // Two clean 1st-try guided answers -> 1/2 then graduates at 2/2
    const clean2 = submitAttempt(createAttemptState(), q.correctAnswer, q);
    progress = recordPracticeOutcome(progress, q, clean2, 'guided', '2026-12-11T10:03:00Z').progress;
    expect(progress.mistakeQueue[q.id]?.consecutiveCorrect).toBe(1);

    const clean3 = submitAttempt(createAttemptState(), q.correctAnswer, q);
    const outGrad = recordPracticeOutcome(progress, q, clean3, 'guided', '2026-12-11T10:04:00Z');
    progress = outGrad.progress;
    expect(outGrad.graduatedNow).toBe(true);
    expect(progress.mistakeQueue[q.id]).toBeUndefined();
    expect(progress.graduatedIds).toContain(q.id);
    expect(progress.solvedIds).toContain(q.id);
  });
});
