import React from 'react';
import { SyncIndex } from '../../../core/types/sync-index';
import { toLocalDateKey } from '../../../core/utils/date';
import { solvedTimestamp } from '../../../core/stats/streak';

interface Props {
  syncIndex: SyncIndex;
}

export const HeatmapView: React.FC<Props> = ({ syncIndex }) => {
  // Build activity map for the past 52 weeks (364 days)
  const submissions = Object.values(syncIndex.submissions || {});
  const activityMap = new Map<string, number>();

  for (const s of submissions) {
    const ts = solvedTimestamp(s);
    if (ts) {
      const dateKey = toLocalDateKey(ts);
      activityMap.set(dateKey, (activityMap.get(dateKey) || 0) + 1);
    }
  }

  // Generate ~52 weeks of dates ending today, starting on a Sunday so each
  // column is a calendar week and each row is a fixed weekday.
  const today = new Date();
  const days: { date: string; count: number; dayOfWeek: number }[] = [];
  const totalDays = 357 + today.getDay() + 1;

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = toLocalDateKey(d);
    days.push({
      date: dateStr,
      count: activityMap.get(dateStr) || 0,
      dayOfWeek: d.getDay(),
    });
  }

  // Group into columns of 7 days
  const weeks: Array<typeof days> = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const getColor = (count: number) => {
    if (count === 0) return 'var(--heat-0)';
    if (count === 1) return 'var(--heat-1)';
    if (count <= 3) return 'var(--heat-2)';
    if (count <= 5) return 'var(--heat-3)';
    return 'var(--heat-4)';
  };

  const activeDays = days.filter((d) => d.count > 0).length;
  const monthLabels = weeks.map((w, i) => {
    const first = new Date(w[0].date + 'T12:00:00');
    const prev = i > 0 ? new Date(weeks[i - 1][0].date + 'T12:00:00') : null;
    return !prev || prev.getMonth() !== first.getMonth()
      ? first.toLocaleDateString(undefined, { month: 'short' })
      : '';
  });

  return (
    <section>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
        <span className="section-title">Activity</span>
        <span className="faint" style={{ fontSize: 12 }}>
          <span className="num">{activeDays}</span> active days in the last year
        </span>
      </div>

      <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
        <div style={{ display: 'flex', gap: 3, marginBottom: 4, fontSize: 10.5 }} className="faint">
          {monthLabels.map((m, i) => (
            <div key={i} style={{ width: 11, overflow: 'visible', whiteSpace: 'nowrap' }}>{m}</div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 3 }}>
          {weeks.map((week, wIndex) => (
            <div key={wIndex} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {week.map((day) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.count} submission${day.count === 1 ? '' : 's'}`}
                  style={{ width: 11, height: 11, borderRadius: 2, background: getColor(day.count) }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div
        className="faint"
        style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginTop: 8, fontSize: 11 }}
      >
        <span style={{ marginRight: 2 }}>Less</span>
        {[0, 1, 2, 4, 6].map((n) => (
          <div key={n} style={{ width: 10, height: 10, borderRadius: 2, background: getColor(n) }} />
        ))}
        <span style={{ marginLeft: 2 }}>More</span>
      </div>
    </section>
  );
};
