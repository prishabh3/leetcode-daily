import React, { useState, useEffect } from 'react';
import { storage } from '../../core/storage/chrome-storage';
import { AppSettings, DEFAULT_SETTINGS } from '../../core/types/settings';
import { SubmissionDraft } from '../../core/types/submission';
import { SyncIndex } from '../../core/types/sync-index';
import { getReviewUrgency } from '../../core/revision/scheduler';
import { computeActivityStats, ActivityStats } from '../../core/stats/streak';
import { SyncQueueItem } from '../../core/types/sync-queue';

export const PopupApp: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [draft, setDraft] = useState<SubmissionDraft | null>(null);
  const [syncIndex, setSyncIndex] = useState<SyncIndex | null>(null);
  const [dueCount, setDueCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState<ActivityStats | null>(null);
  const [queue, setQueue] = useState<SyncQueueItem[]>([]);
  const [retrying, setRetrying] = useState(false);
  const [retryMsg, setRetryMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      const s = await storage.getSettings();
      const d = await storage.getActiveDraft();
      const idx = await storage.getSyncIndex();

      setSettings(s);
      setDraft(d);
      setSyncIndex(idx);
      setActivity(computeActivityStats(idx, s.preferences.dailyGoal ?? 1));
      setQueue(await storage.getSyncQueue());

      // Calculate reviews due
      let due = 0;
      for (const p of Object.values(idx.problems || {})) {
        const urgency = getReviewUrgency(p.nextReviewDate);
        if (urgency.isOverdue || urgency.isDueToday) due++;
      }
      setDueCount(due);
      setLoading(false);
    }
    loadData();
  }, []);

  const openTab = (path?: string) => {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.create({
        url: chrome.runtime.getURL(path ? `dashboard.html#${path}` : 'dashboard.html'),
      });
    } else {
      window.open(path ? `dashboard.html#${path}` : 'dashboard.html');
    }
  };

  const openOptions = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open('options.html');
    }
  };

  const pendingCount = queue.filter((q) => q.status === 'Pending' || q.status === 'Syncing').length;
  const failedCount = queue.filter((q) => q.status === 'Failed' || q.status === 'Needs Attention').length;

  const retryAll = () => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) return;
    setRetrying(true);
    setRetryMsg(null);
    chrome.runtime.sendMessage({ action: 'RETRY_ALL' }, async (res: any) => {
      setRetrying(false);
      setQueue(await storage.getSyncQueue());
      if (chrome.runtime.lastError) {
        setRetryMsg('Could not reach background worker.');
      } else if (!res?.success) {
        setRetryMsg(res?.error || 'Retry failed.');
      } else {
        const left = (res.summary?.failed || 0) + (res.summary?.needsAttention || 0);
        setRetryMsg(left === 0 ? '✓ Everything is synced.' : `${left} item${left === 1 ? '' : 's'} still failing — see Dashboard.`);
      }
    });
  };

  const isConfigured = Boolean(
    settings.github.token && settings.github.owner && settings.github.repo
  );

  if (loading) {
    return <div style={{ padding: '16px', textAlign: 'center' }}>Loading LC-Sync...</div>;
  }

  return (
    <div style={{ width: '360px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src="icons/icon32.png" alt="LC-Sync" width="22" height="22" style={{ borderRadius: '5px' }} />
          <span style={{ fontSize: '18px', fontWeight: '700', letterSpacing: '-0.5px' }}>LC-Sync</span>
          <span className="badge" style={{ backgroundColor: '#21262d', color: '#8b949e', fontSize: '10px' }}>v1.0</span>
        </div>
        <button
          onClick={openOptions}
          style={{ padding: '4px 8px', fontSize: '12px' }}
          title="Open Settings"
        >
          ⚙️ Settings
        </button>
      </div>

      {/* LeetCode Verification Status Banner */}
      {!settings.leetcodeVerified ? (
        <div
          style={{
            backgroundColor: 'rgba(255, 161, 22, 0.12)',
            border: '1px solid #ffa116',
            borderRadius: 'var(--radius-md)',
            padding: '8px 12px',
            fontSize: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <strong style={{ color: '#ffa116' }}>🌐 Verify LeetCode</strong>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              Connect your account to link live statistics.
            </div>
          </div>
          <button
            onClick={openOptions}
            style={{ padding: '3px 8px', fontSize: '11px', backgroundColor: '#ffa116', color: '#000', fontWeight: 600, border: 'none', cursor: 'pointer' }}
          >
            Verify
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--bg-secondary)',
            padding: '6px 12px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            fontSize: '11px',
          }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>LeetCode Profile</span>
          <span style={{ color: 'var(--accent-green)', fontWeight: 600 }}>
            ✓ @{settings.leetcodeProfileUsername}
          </span>
        </div>
      )}

      {/* GitHub Repository Status Pill */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: 'var(--bg-secondary)',
          padding: '8px 12px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-color)',
          fontSize: '12px',
        }}
      >
        <span style={{ color: 'var(--text-secondary)' }}>Destination Repo</span>
        {isConfigured ? (
          <span style={{ color: 'var(--accent-blue)', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
            {settings.github.owner}/{settings.github.repo}
          </span>
        ) : (
          <span style={{ color: 'var(--accent-yellow)', cursor: 'pointer' }} onClick={openOptions}>
            ⚠️ Configure Repo
          </span>
        )}
      </div>

      {/* Active Detected Submission Alert */}
      {draft ? (
        <div
          className="card"
          style={{
            border: '1px solid var(--accent-green)',
            backgroundColor: 'rgba(35, 134, 54, 0.08)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <span className="badge badge-easy" style={{ marginBottom: '6px' }}>Ready to Sync</span>
              <h4 style={{ fontSize: '14px', fontWeight: 600 }}>{draft.problemTitle}</h4>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Language: <span className="badge badge-lang">{draft.language}</span>
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button
              className="primary"
              style={{ flex: 1, fontSize: '12px' }}
              onClick={() => openTab('/review')}
            >
              Review & Sync →
            </button>
          </div>
        </div>
      ) : null}

      {/* Daily streak & goal */}
      {activity && (
        <div
          className="card"
          style={{ padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <div>
            <div style={{ fontSize: '20px', fontWeight: 700 }}>
              🔥 {activity.currentStreak}
              <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--text-secondary)' }}>
                {' '}day streak · best {activity.longestStreak}
              </span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {activity.goalMetToday
                ? '✓ Daily goal done — nice!'
                : `Solve ${activity.dailyGoal - activity.todayCount} more today to ${activity.currentStreak > 0 ? 'keep' : 'start'} your streak`}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: activity.goalMetToday ? 'var(--accent-green)' : 'var(--accent-yellow)',
              }}
            >
              {Math.min(activity.todayCount, activity.dailyGoal)}/{activity.dailyGoal}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>today</div>
          </div>
        </div>
      )}

      {/* Sync queue status + Retry all */}
      {(pendingCount > 0 || failedCount > 0 || retryMsg) && (
        <div
          className="card"
          style={{
            padding: '10px 12px',
            border: `1px solid ${failedCount > 0 ? 'var(--accent-red)' : 'var(--border-color)'}`,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
            <span>
              {failedCount > 0 && <strong style={{ color: 'var(--accent-red)' }}>{failedCount} failed</strong>}
              {failedCount > 0 && pendingCount > 0 && ' · '}
              {pendingCount > 0 && <span>{pendingCount} pending</span>}
              {failedCount === 0 && pendingCount === 0 && <span>Sync queue</span>}
            </span>
            <button
              onClick={retryAll}
              disabled={retrying || !isConfigured}
              style={{ padding: '3px 10px', fontSize: '11px' }}
            >
              {retrying ? 'Syncing…' : failedCount > 0 ? '↻ Retry all' : '⇪ Sync now'}
            </button>
          </div>
          {retryMsg && <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{retryMsg}</div>}
        </div>
      )}

      {/* Stats Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div
          className="card"
          style={{ padding: '12px', textAlign: 'center', cursor: 'pointer' }}
          onClick={() => openTab('/catalog')}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Tracked Problems</div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--accent-blue)' }}>
            {syncIndex?.totalProblems || 0}
          </div>
        </div>

        <div
          className="card"
          style={{ padding: '12px', textAlign: 'center', cursor: 'pointer' }}
          onClick={() => openTab('/revision')}
        >
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Reviews Due</div>
          <div
            style={{
              fontSize: '20px',
              fontWeight: 700,
              color: dueCount > 0 ? 'var(--accent-yellow)' : 'var(--accent-green)',
            }}
          >
            {dueCount}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <button
          className="primary"
          style={{ width: '100%' }}
          onClick={() => openTab()}
        >
          Open Dashboard & Journal
        </button>

        <button
          style={{ width: '100%', fontSize: '12px' }}
          onClick={() => openTab('/manual-import')}
        >
          Manual Solution Import
        </button>

        <button
          style={{ width: '100%', fontSize: '12px' }}
          onClick={() => openTab('/historical-import')}
        >
          📥 Import Historical Submissions
        </button>
      </div>

      {/* Footer Info */}
      <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
        Local-first • Secure GitHub Sync • Spaced Repetition
      </div>
    </div>
  );
};
