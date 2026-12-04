import { SyncIndex } from '../types/sync-index';
import { toLocalDateKey } from '../utils/date';
import { solvedTimestamp } from './streak';
import { getProblemDirectory } from '../sync/path-sanitizer';
import { getLanguageConfig } from '../utils/languages';

/** ISO-8601 week key for a local date, e.g. "2026-W49". */
export function isoWeekKey(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7; // Mon=1..Sun=7
  d.setUTCDate(d.getUTCDate() + 4 - day); // Thursday of this week decides the year
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Local Monday..Sunday date keys of the ISO week containing `date`. */
export function weekDateKeys(date: Date = new Date()): string[] {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toLocalDateKey(d);
  });
}

export function weeklySummaryPath(date: Date = new Date()): string {
  return `weekly/${isoWeekKey(date)}.md`;
}

function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.round((totalSeconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Builds the markdown summary for the week containing `date`, from the sync index.
 * Deterministic: regenerated on every sync, so the file is always current.
 */
export function generateWeeklySummary(
  syncIndex: SyncIndex,
  date: Date = new Date(),
  basePrefix: string = 'solutions'
): string {
  const days = weekDateKeys(date);
  const daySet = new Set(days);
  const weekKey = isoWeekKey(date);

  type Row = { id: string; title: string; slug: string; difficulty: string; languages: Set<string>; seconds: number; day: string };
  const rows = new Map<string, Row>();
  const perDay = new Map<string, Set<string>>();

  for (const e of Object.values(syncIndex.submissions || {})) {
    const day = toLocalDateKey(solvedTimestamp(e));
    if (!daySet.has(day)) continue;
    const key = e.problemId || e.slug;
    if (!perDay.has(day)) perDay.set(day, new Set());
    perDay.get(day)!.add(key);
    const row = rows.get(key) || {
      id: e.problemId,
      title: e.title,
      slug: e.slug,
      difficulty: e.difficulty,
      languages: new Set<string>(),
      seconds: 0,
      day,
    };
    row.languages.add(e.language);
    row.seconds += e.solveSeconds || 0;
    if (day < row.day) row.day = day;
    rows.set(key, row);
  }

  const list = Array.from(rows.values()).sort((a, b) => a.day.localeCompare(b.day) || a.id.localeCompare(b.id));
  const totalSeconds = list.reduce((s, r) => s + r.seconds, 0);
  const diff = { Easy: 0, Medium: 0, Hard: 0 } as Record<string, number>;
  for (const r of list) if (r.difficulty in diff) diff[r.difficulty]++;

  // Topics practiced this week
  const topicCounts = new Map<string, number>();
  for (const r of list) {
    for (const t of syncIndex.problems[r.id]?.tags || []) topicCounts.set(t, (topicCounts.get(t) || 0) + 1);
  }

  // Weak topics: lowest average confidence across ALL tracked problems (min. 2 problems)
  const topicConf = new Map<string, { sum: number; n: number }>();
  for (const p of Object.values(syncIndex.problems || {})) {
    for (const t of p.tags || []) {
      const c = topicConf.get(t) || { sum: 0, n: 0 };
      c.sum += p.confidenceRating || 3;
      c.n++;
      topicConf.set(t, c);
    }
  }
  const weak = Array.from(topicConf.entries())
    .filter(([, c]) => c.n >= 2 && c.sum / c.n < 3)
    .map(([t, c]) => ({ t, avg: c.sum / c.n, n: c.n }))
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 5);

  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const dayStrip = days.map((d, i) => `${weekday[i]} ${(perDay.get(d)?.size || 0) > 0 ? '🟩' : '⬜'}`).join(' · ');

  const tableRows = list.map((r) => {
    const dir = getProblemDirectory(r.id, r.slug);
    const langs = Array.from(r.languages).map((l) => getLanguageConfig(l as any).name).join(', ');
    return `| ${r.day} | [${r.title}](../${basePrefix}/${dir}) | ${r.difficulty} | ${langs} | ${r.seconds ? formatDuration(r.seconds) : '-'} |`;
  });

  return `# 📅 Weekly Summary — ${weekKey}

_${days[0]} → ${days[6]}_

${dayStrip}

- **Problems solved**: **${list.length}** (🟢 ${diff.Easy} • 🟡 ${diff.Medium} • 🔴 ${diff.Hard})
- **Active days**: **${perDay.size}/7**
- **Time spent (measured)**: **${totalSeconds ? formatDuration(totalSeconds) : '-'}**

## Problems

| Day | Problem | Difficulty | Language | Time |
| :-: | :--- | :-: | :--- | :-: |
${tableRows.length ? tableRows.join('\n') : '| - | No problems solved yet this week | - | - | - |'}

## Topics practiced
${
  topicCounts.size
    ? Array.from(topicCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([t, n]) => `\`${t} (${n})\``)
        .join(' • ')
    : '_No topic tags recorded this week._'
}

## Weak topics to revisit
${
  weak.length
    ? weak.map((w) => `- **${w.t}** — avg confidence ${w.avg.toFixed(1)}/5 across ${w.n} problems`).join('\n')
    : '_No weak topics detected 🎉_'
}

_Generated by LC-Sync._
`;
}
