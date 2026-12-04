import { SyncIndex, SyncIndexEntry } from '../types/sync-index';
import { toLocalDateKey } from '../utils/date';

export interface ActivityStats {
  /** Distinct problems solved per local day (YYYY-MM-DD) */
  problemsByDay: Map<string, Set<string>>;
  todayCount: number;
  /** Consecutive days (ending today, or yesterday if today has nothing yet) meeting the goal */
  currentStreak: number;
  longestStreak: number;
  /** True when today already meets the goal */
  goalMetToday: boolean;
  dailyGoal: number;
}

/** The moment a submission was solved: real accept time when known, else sync time. */
export function solvedTimestamp(entry: Pick<SyncIndexEntry, 'solvedAt' | 'syncedAt'>): string {
  return entry.solvedAt || entry.syncedAt;
}

function previousDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return toLocalDateKey(new Date(y, m - 1, d - 1, 12));
}

/**
 * Computes daily activity, streaks and goal progress from the sync index.
 * A day "counts" toward the streak when at least `dailyGoal` distinct problems were solved.
 */
export function computeActivityStats(
  syncIndex: SyncIndex,
  dailyGoal: number = 1,
  now: Date = new Date()
): ActivityStats {
  const goal = Math.max(1, Math.floor(dailyGoal || 1));
  const problemsByDay = new Map<string, Set<string>>();

  for (const entry of Object.values(syncIndex.submissions || {})) {
    const ts = solvedTimestamp(entry);
    if (!ts) continue;
    const key = toLocalDateKey(ts);
    if (!problemsByDay.has(key)) problemsByDay.set(key, new Set());
    problemsByDay.get(key)!.add(entry.problemId || entry.slug);
  }

  const meets = (key: string) => (problemsByDay.get(key)?.size || 0) >= goal;

  const today = toLocalDateKey(now);
  const todayCount = problemsByDay.get(today)?.size || 0;
  const goalMetToday = todayCount >= goal;

  // Current streak: today counts if met; otherwise the streak is still "alive" from yesterday
  let currentStreak = 0;
  let cursor = goalMetToday ? today : previousDay(today);
  while (meets(cursor)) {
    currentStreak++;
    cursor = previousDay(cursor);
  }

  // Longest streak over all recorded days
  let longestStreak = 0;
  const qualifying = Array.from(problemsByDay.keys()).filter(meets).sort();
  let run = 0;
  let prev = '';
  for (const key of qualifying) {
    run = prev && previousDay(key) === prev ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    prev = key;
  }

  return { problemsByDay, todayCount, currentStreak, longestStreak, goalMetToday, dailyGoal: goal };
}
