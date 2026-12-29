import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Eye,
  EyeOff,
  Hash,
  Layers,
  List,
  MessageSquare,
  RotateCw,
  Volume2,
} from 'lucide-react';
import { speakArabic, stopSpeaking } from '../lib/tts';
import type { LevelData, LiveActivity, MiniDialogue, PhraseItem } from '../types';
import { SpeakerButton } from './SpeakerButton';

interface LevelViewProps {
  level: LevelData;
  learnedPhraseIds: string[];
  speechRate: number;
  isMastered: boolean;
  onBack: () => void;
  onToggleLearned: (phraseId: string) => void;
  onStartQuiz: () => void;
  onActivityChange?: (activity: LiveActivity) => void;
}

type StudyTab = 'flashcards' | 'list' | 'numbers' | 'dialogues';

function GenderBadge({ gender }: { gender?: PhraseItem['gender'] }) {
  if (gender === 'm') {
    return (
      <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-950/80 dark:text-sky-300">
        Mannelijk
      </span>
    );
  }
  if (gender === 'v') {
    return (
      <span className="inline-flex items-center rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-bold text-pink-800 dark:bg-pink-950/80 dark:text-pink-300">
        Vrouwelijk
      </span>
    );
  }
  return null;
}

export const LevelView: React.FC<LevelViewProps> = ({
  level,
  learnedPhraseIds,
  speechRate,
  isMastered,
  onBack,
  onToggleLearned,
  onStartQuiz,
  onActivityChange,
}) => {
  const [tab, setTab] = useState<StudyTab>(
    level.dialogues && level.dialogues.length > 0 ? 'dialogues' : 'flashcards'
  );
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showTranslationsInDialogue, setShowTranslationsInDialogue] = useState(true);
  const [playingDialogueId, setPlayingDialogueId] = useState<string | null>(null);
  const [xpPopKey, setXpPopKey] = useState(0);

  const currentPhrase = level.phrases[cardIndex] ?? level.phrases[0];
  const isCurrentLearned = currentPhrase
    ? learnedPhraseIds.includes(currentPhrase.id)
    : false;
  const learnedCount = level.phrases.filter((p) =>
    learnedPhraseIds.includes(p.id)
  ).length;

  useEffect(() => {
    if (!onActivityChange) return;
    const modeLabels: Record<StudyTab, string> = {
      flashcards: `Flashcard ${cardIndex + 1}/${level.phrases.length}`,
      list: `Overzicht (${learnedCount}/${level.phrases.length} geleerd)`,
      numbers: 'Getallen 1–20 oefenen',
      dialogues: 'Mini-dialogen oefenen',
    };
    onActivityChange({
      view: 'level',
      levelId: level.id,
      levelTitle: level.title,
      mode: tab,
      detail: `Level ${level.id}: ${modeLabels[tab]}`,
      currentIndex: tab === 'flashcards' ? cardIndex + 1 : learnedCount,
      totalCount: level.phrases.length,
      updatedAt: new Date().toISOString(),
    });
  }, [onActivityChange, level.id, level.title, level.phrases.length, tab, cardIndex, learnedCount]);

  const goPrev = useCallback(() => {
    setFlipped(false);
    setCardIndex((prev) => (prev > 0 ? prev - 1 : level.phrases.length - 1));
  }, [level.phrases.length]);

  const goNext = useCallback(() => {
    setFlipped(false);
    setCardIndex((prev) => (prev < level.phrases.length - 1 ? prev + 1 : 0));
  }, [level.phrases.length]);

  useEffect(() => {
    if (tab !== 'flashcards') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ' || e.key === 'Enter') {
        if ((e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, goNext, goPrev]);

  const handleMarkLearned = () => {
    if (!currentPhrase) return;
    const wasLearned = learnedPhraseIds.includes(currentPhrase.id);
    onToggleLearned(currentPhrase.id);
    if (!wasLearned) {
      setXpPopKey((k) => k + 1);
    }
  };

  const playWholeDialogue = (dialogue: MiniDialogue) => {
    if (playingDialogueId === dialogue.id) {
      stopSpeaking();
      setPlayingDialogueId(null);
      return;
    }
    setPlayingDialogueId(dialogue.id);
    let idx = 0;
    const playNext = () => {
      if (idx >= dialogue.lines.length) {
        setPlayingDialogueId(null);
        return;
      }
      const line = dialogue.lines[idx];
      idx += 1;
      speakArabic(line.arabic, {
        id: `${dialogue.id}-line-${idx - 1}`,
        rate: speechRate,
        onEnd: () => {
          window.setTimeout(playNext, 450);
        },
      });
    };
    playNext();
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 rounded-3xl border border-stone-200/90 bg-white p-5 sm:p-6 shadow-sm dark:border-[#213e34] dark:bg-[#10201a]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onBack();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3.5 py-1.5 text-xs font-bold text-stone-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors dark:bg-[#183028] dark:text-emerald-100 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Alle levels</span>
          </button>

          <div className="flex items-center gap-2">
            {isMastered && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Level beheerst
              </span>
            )}
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              {learnedCount}/{level.phrases.length} geleerd
            </span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="arabic-inline text-xl font-bold text-amber-600 dark:text-amber-400">
              {level.arabicTitle}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-emerald-950 dark:text-ivory">
              Level {level.id}: {level.title}
            </h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-emerald-100/75 max-w-2xl">
              {level.description}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onStartQuiz();
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-amber-500/25 hover:from-amber-400 hover:to-amber-500 active:scale-95 transition-all cursor-pointer"
          >
            <Award className="h-5 w-5" />
            <span>Start Eindquiz (20 ptn)</span>
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100 dark:border-[#1d362d]">
          <button
            type="button"
            onClick={() => setTab('flashcards')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
              tab === 'flashcards'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-stone-100 text-stone-600 hover:text-emerald-800 dark:bg-[#172e26] dark:text-emerald-100/80'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Flashcards</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('list')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
              tab === 'list'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-stone-100 text-stone-600 hover:text-emerald-800 dark:bg-[#172e26] dark:text-emerald-100/80'
            }`}
          >
            <List className="h-4 w-4" />
            <span>Alle zinnen ({level.phrases.length})</span>
          </button>
          {level.numbers && (
            <button
              type="button"
              onClick={() => setTab('numbers')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
                tab === 'numbers'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-stone-100 text-stone-600 hover:text-emerald-800 dark:bg-[#172e26] dark:text-emerald-100/80'
              }`}
            >
              <Hash className="h-4 w-4" />
              <span>Getallen 1–20</span>
            </button>
          )}
          {level.dialogues && (
            <button
              type="button"
              onClick={() => setTab('dialogues')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
                tab === 'dialogues'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'bg-stone-100 text-stone-600 hover:text-emerald-800 dark:bg-[#172e26] dark:text-emerald-100/80'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span>Mini-dialogen ({level.dialogues.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* FLASHCARDS TAB */}
      {tab === 'flashcards' && currentPhrase && (
        <div className="mx-auto max-w-2xl space-y-5">
          {/* Progress bar */}
          <div className="space-y-1.5 px-1">
            <div className="flex items-center justify-between text-xs font-bold text-stone-500 dark:text-emerald-200/70">
              <span>
                Kaart {cardIndex + 1} van {level.phrases.length}
              </span>
              <span className="hidden sm:inline">
                Tip: tik op de kaart of druk op spatie om te draaien
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200/75 dark:bg-[#193028]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-amber-400 transition-all duration-400"
                style={{
                  width: `${Math.round(((cardIndex + 1) / level.phrases.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* 3D Flip Card */}
          <div key={currentPhrase.id} className="flip-card-container animate-card-in">
            <div
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              aria-label="Draai flashcard om"
              className={`flip-card-inner cursor-pointer ${flipped ? 'is-flipped' : ''}`}
            >
              {/* FRONT */}
              <div className="flip-card-face surface-card flex flex-col justify-between rounded-[28px] border border-stone-200/80 p-6 sm:p-8 shadow-xl shadow-emerald-950/8 dark:border-[#213e34]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {currentPhrase.category && (
                      <span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold text-stone-600 dark:bg-[#1b352c] dark:text-emerald-200/80">
                        {currentPhrase.category}
                      </span>
                    )}
                    <GenderBadge gender={currentPhrase.gender} />
                  </div>
                  {isCurrentLearned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Geleerd
                    </span>
                  )}
                </div>

                <div className="my-auto flex flex-col items-center text-center py-6">
                  <p className="arabic-text text-4xl sm:text-5xl font-bold text-emerald-950 dark:text-amber-50 select-text">
                    {currentPhrase.arabic}
                  </p>
                  <p className="mt-2 text-lg font-semibold text-amber-700 dark:text-amber-400">
                    {currentPhrase.transliteration}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                    <SpeakerButton
                      id={`fc-norm-${currentPhrase.id}`}
                      text={currentPhrase.arabic}
                      rate={speechRate}
                      size="md"
                      variant="hero"
                      label="Luister"
                    />
                    <SpeakerButton
                      id={`fc-slow-${currentPhrase.id}`}
                      text={currentPhrase.arabic}
                      rate={0.68}
                      size="md"
                      variant="gold"
                      label="Langzaam"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-stone-400 dark:text-emerald-200/50">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Tik om de Nederlandse vertaling te zien</span>
                </div>
              </div>

              {/* BACK */}
              <div className="flip-card-face flip-card-back flex flex-col justify-between rounded-3xl border border-emerald-300/80 bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 p-6 sm:p-8 text-white shadow-xl shadow-emerald-950/20">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-amber-200">
                    Betekenis & uitspraak
                  </span>
                  <SpeakerButton
                    id={`fc-back-${currentPhrase.id}`}
                    text={currentPhrase.arabic}
                    rate={speechRate}
                    size="sm"
                    variant="gold"
                  />
                </div>

                <div className="my-auto text-center py-4 space-y-3">
                  <p className="text-2xl sm:text-3xl font-extrabold text-white">
                    {currentPhrase.dutch}
                  </p>
                  <p className="arabic-text text-3xl font-bold text-amber-300">
                    {currentPhrase.arabic}
                  </p>
                  <p className="text-sm font-semibold text-emerald-100/85 italic">
                    {currentPhrase.transliteration}
                  </p>

                  {currentPhrase.tip && (
                    <div className="mx-auto mt-3 max-w-md rounded-2xl bg-white/10 px-4 py-2.5 text-xs sm:text-sm text-emerald-50 ring-1 ring-white/15">
                      <span className="font-bold text-amber-300">Spreektip: </span>
                      {currentPhrase.tip}
                    </div>
                  )}

                  {currentPhrase.exampleArabic && (
                    <div className="mx-auto mt-3 max-w-md rounded-2xl bg-black/20 p-3.5 text-center ring-1 ring-white/10">
                      <div className="flex items-center justify-center gap-2">
                        <span className="arabic-text text-xl font-bold text-amber-200">
                          {currentPhrase.exampleArabic}
                        </span>
                        <SpeakerButton
                          id={`fc-ex-${currentPhrase.id}`}
                          text={currentPhrase.exampleArabic}
                          rate={speechRate}
                          size="sm"
                          variant="subtle"
                        />
                      </div>
                      <p className="text-xs text-emerald-100/80">
                        {currentPhrase.exampleTranslit} — {currentPhrase.exampleDutch}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-200/70">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Tik om terug te draaien</span>
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="relative flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex h-12 w-12 sm:w-auto sm:px-5 items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white text-sm font-bold text-stone-700 shadow-xs hover:border-emerald-300 hover:text-emerald-800 active:scale-95 transition-all dark:border-[#213e34] dark:bg-[#10201a] dark:text-emerald-100 cursor-pointer"
            >
              <ArrowLeft className="h-4.5 w-4.5" />
              <span className="hidden sm:inline">Vorige</span>
            </button>

            <div className="relative">
              {xpPopKey > 0 && (
                <span
                  key={xpPopKey}
                  className="animate-float-up pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-400 px-3 py-0.5 text-xs font-extrabold text-emerald-950 shadow-md"
                >
                  +5 XP!
                </span>
              )}
              <button
                type="button"
                onClick={handleMarkLearned}
                className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-sm font-extrabold transition-all active:scale-95 cursor-pointer ${
                  isCurrentLearned
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-700'
                    : 'bg-emerald-700 text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-600'
                }`}
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>{isCurrentLearned ? 'Geleerd ✓' : 'Markeer als geleerd'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={goNext}
              className="inline-flex h-12 w-12 sm:w-auto sm:px-5 items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-white text-sm font-bold text-stone-700 shadow-xs hover:border-emerald-300 hover:text-emerald-800 active:scale-95 transition-all dark:border-[#213e34] dark:bg-[#10201a] dark:text-emerald-100 cursor-pointer"
            >
              <span className="hidden sm:inline">Volgende</span>
              <ArrowRight className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      )}

      {/* LIST TAB */}
      {tab === 'list' && (
        <div className="grid gap-3.5 md:grid-cols-2">
          {level.phrases.map((phrase) => {
            const learned = learnedPhraseIds.includes(phrase.id);
            return (
              <div
                key={phrase.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:p-5 transition-all ${
                  learned
                    ? 'border-emerald-300/80 bg-emerald-50/40 dark:border-emerald-800/80 dark:bg-emerald-950/25'
                    : 'border-stone-200/90 bg-white dark:border-[#213e34] dark:bg-[#10201a]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      {phrase.category && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 dark:text-emerald-200/55">
                          {phrase.category}
                        </span>
                      )}
                      <GenderBadge gender={phrase.gender} />
                    </div>
                    <p className="arabic-text text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-amber-50">
                      {phrase.arabic}
                    </p>
                    <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                      {phrase.transliteration}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-stone-800 dark:text-ivory">
                      {phrase.dutch}
                    </p>
                    {phrase.tip && (
                      <p className="mt-1.5 text-xs text-stone-500 dark:text-emerald-200/70">
                        💡 {phrase.tip}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <SpeakerButton
                      id={`list-${phrase.id}`}
                      text={phrase.arabic}
                      rate={speechRate}
                      size="md"
                      variant="emerald"
                    />
                    <button
                      type="button"
                      onClick={() => onToggleLearned(phrase.id)}
                      className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                        learned
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-100 text-stone-500 hover:bg-emerald-100 hover:text-emerald-700 dark:bg-[#193028] dark:text-emerald-200/70'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{learned ? 'Geleerd' : 'Ken ik'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* NUMBERS 1-20 TAB (Level 4) */}
      {tab === 'numbers' && level.numbers && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {level.numbers.map((num) => (
            <div
              key={num.id}
              className="flex flex-col items-center justify-between gap-2 rounded-2xl border border-stone-200/90 bg-white p-4 text-center shadow-xs hover:border-emerald-300 transition-all dark:border-[#213e34] dark:bg-[#10201a]"
            >
              <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-amber-100 px-2 text-sm font-extrabold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                {num.dutch}
              </span>
              <p className="arabic-text text-2xl font-bold text-emerald-950 dark:text-amber-50">
                {num.arabic}
              </p>
              <p className="text-xs font-semibold text-stone-500 dark:text-emerald-200/75">
                {num.transliteration}
              </p>
              <SpeakerButton
                id={`num-${num.id}`}
                text={num.arabic}
                rate={speechRate}
                size="sm"
                variant="emerald"
              />
            </div>
          ))}
        </div>
      )}

      {/* MINI-DIALOGUES TAB (Level 6) */}
      {tab === 'dialogues' && level.dialogues && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-stone-600 dark:text-emerald-100/80 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-emerald-600" />
              Luister naar elke zin of speel een heel gesprek af.
            </p>
            <button
              type="button"
              onClick={() => setShowTranslationsInDialogue((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-bold text-stone-700 hover:border-emerald-300 dark:border-[#213e34] dark:bg-[#10201a] dark:text-emerald-100 cursor-pointer"
            >
              {showTranslationsInDialogue ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Verberg vertaling</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Toon vertaling</span>
                </>
              )}
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {level.dialogues.map((dialogue) => {
              const isPlayingWhole = playingDialogueId === dialogue.id;
              return (
                <div
                  key={dialogue.id}
                  className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-sm dark:border-[#213e34] dark:bg-[#10201a]"
                >
                  <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-emerald-900 to-emerald-800 p-4 sm:p-5 text-white">
                    <div>
                      <h3 className="text-base font-extrabold">{dialogue.title}</h3>
                      <p className="mt-0.5 text-xs text-emerald-100/80">
                        {dialogue.situation}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => playWholeDialogue(dialogue)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        isPlayingWhole
                          ? 'bg-amber-400 text-emerald-950'
                          : 'bg-white/15 text-white hover:bg-amber-400 hover:text-emerald-950'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>{isPlayingWhole ? 'Stop' : 'Speel af'}</span>
                    </button>
                  </div>

                  <div className="space-y-3 p-4 sm:p-5">
                    {dialogue.lines.map((line, i) => {
                      const isUser = line.speaker === 'B';
                      return (
                        <div
                          key={i}
                          className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[90%] rounded-2xl p-3.5 ${
                              isUser
                                ? 'bg-emerald-50 border border-emerald-200/80 dark:bg-emerald-950/50 dark:border-emerald-800/70'
                                : 'bg-stone-100/90 border border-stone-200/60 dark:bg-[#172e26] dark:border-[#244439]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 mb-1">
                              <span
                                className={`text-[11px] font-bold ${
                                  isUser
                                    ? 'text-emerald-700 dark:text-amber-300'
                                    : 'text-stone-500 dark:text-emerald-200/70'
                                }`}
                              >
                                {line.speakerName}
                              </span>
                              <SpeakerButton
                                id={`${dialogue.id}-line-${i}`}
                                text={line.arabic}
                                rate={speechRate}
                                size="sm"
                                variant={isUser ? 'gold' : 'emerald'}
                              />
                            </div>
                            <p className="arabic-text text-xl sm:text-2xl font-bold text-emerald-950 dark:text-amber-50 text-right">
                              {line.arabic}
                            </p>
                            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                              {line.transliteration}
                            </p>
                            {showTranslationsInDialogue && (
                              <p className="mt-1 text-xs font-medium text-stone-700 dark:text-emerald-100/85">
                                {line.dutch}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Quiz CTA */}
      <div className="rounded-3xl border border-amber-200/90 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 dark:border-amber-900/50 dark:from-amber-950/30 dark:via-[#10201a] dark:to-emerald-950/30">
        <div>
          <h3 className="text-lg font-extrabold text-emerald-950 dark:text-ivory">
            Klaar voor de test van Level {level.id}?
          </h3>
          <p className="text-sm text-stone-600 dark:text-emerald-100/75">
            10 gemengde vragen × 2 punten = 20 punten. Vanaf 14/20 is dit level beheerst!
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onStartQuiz();
          }}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3.5 text-sm font-extrabold text-white shadow-md hover:bg-emerald-600 active:scale-95 transition-all cursor-pointer"
        >
          <Award className="h-5 w-5 text-amber-300" />
          <span>Start de Eindquiz</span>
        </button>
      </div>
    </div>
  );
};
