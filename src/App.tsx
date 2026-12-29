import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { AdminDashboard } from './components/AdminDashboard';
import { AppShell } from './components/AppShell';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { LevelView } from './components/LevelView';
import { MistakesReviewView } from './components/MistakesReviewView';
import { ProfileView } from './components/ProfileView';
import { QuizView } from './components/QuizView';
import { LEVELS, getLevelById } from './data/levels';
import {
  fetchAllLearnersForAdmin,
  fetchOwnProgress,
  fetchUserProfile,
  updateLiveActivityOnly,
  upsertLearnerProgress,
} from './lib/cloudSync';
import {
  STATE_VERSION,
  createInitialState,
  loadState,
  saveState,
  touchUserActivity,
} from './lib/storage';
import { supabase } from './lib/supabase';
import { stopSpeaking } from './lib/tts';
import type {
  AdminLearnerSnapshot,
  AppView,
  AuthRole,
  LevelData,
  LiveActivity,
  MistakeRecord,
  PersistedUserState,
  QuizAttempt,
  QuizQuestion,
  UserProfile,
} from './types';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');

  const [state, setState] = useState<PersistedUserState>(() => loadState());
  const [view, setView] = useState<AppView>('dashboard');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(1);

  // Admin real-time learner list
  const [learners, setLearners] = useState<AdminLearnerSnapshot[]>([]);
  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const activityTimerRef = useRef<number | null>(null);
  const latestActivityRef = useRef<LiveActivity | null>(null);
  const hydratedUserIdRef = useRef<string | null>(null);

  const role: AuthRole = !session || !profile ? 'none' : profile.role === 'admin' ? 'admin' : 'user';
  const currentUserId = session?.user.id ?? null;

  // Keep dark mode class synced on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  // Local cache for fast boot & offline resilience
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Bootstrap & listen to Supabase Auth state
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      if (!data.session) {
        setAuthLoading(false);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      if (!nextSession) {
        setProfile(null);
        setLearners([]);
        setSelectedLearnerId(null);
        setView('dashboard');
        hydratedUserIdRef.current = null;
        setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Load profile + own cloud progress once authenticated
  useEffect(() => {
    if (!currentUserId) return;
    if (hydratedUserIdRef.current === currentUserId) return;

    let cancelled = false;
    setAuthLoading(true);

    (async () => {
      const [loadedProfile, loadedProgress] = await Promise.all([
        fetchUserProfile(currentUserId),
        fetchOwnProgress(currentUserId),
      ]);
      if (cancelled) return;

      hydratedUserIdRef.current = currentUserId;

      if (loadedProfile) {
        setProfile(loadedProfile);
        if (loadedProfile.role === 'admin') {
          setView('admin');
        }
      } else {
        setProfile({
          userId: currentUserId,
          email: session?.user.email ?? null,
          displayName: session?.user.email?.split('@')[0] ?? 'Leerling',
          role: 'learner',
        });
      }

      if (loadedProgress) {
        setState(loadedProgress.state);
        latestActivityRef.current = loadedProgress.liveActivity;
        setSyncStatus('synced');
      } else {
        // Initialize fresh cloud row (preserving theme preference)
        const initial = createInitialState();
        setState((prev) => {
          const next = { ...initial, darkMode: prev.darkMode };
          void upsertLearnerProgress(currentUserId, next, null);
          return next;
        });
        setSyncStatus('synced');
      }

      setAuthLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [currentUserId, session?.user.email]);

  const loadAdminLearners = useCallback(async () => {
    setAdminLoading(true);
    const list = await fetchAllLearnersForAdmin();
    setLearners(list);
    setSelectedLearnerId((prev) => {
      if (prev && list.some((l) => l.userId === prev)) return prev;
      const firstLearner = list.find((l) => l.role === 'learner');
      return firstLearner?.userId ?? list[0]?.userId ?? null;
    });
    setAdminLoading(false);
  }, []);

  // Subscribe to Supabase Realtime for instant phone -> PC updates
  useEffect(() => {
    if (!currentUserId || !profile) return;

    if (profile.role === 'admin') {
      void fetchAllLearnersForAdmin().then((list) => {
        setLearners(list);
        setSelectedLearnerId((prev) => {
          if (prev && list.some((l) => l.userId === prev)) return prev;
          const firstLearner = list.find((l) => l.role === 'learner');
          return firstLearner?.userId ?? list[0]?.userId ?? null;
        });
      });
    }

    const channel = supabase
      .channel(`shifa-sync-${currentUserId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'learner_progress' },
        (payload) => {
          if (profile.role === 'admin') {
            void loadAdminLearners();
          }
          const changedUserId = (payload.new as { user_id?: string } | null)?.user_id;
          if (changedUserId === currentUserId) {
            void fetchOwnProgress(currentUserId).then((res) => {
              if (res) {
                setState((prev) => ({
                  ...res.state,
                  darkMode: prev.darkMode,
                }));
              }
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          if (profile.role === 'admin') {
            void loadAdminLearners();
          }
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      setRealtimeConnected(false);
      void supabase.removeChannel(channel);
    };
  }, [currentUserId, profile, loadAdminLearners]);

  // Persist helper for any learner state change -> syncs immediately to Supabase
  const persistStateToCloud = useCallback(
    (targetUserId: string, nextState: PersistedUserState, activity?: LiveActivity | null) => {
      setSyncStatus('syncing');
      void upsertLearnerProgress(targetUserId, nextState, activity).then((res) => {
        setSyncStatus(res.ok ? 'synced' : 'error');
      });
    },
    []
  );

  const updateLearnerState = useCallback(
    (updater: (prev: PersistedUserState) => PersistedUserState) => {
      setState((prev) => {
        const next = touchUserActivity(updater(prev));
        if (currentUserId) {
          persistStateToCloud(currentUserId, next, latestActivityRef.current);
        }
        return next;
      });
    },
    [currentUserId, persistStateToCloud]
  );

  // Debounced live-activity reporting (flashcard index, quiz question, tab)
  const reportLiveActivity = useCallback(
    (activity: LiveActivity) => {
      latestActivityRef.current = activity;
      if (!currentUserId) return;

      if (activityTimerRef.current !== null) {
        window.clearTimeout(activityTimerRef.current);
      }
      activityTimerRef.current = window.setTimeout(() => {
        setSyncStatus('syncing');
        void updateLiveActivityOnly(currentUserId, activity)
          .then(() => setSyncStatus('synced'))
          .catch(() => setSyncStatus('error'));
      }, 300);
    },
    [currentUserId]
  );

  // Report top-level views (dashboard, mistakes, profile)
  useEffect(() => {
    if (!currentUserId || role === 'none') return;
    if (view === 'dashboard') {
      reportLiveActivity({
        view: 'dashboard',
        detail: 'Bekijkt het lessoverzicht',
        updatedAt: new Date().toISOString(),
      });
    } else if (view === 'mistakes') {
      const openCount = state.mistakesLog.filter((m) => !m.resolved).length;
      reportLiveActivity({
        view: 'mistakes',
        mode: 'mistakes',
        detail: `Fouten oefenen (${openCount} open)`,
        updatedAt: new Date().toISOString(),
      });
    } else if (view === 'profile') {
      reportLiveActivity({
        view: 'profile',
        detail: 'Bekijkt voortgang & badges',
        updatedAt: new Date().toISOString(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, currentUserId, role]);

  const handleLogout = async () => {
    stopSpeaking();
    await supabase.auth.signOut();
  };

  const handleToggleDarkMode = () => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const handleChangeSpeechRate = (rate: number) => {
    updateLearnerState((prev) => ({ ...prev, speechRate: rate }));
  };

  const handleToggleQuizTransliteration = () => {
    updateLearnerState((prev) => ({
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

  // Admin mutation helper — updates the SELECTED learner's row directly in Supabase
  const activeAdminLearner =
    learners.find((l) => l.userId === selectedLearnerId) ?? learners[0] ?? null;

  const updateAdminTargetLearner = (
    updater: (prev: PersistedUserState) => PersistedUserState
  ) => {
    const targetId = activeAdminLearner?.userId ?? currentUserId;
    if (!targetId) return;
    const baseState = activeAdminLearner?.state ?? state;
    const nextState = updater(baseState);

    setLearners((prev) =>
      prev.map((l) => (l.userId === targetId ? { ...l, state: nextState } : l))
    );
    if (targetId === currentUserId) {
      setState(nextState);
    }
    persistStateToCloud(targetId, nextState, activeAdminLearner?.liveActivity);
  };

  const handleToggleDemoUnlockAll = () => {
    updateAdminTargetLearner((prev) => ({ ...prev, demoUnlockAll: !prev.demoUnlockAll }));
  };

  const handleToggleLevelManualUnlock = (levelId: number) => {
    updateAdminTargetLearner((prev) => {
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
    updateAdminTargetLearner((prev) => {
      const shifted = new Date(
        new Date(prev.programStartDate).getTime() - 7 * 24 * 60 * 60 * 1000
      );
      return { ...prev, programStartDate: shifted.toISOString() };
    });
  };

  const handleResetSchedule = () => {
    updateAdminTargetLearner((prev) => ({
      ...prev,
      programStartDate: new Date().toISOString(),
      demoUnlockAll: false,
      manuallyUnlockedLevels: [],
    }));
  };

  const handleClearMistakes = () => {
    updateAdminTargetLearner((prev) => ({ ...prev, mistakesLog: [] }));
  };

  const handleResetAllProgress = () => {
    updateAdminTargetLearner((prev) => ({
      ...createInitialState(),
      darkMode: prev.darkMode,
    }));
  };

  const handleImportState = (imported: PersistedUserState) => {
    updateAdminTargetLearner(() => ({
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
    }));
  };

  const unresolvedMistakesCount = state.mistakesLog.filter((m) => !m.resolved).length;
  const selectedLevel = getLevelById(selectedLevelId) ?? LEVELS[0];

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-ivory dark:bg-[#091410] text-emerald-800 dark:text-amber-300 gap-3">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="text-sm font-semibold">Beveiligde verbinding laden...</p>
      </div>
    );
  }

  if (role === 'none') {
    return (
      <AuthScreen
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
        if (nextView === 'admin' && role === 'admin') {
          void loadAdminLearners();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      state={state}
      userEmail={profile?.email ?? null}
      syncStatus={syncStatus}
      unresolvedMistakesCount={unresolvedMistakesCount}
      onToggleDarkMode={handleToggleDarkMode}
      onChangeSpeechRate={handleChangeSpeechRate}
      onLogout={() => {
        void handleLogout();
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
          onActivityChange={reportLiveActivity}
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
          onActivityChange={reportLiveActivity}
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
          learners={learners}
          selectedUserId={activeAdminLearner?.userId ?? null}
          onSelectLearner={(userId) => setSelectedLearnerId(userId)}
          realtimeConnected={realtimeConnected}
          loading={adminLoading}
          state={activeAdminLearner?.state ?? state}
          onRefresh={() => {
            void loadAdminLearners();
          }}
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
