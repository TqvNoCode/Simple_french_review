import { useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AppShell, type ActiveTab } from './components/AppShell';
import { CheatSheetView } from './components/CheatSheet/CheatSheetView';
import { MistakeQueueView } from './components/MistakeQueue/MistakeQueueView';
import { PracticeView } from './components/Practice/PracticeView';
import { getStudySetById, studySets } from './data/frenchData';
import {
  recordPracticeOutcome,
  type AttemptState,
  type StudyProgress,
} from './lib/practiceEngine';
import { loadProgress, resetProgress, saveProgress } from './lib/storage';
import type { StudyQuestion } from './types/french';

export default function App() {
  const [activeSetId, setActiveSetId] = useState(studySets[0].id);
  const [activeTab, setActiveTab] = useState<ActiveTab>('cheatsheet');
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());
  const [resetVersion, setResetVersion] = useState(0);
  const [storageFailed, setStorageFailed] = useState(false);

  const activeSet = getStudySetById(activeSetId);

  const persistProgress = (next: StudyProgress) => {
    setProgress(next);
    setStorageFailed(!saveProgress(next));
  };

  const handleCompleteGuidedQuestion = (question: StudyQuestion, attempt: AttemptState) => {
    const result = recordPracticeOutcome(progress, question, attempt, 'guided');
    persistProgress(result.progress);
  };

  const handleCompleteMistakeAttempt = (question: StudyQuestion, attempt: AttemptState): boolean => {
    const result = recordPracticeOutcome(progress, question, attempt, 'mistake-queue');
    persistProgress(result.progress);
    return result.graduatedNow;
  };

  const handleResetProgress = () => {
    setProgress(resetProgress());
    setResetVersion((v) => v + 1);
    setStorageFailed(false);
  };

  const setQuestionIds = useMemo(
    () => new Set(activeSet.questions.map((q) => q.id)),
    [activeSet.questions],
  );
  const solvedCount = useMemo(
    () => progress.solvedIds.filter((id) => setQuestionIds.has(id)).length,
    [progress.solvedIds, setQuestionIds],
  );
  const mistakeCount = Object.keys(progress.mistakeQueue).length;

  return (
    <AppShell
      studySets={studySets}
      activeSetId={activeSet.id}
      onSelectSet={setActiveSetId}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      solvedCount={solvedCount}
      totalCount={activeSet.questions.length}
      mistakeCount={mistakeCount}
      onResetProgress={handleResetProgress}
    >
      {storageFailed && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-md border border-warn/35 bg-warn-soft p-3.5 text-sm text-ink"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
          <p>
            Không thể ghi tiến độ vào trình duyệt (chế độ ẩn danh hoặc bộ nhớ đầy). Kết quả vẫn
            được giữ trong phiên làm việc hiện tại.
          </p>
        </div>
      )}

      {activeTab === 'cheatsheet' && (
        <CheatSheetView key={`cs-${activeSet.id}-${resetVersion}`} studySet={activeSet} />
      )}
      {activeTab === 'practice' && (
        <PracticeView
          key={`pr-${activeSet.id}-${resetVersion}`}
          studySet={activeSet}
          progress={progress}
          onCompleteQuestion={handleCompleteGuidedQuestion}
        />
      )}
      {activeTab === 'mistakes' && (
        <MistakeQueueView
          key={`mq-${resetVersion}`}
          progress={progress}
          onCompleteMistakeAttempt={handleCompleteMistakeAttempt}
          onGoToPractice={() => setActiveTab('practice')}
        />
      )}
    </AppShell>
  );
}
