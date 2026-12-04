import React, { useState, useEffect } from 'react';
import { storage } from '../../core/storage/chrome-storage';
import { AppSettings, DEFAULT_SETTINGS } from '../../core/types/settings';
import { SyncIndex } from '../../core/types/sync-index';
import { SyncQueueItem } from '../../core/types/sync-queue';
import { SubmissionDraft, PlatformSubmission } from '../../core/types/submission';
import { RevisionQueueView } from './components/RevisionQueueView';
import { ProblemList } from './components/ProblemList';
import { NotesEditor } from './components/NotesEditor';
import { ManualImportModal } from './components/ManualImportModal';
import { SyncQueueStatus } from './components/SyncQueueStatus';
import { AnalyticsView } from './components/AnalyticsView';
import { HistoricalImportWizard } from './components/HistoricalImportWizard';
import { getReviewUrgency } from '../../core/revision/scheduler';
import {
  IconCalendar,
  IconList,
  IconChart,
  IconUpload,
  IconDownload,
  IconSettings,
  IconGitHub,
} from '../common/icons';

type Tab = 'revision' | 'catalog' | 'queue' | 'analytics';

export const DashboardApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('revision');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [syncIndex, setSyncIndex] = useState<SyncIndex>({
    schemaVersion: 2,
    lastUpdated: '',
    totalProblems: 0,
    totalSubmissions: 0,
    submissions: {},
    problems: {},
  });
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [draft, setDraft] = useState<SubmissionDraft | null>(null);

  // Modals state
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(null);
  const [showManualImport, setShowManualImport] = useState(false);
  const [showHistoricalImport, setShowHistoricalImport] = useState(false);
  const [importDraft, setImportDraft] = useState<PlatformSubmission | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAllData = async () => {
    const s = await storage.getSettings();
    const idx = await storage.getSyncIndex();
    const q = await storage.getSyncQueue();
    const d = await storage.getActiveDraft();

    setSettings(s);
    setSyncIndex(idx);
    setSyncQueue(q);
    setDraft(d);
    setLoading(false);
    return d;
  };

  useEffect(() => {
    loadAllData().then((loadedDraft) => {
      // Check hash for direct tab navigation
      const hash = window.location.hash;
      if (hash.includes('historical-import')) {
        setShowHistoricalImport(true);
      } else if (hash.includes('manual-import')) {
        setImportDraft(null);
        setShowManualImport(true);
      } else if (hash.includes('review') && loadedDraft) {
        // Only open review dialog if there is an actual detected draft awaiting review
        setImportDraft(loadedDraft);
        setShowManualImport(true);
      } else if (hash.includes('catalog')) {
        setActiveTab('catalog');
      } else if (hash.includes('revision')) {
        setActiveTab('revision');
      } else if (hash.includes('queue')) {
        setActiveTab('queue');
      } else if (hash.includes('analytics') || hash.includes('progress')) {
        setActiveTab('analytics');
      }
    });
  }, []);

  const openSettings = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open('options.html');
    }
  };

  const handleReviewDetected = () => {
    if (draft) {
      setImportDraft(draft);
      setShowManualImport(true);
    }
  };

  const handleOpenExplicitManualImport = () => {
    setImportDraft(null);
    setShowManualImport(true);
  };

  if (loading) {
    return <div style={{ padding: 40 }} className="faint">Loading…</div>;
  }

  const problemArray = Object.values(syncIndex.problems || {});
  const failedCount = syncQueue.filter((q) => q.status === 'Failed' || q.status === 'Needs Attention').length;
  const dueCount = problemArray.filter((p) => {
    const u = getReviewUrgency(p.nextReviewDate);
    return u.isOverdue || u.isDueToday;
  }).length;

  const nav: Array<{ id: Tab; label: string; icon: React.ReactNode; count?: number; alert?: boolean }> = [
    { id: 'revision', label: 'Today', icon: <IconCalendar />, count: dueCount || undefined },
    { id: 'catalog', label: 'Problems', icon: <IconList />, count: problemArray.length },
    { id: 'analytics', label: 'Progress', icon: <IconChart /> },
    { id: 'queue', label: 'Sync', icon: <IconUpload />, count: failedCount || undefined, alert: failedCount > 0 },
  ];

  const isConfigured = Boolean(settings.github.owner && settings.github.repo);

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside
        style={{
          width: 216,
          flexShrink: 0,
          borderRight: '1px solid var(--line)',
          padding: '16px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          position: 'sticky',
          top: 0,
          height: '100vh',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 8px' }}>
          <img src="icons/icon32.png" alt="" width={20} height={20} style={{ borderRadius: 5 }} />
          <span style={{ fontWeight: 600, letterSpacing: '-0.01em' }}>LC-Sync</span>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {nav.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="ghost"
                style={{
                  justifyContent: 'flex-start',
                  gap: 10,
                  padding: '6px 8px',
                  fontSize: 13,
                  background: active ? 'var(--bg-active)' : undefined,
                  color: active ? 'var(--text)' : undefined,
                }}
              >
                <span style={{ color: active ? 'var(--accent)' : 'var(--text-3)', display: 'flex' }}>{item.icon}</span>
                <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className="num"
                    style={{ fontSize: 11.5, color: item.alert ? 'var(--danger)' : 'var(--text-3)' }}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
          <button
            className="ghost"
            onClick={() => setShowHistoricalImport(true)}
            style={{ justifyContent: 'flex-start', gap: 10, padding: '6px 8px' }}
          >
            <IconDownload style={{ color: 'var(--text-3)' }} />
            Import history
          </button>
          <button
            className="ghost"
            onClick={openSettings}
            style={{ justifyContent: 'flex-start', gap: 10, padding: '6px 8px' }}
          >
            <IconSettings style={{ color: 'var(--text-3)' }} />
            Settings
          </button>
          <div
            style={{ padding: '10px 8px 0', marginTop: 8, borderTop: '1px solid var(--line)', fontSize: 11.5 }}
          >
            {isConfigured ? (
              <a
                href={`https://github.com/${settings.github.owner}/${settings.github.repo}`}
                target="_blank"
                rel="noreferrer"
                className="faint mono"
                style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}
                title="Open repository on GitHub"
              >
                <IconGitHub size={13} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {settings.github.owner}/{settings.github.repo}
                </span>
              </a>
            ) : (
              <a href="#" onClick={(e) => (e.preventDefault(), openSettings())} style={{ color: 'var(--accent)' }}>
                Set up GitHub repo
              </a>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: '28px 40px 60px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {draft && (
            <div
              className="notice"
              style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--text)' }}
            >
              <span style={{ width: 6, height: 6, borderRadius: 3, background: 'var(--accent)' }} />
              <span style={{ flex: 1 }}>
                Accepted submission waiting: <strong>{draft.problemTitle}</strong>{' '}
                <span className="badge badge-lang">{draft.language}</span>
              </span>
              <button className="primary sm" onClick={handleReviewDetected}>
                Review and sync
              </button>
            </div>
          )}

          {activeTab === 'revision' && (
            <RevisionQueueView
              problems={problemArray}
              onRefresh={loadAllData}
              onOpenProblem={(id) => setSelectedProblemId(id)}
            />
          )}

          {activeTab === 'catalog' && (
            <ProblemList
              problems={problemArray}
              onOpenProblem={(id) => setSelectedProblemId(id)}
              onOpenManualImport={handleOpenExplicitManualImport}
            />
          )}

          {activeTab === 'analytics' && <AnalyticsView syncIndex={syncIndex} onRefresh={loadAllData} />}

          {activeTab === 'queue' && <SyncQueueStatus queue={syncQueue} onRefresh={loadAllData} />}
        </div>
      </main>

      {/* Notes Editor Modal */}
      {selectedProblemId && (
        <NotesEditor
          problemId={selectedProblemId}
          onClose={() => setSelectedProblemId(null)}
          onUpdated={loadAllData}
        />
      )}

      {/* Manual Import Modal */}
      {showManualImport && (
        <ManualImportModal
          initialDraft={importDraft}
          onClose={() => {
            setShowManualImport(false);
            setImportDraft(null);
          }}
          onSuccess={loadAllData}
        />
      )}

      {/* Historical Import Wizard Modal */}
      {showHistoricalImport && (
        <HistoricalImportWizard
          settings={settings}
          syncIndex={syncIndex}
          onClose={() => setShowHistoricalImport(false)}
          onImportComplete={loadAllData}
        />
      )}
    </div>
  );
};
