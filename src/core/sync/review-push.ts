import { GitHubClient, FileChange } from '../github/client';
import { createAtomicCommit } from '../github/git-database';
import { storage } from '../storage/chrome-storage';
import { migrateProblemMetadata, migrateSyncIndex } from '../storage/schema-migration';
import { mergeReviewFields, mergeSummaryReviewFields } from '../revision/review-state';
import { getMetadataFilePath, SYNC_INDEX_PATH } from './path-sanitizer';

export interface ReviewPushResult {
  pushed: number;
  commitSha?: string;
}

/**
 * Pushes locally-recorded reviews/ratings to GitHub in ONE commit
 * (metadata.json of each changed problem + data/sync-index.json).
 * Called periodically by the background alarm, so reviews don't create a commit each.
 */
export async function pushPendingReviews(client: GitHubClient): Promise<ReviewPushResult> {
  const settings = client.rawSettings;
  if (!settings.token || !settings.owner || !settings.repo) return { pushed: 0 };

  const pending = await storage.getPendingReviewPushes();
  if (pending.length === 0) return { pushed: 0 };

  const basePrefix = settings.defaultPathPrefix || 'solutions';
  const localIndex = await storage.getSyncIndex();

  // Strict read: on failure we throw and try again next time (never overwrite blindly)
  const remoteIndexFile = await client.getFileContent(SYNC_INDEX_PATH);
  if (!remoteIndexFile?.content) {
    // Nothing synced to the repo yet: the next regular sync will carry these reviews
    return { pushed: 0 };
  }
  const index = migrateSyncIndex(JSON.parse(remoteIndexFile.content));

  const files: FileChange[] = [];
  const done: string[] = [];

  for (const id of pending) {
    const local = await storage.getProblemMetadata(id);
    const summary = index.problems[id];
    if (!local || !summary) {
      done.push(id); // unknown remotely: drop, the next sync of it will include its state
      continue;
    }
    const path = getMetadataFilePath(id, summary.slug, basePrefix);
    const remoteMetaFile = await client.getFileContent(path);
    if (!remoteMetaFile?.content) {
      done.push(id);
      continue;
    }
    const remoteMeta = migrateProblemMetadata(JSON.parse(remoteMetaFile.content), id, summary.slug);
    const merged = mergeReviewFields(remoteMeta, local);
    if (merged !== remoteMeta) {
      files.push({ path, content: JSON.stringify(merged, null, 2) });
    }
    index.problems[id] = mergeSummaryReviewFields(summary, localIndex.problems[id]);
    done.push(id);
  }

  if (files.length === 0) {
    await storage.removePendingReviewPushes(done);
    return { pushed: 0 };
  }

  index.lastUpdated = new Date().toISOString();
  files.push({ path: SYNC_INDEX_PATH, content: JSON.stringify(index, null, 2) });

  const commitSha = await createAtomicCommit(client, {
    message: `chore(review): update revision schedule (${files.length - 1} problem${files.length === 2 ? '' : 's'})`,
    files,
    author:
      settings.authorName && settings.authorEmail
        ? { name: settings.authorName, email: settings.authorEmail }
        : undefined,
  });

  await storage.removePendingReviewPushes(done);
  return { pushed: files.length - 1, commitSha };
}
