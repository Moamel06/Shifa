import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  Ear,
  MessageCircle,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  ENCOURAGING_CORRECT,
  ENCOURAGING_WRONG,
  pickRandom,
  shuffleArray,
} from '../lib/gamification';
import {
  MAX_QUIZ_SCORE,
  PASSING_SCORE,
  POINTS_PER_QUESTION,
} from '../lib/storage';
import { speakArabic, stopSpeaking } from '../lib/tts';
import type {
  LevelData,
  LiveActivity,
  QuizAnswerRecord,
  QuizAttempt,
  QuizOption,
  QuizQuestion,
  QuizQuestionType,
} from '../types';
import { SpeakerButton } from './SpeakerButton';

interface QuizViewProps {
  level: LevelData;
  speechRate: number;
  showTransliteration: boolean;
  onComplete: (attempt: QuizAttempt, questionsUsed: QuizQuestion[]) => void;
  onExit: () => void;
  onBackToLevel: () => void;
  onActivityChange?: (activity: LiveActivity) => void;
}

const QUESTION_TYPE_LABELS: Record<
  QuizQuestionType,
  { label: string; icon: React.ReactNode; badgeClass: string }
> = {
  'ar-to-nl': {
    label: 'Arabisch → Nederlands',
    icon: <Sparkles className="h-3.5 w-3.5" />,
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  },
  'nl-to-ar': {
    label: 'Nederlands → Arabisch',
    icon: <Sparkles className="h-3.5 w-3.5" />,
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  },
  response: {
    label: 'Kies het juiste antwoord',
    icon: <MessageCircle className="h-3.5 w-3.5" />,
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  },
  listen: {
    label: 'Luister & Kies',
    icon: <Ear className="h-3.5 w-3.5" />,
    badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
  },
};

function getOptionDisplay(opt: QuizOption): string {
  if (opt.dutch) return opt.dutch;
  if (opt.arabic && opt.transliteration) return `${opt.arabic} (${opt.transliteration})`;
  return opt.arabic ?? '';
}

export const QuizView: React.FC<QuizViewProps> = ({
  level,
  speechRate,
  showTransliteration,
  onComplete,
  onExit,
  onBackToLevel,
  onActivityChange,
}) => {
  const startTimeRef = useRef<number>(0);
  const savedAttemptRef = useRef<boolean>(false);
  const [quizRunKey, setQuizRunKey] = useState(0);

  useEffect(() => {
    startTimeRef.current = Date.now();
  }, [quizRunKey]);

  const questions = useMemo(() => {
    return shuffleArray(level.quizQuestions)
      .slice(0, 10)
      .map((q) => ({
        ...q,
        options: shuffleArray(q.options),
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.quizQuestions, quizRunKey]);

  const [index, setIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [answers, setAnswers] = useState<QuizAnswerRecord[]>([]);
  const [finishedAttempt, setFinishedAttempt] = useState<QuizAttempt | null>(null);

  const currentQuestion = questions[index];
  const isAnswered = selectedOptionId !== null;
  const correctOption = currentQuestion?.options.find(
    (o) => o.id === currentQuestion.correctOptionId
  );

  // Report live quiz progress to Admin Dashboard via Supabase Realtime
  useEffect(() => {
    if (!onActivityChange) return;
    const liveScore = answers.filter((a) => a.isCorrect).length * POINTS_PER_QUESTION;
    if (finishedAttempt) {
      onActivityChange({
        view: 'quiz',
        levelId: level.id,
        levelTitle: level.title,
        mode: 'quiz',
        detail: `Level ${level.id}: Quiz voltooid (${finishedAttempt.score}/20)`,
        currentIndex: questions.length,
        totalCount: questions.length,
        currentScore: finishedAttempt.score,
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    onActivityChange({
      view: 'quiz',
      levelId: level.id,
      levelTitle: level.title,
      mode: 'quiz',
      detail: `Level ${level.id}: Quiz vraag ${index + 1}/${questions.length} (${liveScore}/20)`,
      currentIndex: index + 1,
      totalCount: questions.length,
      currentScore: liveScore,
      updatedAt: new Date().toISOString(),
    });
  }, [onActivityChange, level.id, level.title, index, questions.length, answers, finishedAttempt]);

  // Auto-play audio on "listen" questions
  useEffect(() => {
    if (finishedAttempt || !currentQuestion) return;
    if (currentQuestion.type === 'listen' && currentQuestion.audioArabic) {
      const timer = window.setTimeout(() => {
        speakArabic(currentQuestion.audioArabic!, {
          id: `quiz-prompt-${currentQuestion.id}`,
          rate: speechRate,
        });
      }, 280);
      return () => window.clearTimeout(timer);
    }
  }, [currentQuestion, finishedAttempt, speechRate]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const triggerConfetti = () => {
    const colors = ['#059669', '#10b981', '#f59e0b', '#fbbf24', '#fef3c7'];
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.6 },
      colors,
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 55,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 55,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors,
      });
    }, 280);
  };

  const handleSelectOption = (option: QuizOption) => {
    if (isAnswered || !currentQuestion || !correctOption) return;
    const isCorrect = option.id === currentQuestion.correctOptionId;
    setSelectedOptionId(option.id);
    setFeedbackText(
      isCorrect ? pickRandom(ENCOURAGING_CORRECT) : pickRandom(ENCOURAGING_WRONG)
    );

    const record: QuizAnswerRecord = {
      questionId: currentQuestion.id,
      type: currentQuestion.type,
      promptDutch: currentQuestion.promptDutch,
      promptArabic: currentQuestion.promptArabic,
      audioArabic: currentQuestion.audioArabic,
      selectedOptionId: option.id,
      selectedDisplay: getOptionDisplay(option),
      selectedArabic: option.arabic,
      correctOptionId: correctOption.id,
      correctDisplay: getOptionDisplay(correctOption),
      correctArabic: correctOption.arabic,
      correctTransliteration: correctOption.transliteration,
      isCorrect,
    };

    setAnswers((prev) => [...prev, record]);
  };

  const handleNext = () => {
    stopSpeaking();
    if (index < questions.length - 1) {
      setIndex((i) => i + 1);
      setSelectedOptionId(null);
      setFeedbackText('');
      return;
    }

    // Finish Quiz
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const score = correctCount * POINTS_PER_QUESTION;
    const passed = score >= PASSING_SCORE;
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );
    const xpEarned = score * 5 + (passed ? 50 : 0) + (score === MAX_QUIZ_SCORE ? 25 : 0);

    const attempt: QuizAttempt = {
      id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      levelId: level.id,
      levelTitle: level.title,
      score,
      correctCount,
      totalQuestions: questions.length,
      passed,
      xpEarned,
      completedAt: new Date().toISOString(),
      durationSeconds,
      answers,
    };

    setFinishedAttempt(attempt);
    if (!savedAttemptRef.current) {
      savedAttemptRef.current = true;
      onComplete(attempt, questions);
    }
    if (passed) {
      triggerConfetti();
    }
  };

  const handleRestartQuiz = () => {
    stopSpeaking();
    savedAttemptRef.current = false;
    setQuizRunKey((k) => k + 1);
    setIndex(0);
    setSelectedOptionId(null);
    setFeedbackText('');
    setAnswers([]);
    setFinishedAttempt(null);
  };

  // SUMMARY SCREEN
  if (finishedAttempt) {
    const wrongAnswers = finishedAttempt.answers.filter((a) => !a.isCorrect);
    const percent = Math.round((finishedAttempt.score / MAX_QUIZ_SCORE) * 100);

    return (
      <div className="mx-auto max-w-2xl space-y-6 animate-fade-up">
        <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-xl dark:border-[#213e34] dark:bg-[#10201a]">
          <div
            className={`relative p-8 text-center text-white overflow-hidden ${
              finishedAttempt.passed
                ? 'bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-950'
                : 'bg-gradient-to-br from-stone-700 via-stone-800 to-emerald-950'
            }`}
          >
            <div className="geo-pattern pointer-events-none absolute inset-0 opacity-35" />
            <div className="relative z-10">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 ring-2 ring-amber-300/60 backdrop-blur-xs">
                {finishedAttempt.passed ? (
                  <Award className="h-9 w-9 text-amber-300" />
                ) : (
                  <RotateCcw className="h-8 w-8 text-amber-200" />
                )}
              </div>

              <p className="mt-4 arabic-inline text-2xl font-bold text-amber-300">
                {finishedAttempt.passed ? 'مُمْتَازٌ!' : 'حَاوِلْ مَرَّةً أُخْرَى'}
              </p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold">
                {finishedAttempt.passed
                  ? 'Gefeliciteerd, geslaagd!'
                  : 'Bijna gehaald! Probeer opnieuw'}
              </h1>
              <p className="mt-1 text-sm text-emerald-100/85">
                {finishedAttempt.passed
                  ? `Je hebt Level ${level.id} (${level.title}) officieel beheerst!`
                  : `Je hebt minimaal ${PASSING_SCORE}/20 nodig om het level te behalen.`}
              </p>

              {/* Big Score */}
              <div className="mt-6 inline-flex items-baseline gap-1 rounded-3xl bg-black/25 px-8 py-4 ring-1 ring-white/15">
                <span className="text-5xl font-extrabold text-amber-300">
                  {finishedAttempt.score}
                </span>
                <span className="text-2xl font-bold text-white/75">/ 20</span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs font-bold">
                <span className="rounded-full bg-white/15 px-3 py-1">
                  {finishedAttempt.correctCount}/{finishedAttempt.totalQuestions} goed ({percent}%)
                </span>
                <span className="rounded-full bg-amber-400 px-3 py-1 text-emerald-950">
                  +{finishedAttempt.xpEarned} XP verdiend
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {wrongAnswers.length > 0 && (
              <div>
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-3">
                  Overzicht van je fouten ({wrongAnswers.length})
                </h2>
                <div className="space-y-2.5">
                  {wrongAnswers.map((ans) => (
                    <div
                      key={ans.questionId}
                      className="rounded-2xl border border-rose-200/80 bg-rose-50/60 p-3.5 text-sm dark:border-rose-900/50 dark:bg-rose-950/25"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-emerald-950 dark:text-ivory">
                            {ans.promptDutch}
                          </p>
                          {ans.promptArabic && (
                            <p className="arabic-inline text-xl font-bold text-emerald-900 dark:text-amber-100">
                              {ans.promptArabic}
                            </p>
                          )}
                        </div>
                        {(ans.audioArabic || ans.correctArabic) && (
                          <SpeakerButton
                            id={`sum-err-${ans.questionId}`}
                            text={ans.correctArabic ?? ans.audioArabic ?? ''}
                            rate={speechRate}
                            size="sm"
                            variant="emerald"
                          />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-rose-700 dark:text-rose-300">
                        Jouw antwoord: <span className="font-semibold line-through">{ans.selectedDisplay}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-300">
                        Juist antwoord: <span className="font-bold">{ans.correctDisplay}</span>
                      </p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-stone-500 dark:text-emerald-200/65">
                  Deze fouten zijn automatisch opgeslagen in <strong>Fouten Oefenen</strong> zodat je ze later kunt herhalen.
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleRestartQuiz}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-5 py-3 text-sm font-bold text-stone-700 hover:bg-stone-100 dark:border-[#213e34] dark:bg-[#162b24] dark:text-emerald-100 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Quiz opnieuw doen</span>
              </button>
              <button
                type="button"
                onClick={onBackToLevel}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-pointer"
              >
                <span>Terug naar les</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-600 cursor-pointer"
              >
                <span>Alle levels</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const typeMeta = QUESTION_TYPE_LABELS[currentQuestion.type];
  const currentScore = answers.filter((a) => a.isCorrect).length * POINTS_PER_QUESTION;
  const progressPercent = ((index + (isAnswered ? 1 : 0)) / questions.length) * 100;
  const isListenQuestion = currentQuestion.type === 'listen';

  return (
    <div className="mx-auto max-w-2xl space-y-5 animate-fade-up">
      {/* Top Progress Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onExit();
          }}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 hover:border-emerald-300 hover:text-emerald-800 dark:border-[#213e34] dark:bg-[#10201a] dark:text-emerald-100 cursor-pointer"
          aria-label="Quiz verlaten"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex-1">
          <div className="flex items-center justify-between text-xs font-bold mb-1.5">
            <span className="text-stone-600 dark:text-emerald-200/80">
              Vraag {index + 1} van {questions.length}
            </span>
            <span className="text-amber-700 dark:text-amber-400">
              Score: {currentScore} / 20 ptn
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200/80 p-0.5 dark:bg-[#183028]">
            <div
              className="progress-shimmer h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-amber-400 transition-all duration-500"
              style={{ width: `${Math.max(progressPercent, 4)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div
        key={currentQuestion.id}
        className="surface-card animate-card-in rounded-[28px] border border-stone-200/80 p-5 sm:p-8 shadow-xl shadow-emerald-950/6 dark:border-[#213e34]"
      >
        <div className="flex items-center justify-between gap-2 mb-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${typeMeta.badgeClass}`}
          >
            {typeMeta.icon}
            <span>{typeMeta.label}</span>
          </span>
          <span className="text-xs font-bold text-stone-400 dark:text-emerald-200/50">
            +2 punten
          </span>
        </div>

        <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950 dark:text-ivory">
          {currentQuestion.promptDutch}
        </h2>

        {/* Prompt Content */}
        {isListenQuestion ? (
          <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-purple-200/80 bg-purple-50/70 p-6 text-center dark:border-purple-900/60 dark:bg-purple-950/25">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <SpeakerButton
                id={`quiz-prompt-${currentQuestion.id}`}
                text={currentQuestion.audioArabic ?? ''}
                rate={speechRate}
                size="lg"
                variant="hero"
                label="Speel audio"
              />
              <SpeakerButton
                id={`quiz-prompt-slow-${currentQuestion.id}`}
                text={currentQuestion.audioArabic ?? ''}
                rate={0.68}
                size="md"
                variant="gold"
                label="Langzaam"
              />
            </div>
            {isAnswered && currentQuestion.promptArabic ? (
              <div className="mt-4">
                <p className="arabic-text text-3xl font-bold text-emerald-950 dark:text-amber-50">
                  {currentQuestion.promptArabic}
                </p>
                <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                  {currentQuestion.promptTransliteration}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-xs font-medium text-purple-800/80 dark:text-purple-200/80">
                Luister aandachtig en kies hieronder de juiste Nederlandse betekenis.
              </p>
            )}
          </div>
        ) : currentQuestion.promptArabic ? (
          <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-stone-200/80 bg-ivory p-4 sm:p-5 dark:border-[#213e34] dark:bg-[#142821]">
            <div className="min-w-0 flex-1 text-right sm:text-center">
              <p className="arabic-text text-3xl sm:text-4xl font-bold text-emerald-950 dark:text-amber-50">
                {currentQuestion.promptArabic}
              </p>
              {(showTransliteration || isAnswered) &&
                currentQuestion.promptTransliteration && (
                  <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                    {currentQuestion.promptTransliteration}
                  </p>
                )}
            </div>
            {currentQuestion.audioArabic && (
              <SpeakerButton
                id={`quiz-prompt-${currentQuestion.id}`}
                text={currentQuestion.audioArabic}
                rate={speechRate}
                size="lg"
                variant="emerald"
              />
            )}
          </div>
        ) : null}

        {/* Answer Options */}
        <div className="mt-6 grid gap-3">
          {currentQuestion.options.map((opt) => {
            const isSelected = selectedOptionId === opt.id;
            const isCorrect = opt.id === currentQuestion.correctOptionId;

            let optionClasses =
              'border-stone-200/90 bg-white hover:-translate-y-0.5 hover:shadow-md hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-[#234136] dark:bg-[#13261f] dark:hover:border-amber-400/60 dark:hover:bg-[#183128]';

            if (isAnswered) {
              if (isCorrect) {
                optionClasses =
                  'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/25 dark:border-emerald-500 dark:bg-emerald-950/60';
              } else if (isSelected && !isCorrect) {
                optionClasses =
                  'border-rose-500 bg-rose-50 ring-2 ring-rose-500/20 dark:border-rose-500 dark:bg-rose-950/50';
              } else {
                optionClasses =
                  'border-stone-200/60 bg-stone-50/70 opacity-60 dark:border-[#1c332b] dark:bg-[#0e1b16]';
              }
            }

            return (
              <div
                key={opt.id}
                role="button"
                tabIndex={isAnswered ? -1 : 0}
                onClick={() => handleSelectOption(opt)}
                onKeyDown={(e) => {
                  if (!isAnswered && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    handleSelectOption(opt);
                  }
                }}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 sm:px-5 sm:py-4 transition-all duration-150 ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                } ${optionClasses}`}
              >
                <div className="flex-1 min-w-0">
                  {opt.arabic ? (
                    <div className="text-left">
                      <p className="arabic-text text-2xl sm:text-[26px] font-bold text-emerald-950 dark:text-amber-50 text-right">
                        {opt.arabic}
                      </p>
                      {(showTransliteration || isAnswered) && opt.transliteration && (
                        <p className="text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-400">
                          {opt.transliteration}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-base font-bold text-emerald-950 dark:text-ivory">
                      {opt.dutch}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {opt.arabic && (
                    <SpeakerButton
                      id={`quiz-opt-${currentQuestion.id}-${opt.id}`}
                      text={opt.arabic}
                      rate={speechRate}
                      size="sm"
                      variant="subtle"
                    />
                  )}
                  {isAnswered && isCorrect && (
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {isAnswered && isSelected && !isCorrect && (
                    <XCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Feedback Banner */}
        {isAnswered && (
          <div
            className={`mt-5 rounded-2xl border p-4 animate-fade-up ${
              selectedOptionId === currentQuestion.correctOptionId
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100'
                : 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/45 dark:text-rose-100'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold">{feedbackText}</p>
                <p className="mt-1 text-xs sm:text-sm opacity-90 leading-relaxed">
                  {currentQuestion.explanationDutch}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-600 active:scale-[0.99] transition-all cursor-pointer"
            >
              <span>
                {index < questions.length - 1 ? 'Volgende vraag' : 'Bekijk eindscore'}
              </span>
              <ArrowRight className="h-4.5 w-4.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
