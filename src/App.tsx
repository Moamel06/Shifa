import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { LevelView } from './components/LevelView';
import { MistakesReviewView } from './components/MistakesReviewView';
import { PinLogin } from './components/PinLogin';
import { ProfileView } from './components/ProfileView';
import { QuizView } from './components/QuizView';
import { LEVELS, getLevelById } from './data/levels';
import {
  STATE_VERSION,
  STORAGE_KEY,
  createInitialState,
  loadState,
  saveState,
  touchUserActivity,
} from './lib/storage';
import { stopSpeaking } from './lib/tts';
import type {
  AppView,
  AuthRole,
  LevelData,
  MistakeRecord,
  PersistedUserState,
  QuizAttempt,
  QuizQuestion,
} from './types';

function App() {
  const [state, setState] = useState<PersistedUserState>(() => loadState());
  const [role, setRole] = useState<AuthRole>('none');
  const [view, setView] = useState<AppView>('dashboard');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);
  const skipNextSaveRef = useRef(false);

  // Persist to localStorage on every local state update
  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    saveState(state);
  }, [state]);

  // Real-time sync across tabs in the same browser & refresh when returning to tab
  useEffect(() => {
    const syncFromStorage = () => {
      const fresh = loadState();
      skipNextSaveRef.current = true;
      setState(fresh);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        syncFromStorage();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const refreshFromStorage = useCallback(() => {
    const fresh = loadState();
    skipNextSaveRef.current = true;
    setState(fresh);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const updateLearnerState = useCallback(
    (updater: (prev: PersistedUserState) => PersistedUserState) => {
      setState((prev) => touchUserActivity(updater(prev)));
    },
    []
  );

  const handleLogin = (loggedInRole: Exclude<AuthRole, 'none'>) => {
    setRole(loggedInRole);
    if (loggedInRole === 'admin') {
      refreshFromStorage();
      setView('admin');
    } else {
      setState((prev) => touchUserActivity(prev));
      setView('dashboard');
    }
  };

  const handleLogout = () => {
    stopSpeaking();
    setRole('none');
    setView('dashboard');
  };

  const handleToggleDarkMode = () => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const handleChangeSpeechRate = (rate: number) => {
    setState((prev) => ({ ...prev, speechRate: rate }));
  };

  const handleToggleQuizTransliteration = () => {
    setState((prev) => ({
      ...prev,
      showTransliterationInQuiz: !prev.showTransliterationInQuiz,
    }));
  };

  const handleOpenLevel = (level: LevelData) => {
    setSelectedLevelId(level.id);
    setView('level');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartQuiz = (level: LevelData) => {
    setSelectedLevelId(level.id);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleLearnedPhrase = (phraseId: string) => {
    updateLearnerState((prev) => {
      const exists = prev.learnedPhraseIds.includes(phraseId);
      const learnedPhraseIds = exists
        ? prev.learnedPhraseIds.filter((id) => id !== phraseId)
        : [...prev.learnedPhraseIds, phraseId];
      const xpDelta = exists ? 0 : 5;
      return {
        ...prev,
        learnedPhraseIds,
        xp: prev.xp + xpDelta,
      };
    });
  };

  const handleCompleteQuiz = (attempt: QuizAttempt, questionsUsed: QuizQuestion[]) => {
    updateLearnerState((prev) => {
      const masteredLevels =
        attempt.passed && !prev.masteredLevels.includes(attempt.levelId)
          ? [...prev.masteredLevels, attempt.levelId]
          : prev.masteredLevels;

      const questionMap = new Map(questionsUsed.map((q) => [q.id, q]));
      const newMistakes: MistakeRecord[] = attempt.answers
        .filter((a) => !a.isCorrect)
        .map((ans) => {
          const source = questionMap.get(ans.questionId);
          return {
            id: `err-${Date.now()}-${ans.questionId}-${Math.random()
              .toString(36)
              .slice(2, 6)}`,
            questionId: ans.questionId,
            levelId: attempt.levelId,
            levelTitle: attempt.levelTitle,
            type: ans.type,
            promptDutch: ans.promptDutch,
            promptArabic: ans.promptArabic,
            promptTransliteration: source?.promptTransliteration,
            audioArabic: ans.audioArabic,
            selectedDisplay: ans.selectedDisplay,
            selectedArabic: ans.selectedArabic,
            correctDisplay: ans.correctDisplay,
            correctArabic: ans.correctArabic,
            correctTransliteration: ans.correctTransliteration,
            explanationDutch: source?.explanationDutch ?? '',
            options: source?.options ?? [],
            correctOptionId: ans.correctOptionId,
            createdAt: attempt.completedAt,
            reviewCount: 0,
            resolved: false,
          };
        });

      return {
        ...prev,
        xp: prev.xp + attempt.xpEarned,
        masteredLevels,
        quizHistory: [...prev.quizHistory, attempt],
        mistakesLog: [...prev.mistakesLog, ...newMistakes],
      };
    });
  };

  const handleResolveMistake = (mistakeId: string) => {
    updateLearnerState((prev) => ({
      ...prev,
      xp: prev.xp + 10,
      totalReviewsCompleted: prev.totalReviewsCompleted + 1,
      mistakesLog: prev.mistakesLog.map((m) =>
        m.id === mistakeId
          ? {
              ...m,
              resolved: true,
              reviewCount: m.reviewCount + 1,
              resolvedAt: new Date().toISOString(),
            }
          : m
      ),
    }));
  };

  const handleIncrementMistakeAttempt = (mistakeId: string) => {
    updateLearnerState((prev) => ({
      ...prev,
      mistakesLog: prev.mistakesLog.map((m) =>
        m.id === mistakeId ? { ...m, reviewCount: m.reviewCount + 1 } : m
      ),
    }));
  };

  // Admin controls
  const handleToggleDemoUnlockAll = () => {
    setState((prev) => ({ ...prev, demoUnlockAll: !prev.demoUnlockAll }));
  };

  const handleToggleLevelManualUnlock = (levelId: number) => {
    setState((prev) => {
      const exists = prev.manuallyUnlockedLevels.includes(levelId);
      return {
        ...prev,
        manuallyUnlockedLevels: exists
          ? prev.manuallyUnlockedLevels.filter((id) => id !== levelId)
          : [...prev.manuallyUnlockedLevels, levelId],
      };
    });
  };

  const handleAdvanceWeek = () => {
    setState((prev) => {
      const shifted = new Date(
        new Date(prev.programStartDate).getTime() - 7 * 24 * 60 * 60 * 1000
      );
      return { ...prev, programStartDate: shifted.toISOString() };
    });
  };

  const handleResetSchedule = () => {
    setState((prev) => ({
      ...prev,
      programStartDate: new Date().toISOString(),
      demoUnlockAll: false,
      manuallyUnlockedLevels: [],
    }));
  };

  const handleClearMistakes = () => {
    setState((prev) => ({ ...prev, mistakesLog: [] }));
  };

  const handleResetAllProgress = () => {
    const fresh = createInitialState();
    setState({ ...fresh, darkMode: state.darkMode });
  };

  const handleImportState = (imported: PersistedUserState) => {
    setState({
      ...createInitialState(),
      ...imported,
      version: STATE_VERSION,
      manuallyUnlockedLevels: Array.isArray(imported.manuallyUnlockedLevels)
        ? imported.manuallyUnlockedLevels
        : [],
      masteredLevels: Array.isArray(imported.masteredLevels)
        ? imported.masteredLevels
        : [],
      learnedPhraseIds: Array.isArray(imported.learnedPhraseIds)
        ? imported.learnedPhraseIds
        : [],
      quizHistory: Array.isArray(imported.quizHistory) ? imported.quizHistory : [],
      mistakesLog: Array.isArray(imported.mistakesLog) ? imported.mistakesLog : [],
    });
  };

  const unresolvedMistakesCount = state.mistakesLog.filter((m) => !m.resolved).length;
  const selectedLevel = getLevelById(selectedLevelId) ?? LEVELS[0];

  if (role === 'none') {
    return (
      <PinLogin
        onLogin={handleLogin}
        darkMode={state.darkMode}
        onToggleDarkMode={handleToggleDarkMode}
      />
    );
  }

  return (
    <AppShell
      role={role}
      view={view}
      onNavigate={(nextView) => {
        stopSpeaking();
        setView(nextView);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      state={state}
      unresolvedMistakesCount={unresolvedMistakesCount}
      onToggleDarkMode={handleToggleDarkMode}
      onChangeSpeechRate={handleChangeSpeechRate}
      onLogout={handleLogout}
      onElevateToAdmin={() => {
        refreshFromStorage();
        setRole('admin');
        setView('admin');
      }}
    >
      {view === 'dashboard' && (
        <DashboardView
          state={state}
          unresolvedMistakesCount={unresolvedMistakesCount}
          onOpenLevel={handleOpenLevel}
          onStartQuiz={handleStartQuiz}
          onOpenMistakes={() => setView('mistakes')}
        />
      )}

      {view === 'level' && (
        <LevelView
          key={selectedLevel.id}
          level={selectedLevel}
          learnedPhraseIds={state.learnedPhraseIds}
          speechRate={state.speechRate}
          isMastered={state.masteredLevels.includes(selectedLevel.id)}
          onBack={() => setView('dashboard')}
          onToggleLearned={handleToggleLearnedPhrase}
          onStartQuiz={() => setView('quiz')}
        />
      )}

      {view === 'quiz' && (
        <QuizView
          level={selectedLevel}
          speechRate={state.speechRate}
          showTransliteration={state.showTransliterationInQuiz}
          onComplete={handleCompleteQuiz}
          onExit={() => setView('dashboard')}
          onBackToLevel={() => setView('level')}
        />
      )}

      {view === 'mistakes' && (
        <MistakesReviewView
          mistakes={state.mistakesLog}
          speechRate={state.speechRate}
          onResolveMistake={handleResolveMistake}
          onIncrementAttempt={handleIncrementMistakeAttempt}
          onBackToDashboard={() => setView('dashboard')}
        />
      )}

      {view === 'profile' && (
        <ProfileView
          state={state}
          onChangeSpeechRate={handleChangeSpeechRate}
          onToggleQuizTransliteration={handleToggleQuizTransliteration}
        />
      )}

      {view === 'admin' && role === 'admin' && (
        <AdminDashboard
          state={state}
          onRefresh={refreshFromStorage}
          onImportState={handleImportState}
          onToggleDemoUnlockAll={handleToggleDemoUnlockAll}
          onToggleLevelManualUnlock={handleToggleLevelManualUnlock}
          onAdvanceWeek={handleAdvanceWeek}
          onResetSchedule={handleResetSchedule}
          onClearMistakes={handleClearMistakes}
          onResetAllProgress={handleResetAllProgress}
          onBackToApp={() => setView('dashboard')}
        />
      )}
    </AppShell>
  );
}

export default App;
