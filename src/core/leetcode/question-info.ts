import { ProblemDifficulty } from '../types/submission';

export interface QuestionInfo {
  questionId?: string;
  difficulty?: ProblemDifficulty;
  topicTags: string[];
}

/**
 * Fetches public question info (topic tags, difficulty, frontend id) from LeetCode's GraphQL API.
 * Never throws: returns null on any failure or timeout so syncing is never blocked by it.
 */
export async function fetchQuestionInfo(
  slug: string,
  site: 'us' | 'cn' = 'us',
  timeoutMs: number = 4000,
  fetchImpl: typeof fetch = fetch
): Promise<QuestionInfo | null> {
  if (!slug) return null;
  const endpoint = site === 'cn' ? 'https://leetcode.cn/graphql/' : 'https://leetcode.com/graphql';
  const query = `
    query questionInfo($titleSlug: String!) {
      question(titleSlug: $titleSlug) {
        questionFrontendId
        difficulty
        topicTags { name slug }
      }
    }`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables: { titleSlug: slug } }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    const q = json?.data?.question;
    if (!q) return null;
    const difficulty = ['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? (q.difficulty as ProblemDifficulty) : undefined;
    return {
      questionId: q.questionFrontendId ? String(q.questionFrontendId) : undefined,
      difficulty,
      topicTags: Array.isArray(q.topicTags) ? q.topicTags.map((t: any) => t?.name).filter(Boolean) : [],
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
