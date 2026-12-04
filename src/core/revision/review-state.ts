import { ProblemMetadata, ReviewRecord } from '../types/problem';
import { ProblemSummaryEntry } from '../types/sync-index';
import { calculateNextReview, getReviewUrgency } from './scheduler';
import { toLocalDateKey } from '../utils/date';

/**
 * Spaced-repetition state transitions.
 *
 * A first solve sets the initial schedule but is NOT counted as a review.
 * Re-solving a problem only counts as a review when it is due (or overdue);
 * re-submitting early (e.g. another language) leaves the schedule untouched.
 */

export type AttemptKind = 'solve' | 'review' | 'none';

function lastInterval(meta: ProblemMetadata): number {
  return meta.reviewHistory[meta.reviewHistory.length - 1]?.intervalDays || 0;
}

/** Decides how a new accepted submission affects the schedule. */
export function classifyAttempt(meta: ProblemMetadata, now: Date = new Date()): AttemptKind {
  const neverSolved = Object.keys(meta.solutions || {}).length === 0 && meta.reviewHistory.length === 0;
  if (neverSolved) return 'solve';
  const today = toLocalDateKey(now);
  // Already recorded something today: a later rating replaces it via reRateToday instead
  if (meta.reviewHistory.some((r) => r.date === today)) return 'none';
  if (!meta.nextReviewDate) return 'review';
  const urgency = getReviewUrgency(meta.nextReviewDate, now);
  return urgency.isOverdue || urgency.isDueToday ? 'review' : 'none';
}

/** Applies a solve or review with the given 1–5 rating. Returns a new object. */
export function applyAttempt(
  meta: ProblemMetadata,
  rating: number,
  kind: 'solve' | 'review',
  now: Date = new Date()
): ProblemMetadata {
  // The initial solve is in reviewHistory but not reviewsCount; it still makes the next
  // review a "subsequent" one that scales the previous interval.
  const reviewsSoFar = kind === 'solve' ? 0 : Math.max(meta.reviewsCount, meta.reviewHistory.length);
  const calc = calculateNextReview(rating, reviewsSoFar, kind === 'solve' ? 0 : lastInterval(meta), now);
  const record: ReviewRecord = { ...calc.newReviewRecord, kind, recordedAt: now.toISOString() };
  return {
    ...meta,
    confidenceRating: calc.newReviewRecord.rating,
    nextReviewDate: calc.nextReviewDate,
    reviewsCount: meta.reviewsCount + (kind === 'review' ? 1 : 0),
    failedRecallCount: meta.failedRecallCount + (kind === 'review' && !calc.recalled ? 1 : 0),
    reviewHistory: [...meta.reviewHistory, record],
  };
}

/**
 * Replaces today's latest solve/review with a new rating (the user answered
 * "how did it go?" after the sync). If nothing was recorded today, records a review.
 */
export function reRateToday(meta: ProblemMetadata, rating: number, now: Date = new Date()): ProblemMetadata {
  const today = toLocalDateKey(now);
  const idx = meta.reviewHistory.length - 1;
  const last = meta.reviewHistory[idx];
  if (!last || last.date !== today) {
    return applyAttempt(meta, rating, 'review', now);
  }
  const kind: 'solve' | 'review' = last.kind === 'solve' ? 'solve' : 'review';
  const rolledBack: ProblemMetadata = {
    ...meta,
    reviewHistory: meta.reviewHistory.slice(0, idx),
    reviewsCount: meta.reviewsCount - (kind === 'review' ? 1 : 0),
    failedRecallCount: meta.failedRecallCount - (kind === 'review' && !last.recalled ? 1 : 0),
  };
  return applyAttempt(rolledBack, rating, kind, now);
}

/** Timestamp-ish key for "which side has the newer review state". */
function reviewStamp(meta: Pick<ProblemMetadata, 'reviewHistory'> | null | undefined): string {
  const h = meta?.reviewHistory || [];
  const last = h[h.length - 1];
  return last ? `${last.recordedAt || last.date}#${String(h.length).padStart(6, '0')}` : '';
}

/**
 * Merges review fields from a local copy into a remote copy when the local one is newer.
 * Everything else (solutions, tags, …) comes from `remote`.
 */
export function mergeReviewFields(remote: ProblemMetadata, local: ProblemMetadata | null): ProblemMetadata {
  if (!local || reviewStamp(local) <= reviewStamp(remote)) return remote;
  return {
    ...remote,
    confidenceRating: local.confidenceRating,
    nextReviewDate: local.nextReviewDate,
    reviewsCount: local.reviewsCount,
    failedRecallCount: local.failedRecallCount,
    reviewHistory: local.reviewHistory,
  };
}

/** Same idea for sync-index problem summaries, using lastReviewedAt. */
export function mergeSummaryReviewFields(
  remote: ProblemSummaryEntry,
  local: ProblemSummaryEntry | undefined
): ProblemSummaryEntry {
  if (!local?.lastReviewedAt) return remote;
  if (remote.lastReviewedAt && remote.lastReviewedAt >= local.lastReviewedAt) return remote;
  return {
    ...remote,
    confidenceRating: local.confidenceRating,
    nextReviewDate: local.nextReviewDate,
    lastReviewedAt: local.lastReviewedAt,
  };
}
