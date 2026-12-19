import type { BadgeInfo, PersistedUserState, RankInfo } from '../types';

export const RANKS: RankInfo[] = [
  {
    id: 'beginner',
    name: 'Beginner',
    arabicName: 'مُبْتَدِئ',
    minXp: 0,
    maxXp: 149,
    colorClass: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'ontdekker',
    name: 'Ontdekker',
    arabicName: 'مُسْتَكْشِف',
    minXp: 150,
    maxXp: 399,
    colorClass: 'from-teal-500 to-emerald-700',
  },
  {
    id: 'prater',
    name: 'Prater',
    arabicName: 'مُتَحَدِّث',
    minXp: 400,
    maxXp: 749,
    colorClass: 'from-amber-500 to-orange-500',
  },
  {
    id: 'avonturier',
    name: 'Avonturier',
    arabicName: 'مُغَامِر',
    minXp: 750,
    maxXp: 1199,
    colorClass: 'from-emerald-600 to-amber-500',
  },
  {
    id: 'meester',
    name: 'Meester',
    arabicName: 'أُسْتَاذ',
    minXp: 1200,
    maxXp: null,
    colorClass: 'from-amber-400 to-yellow-600',
  },
];

export function getRankForXp(xp: number): {
  current: RankInfo;
  next: RankInfo | null;
  progressPercent: number;
  xpToNext: number;
} {
  let currentIndex = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      currentIndex = i;
    }
  }
  const current = RANKS[currentIndex];
  const next = RANKS[currentIndex + 1] ?? null;

  if (!next) {
    return { current, next: null, progressPercent: 100, xpToNext: 0 };
  }

  const range = next.minXp - current.minXp;
  const earned = xp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((earned / range) * 100)));
  const xpToNext = Math.max(0, next.minXp - xp);

  return { current, next, progressPercent, xpToNext };
}

export function computeBadges(state: PersistedUserState, totalLevels: number): BadgeInfo[] {
  const hasPerfect = state.quizHistory.some((a) => a.score === 20);
  const resolvedMistakes = state.mistakesLog.filter((m) => m.resolved).length;

  return [
    {
      id: 'first-phrase',
      title: 'Eerste Stap',
      description: 'Leer je eerste 5 Arabische zinnen',
      icon: 'sparkles',
      unlocked: state.learnedPhraseIds.length >= 5,
    },
    {
      id: 'first-pass',
      title: 'Geslaagd!',
      description: 'Haal minimaal 14/20 in een eindquiz',
      icon: 'award',
      unlocked: state.masteredLevels.length >= 1,
    },
    {
      id: 'perfect-score',
      title: 'Volle Score',
      description: 'Behaal een perfecte 20/20 score',
      icon: 'crown',
      unlocked: hasPerfect,
    },
    {
      id: 'streak-3',
      title: '3-Dagen Reeks',
      description: 'Oefen 3 dagen achter elkaar',
      icon: 'flame',
      unlocked: state.bestStreak >= 3,
    },
    {
      id: 'mistake-slayer',
      title: 'Foutenoverwinnaar',
      description: 'Los 3 eerdere fouten op in Fouten Oefenen',
      icon: 'shield-check',
      unlocked: resolvedMistakes >= 3,
    },
    {
      id: 'fusha-master',
      title: 'Fusha Pionier',
      description: `Beheers alle ${totalLevels} basislevels`,
      icon: 'trophy',
      unlocked: state.masteredLevels.length >= totalLevels,
    },
  ];
}

export const ENCOURAGING_CORRECT = [
  'Geweldig gedaan!',
  'Uitstekend!',
  'Heel goed gehoord!',
  'Precies goed! Ga zo door!',
  'Masha’Allah, wat goed!',
  'Top! Je spreekt al beter Arabisch!',
];

export const ENCOURAGING_WRONG = [
  'Bijna! Kijk even goed naar het juiste antwoord.',
  'Geen zorgen, van fouten leer je het snelst!',
  'Oefening baart kunst. Onthoud deze!',
  'Goed geprobeerd! Luister nog eens naar de uitspraak.',
];

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
