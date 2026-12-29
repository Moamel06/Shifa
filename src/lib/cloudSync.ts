import { createInitialState, STATE_VERSION } from './storage';
import { supabase } from './supabase';
import type {
  AdminLearnerSnapshot,
  LiveActivity,
  PersistedUserState,
  UserProfile,
} from '../types';

interface ProfileRow {
  user_id: string;
  email: string | null;
  display_name: string;
  role: 'learner' | 'admin';
}

interface ProgressRow {
  user_id: string;
  xp: number;
  streak: number;
  best_streak: number;
  current_level: number;
  mastered_levels: number[] | null;
  learned_phrase_ids: string[] | null;
  demo_unlock_all: boolean;
  manually_unlocked_levels: number[] | null;
  program_start_date: string;
  last_active_date: string | null;
  last_active_at: string | null;
  live_activity: LiveActivity | null;
  state: Partial<PersistedUserState> | null;
  updated_at: string;
}

export function hydrateStateFromRow(row: ProgressRow): PersistedUserState {
  const base = createInitialState();
  const saved = row.state ?? {};

  return {
    ...base,
    ...saved,
    version: STATE_VERSION,
    xp: typeof row.xp === 'number' ? row.xp : saved.xp ?? 0,
    streak: typeof row.streak === 'number' ? row.streak : saved.streak ?? 0,
    bestStreak:
      typeof row.best_streak === 'number' ? row.best_streak : saved.bestStreak ?? 0,
    programStartDate:
      row.program_start_date || saved.programStartDate || base.programStartDate,
    demoUnlockAll:
      typeof row.demo_unlock_all === 'boolean'
        ? row.demo_unlock_all
        : saved.demoUnlockAll ?? true,
    manuallyUnlockedLevels: Array.isArray(row.manually_unlocked_levels)
      ? row.manually_unlocked_levels
      : Array.isArray(saved.manuallyUnlockedLevels)
      ? saved.manuallyUnlockedLevels
      : [],
    masteredLevels: Array.isArray(row.mastered_levels)
      ? row.mastered_levels
      : Array.isArray(saved.masteredLevels)
      ? saved.masteredLevels
      : [],
    learnedPhraseIds: Array.isArray(row.learned_phrase_ids)
      ? row.learned_phrase_ids
      : Array.isArray(saved.learnedPhraseIds)
      ? saved.learnedPhraseIds
      : [],
    lastActiveDate: row.last_active_date ?? saved.lastActiveDate ?? null,
    lastActiveTimestamp: row.last_active_at ?? saved.lastActiveTimestamp ?? null,
    quizHistory: Array.isArray(saved.quizHistory) ? saved.quizHistory : [],
    mistakesLog: Array.isArray(saved.mistakesLog) ? saved.mistakesLog : [],
  };
}

export function buildProgressPayload(
  userId: string,
  state: PersistedUserState,
  liveActivity?: LiveActivity | null,
  totalLevels = 6
) {
  const currentLevel = Math.min(totalLevels, state.masteredLevels.length + 1);
  return {
    user_id: userId,
    xp: state.xp,
    streak: state.streak,
    best_streak: state.bestStreak,
    current_level: currentLevel,
    mastered_levels: state.masteredLevels,
    learned_phrase_ids: state.learnedPhraseIds,
    demo_unlock_all: state.demoUnlockAll,
    manually_unlocked_levels: state.manuallyUnlockedLevels,
    program_start_date: state.programStartDate,
    last_active_date: state.lastActiveDate,
    last_active_at: state.lastActiveTimestamp,
    ...(liveActivity !== undefined ? { live_activity: liveActivity } : {}),
    state,
  };
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('user_id, email, display_name, role')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  const row = data as ProfileRow;
  return {
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
  };
}

export async function fetchOwnProgress(
  userId: string
): Promise<{ state: PersistedUserState; liveActivity: LiveActivity | null } | null> {
  const { data, error } = await supabase
    .from('learner_progress')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  const row = data as ProgressRow;
  return {
    state: hydrateStateFromRow(row),
    liveActivity: row.live_activity ?? null,
  };
}

export async function upsertLearnerProgress(
  userId: string,
  state: PersistedUserState,
  liveActivity?: LiveActivity | null
): Promise<{ ok: boolean; error?: string }> {
  const payload = buildProgressPayload(userId, state, liveActivity);
  const { error } = await supabase
    .from('learner_progress')
    .upsert(payload, { onConflict: 'user_id' });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function updateLiveActivityOnly(
  userId: string,
  liveActivity: LiveActivity
): Promise<void> {
  await supabase
    .from('learner_progress')
    .update({
      live_activity: liveActivity,
      last_active_at: liveActivity.updatedAt,
    })
    .eq('user_id', userId);
}

export async function fetchAllLearnersForAdmin(): Promise<AdminLearnerSnapshot[]> {
  const [profilesRes, progressRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('user_id, email, display_name, role')
      .order('created_at', { ascending: true }),
    supabase.from('learner_progress').select('*'),
  ]);

  if (profilesRes.error || progressRes.error) {
    return [];
  }

  const profiles = (profilesRes.data ?? []) as ProfileRow[];
  const progressMap = new Map<string, ProgressRow>();
  for (const row of (progressRes.data ?? []) as ProgressRow[]) {
    progressMap.set(row.user_id, row);
  }

  return profiles
    .map((profile): AdminLearnerSnapshot => {
      const row = progressMap.get(profile.user_id);
      return {
        userId: profile.user_id,
        email: profile.email,
        displayName: profile.display_name,
        role: profile.role,
        liveActivity: row?.live_activity ?? null,
        updatedAt: row?.updated_at ?? new Date().toISOString(),
        state: row
          ? hydrateStateFromRow(row)
          : { ...createInitialState(), learnerName: profile.display_name },
      };
    })
    .sort((a, b) => {
      // Learners first, then most recently active
      if (a.role !== b.role) return a.role === 'learner' ? -1 : 1;
      const tA = a.state.lastActiveTimestamp ? new Date(a.state.lastActiveTimestamp).getTime() : 0;
      const tB = b.state.lastActiveTimestamp ? new Date(b.state.lastActiveTimestamp).getTime() : 0;
      return tB - tA;
    });
}
