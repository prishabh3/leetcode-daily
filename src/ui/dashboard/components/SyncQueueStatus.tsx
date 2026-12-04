import React, { useState } from 'react';
import { SyncQueueItem } from '../../../core/types/sync-queue';
import { syncQueueManager } from '../../../core/sync/sync-queue-manager';
import { storage } from '../../../core/storage/chrome-storage';
import { GitHubClient } from '../../../core/github/client';
import { IconRefresh, IconX } from '../../common/icons';

interface Props {
  queue: SyncQueueItem[];
  onRefresh: () => void;
}

const STATUS_STYLE: Record<SyncQueueItem['status'], { label: string; color: string }> = {
  Synced: { label: 'Synced', color: 'var(--success)' },
  Syncing: { label: 'Syncing', color: 'var(--accent)' },
  Pending: { label: 'Pending', color: 'var(--text-3)' },
  Failed: { label: 'Failed', color: 'var(--danger)' },
  'Needs Attention': { label: 'Needs attention', color: 'var(--danger)' },
};

function timeAgo(iso: string): string {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Date(iso).toLocaleDateString();
}

export const SyncQueueStatus: React.FC<Props> = ({ queue, onRefresh }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const failed = queue.filter((q) => q.status === 'Failed' || q.status === 'Needs Attention').length;
  const pending = queue.filter((q) => q.status === 'Pending').length;

  const handleProcessAll = async () => {
    setIsProcessing(true);
    try {
      const settings = (await storage.getSettings()).github;
      if (settings.token && settings.owner && settings.repo) {
        await syncQueueManager.retryAll(new GitHubClient(settings));
      }
      onRefresh();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRetry = async (id: string) => {
    try {
      const settings = (await storage.getSettings()).github;
      const client = settings.token ? new GitHubClient(settings) : undefined;
      await syncQueueManager.retryItem(id, client);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemove = async (id: string) => {
    await syncQueueManager.removeItem(id);
    onRefresh();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <header style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <div className="eyebrow">GitHub</div>
          <h1 className="page-title" style={{ marginTop: 4 }}>Sync</h1>
          <div className="faint" style={{ marginTop: 2 }}>
            {failed > 0
              ? `${failed} failed · retried automatically every 15 minutes`
              : pending > 0
              ? `${pending} waiting`
              : 'Everything is up to date'}
          </div>
        </div>
        <button onClick={handleProcessAll} disabled={isProcessing || failed + pending === 0}>
          <IconRefresh size={14} />
          {isProcessing ? 'Syncing…' : failed > 0 ? 'Retry all' : 'Sync now'}
        </button>
      </header>

      {queue.length === 0 ? (
        <div
          className="faint"
          style={{ padding: '40px 0', textAlign: 'center', border: '1px dashed var(--line-strong)', borderRadius: 8 }}
        >
          Nothing synced yet. Accepted LeetCode submissions will appear here.
        </div>
      ) : (
        <div className="rows" style={{ borderTop: '1px solid var(--line)' }}>
          {queue.map((item) => {
            const st = STATUS_STYLE[item.status] || STATUS_STYLE.Failed;
            const isDuplicateNote = item.status === 'Synced' && item.error;
            return (
              <div key={item.id} className="row" style={{ alignItems: 'flex-start', padding: '11px 10px' }}>
                <span
                  title={st.label}
                  style={{ width: 7, height: 7, borderRadius: 4, background: st.color, marginTop: 6, flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 500 }}>{item.submission.problemTitle}</span>
                    <span className="faint mono" style={{ fontSize: 11.5 }}>{item.submission.language}</span>
                  </div>
                  <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>
                    <span style={{ color: st.color }}>{st.label}</span> · {timeAgo(item.createdAt)}
                    {item.attemptCount > 1 && ` · ${item.attemptCount} attempts`}
                    {item.commitSha && (
                      <>
                        {' · '}
                        <span className="mono">{item.commitSha.slice(0, 7)}</span>
                      </>
                    )}
                  </div>
                  {item.error && (
                    <div
                      style={{
                        fontSize: 12,
                        marginTop: 4,
                        color: isDuplicateNote ? 'var(--text-3)' : 'var(--danger)',
                      }}
                    >
                      {isDuplicateNote ? 'Already in the repo. Nothing new to commit.' : item.error}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(item.status === 'Failed' || item.status === 'Needs Attention') && (
                    <button className="sm" onClick={() => handleRetry(item.id)}>
                      Retry
                    </button>
                  )}
                  <button className="icon" onClick={() => handleRemove(item.id)} title="Remove from list" aria-label="Remove">
                    <IconX size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
