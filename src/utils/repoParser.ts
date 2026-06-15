export interface RepoInfo {
  owner: string;
  repo: string;
}

/**
 * 解析 GitHub 仓库输入，支持 `owner/repo` 格式和完整 URL 格式。
 * 例如:
 *   "facebook/react"        → { owner: "facebook", repo: "react" }
 *   "https://github.com/facebook/react" → { owner: "facebook", repo: "react" }
 *   "https://github.com/facebook/react.git" → { owner: "facebook", repo: "react" }
 */
export function parseRepoInput(input: string): RepoInfo | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Try full URL format: https://github.com/owner/repo
  const urlMatch = trimmed.match(
    /^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/\s]+)\/([^/\s.#?]+)/
  );
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }

  // Try owner/repo format
  const shortMatch = trimmed.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2] };
  }

  return null;
}

/** 构建完整的 GitHub 仓库 URL */
export function buildRepoUrl(owner: string, repo: string): string {
  return `https://github.com/${owner}/${repo}`;
}
