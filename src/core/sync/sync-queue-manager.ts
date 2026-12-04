import { SyncQueueItem, SyncStatus } from '../types/sync-queue';
import { PlatformSubmission } from '../types/submission';
import { StructuredNotes } from '../types/problem';
import { storage } from '../storage/chrome-storage';
import { GitHubClient } from '../github/client';
import { executeSyncItem } from './sync-engine';
import { checkSubmissionDuplicate } from './deduplication';

const STALE_SYNCING_MS = 2 * 60 * 1000;

export class SyncQueueManager {
  private chain: Promise<void> = Promise.resolve();
  private writeLock: Promise<unknown> = Promise.resolve();

  /** Runs a read-modify-write of the stored queue exclusively (no interleaved writes). */
  private withQueueLock<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.writeLock.catch(() => {}).then(fn);
    this.writeLock = next;
    return next;
  }

  /**
   * Enqueues a new submission for synchronization
   */
  async enqueue(
    submission: PlatformSubmission,
    options: {
      approachName?: string;
      notes?: Partial<StructuredNotes>;
      confidence?: number;
      tags?: string[];
      patterns?: string[];
      timeComplexity?: string;
      spaceComplexity?: string;
    } = {}
  ): Promise<SyncQueueItem> {
    return this.withQueueLock(async () => {
      const queue = await storage.getSyncQueue();
      const syncIndex = await storage.getSyncIndex();

      const approachName = options.approachName || 'solution';

      // Check duplicate ahead of time
      const dupCheck = await checkSubmissionDuplicate(submission, approachName, syncIndex);
      let initialStatus: SyncStatus = 'Pending';
      let error: string | undefined;

      if (dupCheck.isDuplicate) {
        initialStatus = 'Synced';
        error = `Duplicate detected: already synced at ${dupCheck.existingFilePath}`;
      }

      const newItem: SyncQueueItem = {
        id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        submission,
        approachName,
        notes: options.notes,
        confidence: options.confidence ?? 3,
        tags: options.tags || [],
        patterns: options.patterns || [],
        timeComplexity: options.timeComplexity,
        spaceComplexity: options.spaceComplexity,
        status: initialStatus,
        attemptCount: 0,
        maxAttempts: 3,
        error,
        createdAt: new Date().toISOString(),
      };

      queue.unshift(newItem);
      // Keep max 50 recent items, but never drop work that hasn't synced yet
      let trimmed = queue;
      if (queue.length > 50) {
        let excess = queue.length - 50;
        trimmed = [];
        for (let i = queue.length - 1; i >= 0; i--) {
          if (excess > 0 && queue[i].status === 'Synced') {
            excess--;
            continue;
          }
          trimmed.unshift(queue[i]);
        }
      }

      await storage.saveSyncQueue(trimmed);
      return newItem;
    });
  }

  /**
   * Processes all pending items in the queue, optionally prioritizing a specific item
   */
  async processQueue(client?: GitHubClient, priorityItemId?: string): Promise<void> {
    // Serialize runs: every caller gets a full pass that starts after the previous one
    // finishes, so a freshly enqueued (priority) item is never silently skipped.
    const run = this.chain
      .catch(() => {})
      .then(() => this._executeQueue(client, priorityItemId));
    this.chain = run;
    return run;
  }

  private async _executeQueue(client?: GitHubClient, priorityItemId?: string): Promise<void> {
    const activeClient = client || new GitHubClient((await storage.getSettings()).github);
    const settings = activeClient.rawSettings;
    if (!settings.token || !settings.owner || !settings.repo) {
      // Can't process without credentials
      return;
    }

    // Recover items left in 'Syncing' when the service worker was killed mid-sync
    const now = Date.now();
    let queue = await storage.getSyncQueue();
    for (const q of queue) {
      if (
        q.status === 'Syncing' &&
        (!q.lastAttempt || now - new Date(q.lastAttempt).getTime() > STALE_SYNCING_MS)
      ) {
        await this.patchItem(q.id, {
          status: q.attemptCount >= q.maxAttempts ? 'Needs Attention' : 'Failed',
          error: q.error || 'Sync was interrupted (browser suspended the background worker).',
        });
      }
    }

    queue = await storage.getSyncQueue();
    const ids = queue
      .filter((q) => q.status === 'Pending' || q.status === 'Failed')
      .map((q) => q.id);

    // Process the priority item first, if requested
    if (priorityItemId && ids.includes(priorityItemId)) {
      ids.splice(ids.indexOf(priorityItemId), 1);
      ids.unshift(priorityItemId);
    }

    for (const id of ids) {
      // Re-read each time: the queue may have changed (new submissions, removals)
      const current = (await storage.getSyncQueue()).find((q) => q.id === id);
      if (!current || (current.status !== 'Pending' && current.status !== 'Failed')) {
        continue;
      }

      const item = await this.patchItem(id, {
        status: 'Syncing',
        lastAttempt: new Date().toISOString(),
        attemptCount: current.attemptCount + 1,
      });
      if (!item) continue;

      let patch: Partial<SyncQueueItem>;
      try {
        // Execute with defensive 30s timeout per item
        let timeoutTimer: any;
        const syncPromise = executeSyncItem(item, activeClient);
        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutTimer = setTimeout(() => {
            reject(new Error('Sync operation timed out after 30 seconds'));
          }, 30000);
        });

        const result = await Promise.race([syncPromise, timeoutPromise]).finally(() => {
          clearTimeout(timeoutTimer);
        });

        if (result.success) {
          patch = {
            status: 'Synced',
            commitSha: result.commitSha,
            error: result.isDuplicate ? result.error : undefined,
          };
        } else {
          patch = {
            status: item.attemptCount >= item.maxAttempts ? 'Needs Attention' : 'Failed',
            error: result.error || 'Unknown sync error',
          };
        }
      } catch (err: any) {
        patch = {
          status: item.attemptCount >= item.maxAttempts ? 'Needs Attention' : 'Failed',
          error: err.message || 'Execution error',
        };
      }

      await this.patchItem(id, patch);
    }
  }

  /**
   * Applies a partial update to a single queue item against the LATEST stored queue,
   * so concurrent enqueues/removals are never overwritten by a stale snapshot.
   */
  private patchItem(id: string, patch: Partial<SyncQueueItem>): Promise<SyncQueueItem | null> {
    return this.withQueueLock(async () => {
      const queue = await storage.getSyncQueue();
      const idx = queue.findIndex((q) => q.id === id);
      if (idx === -1) return null;
      queue[idx] = { ...queue[idx], ...patch };
      await storage.saveSyncQueue(queue);
      return queue[idx];
    });
  }

  /**
   * Retries an item in the queue by id
   */
  async retryItem(id: string, client?: GitHubClient): Promise<void> {
    const queue = await storage.getSyncQueue();
    const item = queue.find((q) => q.id === id);
    if (item) {
      await this.patchItem(id, { status: 'Pending', error: undefined });
      await this.processQueue(client);
    }
  }

  /**
   * Resets every failed / needs-attention item to Pending with fresh attempts, then processes the queue.
   * Returns how many items were reset.
   */
  async retryAll(client?: GitHubClient): Promise<number> {
    const reset = await this.withQueueLock(async () => {
      const queue = await storage.getSyncQueue();
      let n = 0;
      for (const q of queue) {
        if (q.status === 'Failed' || q.status === 'Needs Attention') {
          q.status = 'Pending';
          q.error = undefined;
          q.attemptCount = 0;
          n++;
        }
      }
      if (n > 0) await storage.saveSyncQueue(queue);
      return n;
    });
    await this.processQueue(client);
    return reset;
  }

  /** Counts of items that still need syncing (for popup / badge). */
  async getSummary(): Promise<{ pending: number; failed: number; needsAttention: number }> {
    const queue = await storage.getSyncQueue();
    return {
      pending: queue.filter((q) => q.status === 'Pending' || q.status === 'Syncing').length,
      failed: queue.filter((q) => q.status === 'Failed').length,
      needsAttention: queue.filter((q) => q.status === 'Needs Attention').length,
    };
  }

  /**
   * Removes an item from the queue
   */
  async removeItem(id: string): Promise<void> {
    await this.withQueueLock(async () => {
      const queue = await storage.getSyncQueue();
      await storage.saveSyncQueue(queue.filter((q) => q.id !== id));
    });
  }
}

export const syncQueueManager = new SyncQueueManager();
