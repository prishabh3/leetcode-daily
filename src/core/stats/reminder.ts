import { SyncIndex } from '../types/sync-index';
import { getReviewUrgency } from '../revision/scheduler';
import { computeActivityStats } from './streak';

export interface ReminderContent {
  title: string;
  message: string;
}

/** Epoch ms of the next occurrence of `hour:00` local time (today if still ahead, else tomorrow). */
export function nextReminderTime(hour: number, now: Date = new Date()): number {
  const h = Math.min(23, Math.max(0, Math.floor(hour)));
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, 0, 0, 0);
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
  return target.getTime();
}

export function countDueReviews(syncIndex: SyncIndex, now: Date = new Date()): number {
  let due = 0;
  for (const p of Object.values(syncIndex.problems || {})) {
    const u = getReviewUrgency(p.nextReviewDate, now);
    if (u.isOverdue || u.isDueToday) due++;
  }
  return due;
}

/**
 * Builds the daily reminder. Returns null when there's nothing to nag about
 * (goal met and no reviews due).
 */
export function buildReminder(syncIndex: SyncIndex, dailyGoal: number, now: Date = new Date()): ReminderContent | null {
  const stats = computeActivityStats(syncIndex, dailyGoal, now);
  const due = countDueReviews(syncIndex, now);
  const remaining = Math.max(0, stats.dailyGoal - stats.todayCount);

  if (remaining === 0 && due === 0) return null;

  const parts: string[] = [];
  if (remaining > 0) {
    parts.push(
      stats.currentStreak > 0
        ? `Solve ${remaining} more problem${remaining === 1 ? '' : 's'} today to keep your ${stats.currentStreak}-day streak 🔥`
        : `Solve ${remaining} problem${remaining === 1 ? '' : 's'} today to start a streak.`
    );
  }
  if (due > 0) {
    parts.push(`${due} problem${due === 1 ? '' : 's'} due for revision.`);
  }

  return {
    title: remaining > 0 ? 'LC-Sync: daily goal not met yet' : 'LC-Sync: revisions due',
    message: parts.join(' '),
  };
}
