import {
  extractLeetCodePageData,
  extractCodeFromDom,
  detectSubmissionVerdict,
} from './leetcode-extractor';
import { PlatformSubmission } from '../core/types/submission';
import { parseLeetCodeUrl } from '../core/utils/url-parser';

export type SubmissionLifecycleState =
  | 'IDLE'
  | 'WAITING_FOR_VERDICT'
  | 'ACCEPTED'
  | 'EXTRACTING'
  | 'SYNCING'
  | 'SYNCED'
  | 'FAILED'
  | 'NEEDS_MANUAL_ACTION';

export type SubmissionCallback = (
  submission: PlatformSubmission,
  onResult: (result: SyncFeedback) => void
) => void;

export interface SyncFeedback {
  success: boolean;
  status: 'SYNCED' | 'FAILED' | 'QUEUED_FOR_REVIEW';
  commitSha?: string;
  isDuplicate?: boolean;
  problemTitle?: string;
  problemId?: string;
  repo?: string;
  error?: string;
  actionRequired?: 'OPEN_SETTINGS' | 'RETRY' | 'MANUAL_IMPORT' | 'REFRESH_PAGE';
}

const SYNC_FEEDBACK_TIMEOUT_MS = 40000;

// Floating badge palette (matches the extension's "quiet" theme; always dark on LeetCode)
const BADGE = {
  bg: '#141416',
  line: '#2c2c31',
  text: '#ececee',
  subtle: '#a0a0a8',
  muted: '#6c6c74',
  accent: '#f0a63a',
  success: '#4cb38a',
  danger: '#e5585d',
};
const BADGE_BUTTON =
  'padding:3px 9px;font-family:inherit;font-weight:500;font-size:11.5px;line-height:1.4;background:#1f1f23;border:1px solid #2c2c31;color:#ececee;border-radius:6px;cursor:pointer;';
const BADGE_BUTTON_PRIMARY =
  'padding:3px 10px;font-family:inherit;font-weight:600;font-size:11.5px;line-height:1.4;background:#f0a63a;border:1px solid transparent;color:#1b1203;border-radius:6px;cursor:pointer;margin-left:2px;';

function ensureBadgeKeyframes(): void {
  if (document.getElementById('lc-sync-badge-style')) return;
  const style = document.createElement('style');
  style.id = 'lc-sync-badge-style';
  style.textContent =
    '@keyframes lcsync-pulse{from{opacity:.35}to{opacity:1}}#lc-sync-floating-badge button:hover{filter:brightness(1.15)}#lc-sync-floating-badge:hover{opacity:1!important}';
  document.head.appendChild(style);
}

// --- Solve timer: time from opening a problem to its accepted submission ---
const TIMER_PREFIX = 'lc_sync_timer_';
const TIMER_STALE_MS = 12 * 60 * 60 * 1000; // an older start is a previous session
const MAX_SOLVE_SECONDS = 6 * 60 * 60; // ignore implausible durations

export function startSolveTimer(slug: string, now: number = Date.now()): void {
  if (!slug) return;
  try {
    const key = TIMER_PREFIX + slug;
    const existing = Number(window.localStorage.getItem(key));
    if (!existing || now - existing > TIMER_STALE_MS) {
      window.localStorage.setItem(key, String(now));
    }
  } catch {
    // storage unavailable (privacy mode): no timing
  }
}

/** Returns elapsed seconds for the slug and clears its timer, or undefined if not measurable. */
export function takeSolveSeconds(slug: string, now: number = Date.now()): number | undefined {
  try {
    const key = TIMER_PREFIX + slug;
    const start = Number(window.localStorage.getItem(key));
    window.localStorage.removeItem(key);
    if (!start) return undefined;
    const secs = Math.round((now - start) / 1000);
    return secs > 0 && secs <= MAX_SOLVE_SECONDS ? secs : undefined;
  } catch {
    return undefined;
  }
}

/** "How did it go?" choices shown after a sync, mapped to the 1–5 confidence scale. */
export const RATING_CHOICES: Array<{ label: string; rating: number; hint: string }> = [
  { label: 'Solo', rating: 4, hint: 'Solved it on my own' },
  { label: 'Hints', rating: 3, hint: 'Needed some hints' },
  { label: 'Saw solution', rating: 1, hint: 'Had to look at the solution' },
];

/**
 * Checks if the Chrome extension context is currently alive and valid for messaging.
 * Returns false if the extension was reloaded in chrome://extensions and the page hasn't been refreshed yet.
 */
export function isExtensionContextValid(): boolean {
  try {
    return typeof chrome !== 'undefined' && Boolean(chrome.runtime && chrome.runtime.id && chrome.runtime.sendMessage);
  } catch {
    return false;
  }
}

export class LeetCodeObserver {
  private state: SubmissionLifecycleState = 'IDLE';
  private submitButtonClickedTime: number = 0;
  private submittedCodeSnapshot: string = '';
  private submittedLanguageSnapshot: string = '';
  private observer: MutationObserver | null = null;
  private onAcceptedCallback: SubmissionCallback | null = null;

  private currentSlug: string = '';
  private lastProcessedKey: string = '';
  private hasAttachedClickListener: boolean = false;
  private activeSubmission: PlatformSubmission | null = null;
  private activeTimers: any[] = [];
  private syncTimeoutTimer: any = null;

  private popstateHandler: (() => void) | null = null;
  private clickHandler: ((e: MouseEvent) => void) | null = null;

  constructor(onAccepted: SubmissionCallback) {
    this.onAcceptedCallback = onAccepted;
  }

  start(): void {
    const current = parseLeetCodeUrl(window.location.href);
    this.currentSlug = current.slug;
    startSolveTimer(this.currentSlug);

    this.attachSubmitListener();
    this.attachNavigationListener();
    this.startDomObserver();
    this.renderFloatingBadge();

    // Check if there was a pending submission saved prior to an extension reload / page refresh
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const pendingRaw = sessionStorage.getItem('lc_sync_pending_submission');
        if (pendingRaw) {
          sessionStorage.removeItem('lc_sync_pending_submission');
          const pendingSub: PlatformSubmission = JSON.parse(pendingRaw);
          if (pendingSub && (pendingSub.problemSlug === this.currentSlug || !this.currentSlug)) {
            console.log('[LC-Sync] Resuming pending submission after page reload:', pendingSub.problemTitle);
            this.activeSubmission = pendingSub;
            this.state = 'SYNCING';
            this.updateBadge({
              type: 'syncing',
              text: `Syncing ${pendingSub.problemTitle}…`,
            });
            if (this.onAcceptedCallback) {
              this.onAcceptedCallback(pendingSub, (fb) => this.handleSyncFeedback(fb));
            }
          }
        }
      }
    } catch (e) {
      console.warn('[LC-Sync] Could not inspect pending submission:', e);
    }
  }

  stop(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.clickHandler) {
      document.removeEventListener('click', this.clickHandler, true);
      this.clickHandler = null;
      this.hasAttachedClickListener = false;
    }
    if (this.popstateHandler) {
      window.removeEventListener('popstate', this.popstateHandler);
      this.popstateHandler = null;
    }
    for (const t of this.activeTimers) {
      clearTimeout(t);
    }
    this.activeTimers = [];
    if (this.syncTimeoutTimer) {
      clearTimeout(this.syncTimeoutTimer);
      this.syncTimeoutTimer = null;
    }
  }

  private safeTimeout(fn: () => void, ms: number): any {
    const timer = setTimeout(() => {
      fn();
      this.activeTimers = this.activeTimers.filter((t) => t !== timer);
    }, ms);
    if (typeof timer === 'object' && typeof (timer as any).unref === 'function') {
      (timer as any).unref();
    }
    this.activeTimers.push(timer);
    return timer;
  }

  private attachSubmitListener(): void {
    if (this.hasAttachedClickListener) return;
    this.hasAttachedClickListener = true;

    this.clickHandler = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const button = target.closest('button');
      if (button) {
        const btnText = (button.innerText || button.textContent || '').trim().toLowerCase();
        const e2e = button.getAttribute('data-e2e-locator');
        const dataCy = button.getAttribute('data-cy');

        if (
          btnText === 'submit' ||
          e2e === 'console-submit-button' ||
          dataCy === 'submit-code-btn' ||
          btnText.includes('submit')
        ) {
          // Snapshot code and language at the exact click moment
          this.submittedCodeSnapshot = extractCodeFromDom();
          const pageData = extractLeetCodePageData();
          this.submittedLanguageSnapshot = pageData.language || 'cpp';
          this.submitButtonClickedTime = Date.now();
          this.state = 'WAITING_FOR_VERDICT';

          this.updateBadge({
            type: 'evaluating',
            text: 'Waiting for verdict…',
          });
        }
      }
    };

    document.addEventListener('click', this.clickHandler, true);
  }

  private attachNavigationListener(): void {
    this.popstateHandler = () => {
      this.checkUrlChange();
    };
    window.addEventListener('popstate', this.popstateHandler);

    // Wrap history methods safely without re-wrapping
    const originalPushState = history.pushState;
    if (originalPushState && !(originalPushState as any).__lc_sync_wrapped) {
      const wrapped = (...args: any[]) => {
        originalPushState.apply(history, args as any);
        this.checkUrlChange();
      };
      (wrapped as any).__lc_sync_wrapped = true;
      history.pushState = wrapped;
    }
  }

  private checkUrlChange(): void {
    const parsed = parseLeetCodeUrl(window.location.href);
    if (parsed.slug && parsed.slug !== this.currentSlug) {
      this.resetForNewProblem(parsed.slug);
    }
  }

  private resetForNewProblem(newSlug: string): void {
    this.currentSlug = newSlug;
    startSolveTimer(newSlug);
    this.state = 'IDLE';
    this.submitButtonClickedTime = 0;
    this.submittedCodeSnapshot = '';
    this.lastProcessedKey = '';
    this.activeSubmission = null;
    this.updateBadge({
      type: 'ready',
      text: 'LC-Sync',
    });
  }

  private startDomObserver(): void {
    this.observer = new MutationObserver((mutations) => {
      // Ignore mutations originating solely inside the LC-Sync floating badge
      const onlyBadge = mutations.every((m) => {
        const el = m.target as HTMLElement | null;
        return el && (el.id === 'lc-sync-floating-badge' || el.closest('#lc-sync-floating-badge'));
      });
      if (onlyBadge) return;

      this.checkUrlChange();

      // If currently syncing or synced, ignore DOM mutations
      if (this.state === 'SYNCING' || this.state === 'SYNCED') {
        return;
      }

      // Only check verdicts if we are waiting for a verdict
      // OR on a direct submission URL
      const isDirectSubmissionUrl = window.location.pathname.includes('/submissions/');
      const timeSinceSubmit = Date.now() - this.submitButtonClickedTime;

      if (this.state !== 'WAITING_FOR_VERDICT' && !isDirectSubmissionUrl) {
        return;
      }

      // Timeout after 60 seconds
      if (timeSinceSubmit > 60000 && !isDirectSubmissionUrl) {
        this.state = 'IDLE';
        this.updateBadge({ type: 'ready', text: 'LC-Sync' });
        return;
      }

      const verdictDetails = detectSubmissionVerdict();

      if (verdictDetails.verdict === 'PENDING') {
        this.updateBadge({ type: 'evaluating', text: 'Judging…' });
        return;
      }

      if (verdictDetails.isTerminal) {
        if (!verdictDetails.isAccepted) {
          // Verdict is terminal but NOT accepted (e.g. Wrong Answer, TLE, etc.)
          this.state = 'IDLE';
          this.submitButtonClickedTime = 0;
          this.submittedCodeSnapshot = '';

          this.updateBadge({
            type: 'rejected',
            text: `Verdict: ${verdictDetails.rawText || verdictDetails.verdict}`,
          });

          // Revert to ready after 6s
          this.safeTimeout(() => {
            if (this.state === 'IDLE') {
              this.updateBadge({ type: 'ready', text: 'LC-Sync' });
            }
          }, 6000);
          return;
        }

        // VERDICT IS ACCEPTED!
        this.state = 'ACCEPTED';
        this.submitButtonClickedTime = 0; // prevent re-triggering

        // Retrieve and validate code
        this.state = 'EXTRACTING';
        let finalCode = this.submittedCodeSnapshot;
        if (!finalCode || finalCode.length < 5) {
          finalCode = extractCodeFromDom();
        }

        const pageData = extractLeetCodePageData();
        const submissionKey = `${pageData.problemSlug || this.currentSlug}-${verdictDetails.submissionId || finalCode.slice(0, 30)}`;

        // Prevent duplicate processing of the same submission on rapid mutations
        if (this.lastProcessedKey === submissionKey) {
          return;
        }
        this.lastProcessedKey = submissionKey;

        // Code extraction validation guard
        if (!finalCode || finalCode.trim().length === 0) {
          this.state = 'NEEDS_MANUAL_ACTION';
          this.updateBadge({
            type: 'error',
            text: 'Extraction failed: Could not read submitted code.',
            action: {
              label: 'Add manually',
              onClick: () => this.openManualImport(),
            },
          });
          return;
        }

        const now = Date.now();
        const submission: PlatformSubmission = {
          problemId: pageData.problemId || '0',
          problemTitle: pageData.problemTitle || 'LeetCode Problem',
          problemSlug: pageData.problemSlug || this.currentSlug,
          url: window.location.href,
          difficulty: pageData.difficulty || 'Medium',
          language: pageData.language || (this.submittedLanguageSnapshot as any) || 'cpp',
          code: finalCode,
          submissionId: verdictDetails.submissionId,
          timestamp: now,
          status: 'Accepted',
          runtime: verdictDetails.runtime,
          memory: verdictDetails.memory,
          solveSeconds: takeSolveSeconds(pageData.problemSlug || this.currentSlug, now),
        };

        this.activeSubmission = submission;
        this.state = 'SYNCING';
        this.updateBadge({
          type: 'syncing',
          text: `Syncing ${submission.problemTitle}…`,
        });

        // Clear any previous timeout
        if (this.syncTimeoutTimer) {
          clearTimeout(this.syncTimeoutTimer);
        }

        // Defensive timeout to prevent a frozen "Syncing..." UI. Must be longer than the
        // worker's own 25s sync budget so we don't report failure just before success arrives.
        this.syncTimeoutTimer = setTimeout(async () => {
          if (this.state === 'SYNCING') {
            console.warn('[LC-Sync] Sync operation timed out waiting for feedback.');

            let resolvedFromStorage = false;
            try {
              if (typeof chrome !== 'undefined' && chrome.storage?.local) {
                // lastSyncInfo is persisted inside the 'settings' object by the worker
                const data = await chrome.storage.local.get(['settings']);
                const last = data?.settings?.lastSyncInfo;
                if (last && last.problemTitle === submission.problemTitle) {
                  if (last.status === 'synced' || last.status === 'duplicate') {
                    resolvedFromStorage = true;
                    this.handleSyncFeedback({
                      success: true,
                      status: 'SYNCED',
                      isDuplicate: last.status === 'duplicate',
                      commitSha: last.commitSha,
                      problemTitle: submission.problemTitle,
                    });
                  }
                }
              }
            } catch {
              // fallback
            }

            if (!resolvedFromStorage && this.state === 'SYNCING') {
              this.handleSyncFeedback({
                success: false,
                status: 'FAILED',
                error: 'Sync timed out. Click Retry or check settings.',
                actionRequired: 'RETRY',
              });
            }
          }
        }, SYNC_FEEDBACK_TIMEOUT_MS);

        // Trigger automatic sync via callback
        if (this.onAcceptedCallback) {
          this.onAcceptedCallback(submission, (feedback) => {
            this.handleSyncFeedback(feedback);
          });
        }
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  public handleSyncFeedback(feedback: SyncFeedback): void {
    if (this.syncTimeoutTimer) {
      clearTimeout(this.syncTimeoutTimer);
      this.syncTimeoutTimer = null;
    }

    if (feedback.status === 'SYNCED') {
      this.state = 'SYNCED';
      if (feedback.isDuplicate) {
        this.updateBadge({
          type: 'synced',
          text: `${feedback.problemTitle || 'Solution'} is already in your repo`,
        });
      } else {
        const commitUrl =
          feedback.repo && feedback.commitSha
            ? `https://github.com/${feedback.repo}/commit/${feedback.commitSha}`
            : undefined;

        const problemId = feedback.problemId || this.activeSubmission?.problemId;
        this.updateBadge({
          type: 'synced',
          text: `Synced ${feedback.problemTitle || 'solution'}. How did it go?`,
          link: commitUrl ? { label: 'Commit', url: commitUrl } : undefined,
          choices: problemId
            ? RATING_CHOICES.map((c) => ({
                label: c.label,
                title: c.hint,
                onClick: () => this.submitRating(problemId, c.rating, feedback.problemTitle),
              }))
            : undefined,
        });
      }

      // Revert badge to ready (longer when waiting for the rating answer)
      this.safeTimeout(() => {
        if (this.state === 'SYNCED') {
          this.state = 'IDLE';
          this.updateBadge({ type: 'ready', text: 'LC-Sync' });
        }
      }, feedback.isDuplicate ? 10000 : 45000);
    } else if (feedback.status === 'FAILED') {
      this.state = 'FAILED';
      const isMissingConfig = feedback.actionRequired === 'OPEN_SETTINGS';
      const isNeedsRefresh =
        feedback.actionRequired === 'REFRESH_PAGE' ||
        Boolean(
          feedback.error &&
            (feedback.error.toLowerCase().includes('messaging not available') ||
              feedback.error.toLowerCase().includes('context invalidated') ||
              feedback.error.toLowerCase().includes('extension was reloaded') ||
              feedback.error.toLowerCase().includes('refresh this page'))
        );

      this.updateBadge({
        type: 'error',
        text: feedback.error || 'Sync failed',
        action: isMissingConfig
          ? {
              label: 'Settings',
              onClick: () => this.openSettings(),
            }
          : isNeedsRefresh
          ? {
              label: 'Refresh',
              onClick: () => window.location.reload(),
            }
          : {
              label: 'Retry',
              onClick: () => this.retryActiveSubmission(),
            },
      });
    } else if (feedback.status === 'QUEUED_FOR_REVIEW') {
      this.state = 'IDLE';
      this.updateBadge({
        type: 'ready',
        text: 'Queued for review',
      });
    }
  }

  private retryActiveSubmission(): void {
    if (!this.activeSubmission) return;

    // Guard against calling runtime APIs from an invalidated context
    if (!isExtensionContextValid()) {
      try {
        sessionStorage.setItem('lc_sync_pending_submission', JSON.stringify(this.activeSubmission));
      } catch {}
      this.handleSyncFeedback({
        success: false,
        status: 'FAILED',
        error: 'Extension was reloaded. Please refresh this page to reconnect.',
        actionRequired: 'REFRESH_PAGE',
      });
      return;
    }

    this.lastProcessedKey = '';
    this.state = 'SYNCING';
    this.updateBadge({
      type: 'syncing',
      text: `Retrying ${this.activeSubmission.problemTitle}…`,
    });

    if (this.syncTimeoutTimer) {
      clearTimeout(this.syncTimeoutTimer);
    }
    this.syncTimeoutTimer = setTimeout(() => {
      if (this.state === 'SYNCING') {
        this.handleSyncFeedback({
          success: false,
          status: 'FAILED',
          error: 'Sync retry timed out. Click Retry again or check dashboard.',
          actionRequired: 'RETRY',
        });
      }
    }, SYNC_FEEDBACK_TIMEOUT_MS);

    if (this.onAcceptedCallback) {
      this.onAcceptedCallback(this.activeSubmission, (feedback) => {
        this.handleSyncFeedback(feedback);
      });
    }
  }

  private submitRating(problemId: string, rating: number, title?: string): void {
    if (!isExtensionContextValid()) return;
    chrome.runtime.sendMessage({ action: 'RATE_PROBLEM', problemId, rating }, (res: any) => {
      if (chrome.runtime.lastError) return;
      this.updateBadge({
        type: 'synced',
        text: res?.success
          ? `Got it. Next review of ${title || 'this problem'}: ${res.nextReviewDate}`
          : `Synced, but the rating wasn't saved: ${res?.error || 'unknown error'}`,
      });
      this.safeTimeout(() => {
        if (this.state === 'SYNCED') {
          this.state = 'IDLE';
          this.updateBadge({ type: 'ready', text: 'LC-Sync' });
        }
      }, 6000);
    });
  }

  private openSettings(): void {
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ action: 'OPEN_SETTINGS' });
    }
  }

  private openManualImport(): void {
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ action: 'OPEN_DASHBOARD', path: '/manual-import' });
    }
  }

  private renderFloatingBadge(): void {
    if (document.getElementById('lc-sync-floating-badge')) return;
    ensureBadgeKeyframes();

    const badge = document.createElement('div');
    badge.id = 'lc-sync-floating-badge';
    badge.style.cssText = [
      'position:fixed',
      'bottom:18px',
      'right:18px',
      'z-index:999999',
      'display:flex',
      'align-items:center',
      'gap:8px',
      'padding:7px 8px 7px 12px',
      `background:${BADGE.bg}`,
      `color:${BADGE.text}`,
      `border:1px solid ${BADGE.line}`,
      'border-radius:8px',
      'box-shadow:0 8px 24px rgba(0,0,0,0.35)',
      'font:500 12px/1.4 Inter,-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif',
      'letter-spacing:0',
      'transition:opacity .15s ease',
      'opacity:0.85',
    ].join(';');

    const dot = document.createElement('span');
    dot.style.cssText = `display:inline-block;width:6px;height:6px;border-radius:50%;background:${BADGE.muted}`;
    const label = document.createElement('span');
    label.textContent = 'LC-Sync';
    label.style.paddingRight = '4px';
    badge.append(dot, label);

    document.body.appendChild(badge);
  }

  private updateBadge(options: {
    type: 'ready' | 'evaluating' | 'syncing' | 'synced' | 'rejected' | 'error';
    text: string;
    link?: { label: string; url: string };
    action?: { label: string; onClick: () => void };
    choices?: Array<{ label: string; title?: string; onClick: () => void }>;
  }): void {
    const badge = document.getElementById('lc-sync-floating-badge');
    if (!badge) return;

    const dotColor =
      options.type === 'evaluating' || options.type === 'syncing'
        ? BADGE.accent
        : options.type === 'synced'
        ? BADGE.success
        : options.type === 'rejected'
        ? BADGE.muted
        : options.type === 'error'
        ? BADGE.danger
        : BADGE.muted;

    badge.style.borderColor = options.type === 'error' ? 'rgba(229,88,93,0.45)' : BADGE.line;
    badge.style.opacity = options.type === 'ready' ? '0.85' : '1';
    badge.style.padding = options.choices || options.action || options.link ? '6px 6px 6px 12px' : '7px 12px';

    // Build with DOM APIs: text may contain page/problem/error strings, never inject as HTML
    badge.replaceChildren();
    const dot = document.createElement('span');
    dot.style.cssText = `display:inline-block;width:6px;height:6px;border-radius:50%;background:${dotColor};flex-shrink:0;${options.type === 'syncing' || options.type === 'evaluating' ? 'animation:lcsync-pulse 1s ease-in-out infinite alternate;' : ''}`;
    const label = document.createElement('span');
    label.style.cssText = 'max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';
    label.textContent = options.text;
    label.title = options.text;
    badge.append(dot, label);

    if (options.link) {
      const linkEl = document.createElement('a');
      linkEl.href = options.link.url;
      linkEl.target = '_blank';
      linkEl.rel = 'noreferrer';
      linkEl.textContent = options.link.label;
      linkEl.style.cssText = `color:${BADGE.subtle};text-decoration:underline;text-underline-offset:2px;margin-left:2px`;
      badge.appendChild(linkEl);
    }

    for (const choice of options.choices || []) {
      const btn = document.createElement('button');
      btn.textContent = choice.label;
      if (choice.title) btn.title = choice.title;
      btn.style.cssText = BADGE_BUTTON;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        choice.onClick();
      });
      badge.appendChild(btn);
    }

    if (options.action) {
      const btn = document.createElement('button');
      btn.textContent = options.action.label;
      btn.style.cssText = BADGE_BUTTON_PRIMARY;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        options.action?.onClick();
      });
      badge.appendChild(btn);
    }
  }
}
