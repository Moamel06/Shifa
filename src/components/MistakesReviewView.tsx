import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { shuffleArray } from '../lib/gamification';
import type { MistakeRecord, QuizOption } from '../types';
import { SpeakerButton } from './SpeakerButton';

interface MistakesReviewViewProps {
  mistakes: MistakeRecord[];
  speechRate: number;
  onResolveMistake: (mistakeId: string) => void;
  onIncrementAttempt: (mistakeId: string) => void;
  onBackToDashboard: () => void;
}

export const MistakesReviewView: React.FC<MistakesReviewViewProps> = ({
  mistakes,
  speechRate,
  onResolveMistake,
  onIncrementAttempt,
  onBackToDashboard,
}) => {
  const unresolved = useMemo(
    () => mistakes.filter((m) => !m.resolved),
    [mistakes]
  );
  const resolvedCount = mistakes.length - unresolved.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sessionSolved, setSessionSolved] = useState(0);

  const safeIndex = unresolved.length > 0 ? currentIndex % unresolved.length : 0;
  const activeMistake = unresolved[safeIndex];

  const shuffledOptions = useMemo(() => {
    if (!activeMistake) return [];
    return shuffleArray(activeMistake.options);
  }, [activeMistake]);

  const handleSelect = (opt: QuizOption) => {
    if (selectedId || !activeMistake) return;
    setSelectedId(opt.id);
    if (opt.id === activeMistake.correctOptionId) {
      setSessionSolved((s) => s + 1);
    } else {
      onIncrementAttempt(activeMistake.id);
    }
  };

  const handleContinue = () => {
    if (!activeMistake) return;
    const wasCorrect = selectedId === activeMistake.correctOptionId;
    setSelectedId(null);
    if (wasCorrect) {
      onResolveMistake(activeMistake.id);
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  if (unresolved.length === 0) {
    return (
      <div className="mx-auto max-w-xl animate-fade-up">
        <div className="rounded-3xl border border-emerald-200/90 bg-white p-8 sm:p-10 text-center shadow-lg dark:border-emerald-800/70 dark:bg-[#10201a]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <Sparkles className="h-8 w-8" />
          </div>
          <p className="mt-4 arabic-inline text-2xl font-bold text-amber-600 dark:text-amber-400">
            أَحْسَنْتَ!
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-emerald-950 dark:text-ivory">
            Geen openstaande fouten!
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-emerald-100/75">
            {resolvedCount > 0
              ? `Geweldig werk! Je hebt al ${resolvedCount} eerdere fouten opgelost.`
              : 'Zodra je een vraag in een eindquiz mist, verschijnt die hier zodat je hem gericht kunt oefenen.'}
          </p>
          {sessionSolved > 0 && (
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-4 py-1.5 text-xs font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              <span>+{sessionSolved * 10} XP verdiend in deze sessie!</span>
            </div>
          )}
          <div className="mt-6">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-600 cursor-pointer"
            >
              <span>Terug naar lessen</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isAnswered = selectedId !== null;
  const isCorrect = selectedId === activeMistake.correctOptionId;

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/90 bg-white px-5 py-4 shadow-xs dark:border-[#213e34] dark:bg-[#10201a]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/80 dark:text-rose-300">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-emerald-950 dark:text-ivory">
              Fouten Oefenen
            </h1>
            <p className="text-xs text-stone-500 dark:text-emerald-200/70">
              Nog {unresolved.length}{' '}
              {unresolved.length === 1 ? 'vraag' : 'vragen'} open · +10 XP per verbetering
            </p>
          </div>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          Level {activeMistake.levelId}
        </span>
      </div>

      <div className="rounded-3xl border border-stone-200/90 bg-white p-5 sm:p-8 shadow-lg dark:border-[#213e34] dark:bg-[#10201a]">
        <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950 dark:text-ivory">
          {activeMistake.promptDutch}
        </h2>

        {(activeMistake.promptArabic || activeMistake.audioArabic) && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-ivory p-4 dark:border-[#213e34] dark:bg-[#142821]">
            <div className="flex-1 min-w-0">
              {activeMistake.promptArabic && (
                <p className="arabic-text text-3xl font-bold text-emerald-950 dark:text-amber-50 text-right">
                  {activeMistake.promptArabic}
                </p>
              )}
              {activeMistake.promptTransliteration && (
                <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                  {activeMistake.promptTransliteration}
                </p>
              )}
            </div>
            {(activeMistake.audioArabic || activeMistake.promptArabic) && (
              <SpeakerButton
                id={`review-prompt-${activeMistake.id}`}
                text={activeMistake.audioArabic ?? activeMistake.promptArabic ?? ''}
                rate={speechRate}
                size="lg"
                variant="emerald"
              />
            )}
          </div>
        )}

        <div className="mt-5 grid gap-3">
          {shuffledOptions.map((opt) => {
            const isOptSelected = selectedId === opt.id;
            const isOptCorrect = opt.id === activeMistake.correctOptionId;

            let cls =
              'border-stone-200/90 bg-white hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-[#234136] dark:bg-[#13261f]';

            if (isAnswered) {
              if (isOptCorrect) {
                cls =
                  'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/25 dark:bg-emerald-950/60';
              } else if (isOptSelected && !isOptCorrect) {
                cls =
                  'border-rose-500 bg-rose-50 ring-2 ring-rose-500/20 dark:bg-rose-950/50';
              } else {
                cls = 'opacity-55 border-stone-200/60 dark:border-[#1c332b]';
              }
            }

            return (
              <div
                key={opt.id}
                role="button"
                tabIndex={isAnswered ? -1 : 0}
                onClick={() => handleSelect(opt)}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 transition-all ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer'
                } ${cls}`}
              >
                <div className="flex-1 min-w-0">
                  {opt.arabic ? (
                    <>
                      <p className="arabic-text text-2xl font-bold text-emerald-950 dark:text-amber-50 text-right">
                        {opt.arabic}
                      </p>
                      {opt.transliteration && (
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          {opt.transliteration}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-base font-bold text-emerald-950 dark:text-ivory">
                      {opt.dutch}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {opt.arabic && (
                    <SpeakerButton
                      id={`review-opt-${activeMistake.id}-${opt.id}`}
                      text={opt.arabic}
                      rate={speechRate}
                      size="sm"
                      variant="subtle"
                    />
                  )}
                  {isAnswered && isOptCorrect && (
                    <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                  )}
                  {isAnswered && isOptSelected && !isOptCorrect && (
                    <XCircle className="h-6 w-6 text-rose-600" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {isAnswered && (
          <div
            className={`mt-5 rounded-2xl border p-4 animate-fade-up ${
              isCorrect
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100'
                : 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/45 dark:text-rose-100'
            }`}
          >
            <p className="text-sm font-extrabold">
              {isCorrect
                ? 'Top! Deze fout is nu opgelost (+10 XP)!'
                : 'Nog even oefenen! Bekijk het juiste antwoord:'}
            </p>
            <p className="mt-1 text-xs sm:text-sm opacity-90">
              {activeMistake.explanationDutch}
            </p>
            <button
              type="button"
              onClick={handleContinue}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-600 cursor-pointer"
            >
              <span>{isCorrect ? 'Markeer als opgelost & verder' : 'Volgende fout'}</span>
              <ArrowRight className="h-4.5 w-4.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
