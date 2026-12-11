import { useEffect, useState } from 'react';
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

  const activeSet = getStudySetById(activeSetId);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const handleCompleteGuidedQuestion = (question: StudyQuestion, attempt: AttemptState) => {
    setProgress((prev) => recordPracticeOutcome(prev, question, attempt, 'guided').progress);
  };

  const handleCompleteMistakeAttempt = (question: StudyQuestion, attempt: AttemptState): boolean => {
    const result = recordPracticeOutcome(progress, question, attempt, 'mistake-queue');
    setProgress(result.progress);
    return result.graduatedNow;
  };

  const handleResetProgress = () => {
    setProgress(resetProgress());
  };

  const setQuestionIds = new Set(activeSet.questions.map((q) => q.id));
  const solvedCount = progress.solvedIds.filter((id) => setQuestionIds.has(id)).length;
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
      {activeTab === 'cheatsheet' && <CheatSheetView studySet={activeSet} />}
      {activeTab === 'practice' && (
        <PracticeView
          studySet={activeSet}
          progress={progress}
          onCompleteQuestion={handleCompleteGuidedQuestion}
        />
      )}
      {activeTab === 'mistakes' && (
        <MistakeQueueView
          progress={progress}
          onCompleteMistakeAttempt={handleCompleteMistakeAttempt}
          onGoToPractice={() => setActiveTab('practice')}
        />
      )}
    </AppShell>
  );
}
