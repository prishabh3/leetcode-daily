import React, { useState, useEffect } from 'react';
import { storage } from '../../core/storage/chrome-storage';
import { AppSettings, DEFAULT_SETTINGS } from '../../core/types/settings';
import { SubmissionDraft } from '../../core/types/submission';
import { SyncIndex } from '../../core/types/sync-index';
import { getReviewUrgency } from '../../core/revision/scheduler';
import { computeActivityStats, ActivityStats } from '../../core/stats/streak';
import { SyncQueueItem } from '../../core/types/sync-queue';
import { IconSettings, IconChevronRight, IconRefresh } from '../common/icons';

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
        setRetryMsg('Could not reach the background worker.');
      } else if (!res?.success) {
        setRetryMsg(res?.error || 'Retry failed.');
      } else {
        const left = (res.summary?.failed || 0) + (res.summary?.needsAttention || 0);
        setRetryMsg(left === 0 ? 'All synced.' : `${left} still failing. See the dashboard.`);
      }
    });
  };

  const isConfigured = Boolean(settings.github.token && settings.github.owner && settings.github.repo);

  if (loading) {
    return <div style={{ width: 320, padding: 20 }} className="faint">Loading…</div>;
  }

  const goal = activity?.dailyGoal ?? 1;
  const today = Math.min(activity?.todayCount ?? 0, goal);

  return (
    <div style={{ width: 320, display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 12px 4px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img src="icons/icon32.png" alt="" width={18} height={18} style={{ borderRadius: 4 }} />
          <span style={{ fontWeight: 600, letterSpacing: '-0.01em' }}>LC-Sync</span>
        </div>
        <button className="icon" onClick={openOptions} title="Settings" aria-label="Settings">
          <IconSettings />
        </button>
      </div>

      {/* Streak */}
      {activity && (
        <div style={{ padding: '10px 16px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span className="num" style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1 }}>
              {activity.currentStreak}
            </span>
            <span className="muted">day streak</span>
            <span className="faint num" style={{ marginLeft: 'auto', fontSize: 12 }}>
              best {activity.longestStreak}
            </span>
          </div>

          {/* Goal segments */}
          <div style={{ display: 'flex', gap: 3, marginTop: 12 }}>
            {Array.from({ length: goal }, (_, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 4,
                  borderRadius: 2,
                  background: i < today ? 'var(--accent)' : 'var(--bg-active)',
                }}
              />
            ))}
          </div>
          <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
            {activity.goalMetToday ? (
              <>Today's goal done</>
            ) : (
              <>
                <span className="num">{today}</span> of <span className="num">{goal}</span> today ·{' '}
                {activity.currentStreak > 0 ? 'keep it going' : 'start a streak'}
              </>
            )}
          </div>
        </div>
      )}

      <hr className="divider" />

      {/* Rows */}
      <div className="rows" style={{ padding: 6 }}>
        {draft && (
          <div className="row clickable" onClick={() => openTab('/review')} style={{ borderBottom: 0 }}>
            <span style={{ width: 6, height: 6, borderRadius: 3, background: 'var(--accent)' }} />
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Review <strong>{draft.problemTitle}</strong>
            </span>
            <IconChevronRight className="faint" />
          </div>
        )}

        <div className="row clickable" onClick={() => openTab('/revision')} style={{ borderBottom: 0 }}>
          <span style={{ flex: 1 }}>Due for review</span>
          <span className="num" style={{ color: dueCount > 0 ? 'var(--accent)' : 'var(--text-3)', fontWeight: 600 }}>
            {dueCount}
          </span>
          <IconChevronRight className="faint" />
        </div>

        <div className="row clickable" onClick={() => openTab('/catalog')} style={{ borderBottom: 0 }}>
          <span style={{ flex: 1 }}>Problems tracked</span>
          <span className="num muted">{syncIndex?.totalProblems || 0}</span>
          <IconChevronRight className="faint" />
        </div>

        {(failedCount > 0 || pendingCount > 0) && (
          <div className="row" style={{ borderBottom: 0 }}>
            <span style={{ flex: 1 }}>
              {failedCount > 0 ? (
                <span style={{ color: 'var(--danger)' }}>
                  <span className="num">{failedCount}</span> failed sync{failedCount === 1 ? '' : 's'}
                </span>
              ) : (
                <>
                  <span className="num">{pendingCount}</span> waiting to sync
                </>
              )}
            </span>
            <button className="sm" onClick={retryAll} disabled={retrying || !isConfigured}>
              <IconRefresh size={13} />
              {retrying ? 'Syncing' : failedCount > 0 ? 'Retry' : 'Sync'}
            </button>
          </div>
        )}
        {retryMsg && (
          <div className="faint" style={{ fontSize: 12, padding: '0 10px 6px' }}>
            {retryMsg}
          </div>
        )}
      </div>

      <hr className="divider" />

      {/* Account + actions */}
      <div style={{ padding: '12px 16px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, gap: 8 }}>
          {settings.leetcodeVerified && settings.leetcodeProfileUsername ? (
            <span className="muted">@{settings.leetcodeProfileUsername}</span>
          ) : (
            <a href="#" onClick={(e) => (e.preventDefault(), openOptions())} style={{ color: 'var(--accent)' }}>
              Connect LeetCode
            </a>
          )}
          {isConfigured ? (
            <span className="faint mono" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {settings.github.owner}/{settings.github.repo}
            </span>
          ) : (
            <a href="#" onClick={(e) => (e.preventDefault(), openOptions())} style={{ color: 'var(--accent)' }}>
              Set up GitHub repo
            </a>
          )}
        </div>

        <button className="primary" style={{ width: '100%', padding: '7px 12px' }} onClick={() => openTab()}>
          Open dashboard
        </button>

        <div style={{ display: 'flex', gap: 6 }}>
          <button className="ghost sm" style={{ flex: 1 }} onClick={() => openTab('/manual-import')}>
            Add solution
          </button>
          <button className="ghost sm" style={{ flex: 1 }} onClick={() => openTab('/historical-import')}>
            Import history
          </button>
        </div>
      </div>
    </div>
  );
};
