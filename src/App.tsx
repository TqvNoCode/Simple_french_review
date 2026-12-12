import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AppShell, type ActiveTab } from './components/AppShell';
import { CheatSheetView } from './components/CheatSheet/CheatSheetView';
import { MistakeQueueView } from './components/MistakeQueue/MistakeQueueView';
import { PracticeView } from './components/Practice/PracticeView';
import { StatsView } from './components/Stats/StatsView';
import {
  combinedGrammar,
  combinedVocabulary,
  getQuestionById,
} from './data/frenchData';
import { usePracticeSession } from './hooks/usePracticeSession';
import {
  recordPracticeOutcome,
  type AttemptState,
  type StudyProgress,
} from './lib/practiceEngine';
import {
  createInitialCheatSheetTabState,
  createInitialMistakeTabState,
  type CheatSheetTabState,
  type MistakeTabState,
} from './lib/practiceSession';
import { startPresenceHeartbeat } from './lib/presencePing';
import { loadProgress, resetProgress, saveProgress } from './lib/storage';
import type { StudyQuestion } from './types/french';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('practice');
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());
  const [storageFailed, setStorageFailed] = useState(false);
  const [mistakeTabState, setMistakeTabState] = useState<MistakeTabState>(() =>
    createInitialMistakeTabState(),
  );
  const [cheatSheetTabState, setCheatSheetTabState] = useState<CheatSheetTabState>(() =>
    createInitialCheatSheetTabState(),
  );

  const practice = usePracticeSession([
    ...Object.keys(progress.mistakeQueue),
    ...progress.solvedIds,
  ]);

  useEffect(() => startPresenceHeartbeat(import.meta.env.VITE_PRESENCE_ENDPOINT), []);

  const persistProgress = (next: StudyProgress) => {
    setProgress(next);
    setStorageFailed(!saveProgress(next));
  };

  const handleRecordGuidedAttempt = (question: StudyQuestion, attempt: AttemptState) => {
    const result = recordPracticeOutcome(progress, question, attempt, 'guided');
    persistProgress(result.progress);
  };

  const handleCompleteMistakeAttempt = (question: StudyQuestion, attempt: AttemptState): boolean => {
    const result = recordPracticeOutcome(progress, question, attempt, 'mistake-queue');
    persistProgress(result.progress);
    return result.graduatedNow;
  };

  const handleReshuffle = () => {
    practice.reshuffle(Object.keys(progress.mistakeQueue));
  };

  const handleResetProgress = () => {
    setProgress(resetProgress());
    practice.resetSession();
    setMistakeTabState(createInitialMistakeTabState());
    setCheatSheetTabState(createInitialCheatSheetTabState());
    setStorageFailed(false);
  };

  const mistakeCount = Object.keys(progress.mistakeQueue).length;
  const solvedCount = useMemo(() => {
    const mistakeSet = new Set(Object.keys(progress.mistakeQueue));
    return progress.solvedIds.filter(
      (id) => getQuestionById(id) !== undefined && !mistakeSet.has(id),
    ).length;
  }, [progress.mistakeQueue, progress.solvedIds]);

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      solvedCount={solvedCount}
      failedCount={mistakeCount}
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

      {activeTab === 'practice' && (
        <PracticeView
          questions={practice.questions}
          progress={progress}
          session={practice.session}
          onSelectCategory={practice.selectCategory}
          onChangeIndex={practice.setCategoryIndex}
          onChangeInput={practice.changeInput}
          onUpdateAttempt={practice.updateAttempt}
          onRecordAttempt={handleRecordGuidedAttempt}
          onReshuffle={handleReshuffle}
        />
      )}
      {activeTab === 'mistakes' && (
        <MistakeQueueView
          progress={progress}
          tabState={mistakeTabState}
          onChangeTabState={setMistakeTabState}
          onCompleteMistakeAttempt={handleCompleteMistakeAttempt}
          onGoToPractice={() => setActiveTab('practice')}
        />
      )}
      {activeTab === 'stats' && (
        <StatsView questions={practice.questions} progress={progress} />
      )}
      {activeTab === 'cheatsheet' && (
        <CheatSheetView
          grammar={combinedGrammar}
          vocabulary={combinedVocabulary}
          tabState={cheatSheetTabState}
          onChangeTabState={setCheatSheetTabState}
        />
      )}
    </AppShell>
  );
}
