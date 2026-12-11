import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AppShell, type ActiveTab } from './components/AppShell';
import { CheatSheetView } from './components/CheatSheet/CheatSheetView';
import { MistakeQueueView } from './components/MistakeQueue/MistakeQueueView';
import { PracticeView } from './components/Practice/PracticeView';
import { StatsView } from './components/Stats/StatsView';
import {
  allQuestions,
  combinedGrammar,
  combinedVocabulary,
  getQuestionById,
  verbConjugationDb,
} from './data/frenchData';
import { generateRandomConjugationSet } from './lib/conjugationEngine';
import {
  recordPracticeOutcome,
  type AttemptState,
  type StudyProgress,
} from './lib/practiceEngine';
import { startPresenceHeartbeat } from './lib/presencePing';
import { shuffleArray } from './lib/shuffle';
import { loadProgress, resetProgress, saveProgress } from './lib/storage';
import type { StudyQuestion } from './types/french';

function buildPracticeDeck(pinnedIds?: readonly string[]): StudyQuestion[] {
  return shuffleArray([
    ...allQuestions,
    ...generateRandomConjugationSet(verbConjugationDb, Math.random, pinnedIds),
  ]);
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('practice');
  const [progress, setProgress] = useState<StudyProgress>(() => loadProgress());
  const [practiceQuestions, setPracticeQuestions] = useState<StudyQuestion[]>(() =>
    buildPracticeDeck([...Object.keys(progress.mistakeQueue), ...progress.solvedIds])
  );
  const [resetVersion, setResetVersion] = useState(0);
  const [storageFailed, setStorageFailed] = useState(false);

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
    setPracticeQuestions(buildPracticeDeck());
  };

  const handleResetProgress = () => {
    setProgress(resetProgress());
    setPracticeQuestions(buildPracticeDeck());
    setResetVersion((v) => v + 1);
    setStorageFailed(false);
  };

  const mistakeCount = Object.keys(progress.mistakeQueue).length;
  const solvedCount = useMemo(() => {
    const mistakeSet = new Set(Object.keys(progress.mistakeQueue));
    return progress.solvedIds.filter((id) => getQuestionById(id) !== undefined && !mistakeSet.has(id)).length;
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
          key={`pr-${resetVersion}`}
          questions={practiceQuestions}
          progress={progress}
          onRecordAttempt={handleRecordGuidedAttempt}
          onReshuffle={handleReshuffle}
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
      {activeTab === 'stats' && (
        <StatsView questions={practiceQuestions} progress={progress} />
      )}
      {activeTab === 'cheatsheet' && (
        <CheatSheetView
          key={`cs-${resetVersion}`}
          grammar={combinedGrammar}
          vocabulary={combinedVocabulary}
        />
      )}
    </AppShell>
  );
}
