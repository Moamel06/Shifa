export type AuthRole = 'none' | 'user' | 'admin';

export interface UserProfile {
  userId: string;
  email: string | null;
  displayName: string;
  role: 'learner' | 'admin';
}

export interface LiveActivity {
  view: AppView;
  levelId?: number;
  levelTitle?: string;
  mode?: 'flashcards' | 'list' | 'numbers' | 'dialogues' | 'quiz' | 'mistakes';
  detail: string;
  currentIndex?: number;
  totalCount?: number;
  currentScore?: number;
  updatedAt: string;
}

export interface AdminLearnerSnapshot {
  userId: string;
  email: string | null;
  displayName: string;
  role: 'learner' | 'admin';
  liveActivity: LiveActivity | null;
  updatedAt: string;
  state: PersistedUserState;
}

export type AppView =
  | 'dashboard'
  | 'level'
  | 'quiz'
  | 'mistakes'
  | 'profile'
  | 'admin';

export type GenderTag = 'm' | 'v' | 'n';

export interface PhraseItem {
  id: string;
  arabic: string;
  transliteration: string;
  dutch: string;
  tip?: string;
  gender?: GenderTag;
  category?: string;
  exampleArabic?: string;
  exampleTranslit?: string;
  exampleDutch?: string;
}

export interface DialogueLine {
  speaker: 'A' | 'B';
  speakerName: string;
  arabic: string;
  transliteration: string;
  dutch: string;
}

export interface MiniDialogue {
  id: string;
  title: string;
  situation: string;
  lines: DialogueLine[];
}

export type QuizQuestionType = 'ar-to-nl' | 'nl-to-ar' | 'response' | 'listen';

export interface QuizOption {
  id: string;
  dutch?: string;
  arabic?: string;
  transliteration?: string;
}

export interface QuizQuestion {
  id: string;
  levelId: number;
  type: QuizQuestionType;
  promptDutch: string;
  promptArabic?: string;
  promptTransliteration?: string;
  audioArabic?: string;
  options: QuizOption[];
  correctOptionId: string;
  explanationDutch: string;
}

export interface LevelData {
  id: number;
  weekIndex: number; // 0 = immediately unlocked, 1 = week 2, etc.
  title: string;
  subtitle: string;
  arabicTitle: string;
  description: string;
  iconName: string;
  estimatedMinutes: number;
  phrases: PhraseItem[];
  numbers?: PhraseItem[];
  dialogues?: MiniDialogue[];
  quizQuestions: QuizQuestion[];
}

export interface QuizAnswerRecord {
  questionId: string;
  type: QuizQuestionType;
  promptDutch: string;
  promptArabic?: string;
  audioArabic?: string;
  selectedOptionId: string;
  selectedDisplay: string;
  selectedArabic?: string;
  correctOptionId: string;
  correctDisplay: string;
  correctArabic?: string;
  correctTransliteration?: string;
  isCorrect: boolean;
}

export interface QuizAttempt {
  id: string;
  levelId: number;
  levelTitle: string;
  score: number; // Out of 20
  correctCount: number; // Out of 10
  totalQuestions: number; // 10
  passed: boolean;
  xpEarned: number;
  completedAt: string; // ISO string
  durationSeconds: number;
  answers: QuizAnswerRecord[];
}

export interface MistakeRecord {
  id: string;
  questionId: string;
  levelId: number;
  levelTitle: string;
  type: QuizQuestionType;
  promptDutch: string;
  promptArabic?: string;
  promptTransliteration?: string;
  audioArabic?: string;
  selectedDisplay: string;
  selectedArabic?: string;
  correctDisplay: string;
  correctArabic?: string;
  correctTransliteration?: string;
  explanationDutch: string;
  options: QuizOption[];
  correctOptionId: string;
  createdAt: string; // ISO string
  reviewCount: number;
  resolved: boolean;
  resolvedAt?: string;
}

export interface RankInfo {
  id: string;
  name: string;
  arabicName: string;
  minXp: number;
  maxXp: number | null;
  colorClass: string;
}

export interface BadgeInfo {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
}

export interface PersistedUserState {
  version: number;
  learnerName: string;
  xp: number;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  lastActiveTimestamp: string | null; // ISO string
  programStartDate: string; // ISO string used for weekly level unlocks
  demoUnlockAll: boolean;
  manuallyUnlockedLevels: number[];
  masteredLevels: number[];
  learnedPhraseIds: string[];
  quizHistory: QuizAttempt[];
  mistakesLog: MistakeRecord[];
  darkMode: boolean;
  speechRate: number; // 0.72 slow | 0.92 normal
  showTransliterationInQuiz: boolean;
  totalReviewsCompleted: number;
}
