import React from 'react';
import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import { LEVELS } from '../data/levels';
import { formatDateTimeNL } from '../lib/format';
import { RANKS, computeBadges, getRankForXp } from '../lib/gamification';
import type { PersistedUserState } from '../types';

interface ProfileViewProps {
  state: PersistedUserState;
  onChangeSpeechRate: (rate: number) => void;
  onToggleQuizTransliteration: () => void;
}

function BadgeIcon({ icon, className }: { icon: string; className?: string }) {
  switch (icon) {
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'shield-check':
      return <ShieldCheck className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    default:
      return <Award className={className} />;
  }
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  state,
  onChangeSpeechRate,
  onToggleQuizTransliteration,
}) => {
  const rankInfo = getRankForXp(state.xp);
  const badges = computeBadges(state, LEVELS.length);
  const unlockedBadges = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="geo-pattern pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Jouw voortgang & badges
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold">
              {rankInfo.current.name}{' '}
              <span className="arabic-inline text-2xl text-amber-300">
                ({rankInfo.current.arabicName})
              </span>
            </h1>
            <p className="mt-1 text-sm text-emerald-100/80">
              {state.xp} XP · Beste reeks: {state.bestStreak}{' '}
              {state.bestStreak === 1 ? 'dag' : 'dagen'} · {state.quizHistory.length}{' '}
              {state.quizHistory.length === 1 ? 'quiz' : 'quizzen'} voltooid
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-white/10 px-5 py-3 text-center ring-1 ring-white/15">
              <div className="text-2xl font-extrabold text-amber-300">
                {unlockedBadges}/{badges.length}
              </div>
              <div className="text-[11px] text-emerald-100/80">Badges</div>
            </div>
          </div>
        </div>
      </div>

      {/* Ranks Ladder */}
      <section className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
        <h2 className="text-lg font-extrabold text-emerald-950 dark:text-ivory">
          Rangen & XP-niveaus
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-5">
          {RANKS.map((r) => {
            const reached = state.xp >= r.minXp;
            const isCurrent = rankInfo.current.id === r.id;
            return (
              <div
                key={r.id}
                className={`rounded-2xl border p-4 text-center transition-all ${
                  isCurrent
                    ? 'border-amber-400 bg-amber-50/70 shadow-sm dark:border-amber-500/70 dark:bg-amber-950/35'
                    : reached
                    ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-800/70 dark:bg-emerald-950/25'
                    : 'border-stone-200 bg-stone-50/60 opacity-65 dark:border-[#1e382f] dark:bg-[#0d1915]'
                }`}
              >
                <p className="arabic-inline text-lg font-bold text-amber-700 dark:text-amber-400">
                  {r.arabicName}
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-emerald-950 dark:text-ivory">
                  {r.name}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-stone-500 dark:text-emerald-200/65">
                  vanaf {r.minXp} XP
                </p>
                {isCurrent && (
                  <span className="mt-2 inline-block rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    Huidige rang
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Badges */}
      <section className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
        <h2 className="text-lg font-extrabold text-emerald-950 dark:text-ivory">
          Behaalde Badges
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`flex items-center gap-3.5 rounded-2xl border p-4 ${
                badge.unlocked
                  ? 'border-amber-300/90 bg-gradient-to-br from-amber-50/80 to-white dark:border-amber-700/70 dark:from-amber-950/30 dark:to-[#10201a]'
                  : 'border-stone-200 bg-stone-50/60 opacity-60 dark:border-[#1e382f] dark:bg-[#0d1915]'
              }`}
            >
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                  badge.unlocked
                    ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-sm'
                    : 'bg-stone-200 text-stone-500 dark:bg-[#183028] dark:text-stone-400'
                }`}
              >
                {badge.unlocked ? (
                  <BadgeIcon icon={badge.icon} className="h-6 w-6" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-emerald-950 dark:text-ivory">
                  {badge.title}
                </h3>
                <p className="text-xs text-stone-600 dark:text-emerald-200/70">
                  {badge.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Preferences & Quiz History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
          <h2 className="text-lg font-extrabold text-emerald-950 dark:text-ivory flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-emerald-600" />
            <span>Leervoorkeuren</span>
          </h2>
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-stone-50 p-4 dark:bg-[#152a22]">
              <div>
                <p className="text-sm font-bold text-emerald-950 dark:text-ivory">
                  Spraaksnelheid (audio)
                </p>
                <p className="text-xs text-stone-500 dark:text-emerald-200/70">
                  Kies langzaam om alle klinkers extra goed te horen.
                </p>
              </div>
              <div className="flex rounded-xl bg-white p-1 border border-stone-200 dark:bg-[#0e1d17] dark:border-[#213e34]">
                <button
                  type="button"
                  onClick={() => onChangeSpeechRate(0.72)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    state.speechRate <= 0.78
                      ? 'bg-emerald-700 text-white'
                      : 'text-stone-600 dark:text-emerald-200/75'
                  }`}
                >
                  Langzaam
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSpeechRate(0.92)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    state.speechRate > 0.78
                      ? 'bg-emerald-700 text-white'
                      : 'text-stone-600 dark:text-emerald-200/75'
                  }`}
                >
                  Normaal
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl bg-stone-50 p-4 dark:bg-[#152a22]">
              <div>
                <p className="text-sm font-bold text-emerald-950 dark:text-ivory">
                  Transliteratie in quizzen
                </p>
                <p className="text-xs text-stone-500 dark:text-emerald-200/70">
                  Toon fonetische spelling (bijv. <em>Kayfa haluka?</em>) als hulpmiddel.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleQuizTransliteration}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
                  state.showTransliterationInQuiz
                    ? 'bg-emerald-600'
                    : 'bg-stone-300 dark:bg-[#234136]'
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    state.showTransliterationInQuiz ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
          <h2 className="text-lg font-extrabold text-emerald-950 dark:text-ivory">
            Recente quizscores
          </h2>
          {state.quizHistory.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-stone-50 p-5 text-center text-sm text-stone-500 dark:bg-[#152a22] dark:text-emerald-200/65">
              Je hebt nog geen eindquiz gemaakt. Kies een level en start je eerste quiz!
            </p>
          ) : (
            <div className="mt-4 space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {[...state.quizHistory].reverse().slice(0, 8).map((attempt) => (
                <div
                  key={attempt.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-stone-50/60 px-4 py-3 dark:border-[#203b31] dark:bg-[#142821]"
                >
                  <div>
                    <p className="text-sm font-bold text-emerald-950 dark:text-ivory">
                      Level {attempt.levelId}: {attempt.levelTitle}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-emerald-200/65">
                      {formatDateTimeNL(attempt.completedAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                        attempt.passed
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      }`}
                    >
                      {attempt.passed && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {attempt.score}/20
                    </span>
                    <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      +{attempt.xpEarned} XP
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
