import React, { useEffect, useState } from 'react';
import { SyncIndex } from '../../../core/types/sync-index';
import { HeatmapView } from './HeatmapView';
import { generateProgressSvg, ProgressStats } from '../../../core/generator/svg-generator';
import { generateReadme } from '../../../core/generator/readme-generator';
import { extractLeetCodeUsername } from '../../../core/leetcode/profile-validator';
import { storage } from '../../../core/storage/chrome-storage';
import { GitHubClient } from '../../../core/github/client';
import { README_PATH, PROGRESS_SVG_PATH } from '../../../core/sync/path-sanitizer';
import { computeActivityStats } from '../../../core/stats/streak';
import { getLanguageConfig } from '../../../core/utils/languages';
import { IconRefresh } from '../../common/icons';

interface Props {
  syncIndex: SyncIndex;
  onRefresh: () => void;
}

export const AnalyticsView: React.FC<Props> = ({ syncIndex, onRefresh }) => {
  const [isPushing, setIsPushing] = useState(false);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [dailyGoal, setDailyGoal] = useState(1);

  useEffect(() => {
    storage.getSettings().then((s) => setDailyGoal(s.preferences.dailyGoal ?? 1));
  }, []);

  const problems = Object.values(syncIndex.problems || {});

  let easyCount = 0;
  let mediumCount = 0;
  let hardCount = 0;
  const langCounts: Record<string, number> = {};
  const topicCounts: Record<string, number> = {};

  for (const p of problems) {
    if (p.difficulty === 'Easy') easyCount++;
    else if (p.difficulty === 'Medium') mediumCount++;
    else if (p.difficulty === 'Hard') hardCount++;

    for (const l of p.languages || []) {
      langCounts[l] = (langCounts[l] || 0) + 1;
    }

    for (const t of p.tags || []) {
      topicCounts[t] = (topicCounts[t] || 0) + 1;
    }
  }

  const total = Math.max(1, problems.length);
  const easyPct = Math.round((easyCount / total) * 100);
  const medPct = Math.round((mediumCount / total) * 100);
  const hardPct = Math.round((hardCount / total) * 100);

  const stats: ProgressStats = {
    totalTracked: problems.length,
    totalSubmissions: syncIndex.totalSubmissions,
    easyCount,
    mediumCount,
    hardCount,
    languagesCount: langCounts,
    reviewsCompleted: 0,
  };

  const svgContent = generateProgressSvg(stats);

  const handleRegenerateAndPush = async () => {
    setIsPushing(true);
    setPushStatus(null);
    try {
      const fullSettings = await storage.getSettings();
      const settings = fullSettings.github;
      if (!settings.token || !settings.owner || !settings.repo) {
        setPushStatus('Error: set up your GitHub repository in Settings first.');
        return;
      }

      const client = new GitHubClient(settings);
      const existingReadme = await client.getFileContent(README_PATH);
      const cleanLeetCodeUser = extractLeetCodeUsername(fullSettings.leetcodeProfileUsername);
      const basePrefix = settings.defaultPathPrefix || 'solutions';
      const cacheBuster = Math.floor(Date.now() / 1000);

      const updatedReadme = generateReadme(existingReadme?.content || null, syncIndex, {
        repoName: settings.repo,
        githubUsername: settings.owner,
        leetcodeUsername: cleanLeetCodeUser || undefined,
        basePrefix,
        cacheBuster,
      });

      // Update README & SVG via contents API or atomic commit
      await client.putSingleFile(README_PATH, updatedReadme, 'chore: regenerate LC-Sync README', existingReadme?.sha);

      const existingSvg = await client.getFileContent(PROGRESS_SVG_PATH);
      await client.putSingleFile(PROGRESS_SVG_PATH, svgContent, 'chore: regenerate LC-Sync progress SVG', existingSvg?.sha);

      setPushStatus('README and progress graphic pushed to GitHub.');
      setTimeout(() => setPushStatus(null), 4000);
      onRefresh();
    } catch (err: any) {
      setPushStatus(`Error: ${err.message}`);
    } finally {
      setIsPushing(false);
    }
  };

  const activity = computeActivityStats(syncIndex, dailyGoal);
  const langRows = Object.entries(langCounts).sort((a, b) => b[1] - a[1]);
  const langTotal = Math.max(1, langRows.reduce((s, [, n]) => s + n, 0));
  const topicRows = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]).slice(0, 12);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <header>
        <div className="eyebrow">Overview</div>
        <h1 className="page-title" style={{ marginTop: 4 }}>Progress</h1>
      </header>

      {/* Key numbers */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          borderTop: '1px solid var(--line)',
          borderBottom: '1px solid var(--line)',
        }}
      >
        <Metric label="Current streak" value={activity.currentStreak} suffix="days" accent />
        <Metric label="Longest streak" value={activity.longestStreak} suffix="days" />
        <Metric label="Problems" value={problems.length} />
        <Metric label="Submissions" value={syncIndex.totalSubmissions} />
      </div>

      <HeatmapView syncIndex={syncIndex} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40 }}>
        <section>
          <div className="section-title" style={{ marginBottom: 12 }}>Difficulty</div>
          <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', background: 'var(--bg-active)' }}>
            <div style={{ width: `${easyPct}%`, background: 'var(--easy)' }} />
            <div style={{ width: `${medPct}%`, background: 'var(--medium)' }} />
            <div style={{ width: `${hardPct}%`, background: 'var(--hard)' }} />
          </div>
          <div className="rows" style={{ marginTop: 8 }}>
            {[
              { k: 'Easy', n: easyCount, pct: easyPct, cls: 'badge-easy' },
              { k: 'Medium', n: mediumCount, pct: medPct, cls: 'badge-medium' },
              { k: 'Hard', n: hardCount, pct: hardPct, cls: 'badge-hard' },
            ].map((d) => (
              <div key={d.k} className="row" style={{ padding: '7px 0', minHeight: 0 }}>
                <span className={`badge ${d.cls}`} style={{ flex: 1 }}>{d.k}</span>
                <span className="num">{d.n}</span>
                <span className="faint num" style={{ width: 40, textAlign: 'right' }}>{d.pct}%</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="section-title" style={{ marginBottom: 12 }}>Languages</div>
          {langRows.length === 0 ? (
            <div className="faint">No solutions synced yet.</div>
          ) : (
            <div className="rows">
              {langRows.map(([lang, count]) => (
                <div key={lang} className="row" style={{ padding: '7px 0', minHeight: 0 }}>
                  <span style={{ width: 90 }}>{getLanguageConfig(lang as any).name}</span>
                  <div style={{ flex: 1, height: 4, background: 'var(--bg-active)', borderRadius: 2 }}>
                    <div
                      style={{
                        width: `${Math.round((count / langTotal) * 100)}%`,
                        height: '100%',
                        background: 'var(--text-3)',
                        borderRadius: 2,
                      }}
                    />
                  </div>
                  <span className="num muted" style={{ width: 32, textAlign: 'right' }}>{count}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {topicRows.length > 0 && (
        <section>
          <div className="section-title" style={{ marginBottom: 12 }}>Topics</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {topicRows.map(([t, n]) => (
              <span key={t} className="badge" style={{ padding: '3px 9px', fontSize: 12 }}>
                {t} <span className="faint num">{n}</span>
              </span>
            ))}
          </div>
        </section>
      )}

      <section style={{ borderTop: '1px solid var(--line)', paddingTop: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <div>
            <div className="section-title">README and progress graphic</div>
            <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>
              Both update on every sync. Rebuild them now if you edited the repo by hand.
            </div>
          </div>
          <button onClick={handleRegenerateAndPush} disabled={isPushing}>
            <IconRefresh size={14} />
            {isPushing ? 'Pushing…' : 'Rebuild and push'}
          </button>
        </div>

        {pushStatus && (
          <div className={`notice ${pushStatus.startsWith('Error') ? 'err' : 'ok'}`} style={{ marginTop: 12 }}>
            {pushStatus}
          </div>
        )}

        <details style={{ marginTop: 14 }}>
          <summary className="muted" style={{ cursor: 'pointer', fontSize: 12.5 }}>Preview progress.svg</summary>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
            <div dangerouslySetInnerHTML={{ __html: svgContent }} />
          </div>
        </details>
      </section>
    </div>
  );
};

const Metric: React.FC<{ label: string; value: number; suffix?: string; accent?: boolean }> = ({
  label,
  value,
  suffix,
  accent,
}) => (
  <div style={{ padding: '16px 4px' }}>
    <div className="faint" style={{ fontSize: 12 }}>{label}</div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, marginTop: 4 }}>
      <span
        className="num"
        style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em', color: accent ? 'var(--accent)' : 'var(--text)' }}
      >
        {value}
      </span>
      {suffix && <span className="faint" style={{ fontSize: 12 }}>{suffix}</span>}
    </div>
  </div>
);
