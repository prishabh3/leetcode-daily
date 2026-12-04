import { storage } from '../core/storage/chrome-storage';
import { syncQueueManager } from '../core/sync/sync-queue-manager';
import { GitHubClient } from '../core/github/client';
import { PlatformSubmission } from '../core/types/submission';
import { fetchQuestionInfo } from '../core/leetcode/question-info';
import { reRateToday } from '../core/revision/review-state';
import { formatProblemId } from '../core/sync/path-sanitizer';
import { pushPendingReviews } from '../core/sync/review-push';
import { buildReminder, nextReminderTime } from '../core/stats/reminder';

console.log('[LC-Sync] Background service worker initialized.');

// ---------------------------------------------------------------------------
// Alarms: periodic retry of failed syncs, batched review pushes, daily reminder
// ---------------------------------------------------------------------------
const ALARM_RETRY = 'lc-sync-retry';
const ALARM_REVIEW_PUSH = 'lc-sync-review-push';
const ALARM_REMINDER = 'lc-sync-daily-reminder';

async function ensureAlarms(): Promise<void> {
  if (!chrome.alarms) return;
  // Only create if missing: re-creating on every worker wake-up would keep resetting the timer
  if (!(await chrome.alarms.get(ALARM_RETRY))) {
    chrome.alarms.create(ALARM_RETRY, { periodInMinutes: 15 });
  }
  await scheduleReminder(false);
}

async function scheduleReminder(force: boolean): Promise<void> {
  if (!chrome.alarms) return;
  const settings = await storage.getSettings();
  const enabled = settings.preferences.reminderEnabled ?? true;
  const hour = settings.preferences.reminderHour ?? 20;
  if (!enabled) {
    await chrome.alarms.clear(ALARM_REMINDER);
    return;
  }
  const existing = await chrome.alarms.get(ALARM_REMINDER);
  if (existing && !force && new Date(existing.scheduledTime).getHours() === hour) return;
  chrome.alarms.create(ALARM_REMINDER, { when: nextReminderTime(hour), periodInMinutes: 24 * 60 });
}

function hasGitHubConfig(s: Awaited<ReturnType<typeof storage.getSettings>>): boolean {
  return Boolean(s.github.token && s.github.owner && s.github.repo);
}

async function retryPendingWork(): Promise<void> {
  const settings = await storage.getSettings();
  if (!hasGitHubConfig(settings)) return;
  const client = new GitHubClient(settings.github);
  const summary = await syncQueueManager.getSummary();
  if (summary.pending + summary.failed > 0) {
    await syncQueueManager.processQueue(client);
  }
  try {
    await pushPendingReviews(client);
  } catch (err) {
    console.warn('[LC-Sync] Review push failed, will retry:', err);
  }
  await refreshActionBadge();
}

/** Shows a red "!" on the toolbar icon while anything needs a manual retry. */
async function refreshActionBadge(): Promise<void> {
  const s = await syncQueueManager.getSummary();
  if (s.needsAttention > 0 || s.failed > 0) {
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#da3633' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

async function showDailyReminder(): Promise<void> {
  const settings = await storage.getSettings();
  if (!(settings.preferences.reminderEnabled ?? true) || !chrome.notifications) return;
  const index = await storage.getSyncIndex();
  const content = buildReminder(index, settings.preferences.dailyGoal ?? 1);
  if (!content) return;
  chrome.notifications.create(ALARM_REMINDER, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: content.title,
    message: content.message,
    priority: 1,
  });
}

/** Adds LeetCode topic tags (and difficulty) when the submission has none. */
async function enrichWithQuestionInfo(
  submission: PlatformSubmission,
  tags: string[] | undefined
): Promise<{ submission: PlatformSubmission; tags: string[] }> {
  const existing = tags || [];
  const needsTags = existing.length === 0;
  const needsDifficulty = !submission.difficulty || submission.difficulty === 'Unknown';
  if (!needsTags && !needsDifficulty) return { submission, tags: existing };
  const settings = await storage.getSettings();
  const info = await fetchQuestionInfo(submission.problemSlug, settings.leetcodeSite || 'us', 3000);
  if (!info) return { submission, tags: existing };
  return {
    submission: {
      ...submission,
      difficulty: needsDifficulty && info.difficulty ? info.difficulty : submission.difficulty,
      problemId:
        (!submission.problemId || submission.problemId === '0') && info.questionId
          ? info.questionId
          : submission.problemId,
    },
    tags: needsTags ? info.topicTags : existing,
  };
}

if (chrome.alarms) {
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_RETRY || alarm.name === ALARM_REVIEW_PUSH) {
      retryPendingWork().catch((e) => console.warn('[LC-Sync] Retry alarm failed:', e));
    } else if (alarm.name === ALARM_REMINDER) {
      showDailyReminder().catch((e) => console.warn('[LC-Sync] Reminder failed:', e));
    }
  });
}

if (chrome.notifications) {
  chrome.notifications.onClicked.addListener((id) => {
    if (id === ALARM_REMINDER) {
      chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html#/revision') });
      chrome.notifications.clear(id);
    }
  });
}

chrome.runtime.onInstalled?.addListener(() => {
  ensureAlarms().catch(console.warn);
});
chrome.runtime.onStartup?.addListener(() => {
  ensureAlarms().catch(console.warn);
  retryPendingWork().catch(console.warn);
});
ensureAlarms().catch(console.warn);

// Re-schedule the reminder when its settings change
chrome.storage?.onChanged?.addListener((changes, area) => {
  if (area !== 'local' || !changes.settings) return;
  const before = changes.settings.oldValue?.preferences;
  const after = changes.settings.newValue?.preferences;
  if (before?.reminderEnabled !== after?.reminderEnabled || before?.reminderHour !== after?.reminderHour) {
    scheduleReminder(true).catch(console.warn);
  }
});

// Listen for messages from content scripts, popup, options, and dashboard
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const handleAsync = async () => {
    try {
      switch (message.action) {
        case 'SUBMISSION_ACCEPTED':
        case 'SUBMISSION_DETECTED': {
          const enriched = await enrichWithQuestionInfo(message.submission as PlatformSubmission, undefined);
          const submission: PlatformSubmission = enriched.submission;

          // Always persist as active draft for user visibility
          await storage.setActiveDraft({
            ...submission,
            approachName: 'solution',
            confidenceRating: 3,
          });

          const settings = await storage.getSettings();
          const autoSync = settings.preferences.autoSyncOnAccepted ?? true;
          const reviewBeforeSync = settings.preferences.reviewBeforeSync ?? false;

          // Automatic Workflow: Directly synchronize in the background
          if (autoSync && !reviewBeforeSync) {
            if (!settings.github.token || !settings.github.owner || !settings.github.repo) {
              await storage.updateLastSyncInfo({
                status: 'failed',
                timestamp: new Date().toISOString(),
                problemTitle: submission.problemTitle,
                error: 'GitHub repository not configured in LC-Sync Settings.',
              });

              return {
                success: false,
                status: 'FAILED',
                error: 'GitHub repository not configured. Check Settings.',
                actionRequired: 'OPEN_SETTINGS',
              };
            }

            // Enqueue submission
            const queueItem = await syncQueueManager.enqueue(submission, {
              approachName: 'solution',
              confidence: settings.preferences.defaultConfidence ?? 3,
              tags: enriched.tags,
            });

            // Process sync immediately prioritizing this submission
            const client = new GitHubClient(settings.github);
            try {
              let timeoutTimer: any;
              const queuePromise = syncQueueManager.processQueue(client, queueItem.id);
              const timeoutPromise = new Promise<void>((_, reject) => {
                timeoutTimer = setTimeout(() => reject(new Error('Sync operation timed out after 25s')), 25000);
              });
              await Promise.race([queuePromise, timeoutPromise]).finally(() => clearTimeout(timeoutTimer));
            } catch (queueErr) {
              console.warn('[LC-Sync] Background processQueue error:', queueErr);
            }

            // Fetch processed queue item
            const queue = await storage.getSyncQueue();
            const updated = queue.find((q) => q.id === queueItem.id);

            if (updated?.status === 'Synced') {
              const isDuplicate = Boolean(
                updated.error && updated.error.toLowerCase().includes('duplicate')
              );

              // Clear draft on successful sync
              await storage.setActiveDraft(null);

              // Record last sync info
              await storage.updateLastSyncInfo({
                status: isDuplicate ? 'duplicate' : 'synced',
                timestamp: new Date().toISOString(),
                problemTitle: submission.problemTitle,
                commitSha: updated.commitSha,
              });

              chrome.action.setBadgeText({ text: '✓' });
              chrome.action.setBadgeBackgroundColor({ color: '#238636' });
              setTimeout(() => chrome.action.setBadgeText({ text: '' }), 5000);

              return {
                success: true,
                status: 'SYNCED',
                commitSha: updated.commitSha,
                isDuplicate,
                problemTitle: submission.problemTitle,
                problemId: submission.problemId,
                repo: `${settings.github.owner}/${settings.github.repo}`,
              };
            } else {
              const errMsg = updated?.error || 'GitHub sync failed';
              await storage.updateLastSyncInfo({
                status: 'failed',
                timestamp: new Date().toISOString(),
                problemTitle: submission.problemTitle,
                error: errMsg,
              });

              chrome.action.setBadgeText({ text: '!' });
              chrome.action.setBadgeBackgroundColor({ color: '#da3633' });

              return {
                success: false,
                status: 'FAILED',
                error: errMsg,
                actionRequired: 'RETRY',
              };
            }
          }

          // Optional Workflow: Review Before Syncing explicitly enabled by user
          chrome.action.setBadgeText({ text: '1' });
          chrome.action.setBadgeBackgroundColor({ color: '#238636' });

          if (reviewBeforeSync) {
            chrome.tabs.create({
              url: chrome.runtime.getURL('dashboard.html#/review'),
            });
          }

          return { success: true, status: 'QUEUED_FOR_REVIEW' };
        }

        case 'TEST_GITHUB_CONNECTION': {
          const client = new GitHubClient(message.settings);
          const result = await client.testConnection();
          return result;
        }

        case 'ENQUEUE_SUBMISSION': {
          const enriched = await enrichWithQuestionInfo(message.submission, message.tags);
          const queueItem = await syncQueueManager.enqueue(enriched.submission, {
            approachName: message.approachName,
            notes: message.notes,
            confidence: message.confidence,
            tags: enriched.tags,
            patterns: message.patterns,
            timeComplexity: message.timeComplexity,
            spaceComplexity: message.spaceComplexity,
          });

          // Clear badge & active draft
          chrome.action.setBadgeText({ text: '' });
          await storage.setActiveDraft(null);

          // Trigger processing immediately in background
          const settings = await storage.getSettings();
          if (settings.github.token && settings.github.owner && settings.github.repo) {
            const client = new GitHubClient(settings.github);
            syncQueueManager.processQueue(client).catch(console.error);
          }

          return { success: true, queueItem };
        }

        case 'PROCESS_QUEUE': {
          const settings = await storage.getSettings();
          const client = new GitHubClient(settings.github);
          await syncQueueManager.processQueue(client);
          return { success: true };
        }

        case 'RETRY_QUEUE_ITEM': {
          const settings = await storage.getSettings();
          const client = new GitHubClient(settings.github);
          await syncQueueManager.retryItem(message.id, client);
          return { success: true };
        }

        case 'RETRY_ALL': {
          const settings = await storage.getSettings();
          if (!hasGitHubConfig(settings)) {
            return { success: false, error: 'GitHub repository not configured.', actionRequired: 'OPEN_SETTINGS' };
          }
          const client = new GitHubClient(settings.github);
          const reset = await syncQueueManager.retryAll(client);
          try {
            await pushPendingReviews(client);
          } catch (err) {
            console.warn('[LC-Sync] Review push failed:', err);
          }
          await refreshActionBadge();
          return { success: true, reset, summary: await syncQueueManager.getSummary() };
        }

        case 'RATE_PROBLEM': {
          // "How did it go?" answer after a sync: replaces today's default rating
          const paddedId = formatProblemId(String(message.problemId || ''));
          const rating = Math.max(1, Math.min(5, Number(message.rating) || 3));
          const meta = await storage.getProblemMetadata(paddedId);
          if (!meta) return { success: false, error: 'Problem not found locally.' };
          const updated = reRateToday(meta, rating);
          await storage.saveLocalReview(updated);
          // Batch: push in a few minutes so several ratings share one commit
          if (chrome.alarms && !(await chrome.alarms.get(ALARM_REVIEW_PUSH))) {
            chrome.alarms.create(ALARM_REVIEW_PUSH, { delayInMinutes: 5 });
          }
          return { success: true, nextReviewDate: updated.nextReviewDate };
        }

        case 'OPEN_SETTINGS': {
          if (chrome.runtime.openOptionsPage) {
            chrome.runtime.openOptionsPage();
          } else {
            chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
          }
          return { success: true };
        }

        case 'OPEN_DASHBOARD': {
          chrome.tabs.create({
            url: chrome.runtime.getURL(
              message.path ? `dashboard.html#${message.path}` : 'dashboard.html'
            ),
          });
          return { success: true };
        }

        default:
          return { error: `Unknown action: ${message.action}` };
      }
    } catch (err: any) {
      console.error('[LC-Sync Worker Error]', err);
      return { success: false, error: err.message || 'Operation failed' };
    }
  };

  handleAsync()
    .then((res) => {
      sendResponse(res);
    })
    .catch((err: any) => {
      console.error('[LC-Sync Worker Uncaught Error]', err);
      sendResponse({
        success: false,
        status: 'FAILED',
        error: err?.message || 'Unexpected background worker error',
      });
    });
  return true; // Keep message channel open for async response
});
