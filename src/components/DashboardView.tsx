import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { LEVELS } from '../data/levels';
import { formatDateShortNL } from '../lib/format';
import { getRankForXp } from '../lib/gamification';
import { getLevelUnlockStatus } from '../lib/storage';
import { useTTSState } from '../lib/tts';
import type { LevelData, PersistedUserState } from '../types';
import { LevelIcon } from './LevelIcon';

interface DashboardViewProps {
  state: PersistedUserState;
  unresolvedMistakesCount: number;
  onOpenLevel: (level: LevelData) => void;
  onStartQuiz: (level: LevelData) => void;
  onOpenMistakes: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  unresolvedMistakesCount,
  onOpenLevel,
  onStartQuiz,
  onOpenMistakes,
}) => {
  const rank = getRankForXp(state.xp);
  const { error: ttsError, voiceReady } = useTTSState();

  const totalPhrases = LEVELS.reduce((sum, lvl) => sum + lvl.phrases.length, 0);
  const learnedCount = state.learnedPhraseIds.length;
  const overallPercent =
    totalPhrases > 0 ? Math.round((learnedCount / totalPhrases) * 100) : 0;

  const getBestScore = (levelId: number): number | null => {
    const attempts = state.quizHistory.filter((a) => a.levelId === levelId);
    if (!attempts.length) return null;
    return Math.max(...attempts.map((a) => a.score));
  };

  const nextLevel =
    LEVELS.find(
      (lvl) =>
        getLevelUnlockStatus(lvl, state).unlocked && !state.masteredLevels.includes(lvl.id)
    ) ?? LEVELS[0];

  return (
    <div className="space-y-6">
      {/* Hero Progress Banner */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-950 p-6 sm:p-8 text-white shadow-2xl shadow-emerald-950/20 ring-1 ring-white/10 animate-fade-up">
        <div className="geo-pattern pointer-events-none absolute inset-0 opacity-45" />
        <div className="animate-float-slow pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-60 w-60 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative z-10 grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-amber-200 ring-1 ring-amber-300/35 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>
                Rang: {rank.current.name} ·{' '}
                <span className="arabic-inline text-sm">{rank.current.arabicName}</span>
              </span>
            </div>

            <h1 className="mt-3.5 text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Klaar om Arabisch te spreken?
            </h1>
            <p className="mt-2 text-sm text-emerald-100/85 max-w-xl leading-relaxed">
              Leer stap voor stap helder Modern Standaard Arabisch (
              <span className="arabic-inline">الفُصْحَى</span>). Tik bij elk woord op de luidspreker om direct de zuivere uitspraak te horen.
            </p>

            {/* XP Progress Bar */}
            <div className="mt-5 max-w-lg">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-amber-300">{state.xp} XP verzameld</span>
                <span className="text-emerald-100/80">
                  {rank.next
                    ? `Nog ${rank.xpToNext} XP tot ${rank.next.name}`
                    : 'Hoogste rang bereikt!'}
                </span>
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-black/30 ring-1 ring-white/15 p-0.5">
                <div
                  className="progress-shimmer h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 transition-all duration-700"
                  style={{ width: `${Math.max(rank.progressPercent, state.xp > 0 ? 6 : 0)}%` }}
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenLevel(nextLevel)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2.5 text-sm font-extrabold text-emerald-950 shadow-lg shadow-amber-500/25 hover:from-amber-300 hover:to-amber-400 active:scale-95 transition-all cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Verder met Level {nextLevel.id}</span>
              </button>
              <button
                type="button"
                onClick={() => onStartQuiz(nextLevel)}
                className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/20 backdrop-blur-sm hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
              >
                <Award className="h-4 w-4 text-amber-300" />
                <span>Snelle quiz</span>
              </button>
            </div>
          </div>

          {/* Right Quick Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-white/10 p-4 text-center ring-1 ring-white/15 backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5">
              <Flame className="mx-auto h-5.5 w-5.5 text-amber-300 fill-amber-400 drop-shadow-sm" />
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                {state.streak}
              </div>
              <div className="text-[11px] font-semibold text-emerald-100/80">
                Dagen reeks
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 p-4 text-center ring-1 ring-white/15 backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5">
              <Award className="mx-auto h-5.5 w-5.5 text-amber-300 drop-shadow-sm" />
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                {state.masteredLevels.length}/{LEVELS.length}
              </div>
              <div className="text-[11px] font-semibold text-emerald-100/80">
                Behaald
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 p-4 text-center ring-1 ring-white/15 backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5">
              <CheckCircle2 className="mx-auto h-5.5 w-5.5 text-emerald-300 drop-shadow-sm" />
              <div className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                {overallPercent}%
              </div>
              <div className="text-[11px] font-semibold text-emerald-100/80">
                Zinnen geleerd
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TTS Hint or Error if needed */}
      {ttsError && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          <Volume2 className="h-5 w-5 shrink-0 text-amber-600" />
          <span>{ttsError}</span>
        </div>
      )}

      {/* Review Mistakes Banner */}
      {unresolvedMistakesCount > 0 && (
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-rose-200/90 bg-gradient-to-r from-rose-50 via-white to-amber-50/70 p-4 sm:p-5 shadow-xs dark:border-rose-900/60 dark:from-rose-950/40 dark:via-[#12241d] dark:to-amber-950/20">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-300">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-emerald-950 dark:text-ivory">
                Fouten Oefenen ({unresolvedMistakesCount}{' '}
                {unresolvedMistakesCount === 1 ? 'vraag' : 'vragen'})
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-emerald-100/75">
                Herhaal snel de zinnen die je eerder miste en verdien +10 XP per verbeterd antwoord!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenMistakes}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-rose-700 active:scale-95 transition-all cursor-pointer"
          >
            <span>Direct oefenen</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* Curriculum Heading */}
      <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-emerald-950 dark:text-ivory">
            Jouw leerpad
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 dark:text-emerald-200/70">
            {state.demoUnlockAll ? (
              <>
                Kies een level en oefen in je eigen tempo.
                <span className="ml-2 inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  Alle 6 levels open
                </span>
              </>
            ) : (
              'Elke week wordt automatisch een nieuw level ontgrendeld.'
            )}
          </p>
        </div>
        {!voiceReady && (
          <p className="text-[11px] text-stone-500 dark:text-emerald-200/60 flex items-center gap-1.5">
            <Volume2 className="h-3.5 w-3.5" />
            Tip: gebruik Chrome/Edge/Safari voor de beste Arabische stem.
          </p>
        )}
      </div>

      {/* Levels Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {LEVELS.map((level, idx) => {
          const status = getLevelUnlockStatus(level, state);
          const isMastered = state.masteredLevels.includes(level.id);
          const bestScore = getBestScore(level.id);
          const learnedInLevel = level.phrases.filter((p) =>
            state.learnedPhraseIds.includes(p.id)
          ).length;
          const levelPercent = Math.round(
            (learnedInLevel / level.phrases.length) * 100
          );

          return (
            <article
              key={level.id}
              className={`group hover-lift animate-fade-up stagger-${Math.min(idx + 1, 6)} relative flex flex-col overflow-hidden rounded-[26px] border ${
                status.unlocked
                  ? isMastered
                    ? 'surface-card border-emerald-300/90 hover:shadow-xl hover:shadow-emerald-900/10 dark:border-emerald-700/70'
                    : 'surface-card border-stone-200/80 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-900/10 dark:border-[#213e34] dark:hover:border-amber-400/50'
                  : 'border-stone-200/70 bg-stone-50/85 opacity-85 dark:border-[#1a3028] dark:bg-[#0d1915]'
              }`}
            >
              {/* Top Accent Strip */}
              <div
                className={`h-1.5 w-full ${
                  isMastered
                    ? 'bg-gradient-to-r from-emerald-500 to-amber-400'
                    : status.unlocked
                    ? 'bg-gradient-to-r from-emerald-700 to-emerald-500'
                    : 'bg-stone-300 dark:bg-[#1e352c]'
                }`}
              />

              <div className="flex flex-1 flex-col p-5">
                {/* Header row */}
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105 ${
                      isMastered
                        ? 'bg-gradient-to-br from-emerald-600 to-emerald-800 text-amber-300 shadow-md shadow-emerald-900/20'
                        : status.unlocked
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60 dark:bg-emerald-950/80 dark:text-emerald-300 dark:ring-emerald-800/50'
                        : 'bg-stone-200/80 text-stone-500 dark:bg-[#192f27] dark:text-stone-400'
                    }`}
                  >
                    {status.unlocked ? (
                      <LevelIcon name={level.iconName} className="h-6 w-6" />
                    ) : (
                      <Lock className="h-5 w-5" />
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-600 dark:bg-[#183028] dark:text-emerald-200/80">
                      Level {level.id} · Week {level.weekIndex + 1}
                    </span>
                    {isMastered ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Beheerst
                      </span>
                    ) : !status.unlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                        <Clock className="h-3 w-3" />
                        Vergrendeld
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Arabic Title & Dutch Title */}
                <div className="mt-4">
                  <p className="arabic-inline text-lg font-bold text-amber-700 dark:text-amber-400">
                    {level.arabicTitle}
                  </p>
                  <h3 className="mt-0.5 text-lg font-extrabold text-emerald-950 dark:text-ivory leading-snug">
                    {level.title}
                  </h3>
                  <p className="mt-1 text-xs text-stone-600 dark:text-emerald-100/70 line-clamp-2 leading-relaxed">
                    {level.description}
                  </p>
                </div>

                {/* Level metadata */}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-stone-500 dark:text-emerald-200/65">
                  <span className="rounded-lg bg-stone-100 px-2 py-1 dark:bg-[#162b24]">
                    {level.phrases.length} zinnen
                  </span>
                  {level.numbers && (
                    <span className="rounded-lg bg-amber-50 px-2 py-1 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                      + Getallen 1–20
                    </span>
                  )}
                  {level.dialogues && (
                    <span className="rounded-lg bg-amber-50 px-2 py-1 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                      + {level.dialogues.length} dialogen
                    </span>
                  )}
                  {bestScore !== null && (
                    <span className="rounded-lg bg-emerald-50 px-2 py-1 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Beste quiz: {bestScore}/20
                    </span>
                  )}
                </div>

                {/* Progress bar or lock schedule */}
                <div className="mt-auto pt-5">
                  {status.unlocked ? (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
                        <span className="text-stone-500 dark:text-emerald-200/70">
                          {learnedInLevel}/{level.phrases.length} geleerd
                        </span>
                        <span className="text-emerald-700 dark:text-amber-300">
                          {levelPercent}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-[#183028]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500"
                          style={{ width: `${levelPercent}%` }}
                        />
                      </div>

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenLevel(level)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-600 active:scale-95 transition-all cursor-pointer"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          <span>Leren</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartQuiz(level)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm font-bold text-amber-800 hover:bg-amber-500 hover:text-white hover:border-amber-500 active:scale-95 transition-all dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-500 dark:hover:text-white cursor-pointer"
                        >
                          <Award className="h-4 w-4" />
                          <span>Quiz</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 p-3 text-center dark:border-[#244136] dark:bg-[#11221c]">
                      <p className="text-xs font-bold text-stone-700 dark:text-emerald-100/80">
                        Ontgrendelt over{' '}
                        {status.daysRemaining > 0
                          ? `${status.daysRemaining} ${
                              status.daysRemaining === 1 ? 'dag' : 'dagen'
                            }`
                          : `${status.hoursRemaining} uur`}
                      </p>
                      <p className="mt-0.5 text-[11px] text-stone-500 dark:text-emerald-200/55">
                        Beschikbaar vanaf {formatDateShortNL(status.unlockDate)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
