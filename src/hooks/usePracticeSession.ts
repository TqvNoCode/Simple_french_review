import { useCallback, useEffect, useState } from 'react';
import { allQuestions, getQuestionById, verbConjugationDb } from '../data/frenchData';
import { generateRandomConjugationSet } from '../lib/conjugationEngine';
import type { AttemptState } from '../lib/practiceEngine';
import {
  createPracticeSession,
  restorePracticeDeck,
  selectSessionCategory,
  setSessionCategoryIndex,
  setSessionQuestionAttempt,
  setSessionQuestionInput,
  type PracticeSession,
} from '../lib/practiceSession';
import { shuffleArray } from '../lib/shuffle';
import { clearPracticeSession, loadPracticeSession, savePracticeSession } from '../lib/storage';
import type { PracticeCategoryId, StudyQuestion } from '../types/french';

function buildPracticeDeck(pinnedIds?: readonly string[]): StudyQuestion[] {
  return shuffleArray([
    ...allQuestions,
    ...generateRandomConjugationSet(verbConjugationDb, Math.random, pinnedIds),
  ]);
}

interface PracticeSessionState {
  questions: StudyQuestion[];
  session: PracticeSession;
}

export function usePracticeSession(initialPinnedIds: readonly string[]) {
  const [state, setState] = useState<PracticeSessionState>(() => {
    const saved = loadPracticeSession();
    if (saved) {
      const restored = restorePracticeDeck(
        saved.deckIds,
        allQuestions,
        verbConjugationDb,
        getQuestionById,
        (pinned) => generateRandomConjugationSet(verbConjugationDb, Math.random, pinned),
      );
      return {
        questions: restored,
        session: {
          ...saved,
          deckIds: restored.map((q) => q.id),
        },
      };
    }

    const fresh = buildPracticeDeck(initialPinnedIds);
    return {
      questions: fresh,
      session: createPracticeSession(fresh.map((q) => q.id)),
    };
  });

  useEffect(() => {
    savePracticeSession(state.session);
  }, [state.session]);

  const selectCategory = useCallback((category: PracticeCategoryId) => {
    setState((prev) => ({
      ...prev,
      session: selectSessionCategory(prev.session, category),
    }));
  }, []);

  const setCategoryIndex = useCallback((category: PracticeCategoryId, index: number) => {
    setState((prev) => ({
      ...prev,
      session: setSessionCategoryIndex(prev.session, category, index),
    }));
  }, []);

  const changeInput = useCallback((questionId: string, value: string) => {
    setState((prev) => ({
      ...prev,
      session: setSessionQuestionInput(prev.session, questionId, value),
    }));
  }, []);

  const updateAttempt = useCallback((questionId: string, attempt: AttemptState) => {
    setState((prev) => ({
      ...prev,
      session: setSessionQuestionAttempt(prev.session, questionId, attempt),
    }));
  }, []);

  const reshuffle = useCallback((pinnedIds?: readonly string[]) => {
    const fresh = buildPracticeDeck(pinnedIds);
    setState((prev) => ({
      questions: fresh,
      session: createPracticeSession(
        fresh.map((q) => q.id),
        prev.session.selectedCategory,
      ),
    }));
  }, []);

  const resetSession = useCallback(() => {
    clearPracticeSession();
    const fresh = buildPracticeDeck();
    setState({
      questions: fresh,
      session: createPracticeSession(fresh.map((q) => q.id), 'all'),
    });
  }, []);

  return {
    questions: state.questions,
    session: state.session,
    selectCategory,
    setCategoryIndex,
    changeInput,
    updateAttempt,
    reshuffle,
    resetSession,
  };
}
