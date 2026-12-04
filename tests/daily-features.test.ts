import { describe, it, expect, vi } from 'vitest';
import { computeActivityStats } from '../src/core/stats/streak';
import { classifyAttempt, applyAttempt, reRateToday, mergeReviewFields, mergeSummaryReviewFields } from '../src/core/revision/review-state';
import { isoWeekKey, weekDateKeys, generateWeeklySummary } from '../src/core/stats/weekly';
import { buildReminder, nextReminderTime } from '../src/core/stats/reminder';
import { fetchQuestionInfo } from '../src/core/leetcode/question-info';
import { migrateProblemMetadata, migrateSyncIndex } from '../src/core/storage/schema-migration';
import { GitHubClient } from '../src/core/github/client';
import { SyncIndex, SyncIndexEntry } from '../src/core/types/sync-index';
import { ProblemMetadata } from '../src/core/types/problem';
import { startSolveTimer, takeSolveSeconds } from '../src/content/leetcode-observer';
import { executeSyncItem } from '../src/core/sync/sync-engine';
import { SyncQueueManager } from '../src/core/sync/sync-queue-manager';
import { storage } from '../src/core/storage/chrome-storage';

const NOW = new Date(2026, 11, 5, 18, 0, 0); // Sat Dec 5 2026, 18:00 local

function at(daysAgo: number, hour = 12): string {
  return new Date(2026, 11, 5 - daysAgo, hour, 0, 0).toISOString();
}

function entry(id: string, solvedAt: string, extra: Partial<SyncIndexEntry> = {}): SyncIndexEntry {
  return {
    problemId: id,
    slug: `p-${id}`,
    title: `Problem ${id}`,
    difficulty: 'Easy',
    language: 'cpp',
    approachName: 'solution',
    contentHash: `h-${id}-${solvedAt}`,
    syncedAt: new Date().toISOString(),
    solvedAt,
    filePath: `solutions/${id}/cpp/solution.cpp`,
    ...extra,
  };
}

function indexOf(entries: SyncIndexEntry[], problems: SyncIndex['problems'] = {}): SyncIndex {
  const idx = migrateSyncIndex(null);
  entries.forEach((e, i) => (idx.submissions[`s${i}`] = e));
  idx.problems = problems;
  return idx;
}

function meta(overrides: Partial<ProblemMetadata> = {}): ProblemMetadata {
  return { ...migrateProblemMetadata(null, '0001', 'two-sum'), ...overrides };
}

describe('Streaks & daily goal', () => {
  it('counts consecutive days and keeps the streak alive before today is done', () => {
    const idx = indexOf([entry('1', at(1)), entry('2', at(2)), entry('3', at(3)), entry('4', at(5))]);
    const s = computeActivityStats(idx, 1, NOW);
    expect(s.todayCount).toBe(0);
    expect(s.goalMetToday).toBe(false);
    expect(s.currentStreak).toBe(3); // yesterday, -2, -3 (gap at -4)
    expect(s.longestStreak).toBe(3);
  });

  it('counts today once the goal is met, and dedupes the same problem', () => {
    const idx = indexOf([entry('1', at(0, 9)), entry('1', at(0, 10)), entry('2', at(1))]);
    expect(computeActivityStats(idx, 1, NOW).currentStreak).toBe(2);
    const goal2 = computeActivityStats(idx, 2, NOW);
    expect(goal2.todayCount).toBe(1); // same problem twice = 1
    expect(goal2.goalMetToday).toBe(false);
    expect(goal2.currentStreak).toBe(0);
  });

  it('uses the real solve time, not the sync time', () => {
    const idx = indexOf([entry('1', at(10), { syncedAt: at(0) })]);
    expect(computeActivityStats(idx, 1, NOW).todayCount).toBe(0);
  });
});

describe('Solve vs review (spaced repetition)', () => {
  it('a first solve sets the schedule without counting as a review', () => {
    const m = meta();
    expect(classifyAttempt(m, NOW)).toBe('solve');
    const after = applyAttempt(m, 4, 'solve', NOW);
    expect(after.reviewsCount).toBe(0);
    expect(after.reviewHistory).toHaveLength(1);
    expect(after.reviewHistory[0].kind).toBe('solve');
    expect(after.nextReviewDate).toBe('2026-12-08'); // +3 days
  });

  it('re-solving before it is due does not touch the schedule', () => {
    const m = meta({
      solutions: { 'cpp/solution': {} as any },
      reviewHistory: [{ date: '2026-12-01', rating: 4, recalled: true, intervalDays: 7, kind: 'solve' }],
      nextReviewDate: '2026-12-08',
    });
    expect(classifyAttempt(m, NOW)).toBe('none');
  });

  it('re-solving a due problem counts as a review', () => {
    const m = meta({
      solutions: { 'cpp/solution': {} as any },
      reviewHistory: [{ date: '2026-12-01', rating: 4, recalled: true, intervalDays: 3, kind: 'solve' }],
      nextReviewDate: '2026-12-04',
    });
    expect(classifyAttempt(m, NOW)).toBe('review');
    const after = applyAttempt(m, 4, 'review', NOW);
    expect(after.reviewsCount).toBe(1);
    expect(after.nextReviewDate).toBe('2026-12-11'); // 3 * 2.0 = 6 days
  });

  it('the "how did it go?" answer replaces today\'s default rating', () => {
    const solved = applyAttempt(meta(), 3, 'solve', NOW);
    const rated = reRateToday(solved, 1, NOW); // "had to look at the solution"
    expect(rated.reviewHistory).toHaveLength(1);
    expect(rated.reviewHistory[0]).toMatchObject({ rating: 1, kind: 'solve' });
    expect(rated.reviewsCount).toBe(0);
    expect(rated.nextReviewDate).toBe('2026-12-06'); // back tomorrow
  });

  it('newer local reviews survive a merge with the repo copy', () => {
    const remote = meta({ reviewHistory: [{ date: '2026-12-01', rating: 3, recalled: true, intervalDays: 2 }] });
    const local = applyAttempt(remote, 5, 'review', NOW);
    expect(mergeReviewFields(remote, local).nextReviewDate).toBe(local.nextReviewDate);
    expect(mergeReviewFields(local, remote).nextReviewDate).toBe(local.nextReviewDate);

    const rs = { id: '1', nextReviewDate: '2026-12-02', confidenceRating: 3, lastReviewedAt: '2026-12-01T00:00:00Z' } as any;
    const ls = { ...rs, nextReviewDate: '2026-12-20', confidenceRating: 5, lastReviewedAt: '2026-12-05T00:00:00Z' };
    expect(mergeSummaryReviewFields(rs, ls).nextReviewDate).toBe('2026-12-20');
    expect(mergeSummaryReviewFields(ls, rs).nextReviewDate).toBe('2026-12-20');
  });

  it('a same-day re-rating wins over the copy synced earlier that day', () => {
    const synced = applyAttempt(meta(), 3, 'solve', new Date(2026, 11, 5, 10, 0)); // pushed to repo
    const rated = reRateToday(synced, 1, new Date(2026, 11, 5, 10, 5)); // answered a bit later
    expect(mergeReviewFields(synced, rated).confidenceRating).toBe(1);
    expect(mergeReviewFields(rated, synced).confidenceRating).toBe(1);
  });
});

describe('Weekly summary', () => {
  it('computes ISO week keys', () => {
    expect(isoWeekKey(new Date(2026, 11, 5))).toBe('2026-W49');
    expect(isoWeekKey(new Date(2027, 0, 1))).toBe('2026-W53'); // Friday Jan 1 2027 belongs to 2026
    expect(weekDateKeys(NOW)[0]).toBe('2026-11-30'); // Monday
    expect(weekDateKeys(NOW)[6]).toBe('2026-12-06'); // Sunday
  });

  it('lists this week\'s problems, time spent and weak topics', () => {
    const idx = indexOf(
      [
        entry('1', at(0), { solveSeconds: 1500 }),
        entry('2', at(2), { solveSeconds: 2700, difficulty: 'Medium' }),
        entry('3', at(9)), // last week
      ],
      {
        '1': { id: '1', title: 'Problem 1', slug: 'p-1', difficulty: 'Easy', languages: ['cpp'], approachesCount: 1, lastSyncedAt: '', confidenceRating: 2, nextReviewDate: '', tags: ['Graph'], patterns: [] },
        '2': { id: '2', title: 'Problem 2', slug: 'p-2', difficulty: 'Medium', languages: ['cpp'], approachesCount: 1, lastSyncedAt: '', confidenceRating: 1, nextReviewDate: '', tags: ['Graph', 'DP'], patterns: [] },
      }
    );
    const md = generateWeeklySummary(idx, NOW);
    expect(md).toContain('2026-W49');
    expect(md).toContain('**Problems solved**: **2**');
    expect(md).toContain('1h 10m'); // 25m + 45m
    expect(md).not.toContain('Problem 3');
    expect(md).toContain('**Graph** — avg confidence 1.5/5');
  });
});

describe('Daily reminder', () => {
  it('schedules the next occurrence of the hour', () => {
    expect(new Date(nextReminderTime(20, NOW)).getDate()).toBe(5);
    expect(new Date(nextReminderTime(9, NOW)).getDate()).toBe(6);
  });

  it('nags only when the goal is unmet or reviews are due', () => {
    const doneToday = indexOf([entry('1', at(0))], {
      '1': { id: '1', nextReviewDate: '2026-12-20' } as any,
    });
    expect(buildReminder(doneToday, 1, NOW)).toBeNull();

    const streakAtRisk = indexOf([entry('1', at(1)), entry('2', at(2))], {
      '1': { id: '1', nextReviewDate: '2026-12-05' } as any,
    });
    const r = buildReminder(streakAtRisk, 1, NOW)!;
    expect(r.message).toContain('2-day streak');
    expect(r.message).toContain('1 problem due for revision');
  });
});

describe('LeetCode topic tags', () => {
  it('parses tags, difficulty and id; returns null on failure', async () => {
    const ok = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: { question: { questionFrontendId: '1', difficulty: 'Easy', topicTags: [{ name: 'Array' }, { name: 'Hash Table' }] } } }),
    });
    expect(await fetchQuestionInfo('two-sum', 'us', 1000, ok as any)).toEqual({
      questionId: '1',
      difficulty: 'Easy',
      topicTags: ['Array', 'Hash Table'],
    });
    const fail = vi.fn().mockRejectedValue(new Error('offline'));
    expect(await fetchQuestionInfo('two-sum', 'us', 1000, fail as any)).toBeNull();
  });
});

describe('Solve timer', () => {
  it('measures time from opening the problem to acceptance', () => {
    // Node 25+ shadows jsdom's localStorage with its own (undefined without a file): stub it
    if (!window.localStorage) {
      const mem = new Map<string, string>();
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
          getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
          setItem: (k: string, v: string) => void mem.set(k, String(v)),
          removeItem: (k: string) => void mem.delete(k),
          clear: () => mem.clear(),
        },
      });
    }
    window.localStorage.clear();
    const t0 = 1_000_000_000_000;
    startSolveTimer('two-sum', t0);
    startSolveTimer('two-sum', t0 + 60_000); // re-open does not reset
    expect(takeSolveSeconds('two-sum', t0 + 25 * 60_000)).toBe(1500);
    expect(takeSolveSeconds('two-sum', t0 + 26 * 60_000)).toBeUndefined(); // cleared
  });
});

describe('GitHub robustness', () => {
  it('reads files over 1 MB through the blobs API', async () => {
    const client = new GitHubClient({ token: 't', owner: 'o', repo: 'r', branch: 'main', defaultPathPrefix: 'solutions' });
    const big = Buffer.from('{"big":true}').toString('base64');
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      const body = url.includes('/git/blobs/')
        ? { content: big, encoding: 'base64' }
        : { sha: 'abc', size: 2_000_000, content: '', encoding: 'none' };
      return { ok: true, status: 200, json: async () => body } as any;
    });
    const orig = globalThis.fetch;
    globalThis.fetch = fetchMock as any;
    try {
      expect(await client.getFileContent('data/sync-index.json')).toEqual({ content: '{"big":true}', sha: 'abc' });
    } finally {
      globalThis.fetch = orig;
    }
  });

  it('aborts the sync (no commit) when reading the repo index fails', async () => {
    const queue = new SyncQueueManager();
    await storage.saveSyncQueue([]);
    const item = await queue.enqueue({
      problemId: '1', problemTitle: 'Two Sum', problemSlug: 'two-sum', url: '', difficulty: 'Easy',
      language: 'cpp', code: 'int main(){}', timestamp: Date.now(), status: 'Accepted',
    });
    const rawRequest = vi.fn();
    const client = {
      rawSettings: { token: 't', owner: 'o', repo: 'r', branch: 'main', defaultPathPrefix: 'solutions' },
      getFileContent: vi.fn().mockImplementation(async (path: string) => {
        if (path.includes('sync-index')) throw Object.assign(new Error('rate limited'), { status: 403 });
        return null;
      }),
      rawRequest,
    } as unknown as GitHubClient;

    await expect(executeSyncItem(item, client)).rejects.toThrow('rate limited');
    expect(rawRequest).not.toHaveBeenCalled(); // nothing written
  });
});

describe('End-to-end sync commit contents', () => {
  it('commits the weekly summary and a README with the streak; first solve is not a review', async () => {
    const queue = new SyncQueueManager();
    await storage.saveSyncQueue([]);
    const item = await queue.enqueue(
      {
        problemId: '1', problemTitle: 'Two Sum', problemSlug: 'two-sum', url: '', difficulty: 'Easy',
        language: 'cpp', code: 'class Solution {};', timestamp: Date.now(), status: 'Accepted', solveSeconds: 900,
      },
      { tags: ['Array'] }
    );

    const blobs: string[] = [];
    let treePaths: string[] = [];
    const client = {
      rawSettings: { token: 't', owner: 'o', repo: 'r', branch: 'main', defaultPathPrefix: 'solutions' },
      getFileContent: vi.fn().mockResolvedValue(null),
      rawRequest: vi.fn().mockImplementation(async (endpoint: string, init?: any) => {
        if (endpoint.includes('/git/ref/heads/')) return { object: { sha: 'base' } };
        if (endpoint.includes('/git/commits/')) return { tree: { sha: 'tree' } };
        if (endpoint.endsWith('/git/blobs')) {
          blobs.push(JSON.parse(init.body).content);
          return { sha: `blob${blobs.length}` };
        }
        if (endpoint.endsWith('/git/trees')) {
          treePaths = JSON.parse(init.body).tree.map((t: any) => t.path);
          return { sha: 'newtree' };
        }
        if (endpoint.endsWith('/git/commits')) return { sha: 'newcommit' };
        return {};
      }),
    } as unknown as GitHubClient;

    const res = await executeSyncItem(item, client);
    expect(res.success).toBe(true);
    expect(treePaths.some((p) => /^weekly\/\d{4}-W\d{2}\.md$/.test(p))).toBe(true);

    const readme = blobs[treePaths.indexOf('README.md')];
    expect(readme).toContain('Current Streak');

    const metaJson = JSON.parse(blobs[treePaths.findIndex((p) => p.endsWith('metadata.json'))]);
    expect(metaJson.reviewsCount).toBe(0);
    expect(metaJson.reviewHistory[0].kind).toBe('solve');
    expect(metaJson.tags).toContain('Array');
    expect(metaJson.solutions['cpp/solution'].solveSeconds).toBe(900);
  });
});
