import React, { useState } from 'react';
import { ProblemSummaryEntry } from '../../../core/types/sync-index';
import { getReviewUrgency, calculateNextReview, sortProblemsForReview } from '../../../core/revision/scheduler';
import { storage } from '../../../core/storage/chrome-storage';
import { applyAttempt } from '../../../core/revision/review-state';
import { IconX, IconExternal } from '../../common/icons';

interface Props {
  problems: ProblemSummaryEntry[];
  onRefresh: () => void;
  onOpenProblem: (id: string) => void;
}

export const RevisionQueueView: React.FC<Props> = ({ problems, onRefresh, onOpenProblem }) => {
  const [reviewingProblem, setReviewingProblem] = useState<ProblemSummaryEntry | null>(null);
  const [rating, setRating] = useState<number>(4);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Group problems by urgency
  const overdue: ProblemSummaryEntry[] = [];
  const dueToday: ProblemSummaryEntry[] = [];
  const upcoming: ProblemSummaryEntry[] = [];

  for (const p of problems) {
    const urgency = getReviewUrgency(p.nextReviewDate);
    if (urgency.isOverdue) {
      overdue.push(p);
    } else if (urgency.isDueToday) {
      dueToday.push(p);
    } else {
      upcoming.push(p);
    }
  }

  const toReview = sortProblemsForReview([...overdue, ...dueToday]);
  const sortedUpcoming = sortProblemsForReview(upcoming);

  const handleStartReview = async (p: ProblemSummaryEntry) => {
    setReviewingProblem(p);
    setRating(p.confidenceRating || 3);
  };

  const handleCompleteReview = async () => {
    if (!reviewingProblem) return;
    setIsSubmitting(true);

    try {
      const meta = await storage.getProblemMetadata(reviewingProblem.id);

      if (meta) {
        // Records a review, saves locally and queues it for the next batched GitHub push
        await storage.saveLocalReview(applyAttempt(meta, rating, 'review'));
      } else {
        // No local metadata cached: still update the schedule in the index
        const calc = calculateNextReview(rating, 0, 0);
        const index = await storage.getSyncIndex();
        const summary = index.problems[reviewingProblem.id];
        if (summary) {
          summary.confidenceRating = rating;
          summary.nextReviewDate = calc.nextReviewDate;
          summary.lastReviewedAt = new Date().toISOString();
          await storage.saveSyncIndex(index);
        }
      }

      setReviewingProblem(null);
      onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const RATINGS = [
    { val: 1, label: 'Forgot', desc: 'Could not solve it. Back tomorrow.' },
    { val: 2, label: 'Hard', desc: 'Needed big hints. Short interval.' },
    { val: 3, label: 'Okay', desc: 'Solved with some help.' },
    { val: 4, label: 'Good', desc: 'Solved on my own.' },
    { val: 5, label: 'Easy', desc: 'Could explain it to someone. Long interval.' },
  ];

  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <header style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <div className="eyebrow">{todayLabel}</div>
          <h1 className="page-title" style={{ marginTop: 4 }}>Today</h1>
        </div>
        <div style={{ display: 'flex', gap: 24 }}>
          <Stat value={overdue.length} label="overdue" color={overdue.length ? 'var(--danger)' : undefined} />
          <Stat value={dueToday.length} label="due today" color={dueToday.length ? 'var(--accent)' : undefined} />
          <Stat value={upcoming.length} label="upcoming" />
        </div>
      </header>

      {reviewingProblem && (
        <div className="modal-backdrop" onClick={() => setReviewingProblem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ width: 460 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <div className="eyebrow">Review</div>
                <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>
                  <span className="faint mono" style={{ fontWeight: 400 }}>{reviewingProblem.id}</span>{' '}
                  {reviewingProblem.title}
                </div>
              </div>
              <button className="icon" onClick={() => setReviewingProblem(null)} aria-label="Close">
                <IconX />
              </button>
            </div>

            <p className="muted">Solve it again from scratch, then rate how it went.</p>

            <div className="segmented" style={{ width: '100%' }}>
              {RATINGS.map((r) => (
                <button
                  key={r.val}
                  aria-pressed={rating === r.val}
                  onClick={() => setRating(r.val)}
                  style={{ flex: 1, padding: '8px 0' }}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <div className="faint" style={{ fontSize: 12, minHeight: 18 }}>
              {RATINGS.find((r) => r.val === rating)?.desc}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <a
                href={`https://leetcode.com/problems/${reviewingProblem.slug}/`}
                target="_blank"
                rel="noreferrer"
                className="muted"
                style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                Open on LeetCode <IconExternal size={12} />
              </a>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="ghost" onClick={() => setReviewingProblem(null)}>Cancel</button>
                <button className="primary" onClick={handleCompleteReview} disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : 'Save review'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {overdue.length + dueToday.length === 0 ? (
        <section>
          <div
            style={{
              padding: '36px 0',
              textAlign: 'center',
              border: '1px dashed var(--line-strong)',
              borderRadius: 'var(--radius-lg)',
            }}
          >
            <div style={{ fontWeight: 600 }}>Nothing to review today</div>
            <div className="faint" style={{ marginTop: 4 }}>
              {upcoming.length
                ? `Next review ${relativeDue(sortedUpcoming[0].nextReviewDate)}.`
                : 'Solve a problem on LeetCode and it will show up here when it is due.'}
            </div>
          </div>
        </section>
      ) : (
        <section>
          <SectionHeader title="To review" count={overdue.length + dueToday.length} />
          <div className="rows">
            {toReview.map((p) => (
              <RevisionRow key={p.id} problem={p} onReview={() => handleStartReview(p)} onOpen={() => onOpenProblem(p.id)} />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section>
          <SectionHeader title="Coming up" count={upcoming.length} />
          <div className="rows">
            {sortedUpcoming.slice(0, 12).map((p) => (
              <RevisionRow key={p.id} problem={p} onOpen={() => onOpenProblem(p.id)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

function relativeDue(dateStr: string): string {
  const d = getReviewUrgency(dateStr).daysDifference;
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d === -1) return 'yesterday';
  return d < 0 ? `${-d} days overdue` : `in ${d} days`;
}

const Stat: React.FC<{ value: number; label: string; color?: string }> = ({ value, label, color }) => (
  <div style={{ textAlign: 'right' }}>
    <div className="num" style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.1, color: color || 'var(--text)' }}>
      {value}
    </div>
    <div className="faint" style={{ fontSize: 11.5 }}>{label}</div>
  </div>
);

const SectionHeader: React.FC<{ title: string; count: number }> = ({ title, count }) => (
  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, padding: '0 10px 6px', borderBottom: '1px solid var(--line)' }}>
    <span className="section-title">{title}</span>
    <span className="faint num" style={{ fontSize: 12 }}>{count}</span>
  </div>
);

interface RowProps {
  problem: ProblemSummaryEntry;
  onReview?: () => void;
  onOpen: () => void;
}

const RevisionRow: React.FC<RowProps> = ({ problem, onReview, onOpen }) => {
  const urgency = getReviewUrgency(problem.nextReviewDate);
  const diffClass =
    problem.difficulty === 'Easy' ? 'badge-easy' : problem.difficulty === 'Hard' ? 'badge-hard' : 'badge-medium';

  return (
    <div className="row clickable" onClick={onOpen}>
      <span className="faint mono num" style={{ width: 44, fontSize: 12 }}>{problem.id}</span>
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
        {problem.title}
      </span>
      <span className={`badge ${diffClass}`} style={{ width: 70 }}>{problem.difficulty}</span>
      <span
        className="num"
        style={{
          width: 110,
          textAlign: 'right',
          fontSize: 12,
          color: urgency.isOverdue ? 'var(--danger)' : urgency.isDueToday ? 'var(--accent)' : 'var(--text-3)',
        }}
      >
        {relativeDue(problem.nextReviewDate)}
      </span>
      <span style={{ width: 72, textAlign: 'right' }}>
        {onReview && (
          <button
            className="sm"
            onClick={(e) => {
              e.stopPropagation();
              onReview();
            }}
          >
            Review
          </button>
        )}
      </span>
    </div>
  );
};
