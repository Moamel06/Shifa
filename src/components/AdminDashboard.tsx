import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Flame,
  Lock,
  LockOpen,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  UserRound,
  XCircle,
} from 'lucide-react';
import { LEVELS } from '../data/levels';
import {
  formatDateShortNL,
  formatDateTimeNL,
  formatDurationNL,
  formatRelativeTimeNL,
} from '../lib/format';
import { getRankForXp } from '../lib/gamification';
import { getLevelUnlockStatus } from '../lib/storage';
import type { AdminLearnerSnapshot, PersistedUserState } from '../types';
import { SpeakerButton } from './SpeakerButton';

interface AdminDashboardProps {
  learners: AdminLearnerSnapshot[];
  selectedUserId: string | null;
  onSelectLearner: (userId: string) => void;
  realtimeConnected: boolean;
  loading: boolean;
  state: PersistedUserState;
  onRefresh: () => void;
  onImportState: (imported: PersistedUserState) => void;
  onToggleDemoUnlockAll: () => void;
  onToggleLevelManualUnlock: (levelId: number) => void;
  onAdvanceWeek: () => void;
  onResetSchedule: () => void;
  onClearMistakes: () => void;
  onResetAllProgress: () => void;
  onBackToApp: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  learners,
  selectedUserId,
  onSelectLearner,
  realtimeConnected,
  loading,
  state,
  onRefresh,
  onImportState,
  onToggleDemoUnlockAll,
  onToggleLevelManualUnlock,
  onAdvanceWeek,
  onResetSchedule,
  onClearMistakes,
  onResetAllProgress,
  onBackToApp,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const activeLearner =
    learners.find((l) => l.userId === selectedUserId) ?? learners[0] ?? null;
  const liveActivity = activeLearner?.liveActivity ?? null;
  const isRecentlyActive = (() => {
    const ts = liveActivity?.updatedAt ?? state.lastActiveTimestamp;
    if (!ts) return false;
    return nowMs - new Date(ts).getTime() < 3 * 60 * 1000;
  })();
  const [expandedQuizId, setExpandedQuizId] = useState<string | null>(null);
  const [mistakeFilter, setMistakeFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [confirmReset, setConfirmReset] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `shifa-voortgang-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSyncNotice('Voortgang geëxporteerd als JSON-bestand.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PersistedUserState;
        if (!parsed || typeof parsed !== 'object' || typeof parsed.xp !== 'number') {
          setSyncNotice('Ongeldig voortgangsbestand.');
          return;
        }
        onImportState(parsed);
        setSyncNotice('Voortgang succesvol geïmporteerd!');
      } catch {
        setSyncNotice('Kon het JSON-bestand niet lezen.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const rank = getRankForXp(state.xp);
  const currentLevel = Math.min(LEVELS.length, state.masteredLevels.length + 1);
  const avgScore =
    state.quizHistory.length > 0
      ? (
          state.quizHistory.reduce((acc, q) => acc + q.score, 0) /
          state.quizHistory.length
        ).toFixed(1)
      : '—';

  const openMistakesCount = state.mistakesLog.filter((m) => !m.resolved).length;
  const filteredMistakes = state.mistakesLog.filter((m) => {
    if (mistakeFilter === 'open') return !m.resolved;
    if (mistakeFilter === 'resolved') return m.resolved;
    return true;
  });

  const sortedHistory = [...state.quizHistory].reverse();
  const sortedMistakes = [...filteredMistakes].reverse();

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-[#0d2820] to-amber-950 p-6 sm:p-7 text-white shadow-xl">
        <div className="geo-pattern pointer-events-none absolute inset-0 opacity-35" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/40">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                <span>Realtime Monitoring · Beheerderspaneel</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    realtimeConnected
                      ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40'
                      : 'bg-white/10 text-amber-200'
                  }`}
                >
                  <Radio className="h-3 w-3" />
                  {realtimeConnected ? 'Live verbonden' : 'Verbinden...'}
                </span>
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight">
                {activeLearner
                  ? `Voortgang: ${activeLearner.displayName}`
                  : 'Voortgangsrapport Leerling'}
              </h1>
              <p className="mt-0.5 text-xs text-emerald-100/80 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {activeLearner?.email ? `${activeLearner.email} · ` : ''}
                  Laatst actief: <strong>{formatRelativeTimeNL(state.lastActiveTimestamp)}</strong>{' '}
                  ({formatDateTimeNL(state.lastActiveTimestamp)})
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onRefresh();
                setSyncNotice('Live gegevens opgehaald uit Supabase.');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2.5 text-xs font-bold text-white ring-1 ring-white/25 hover:bg-white/25 transition-all cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Vernieuwen</span>
            </button>
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-emerald-950 hover:bg-amber-300 transition-all cursor-pointer"
            >
              Bekijk als leerling
            </button>
          </div>
        </div>
      </section>

      {/* Learner Selector (if multiple accounts exist) */}
      {learners.length > 1 && (
        <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200/90 bg-white px-4 py-3 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
          <span className="text-xs font-bold text-stone-500 dark:text-emerald-200/70 mr-1">
            Account:
          </span>
          {learners.map((learner) => {
            const selected = activeLearner?.userId === learner.userId;
            return (
              <button
                key={learner.userId}
                type="button"
                onClick={() => onSelectLearner(learner.userId)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  selected
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-emerald-50 hover:text-emerald-800 dark:bg-[#162b24] dark:text-emerald-100/80'
                }`}
              >
                <UserRound className="h-3.5 w-3.5" />
                <span>{learner.displayName}</span>
                {learner.role === 'admin' && (
                  <span className="text-[10px] opacity-80">(admin)</span>
                )}
              </button>
            );
          })}
        </section>
      )}

      {/* LIVE NOW Activity Card + Backup */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-emerald-200/90 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/60 px-4 py-4 text-xs shadow-xs dark:border-emerald-800/70 dark:from-emerald-950/45 dark:via-[#10201a] dark:to-amber-950/20">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Radio className="h-4.5 w-4.5" />
            {isRecentlyActive && (
              <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                  isRecentlyActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-200 text-stone-600 dark:bg-[#1a332b] dark:text-emerald-200/70'
                }`}
              >
                {isRecentlyActive ? 'Live nu actief' : 'Laatste activiteit'}
              </span>
              <span className="text-[11px] font-medium text-stone-500 dark:text-emerald-200/65">
                {formatRelativeTimeNL(liveActivity?.updatedAt ?? state.lastActiveTimestamp)}
              </span>
            </div>
            <p className="mt-1 text-sm font-extrabold text-emerald-950 dark:text-ivory truncate">
              {liveActivity?.detail ?? 'Nog geen live oefensessie gestart.'}
            </p>
            {liveActivity?.currentIndex && liveActivity?.totalCount ? (
              <div className="mt-2 max-w-sm">
                <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-200/60 dark:bg-[#1c382f]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-amber-400 transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((liveActivity.currentIndex / liveActivity.totalCount) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ) : null}
            {syncNotice && (
              <p className="mt-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                {syncNotice}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-emerald-50 dark:border-[#244136] dark:bg-[#142821] dark:text-emerald-100 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exporteer</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-emerald-50 dark:border-[#244136] dark:bg-[#142821] dark:text-emerald-100 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Importeer</span>
          </button>
        </div>
      </section>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 dark:text-emerald-200/65">
              Huidig level
            </span>
            <Award className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-950 dark:text-ivory">
            Level {currentLevel}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {state.masteredLevels.length}/{LEVELS.length} volledig beheerst
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 dark:text-emerald-200/65">
              XP & Rang
            </span>
            <Sparkles className="h-4.5 w-4.5 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-950 dark:text-ivory">
            {state.xp} XP
          </p>
          <p className="mt-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
            {rank.current.name}{' '}
            <span className="arabic-inline">({rank.current.arabicName})</span>
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 dark:text-emerald-200/65">
              Quizgemiddelde
            </span>
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-950 dark:text-ivory">
            {avgScore}
            {avgScore !== '—' && <span className="text-lg text-stone-400"> /20</span>}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-stone-500 dark:text-emerald-200/65">
            {state.quizHistory.length}{' '}
            {state.quizHistory.length === 1 ? 'quiz' : 'quizzen'} gemaakt
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 dark:text-emerald-200/65">
              Reeks & Fouten
            </span>
            <Flame className="h-4.5 w-4.5 text-amber-500 fill-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-950 dark:text-ivory">
            {state.streak} <span className="text-sm font-semibold text-stone-400">dgn</span>
          </p>
          <p className="mt-0.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {openMistakesCount} openstaande {openMistakesCount === 1 ? 'fout' : 'fouten'}
          </p>
        </div>
      </div>

      {/* Weekly Level Unlock Control Panel */}
      <section className="rounded-3xl border border-amber-200/90 bg-white p-5 sm:p-6 shadow-xs dark:border-amber-900/50 dark:bg-[#10201a]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-stone-100 dark:border-[#1e382f]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-emerald-950 dark:text-ivory">
                Wekelijks Ontgrendelsysteem
              </h2>
              <p className="text-xs text-stone-500 dark:text-emerald-200/70">
                Startdatum programma: {formatDateTimeNL(state.programStartDate)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAdvanceWeek}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-emerald-50 hover:text-emerald-800 dark:border-[#213e34] dark:bg-[#162b24] dark:text-emerald-100 cursor-pointer"
            >
              <Unlock className="h-3.5 w-3.5" />
              <span>+1 week vooruit</span>
            </button>
            <button
              type="button"
              onClick={onResetSchedule}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100 dark:border-[#213e34] dark:bg-[#162b24] dark:text-emerald-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset schema</span>
            </button>

            <button
              type="button"
              onClick={onToggleDemoUnlockAll}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                state.demoUnlockAll
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25'
                  : 'bg-emerald-700 text-white hover:bg-emerald-600'
              }`}
            >
              <LockOpen className="h-4 w-4" />
              <span>
                {state.demoUnlockAll
                  ? 'Demo-modus: AAN (alles open)'
                  : 'Demo: Alles ontgrendelen'}
              </span>
            </button>
          </div>
        </div>

        {/* Individual Level Unlock Controls */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {LEVELS.map((level) => {
            const status = getLevelUnlockStatus(level, state);
            const isManual = state.manuallyUnlockedLevels.includes(level.id);
            const isMastered = state.masteredLevels.includes(level.id);
            return (
              <div
                key={level.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200/80 bg-stone-50/70 px-3.5 py-3 dark:border-[#203b31] dark:bg-[#142821]"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-emerald-950 dark:text-ivory truncate">
                    L{level.id}: {level.title}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-emerald-200/65">
                    {isMastered
                      ? 'Beheerst ✓'
                      : status.unlocked
                      ? status.reason === 'demo'
                        ? 'Open (demo)'
                        : status.reason === 'manual'
                        ? 'Handmatig geopend'
                        : 'Beschikbaar'
                      : `Vanaf ${formatDateShortNL(status.unlockDate)}`}
                  </p>
                </div>

                {level.weekIndex > 0 && !state.demoUnlockAll && (
                  <button
                    type="button"
                    onClick={() => onToggleLevelManualUnlock(level.id)}
                    className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      isManual
                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-white border border-stone-200 text-stone-600 hover:border-emerald-400 hover:text-emerald-700 dark:bg-[#0e1d17] dark:border-[#244439] dark:text-emerald-200'
                    }`}
                  >
                    {isManual ? (
                      <>
                        <LockOpen className="h-3 w-3" /> Open
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" /> Openen
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Quiz History */}
      <section className="rounded-3xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-extrabold text-emerald-950 dark:text-ivory">
            Volledige quizgeschiedenis ({sortedHistory.length})
          </h2>
          <span className="text-xs font-semibold text-stone-500 dark:text-emerald-200/65">
            Alle scores op 20 punten
          </span>
        </div>

        {sortedHistory.length === 0 ? (
          <p className="rounded-2xl bg-stone-50 p-6 text-center text-sm text-stone-500 dark:bg-[#142821] dark:text-emerald-200/65">
            Er zijn nog geen quizzen afgerond. Zodra de leerling een quiz maakt, verschijnt die hier realtime.
          </p>
        ) : (
          <div className="space-y-3">
            {sortedHistory.map((attempt) => {
              const isExpanded = expandedQuizId === attempt.id;
              return (
                <div
                  key={attempt.id}
                  className="overflow-hidden rounded-2xl border border-stone-200/90 bg-stone-50/40 dark:border-[#203b31] dark:bg-[#13261f]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedQuizId(isExpanded ? null : attempt.id)
                    }
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-stone-100/60 dark:hover:bg-[#183128] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-emerald-950 dark:text-ivory">
                          Level {attempt.levelId}: {attempt.levelTitle}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            attempt.passed
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          }`}
                        >
                          {attempt.passed ? 'Geslaagd' : 'Niet gehaald'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500 dark:text-emerald-200/65">
                        {formatDateTimeNL(attempt.completedAt)} · Duur:{' '}
                        {formatDurationNL(attempt.durationSeconds)} · +{attempt.xpEarned} XP
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <span className="text-lg font-extrabold text-emerald-950 dark:text-amber-300">
                          {attempt.score}/20
                        </span>
                        <p className="text-[10px] font-semibold text-stone-400">
                          {attempt.correctCount}/10 goed
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5 text-stone-400" />
                      ) : (
                        <ChevronDown className="h-5 w-5 text-stone-400" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-stone-200/80 bg-white p-4 space-y-2 dark:border-[#203b31] dark:bg-[#0e1c17]">
                      {attempt.answers.map((ans, idx) => (
                        <div
                          key={`${attempt.id}-${idx}`}
                          className={`flex items-start justify-between gap-3 rounded-xl p-3 text-xs ${
                            ans.isCorrect
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                              : 'bg-rose-50/80 dark:bg-rose-950/30'
                          }`}
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            {ans.isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                            ) : (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                            )}
                            <div>
                              <p className="font-bold text-emerald-950 dark:text-ivory">
                                {idx + 1}. {ans.promptDutch}{' '}
                                {ans.promptArabic && (
                                  <span className="arabic-inline text-base ml-1 text-amber-700 dark:text-amber-300">
                                    {ans.promptArabic}
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-stone-600 dark:text-emerald-100/80">
                                Gekozen: <strong>{ans.selectedDisplay}</strong>
                                {!ans.isCorrect && (
                                  <>
                                    {' '}
                                    · Juist:{' '}
                                    <strong className="text-emerald-700 dark:text-emerald-300">
                                      {ans.correctDisplay}
                                    </strong>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Detailed Mistakes Log */}
      <section className="rounded-3xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-emerald-950 dark:text-ivory">
              Foutenlogboek ({state.mistakesLog.length})
            </h2>
            <p className="text-xs text-stone-500 dark:text-emerald-200/65">
              Exacte vragen die fout werden beantwoord, inclusief keuze en juist antwoord.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl bg-stone-100 p-1 dark:bg-[#162b24]">
              {(
                [
                  { id: 'all', label: 'Alle' },
                  { id: 'open', label: `Open (${openMistakesCount})` },
                  { id: 'resolved', label: 'Opgelost' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMistakeFilter(tab.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer ${
                    mistakeFilter === tab.id
                      ? 'bg-white text-emerald-900 shadow-xs dark:bg-emerald-700 dark:text-white'
                      : 'text-stone-600 dark:text-emerald-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {state.mistakesLog.length > 0 && (
              <button
                type="button"
                onClick={onClearMistakes}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-500 hover:border-rose-300 hover:text-rose-600 dark:border-[#213e34] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Log wissen</span>
              </button>
            )}
          </div>
        </div>

        {sortedMistakes.length === 0 ? (
          <p className="rounded-2xl bg-stone-50 p-6 text-center text-sm text-stone-500 dark:bg-[#142821] dark:text-emerald-200/65">
            Geen fouten in deze weergave.
          </p>
        ) : (
          <div className="space-y-3">
            {sortedMistakes.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-stone-200/90 bg-stone-50/60 p-4 dark:border-[#203b31] dark:bg-[#142821]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="rounded-full bg-stone-200/80 px-2 py-0.5 text-[10px] font-bold text-stone-700 dark:bg-[#1e382f] dark:text-emerald-200">
                        Level {m.levelId}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          m.resolved
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {m.resolved ? 'Opgelost in oefenmodus' : 'Openstaand'}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {formatDateTimeNL(m.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-emerald-950 dark:text-ivory">
                      {m.promptDutch}
                    </p>
                    {m.promptArabic && (
                      <p className="arabic-inline text-xl font-bold text-amber-700 dark:text-amber-300">
                        {m.promptArabic}{' '}
                        {m.promptTransliteration && (
                          <span className="font-sans text-xs font-medium text-stone-500 dark:text-emerald-200/70">
                            ({m.promptTransliteration})
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  {(m.correctArabic || m.audioArabic) && (
                    <SpeakerButton
                      id={`admin-m-${m.id}`}
                      text={m.correctArabic ?? m.audioArabic ?? ''}
                      rate={state.speechRate}
                      size="sm"
                      variant="emerald"
                    />
                  )}
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50 px-3 py-2 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/35 dark:text-rose-200">
                    <span className="block text-[10px] font-bold uppercase opacity-75">
                      Gekozen door leerling
                    </span>
                    <span className="font-bold line-through">{m.selectedDisplay}</span>
                  </div>
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50 px-3 py-2 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/35 dark:text-emerald-200">
                    <span className="block text-[10px] font-bold uppercase opacity-75">
                      Juiste antwoord
                    </span>
                    <span className="font-bold">{m.correctDisplay}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Danger Zone */}
      <section className="rounded-3xl border border-rose-200/80 bg-rose-50/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 dark:border-rose-900/50 dark:bg-rose-950/20">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <h3 className="text-sm font-extrabold text-rose-900 dark:text-rose-300">
              Alle voortgang resetten
            </h3>
            <p className="text-xs text-rose-700/80 dark:text-rose-200/70">
              Wist alle XP, quizscores, fouten, reeksen en ontgrendelingen permanent.
            </p>
          </div>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="shrink-0 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white transition-colors dark:bg-[#1a1010] dark:border-rose-800 dark:text-rose-300 cursor-pointer"
          >
            Reset alles
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-600 cursor-pointer"
            >
              Annuleren
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onResetAllProgress();
              }}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700 cursor-pointer"
            >
              Ja, definitief wissen
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
