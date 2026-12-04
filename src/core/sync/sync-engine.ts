import { SyncQueueItem } from '../types/sync-queue';
import { SyncIndex, SyncIndexEntry, ProblemSummaryEntry } from '../types/sync-index';
import { ProblemMetadata, SolutionRecord } from '../types/problem';
import { GitHubClient, FileChange } from '../github/client';
import { createAtomicCommit } from '../github/git-database';
import { checkSubmissionDuplicate } from './deduplication';
import {
  formatProblemId,
  getSolutionFilePath,
  getMetadataFilePath,
  getNotesFilePath,
  SYNC_INDEX_PATH,
  PROGRESS_SVG_PATH,
  README_PATH,
  sanitizeApproachName,
} from './path-sanitizer';
import { formatNotesMarkdown, parseNotesMarkdown } from '../generator/template';
import { generateReadme } from '../generator/readme-generator';
import { extractLeetCodeUsername } from '../leetcode/profile-validator';
import { generateProgressSvg, ProgressStats } from '../generator/svg-generator';
import { classifyAttempt, applyAttempt, mergeReviewFields, mergeSummaryReviewFields } from '../revision/review-state';
import { computeActivityStats } from '../stats/streak';
import { generateWeeklySummary, weeklySummaryPath } from '../stats/weekly';
import { migrateProblemMetadata, migrateSyncIndex } from '../storage/schema-migration';
import { storage } from '../storage/chrome-storage';

export interface SyncExecutionResult {
  success: boolean;
  isDuplicate: boolean;
  commitSha?: string;
  error?: string;
  filesUpdated: string[];
}

/**
 * Orchestrates synchronization of a submission into the destination GitHub repository
 */
export async function executeSyncItem(
  item: SyncQueueItem,
  client: GitHubClient
): Promise<SyncExecutionResult> {
  const settings = client.rawSettings;
  const submission = item.submission;
  const approachName = sanitizeApproachName(item.approachName || 'solution');

  const basePrefixEarly = settings.defaultPathPrefix || 'solutions';
  const metadataPathEarly = getMetadataFilePath(submission.problemId, submission.problemSlug, basePrefixEarly);
  const notesPathEarly = getNotesFilePath(submission.problemId, submission.problemSlug, basePrefixEarly);

  // Fetch all remote files we need in parallel.
  // getFileContent returns null only for "file does not exist" (404). Any other failure
  // (network, rate limit, auth) THROWS, aborting this sync so it is retried later —
  // otherwise we would overwrite the repo's index/README with stale local data.
  const [remoteIndexFile, remoteMetaFile, remoteNotesFile, remoteReadme] = await Promise.all([
    client.getFileContent(SYNC_INDEX_PATH),
    client.getFileContent(metadataPathEarly),
    client.getFileContent(notesPathEarly),
    client.getFileContent(README_PATH),
  ]);

  // 1. Use the repo's sync-index (validated/migrated), falling back to the local copy
  const localIndex = await storage.getSyncIndex();
  let syncIndex: SyncIndex = localIndex;
  if (remoteIndexFile?.content) {
    try {
      syncIndex = migrateSyncIndex(JSON.parse(remoteIndexFile.content));
    } catch {
      throw new Error('data/sync-index.json in the repository is not valid JSON. Fix or delete it, then retry.');
    }
    // Keep reviews done locally (dashboard / rating prompt) that are newer than the repo's copy
    for (const [id, remoteSummary] of Object.entries(syncIndex.problems)) {
      syncIndex.problems[id] = mergeSummaryReviewFields(remoteSummary, localIndex.problems[id]);
    }
  }

  // 2. Duplicate detection
  const dupCheck = await checkSubmissionDuplicate(submission, approachName, syncIndex);
  if (dupCheck.isDuplicate) {
    return {
      success: true,
      isDuplicate: true,
      filesUpdated: [],
      error: `Skipped commit: Identical submission already synced at ${dupCheck.existingFilePath}`,
    };
  }

  const contentHash = dupCheck.contentHash;
  const now = new Date().toISOString();
  const basePrefix = settings.defaultPathPrefix || 'solutions';

  const paddedId = formatProblemId(submission.problemId);
  const solutionRelPath = getSolutionFilePath(
    submission.problemId,
    submission.problemSlug,
    submission.language,
    approachName,
    basePrefix
  );
  const metadataRelPath = getMetadataFilePath(
    submission.problemId,
    submission.problemSlug,
    basePrefix
  );
  const notesRelPath = getNotesFilePath(
    submission.problemId,
    submission.problemSlug,
    basePrefix
  );

  // 3. Load or initialize ProblemMetadata
  let existingMeta: ProblemMetadata | null = null;
  try {
    if (remoteMetaFile?.content) {
      existingMeta = migrateProblemMetadata(
        JSON.parse(remoteMetaFile.content),
        paddedId,
        submission.problemSlug
      );
    }
  } catch {
    // fallback to local cache
  }

  const localMeta = await storage.getProblemMetadata(paddedId);
  if (!existingMeta) {
    existingMeta = localMeta || migrateProblemMetadata(null, paddedId, submission.problemSlug);
  } else {
    existingMeta = mergeReviewFields(existingMeta, localMeta);
  }

  const solvedAtIso = submission.timestamp ? new Date(submission.timestamp).toISOString() : now;

  const solutionRecord: SolutionRecord = {
    language: submission.language,
    approachName,
    filePath: solutionRelPath,
    submissionId: submission.submissionId,
    contentHash,
    syncedAt: now,
    runtime: submission.runtime,
    memory: submission.memory,
    solveSeconds: submission.solveSeconds,
    complexity: {
      time: item.timeComplexity || existingMeta.estimatedTimeComplexity || 'O(?)',
      space: item.spaceComplexity || existingMeta.estimatedSpaceComplexity || 'O(?)',
    },
  };

  const solutionKey = `${submission.language}/${approachName}`;

  // Spaced repetition: a first solve sets the schedule; a re-solve counts as a review
  // only when the problem is due. Early re-submissions leave the schedule alone.
  const attemptKind = classifyAttempt(existingMeta);
  const scheduled =
    attemptKind === 'none'
      ? existingMeta
      : applyAttempt(existingMeta, item.confidence || existingMeta.confidenceRating || 3, attemptKind);

  const updatedMeta: ProblemMetadata = {
    ...scheduled,
    id: paddedId,
    title: submission.problemTitle || existingMeta.title,
    slug: submission.problemSlug,
    url: submission.url || existingMeta.url,
    difficulty: submission.difficulty !== 'Unknown' ? submission.difficulty : existingMeta.difficulty,
    tags: Array.from(new Set([...existingMeta.tags, ...(item.tags || [])])),
    patterns: Array.from(new Set([...existingMeta.patterns, ...(item.patterns || [])])),
    lastSyncedAt: now,
    solutions: {
      ...existingMeta.solutions,
      [solutionKey]: solutionRecord,
    },
    estimatedTimeComplexity: item.timeComplexity || existingMeta.estimatedTimeComplexity,
    estimatedSpaceComplexity: item.spaceComplexity || existingMeta.estimatedSpaceComplexity,
    verifiedComplexity: false,
  };

  // 4. Load or merge Notes
  let notesContent = '';
  try {
    if (remoteNotesFile?.content) {
      const existingParsed = parseNotesMarkdown(remoteNotesFile.content);
      const mergedNotes = { ...existingParsed, ...(item.notes || {}) };
      notesContent = formatNotesMarkdown(updatedMeta, mergedNotes);
    }
  } catch {
    // remote notes not present
  }

  if (!notesContent) {
    notesContent = formatNotesMarkdown(updatedMeta, item.notes || {});
  }

  // 5. Update SyncIndex
  const indexKey = submission.submissionId || `${submission.problemSlug}-${contentHash.slice(0, 12)}`;
  const indexEntry: SyncIndexEntry = {
    problemId: paddedId,
    slug: submission.problemSlug,
    title: submission.problemTitle,
    difficulty: updatedMeta.difficulty,
    language: submission.language,
    approachName,
    submissionId: submission.submissionId,
    contentHash,
    syncedAt: now,
    filePath: solutionRelPath,
    solvedAt: solvedAtIso,
    solveSeconds: submission.solveSeconds,
  };

  const existingProblemSummary = syncIndex.problems[paddedId] || syncIndex.problems[submission.problemSlug];
  const problemLanguages = Array.from(
    new Set([...(existingProblemSummary?.languages || []), submission.language])
  );

  const problemSummary: ProblemSummaryEntry = {
    id: paddedId,
    title: submission.problemTitle,
    slug: submission.problemSlug,
    difficulty: updatedMeta.difficulty,
    languages: problemLanguages,
    approachesCount: Object.keys(updatedMeta.solutions).length,
    lastSyncedAt: now,
    confidenceRating: updatedMeta.confidenceRating,
    nextReviewDate: updatedMeta.nextReviewDate,
    lastReviewedAt:
      attemptKind === 'none' ? existingProblemSummary?.lastReviewedAt : now,
    tags: updatedMeta.tags,
    patterns: updatedMeta.patterns,
  };

  syncIndex.submissions[indexKey] = indexEntry;
  syncIndex.problems[paddedId] = problemSummary;
  syncIndex.totalProblems = Object.keys(syncIndex.problems).length;
  syncIndex.totalSubmissions = Object.keys(syncIndex.submissions).length;
  syncIndex.lastUpdated = now;

  // 6. Generate deterministic README & Progress SVG
  const existingReadme: string | null = remoteReadme?.content || null;

  // Migrate any legacy 'problems/' paths to canonical basePrefix
  for (const sub of Object.values(syncIndex.submissions)) {
    if (sub.filePath && sub.filePath.startsWith('problems/')) {
      sub.filePath = sub.filePath.replace(/^problems\//, `${basePrefix}/`);
    }
  }

  const appSettings = await storage.getSettings();
  const cleanLeetCodeUser = extractLeetCodeUsername(appSettings?.leetcodeProfileUsername);
  const cacheBuster = Math.floor(new Date(now).getTime() / 1000);

  const activity = computeActivityStats(syncIndex, appSettings?.preferences?.dailyGoal ?? 1);

  const generatedReadme = generateReadme(existingReadme, syncIndex, {
    streak: {
      current: activity.currentStreak,
      longest: activity.longestStreak,
      dailyGoal: activity.dailyGoal,
    },
    repoName: settings.repo,
    githubUsername: settings.owner,
    leetcodeUsername: cleanLeetCodeUser || undefined,
    leetcodeSite: appSettings?.leetcodeSite || 'us',
    leetcodeVerified: appSettings?.leetcodeVerified === true,
    leetcodeAccountStats: appSettings?.leetcodeAccountStats,
    basePrefix,
    cacheBuster,
  });

  // Calculate stats for SVG
  let easyCount = 0;
  let mediumCount = 0;
  let hardCount = 0;
  const languagesCount: Record<string, number> = {};

  for (const p of Object.values(syncIndex.problems)) {
    if (p.difficulty === 'Easy') easyCount++;
    else if (p.difficulty === 'Medium') mediumCount++;
    else if (p.difficulty === 'Hard') hardCount++;
    for (const l of p.languages) {
      languagesCount[l] = (languagesCount[l] || 0) + 1;
    }
  }

  const progressStats: ProgressStats = {
    totalTracked: syncIndex.totalProblems,
    totalSubmissions: syncIndex.totalSubmissions,
    easyCount,
    mediumCount,
    hardCount,
    languagesCount,
    reviewsCompleted: updatedMeta.reviewsCount,
  };

  const generatedSvg = generateProgressSvg(progressStats);

  // 7. Prepare atomic multi-file commit changes
  const fileChanges: FileChange[] = [
    {
      path: solutionRelPath,
      content: submission.code ?? '',
    },
    {
      path: metadataRelPath,
      content: JSON.stringify(updatedMeta, null, 2),
    },
    {
      path: notesRelPath,
      content: notesContent,
    },
    {
      path: SYNC_INDEX_PATH,
      content: JSON.stringify(syncIndex, null, 2),
    },
    ...(appSettings?.preferences?.generateReadme === false
      ? []
      : [{ path: README_PATH, content: generatedReadme }]),
    ...(appSettings?.preferences?.generateProgressSvg === false
      ? []
      : [{ path: PROGRESS_SVG_PATH, content: generatedSvg }]),
    {
      // One file per ISO week, regenerated on each sync so it is always current
      path: weeklySummaryPath(new Date(solvedAtIso)),
      content: generateWeeklySummary(syncIndex, new Date(solvedAtIso), basePrefix),
    },
  ];

  // 8. Commit message formatting
  const commitMessage = `feat(leetcode): sync ${submission.problemTitle || submission.problemSlug} (${submission.language.toUpperCase()})`;

  const commitSha = await createAtomicCommit(client, {
    message: commitMessage,
    files: fileChanges,
    author: settings.authorName && settings.authorEmail
      ? { name: settings.authorName, email: settings.authorEmail }
      : undefined,
  });

  // 9. Persist updated index & problem cache locally
  await storage.saveSyncIndex(syncIndex);
  await storage.saveProblemMetadata(updatedMeta);

  return {
    success: true,
    isDuplicate: false,
    commitSha,
    filesUpdated: fileChanges.map((f) => f.path),
  };
}
