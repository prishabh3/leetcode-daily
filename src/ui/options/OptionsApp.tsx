import React, { useState, useEffect } from 'react';
import { storage } from '../../core/storage/chrome-storage';
import { AppSettings, DEFAULT_SETTINGS } from '../../core/types/settings';
import { GitHubClient, RepoTestResult } from '../../core/github/client';
import { getSolutionFilePath } from '../../core/sync/path-sanitizer';
import { extractLeetCodeUsername, verifyLeetCodeUsername } from '../../core/leetcode/profile-validator';
import { LeetCodeHistoricalAdapter } from '../../core/leetcode/historical-adapter';

export const OptionsApp: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [showToken, setShowToken] = useState(false);
  const [testResult, setTestResult] = useState<RepoTestResult | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [lcVerification, setLcVerification] = useState<{
    checking: boolean;
    result?: string;
    isError?: boolean;
    stats?: any;
  }>({ checking: false });
  const [isDetectingSession, setIsDetectingSession] = useState(false);
  const [waitingForLogin, setWaitingForLogin] = useState(false);

  const loadSettingsAndCheckSession = async (silent: boolean = false) => {
    const s = await storage.getSettings();
    setSettings(s);
    if (!silent && !s.leetcodeProfileUsername) {
      checkLeetCodeSession(true);
    }
  };

  useEffect(() => {
    loadSettingsAndCheckSession();

    const onFocus = () => {
      // Auto-detect session when returning from LeetCode login tab
      checkLeetCodeSession(true);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const checkLeetCodeSession = async (silent: boolean = false) => {
    if (!silent) setIsDetectingSession(true);
    try {
      // Always read the latest persisted settings: this function is also called from
      // a window focus listener registered on mount, whose closure only sees the
      // initial DEFAULT_SETTINGS. Merging into that stale copy wiped the GitHub config.
      const current = await storage.getSettings();
      const site = current.leetcodeSite || 'us';
      const baseUrl = site === 'cn' ? 'https://leetcode.cn' : 'https://leetcode.com';
      const adapter = new LeetCodeHistoricalAdapter(baseUrl);
      const identity = await adapter.checkAuthenticatedIdentity();

      if (identity.status === 'CONNECTED' && identity.username) {
        const clean = extractLeetCodeUsername(identity.username) || identity.username;
        const profileUrl = `https://${site === 'cn' ? 'leetcode.cn' : 'leetcode.com'}/u/${clean}/`;
        const latest = await storage.getSettings();
        const updated: AppSettings = {
          ...latest,
          leetcodeProfileUsername: clean,
          leetcodeProfileUrl: profileUrl,
          leetcodeVerified: true,
          leetcodeSite: site,
          leetcodeAccountStats: identity.stats,
          leetcodeConnection: identity,
        };
        setSettings(updated);
        await storage.saveSettings(updated);
        setWaitingForLogin(false);
        if (!silent) {
          setLcVerification({
            checking: false,
            isError: false,
            result: `✓ Connected as @${clean}! ${identity.stats ? `(${identity.stats.totalSolved} solved)` : ''}`,
            stats: identity.stats,
          });
        }
      } else if (identity.status === 'EXPIRED') {
        if (!silent) {
          setLcVerification({
            checking: false,
            isError: true,
            result: 'Session expired or not logged in. Click "Connect LeetCode" to log in.',
          });
        }
      } else if (identity.status === 'ERROR') {
        if (!silent) {
          setLcVerification({
            checking: false,
            isError: true,
            result: `Connection error: ${identity.error}`,
          });
        }
      }
    } catch (err: any) {
      if (!silent) {
        setLcVerification({
          checking: false,
          isError: true,
          result: `Failed to detect session: ${err.message}`,
        });
      }
    } finally {
      if (!silent) setIsDetectingSession(false);
    }
  };

  const handleConnectLeetCode = () => {
    const site = settings.leetcodeSite || 'us';
    const loginUrl = site === 'cn' ? 'https://leetcode.cn/accounts/login/' : 'https://leetcode.com/accounts/login/';
    setWaitingForLogin(true);
    setLcVerification({
      checking: false,
      isError: false,
      result: 'Opening LeetCode in a new tab. Please sign in, then return here to complete connection.',
    });

    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url: loginUrl });
    } else {
      window.open(loginUrl, '_blank');
    }
  };

  const handleDisconnectLeetCode = async () => {
    const updated: AppSettings = {
      ...settings,
      leetcodeVerified: false,
      leetcodeConnection: undefined,
      leetcodeAccountStats: undefined,
    };
    setSettings(updated);
    await storage.saveSettings(updated);
    setLcVerification({
      checking: false,
      isError: false,
      result: 'Disconnected LeetCode session.',
    });
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanLcUsername = extractLeetCodeUsername(settings.leetcodeProfileUsername) || '';
    const site = settings.leetcodeSite || 'us';
    const profileUrl = cleanLcUsername ? `https://${site === 'cn' ? 'leetcode.cn' : 'leetcode.com'}/u/${cleanLcUsername}/` : '';
    const updatedSettings: AppSettings = {
      ...settings,
      leetcodeProfileUsername: cleanLcUsername,
      leetcodeProfileUrl: profileUrl,
      leetcodeSite: site,
      leetcodeVerified: cleanLcUsername ? settings.leetcodeVerified : false,
      // Written by the background worker; don't clobber it with this page's older copy
      lastSyncInfo: (await storage.getSettings()).lastSyncInfo,
    };
    setSettings(updatedSettings);
    await storage.saveSettings(updatedSettings);
    setSaveStatus('Saved');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  const handleVerifyLeetCodeProfile = async () => {
    const raw = settings.leetcodeProfileUsername?.trim();
    if (!raw) {
      setLcVerification({
        checking: false,
        isError: true,
        result: 'Please enter a LeetCode username or profile URL first.',
      });
      return;
    }
    const clean = extractLeetCodeUsername(raw);
    if (!clean) {
      setLcVerification({
        checking: false,
        isError: true,
        result: 'Invalid username format. Must be 3–30 letters/numbers/hyphens/underscores.',
      });
      return;
    }

    setLcVerification({ checking: true });
    try {
      const site = settings.leetcodeSite || 'us';
      const res = await verifyLeetCodeUsername(clean, site);
      if (res.valid && res.username) {
        setLcVerification({
          checking: false,
          isError: false,
          result: `✓ Account verified: "${res.username}" exists on LeetCode! ${res.stats ? `(${res.stats.totalSolved} solved)` : ''}`,
          stats: res.stats,
        });
        const updated: AppSettings = {
          ...settings,
          leetcodeProfileUsername: res.username,
          leetcodeVerified: true,
          leetcodeAccountStats: res.stats,
          leetcodeProfileUrl: `https://${site === 'cn' ? 'leetcode.cn' : 'leetcode.com'}/u/${res.username}/`,
        };
        setSettings(updated);
        await storage.saveSettings(updated);
      } else {
        setLcVerification({
          checking: false,
          isError: true,
          result: `✗ ${res.error || 'User not found on LeetCode.'}`,
        });
        setSettings((prev) => ({ ...prev, leetcodeVerified: false }));
      }
    } catch (err: any) {
      setLcVerification({
        checking: false,
        isError: true,
        result: `✗ Verification error: ${err.message}`,
      });
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const client = new GitHubClient(settings.github);
      const res = await client.testConnection();
      setTestResult(res);
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Connection test failed',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleReset = async () => {
    if (!resetConfirm) {
      setResetConfirm(true);
      return;
    }
    await storage.clear();
    setSettings(DEFAULT_SETTINGS);
    setResetConfirm(false);
    setSaveStatus('Local data reset');
    setTimeout(() => setSaveStatus(null), 4000);
  };

  const samplePath = getSolutionFilePath(
    '1',
    'two-sum',
    'cpp',
    'solution',
    settings.github.defaultPathPrefix
  );

  const setGithub = (patch: Partial<AppSettings['github']>) =>
    setSettings({ ...settings, github: { ...settings.github, ...patch } });
  const setPrefs = (patch: Partial<AppSettings['preferences']>) =>
    setSettings({ ...settings, preferences: { ...settings.preferences, ...patch } });

  const sections = [
    { id: 'leetcode', label: 'LeetCode' },
    { id: 'github', label: 'GitHub' },
    { id: 'commits', label: 'Commits' },
    { id: 'routine', label: 'Daily routine' },
    { id: 'data', label: 'Data' },
  ];

  const connected = Boolean(settings.leetcodeVerified && settings.leetcodeProfileUsername);
  const parsedHandle = extractLeetCodeUsername(settings.leetcodeProfileUsername);
  const stats = settings.leetcodeAccountStats;
  const last = settings.lastSyncInfo;

  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 48, padding: '40px 32px 0' }}>
      {/* Section nav */}
      <aside style={{ width: 160, flexShrink: 0, position: 'sticky', top: 40, alignSelf: 'flex-start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
          <img src="icons/icon32.png" alt="" width={20} height={20} style={{ borderRadius: 5 }} />
          <span style={{ fontWeight: 600 }}>Settings</span>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {sections.map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className="muted"
              style={{ textDecoration: 'none', padding: '5px 8px', borderRadius: 6, fontSize: 13 }}
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              {sec.label}
            </a>
          ))}
        </nav>
      </aside>

      <form onSubmit={handleSave} style={{ width: 640, maxWidth: '100%', paddingBottom: 100 }}>
        {/* LeetCode */}
        <Section id="leetcode" title="LeetCode" description="Your account is used for stats in the README and to look up topic tags.">
          <Field label="Site">
            <select
              value={settings.leetcodeSite || 'us'}
              onChange={(e) => setSettings({ ...settings, leetcodeSite: e.target.value as 'us' | 'cn' })}
              style={{ width: 'auto' }}
            >
              <option value="us">leetcode.com</option>
              <option value="cn">leetcode.cn</option>
            </select>
          </Field>

          <Field label="Account">
            {connected ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 7, height: 7, borderRadius: 4, background: 'var(--success)' }} />
                    <strong>@{settings.leetcodeProfileUsername}</strong>
                  </div>
                  {stats && (
                    <div className="faint num" style={{ fontSize: 12, marginTop: 2, paddingLeft: 15 }}>
                      {stats.totalSolved} solved · {stats.easySolved} easy · {stats.mediumSolved} medium · {stats.hardSolved} hard
                      {stats.ranking ? ` · rank ${Number(stats.ranking).toLocaleString()}` : ''}
                    </div>
                  )}
                </div>
                <button type="button" className="sm" onClick={() => checkLeetCodeSession(false)} disabled={isDetectingSession}>
                  {isDetectingSession ? 'Refreshing…' : 'Refresh'}
                </button>
                <button type="button" className="sm ghost" onClick={handleDisconnectLeetCode}>
                  Disconnect
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="primary sm" onClick={handleConnectLeetCode}>
                  {waitingForLogin ? 'Waiting for sign-in…' : 'Sign in with LeetCode'}
                </button>
                <button type="button" className="sm" onClick={() => checkLeetCodeSession(false)} disabled={isDetectingSession}>
                  {isDetectingSession ? 'Checking…' : "I'm already signed in"}
                </button>
              </div>
            )}
          </Field>

          {settings.leetcodeConnection?.username &&
            settings.leetcodeProfileUsername &&
            settings.leetcodeConnection.username.toLowerCase() !== settings.leetcodeProfileUsername.toLowerCase() && (
              <div className="notice" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--warning)', marginBottom: 12 }}>
                <span style={{ flex: 1 }}>
                  Profile @{settings.leetcodeProfileUsername} doesn't match the signed-in account @
                  {settings.leetcodeConnection.username}.
                </span>
                <button
                  type="button"
                  className="sm"
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      leetcodeProfileUsername: settings.leetcodeConnection!.username,
                      leetcodeVerified: true,
                      leetcodeAccountStats: settings.leetcodeConnection!.stats,
                    }))
                  }
                >
                  Use signed-in account
                </button>
              </div>
            )}

          <Field label="Username" hint="Or paste your profile URL.">
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="username"
                value={settings.leetcodeProfileUsername || ''}
                onChange={(e) => setSettings({ ...settings, leetcodeProfileUsername: e.target.value })}
                className="mono"
              />
              <button
                type="button"
                onClick={handleVerifyLeetCodeProfile}
                disabled={lcVerification.checking || !settings.leetcodeProfileUsername?.trim()}
              >
                {lcVerification.checking ? 'Checking…' : 'Verify'}
              </button>
            </div>
            {parsedHandle && parsedHandle !== settings.leetcodeProfileUsername?.trim() && (
              <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>
                Will use <span className="mono">{parsedHandle}</span>
              </div>
            )}
            {lcVerification.result && (
              <div
                style={{
                  fontSize: 12,
                  marginTop: 6,
                  color: lcVerification.isError ? 'var(--danger)' : 'var(--success)',
                }}
              >
                {lcVerification.result.replace(/^[✓✗]\s*/, '')}
              </div>
            )}
          </Field>
          <p className="faint" style={{ fontSize: 12 }}>
            LC-Sync never asks for your password. It reads your public profile using the browser session you already have.
          </p>
        </Section>

        {/* GitHub */}
        <Section
          id="github"
          title="GitHub"
          description={
            <>
              Use a fine-grained token limited to your solutions repo with <span className="mono">Contents: read and write</span>.
              It's stored only in this browser.
            </>
          }
        >
          <Field label="Access token">
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type={showToken ? 'text' : 'password'}
                placeholder="github_pat_…"
                value={settings.github.token}
                onChange={(e) => setGithub({ token: e.target.value })}
                className="mono"
              />
              <button type="button" onClick={() => setShowToken(!showToken)} style={{ width: 64 }}>
                {showToken ? 'Hide' : 'Show'}
              </button>
            </div>
          </Field>

          <Field label="Repository">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="text"
                placeholder="owner"
                value={settings.github.owner}
                onChange={(e) => setGithub({ owner: e.target.value })}
                className="mono"
              />
              <span className="faint">/</span>
              <input
                type="text"
                placeholder="leetcode-daily"
                value={settings.github.repo}
                onChange={(e) => setGithub({ repo: e.target.value })}
                className="mono"
              />
            </div>
          </Field>

          <Field label="Branch">
            <input
              type="text"
              placeholder="main"
              value={settings.github.branch}
              onChange={(e) => setGithub({ branch: e.target.value })}
              className="mono"
              style={{ width: 200 }}
            />
          </Field>

          <Field label="Folder" hint={<>Files go to <span className="mono">{samplePath}</span></>}>
            <input
              type="text"
              placeholder="solutions"
              value={settings.github.defaultPathPrefix}
              onChange={(e) => setGithub({ defaultPathPrefix: e.target.value })}
              className="mono"
              style={{ width: 200 }}
            />
          </Field>

          <Field label="">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting || !settings.github.token || !settings.github.owner || !settings.github.repo}
              >
                {isTesting ? 'Testing…' : 'Test connection'}
              </button>
              {testResult && (
                <span style={{ fontSize: 12.5, color: testResult.success ? 'var(--success)' : 'var(--danger)' }}>
                  {testResult.message}
                </span>
              )}
            </div>
          </Field>

          {last && (
            <Field label="Last sync">
              <div style={{ fontSize: 12.5 }}>
                <span
                  style={{
                    color:
                      last.status === 'failed' ? 'var(--danger)' : last.status === 'synced' ? 'var(--success)' : 'var(--text-2)',
                  }}
                >
                  {last.status === 'synced' ? 'Synced' : last.status === 'duplicate' ? 'Already up to date' : 'Failed'}
                </span>
                {' · '}
                {last.problemTitle || 'solution'}
                {last.commitSha && (
                  <span className="faint mono"> · {last.commitSha.slice(0, 7)}</span>
                )}
                <div className="faint" style={{ fontSize: 12 }}>
                  {new Date(last.timestamp).toLocaleString()}
                  {last.status === 'failed' && last.error ? ` · ${last.error}` : ''}
                </div>
              </div>
            </Field>
          )}
        </Section>

        {/* Commits */}
        <Section id="commits" title="Commits" description="How synced solutions show up in your repository.">
          <Field label="Author" hint="Optional. Defaults to the token's account.">
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="Name"
                value={settings.github.authorName || ''}
                onChange={(e) => setGithub({ authorName: e.target.value })}
              />
              <input
                type="text"
                placeholder="Email"
                value={settings.github.authorEmail || ''}
                onChange={(e) => setGithub({ authorEmail: e.target.value })}
              />
            </div>
          </Field>

          <Toggle
            label="Sync automatically on Accepted"
            hint="Commit in the background as soon as LeetCode accepts a submission."
            checked={settings.preferences.autoSyncOnAccepted}
            onChange={(v) => setPrefs({ autoSyncOnAccepted: v })}
          />
          <Toggle
            label="Review before syncing"
            hint="Open a review screen first so you can add notes and complexity."
            checked={settings.preferences.reviewBeforeSync}
            onChange={(v) => setPrefs({ reviewBeforeSync: v })}
          />
          <Toggle
            label="Update README"
            checked={settings.preferences.generateReadme}
            onChange={(v) => setPrefs({ generateReadme: v })}
          />
          <Toggle
            label="Update progress graphic"
            hint="assets/progress.svg"
            checked={settings.preferences.generateProgressSvg}
            onChange={(v) => setPrefs({ generateProgressSvg: v })}
          />
        </Section>

        {/* Daily routine */}
        <Section id="routine" title="Daily routine" description="A daily goal builds your streak. The reminder only fires when there's something to do.">
          <Field label="Daily goal">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="number"
                min={1}
                max={20}
                value={settings.preferences.dailyGoal ?? 1}
                onChange={(e) => setPrefs({ dailyGoal: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })}
                className="num"
                style={{ width: 72 }}
              />
              <span className="muted">problems per day</span>
            </div>
          </Field>

          <Toggle
            label="Daily reminder"
            hint="Skipped when today's goal is met and nothing is due."
            checked={settings.preferences.reminderEnabled ?? true}
            onChange={(v) => setPrefs({ reminderEnabled: v })}
          />
          <Field label="Remind me at">
            <select
              value={settings.preferences.reminderHour ?? 20}
              disabled={!(settings.preferences.reminderEnabled ?? true)}
              onChange={(e) => setPrefs({ reminderHour: Number(e.target.value) })}
              style={{ width: 'auto' }}
              className="num"
            >
              {Array.from({ length: 24 }, (_, h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </Field>
        </Section>

        {/* Data */}
        <Section id="data" title="Data">
          <Field label="Import history" hint="Backfill past accepted submissions from your LeetCode account.">
            <button
              type="button"
              onClick={() => {
                const url =
                  typeof chrome !== 'undefined' && chrome.runtime?.getURL
                    ? chrome.runtime.getURL('dashboard.html#/historical-import')
                    : 'dashboard.html#/historical-import';
                window.open(url, '_blank');
              }}
            >
              Open importer
            </button>
          </Field>
          <Field label="Reset" hint="Clears settings, token, queue and cache in this browser. Your GitHub repo is not touched.">
            <button type="button" className="danger" onClick={handleReset}>
              {resetConfirm ? 'Click again to confirm' : 'Reset local data'}
            </button>
          </Field>
        </Section>

        {/* Sticky save bar */}
        <div
          style={{
            position: 'fixed',
            left: 0,
            right: 0,
            bottom: 0,
            background: 'var(--bg)',
            borderTop: '1px solid var(--line)',
            padding: '12px 32px',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div style={{ width: 640 + 160 + 48, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
            {saveStatus && <span style={{ color: 'var(--success)', fontSize: 12.5 }}>{saveStatus}</span>}
            <button type="submit" className="primary" style={{ padding: '6px 18px' }}>
              Save changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

const Section: React.FC<{ id: string; title: string; description?: React.ReactNode; children: React.ReactNode }> = ({
  id,
  title,
  description,
  children,
}) => (
  <section id={id} style={{ paddingBottom: 28, marginBottom: 28, borderBottom: '1px solid var(--line)', scrollMarginTop: 40 }}>
    <h2 style={{ fontSize: 15, fontWeight: 600 }}>{title}</h2>
    {description && (
      <p className="muted" style={{ fontSize: 12.5, marginTop: 4, maxWidth: 520 }}>
        {description}
      </p>
    )}
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 18 }}>{children}</div>
  </section>
);

const Field: React.FC<{ label: string; hint?: React.ReactNode; children: React.ReactNode }> = ({ label, hint, children }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 16, alignItems: 'start' }}>
    <div style={{ paddingTop: 6 }}>
      <div style={{ fontSize: 12.5, fontWeight: 500 }}>{label}</div>
    </div>
    <div>
      {children}
      {hint && (
        <div className="faint" style={{ fontSize: 12, marginTop: 4 }}>
          {hint}
        </div>
      )}
    </div>
  </div>
);

const Toggle: React.FC<{ label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }> = ({
  label,
  hint,
  checked,
  onChange,
}) => (
  <label style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 16, cursor: 'pointer' }}>
    <span />
    <span style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ marginTop: 3 }} />
      <span>
        <span style={{ fontSize: 13 }}>{label}</span>
        {hint && (
          <span className="faint" style={{ display: 'block', fontSize: 12 }}>
            {hint}
          </span>
        )}
      </span>
    </span>
  </label>
);
