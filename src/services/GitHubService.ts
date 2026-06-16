import { GITHUB_API_BASE, MAX_CONCURRENT_REQUESTS } from '@/config/constants';
import type { RepoMeta, TreeNode } from '@/types';

interface GitHubContentItem {
  name: string;
  path: string;
  type: 'file' | 'dir' | 'tree';
  sha: string;
  size?: number;
  url?: string;
  download_url?: string | null;
}

export class GitHubService {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github.v3+json',
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }
    return headers;
  }

  private async apiGet<T>(url: string): Promise<T> {
    const response = await fetch(url, { headers: this.getHeaders() });

    if (response.status === 401) {
      throw new Error('Token 无效或已过期，请重新配置');
    }
    if (response.status === 403) {
      const rateLimitRemaining = response.headers.get('X-RateLimit-Remaining');
      if (rateLimitRemaining === '0') {
        throw new Error('GitHub API 请求频率已达上限，请稍后再试');
      }
      throw new Error('权限不足，请检查 Token 权限');
    }
    if (response.status === 404) {
      throw new Error('仓库或文件不存在');
    }
    if (!response.ok) {
      throw new Error(`请求失败 (${response.status}): ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }

  /** 验证仓库是否存在并获取元信息 */
  async validateRepo(owner: string, repo: string): Promise<RepoMeta> {
    const data = await this.apiGet<{
      full_name: string;
      default_branch: string;
      updated_at: string;
      description?: string;
    }>(`${GITHUB_API_BASE}/repos/${owner}/${repo}`);

    return {
      repoId: `${owner}/${repo}`,
      fullName: data.full_name,
      branch: data.default_branch,
      defaultBranch: data.default_branch,
      lastAccessed: new Date().toISOString(),
      lastUpdated: data.updated_at,
    };
  }

  /** 获取单层目录内容 */
  async fetchDir(
    owner: string,
    repo: string,
    path: string,
    branch: string,
    signal?: AbortSignal
  ): Promise<TreeNode[]> {
    const apiPath = path
      ? `/repos/${owner}/${repo}/contents/${path}`
      : `/repos/${owner}/${repo}/contents/`;
    const url = `${GITHUB_API_BASE}${apiPath}?ref=${branch}`;

    const data = await this.apiGet<GitHubContentItem[] | GitHubContentItem>(url);

    // If it's a single file, wrap it
    const items = Array.isArray(data) ? data : [data];

    return items
      .filter((item) => item.type === 'file' || item.type === 'dir')
      .map((item) => ({
        id: item.path,
        name: item.name,
        path: item.path,
        type: item.type === 'dir' ? 'tree' as const : 'blob' as const,
        sha: item.sha,
        size: item.size,
        loaded: false,
        loading: false,
      }));
  }

  /** 广度优先获取完整文件树，逐步 yield 节点 */
  async *fetchTree(
    owner: string,
    repo: string,
    branch: string,
    signal?: AbortSignal
  ): AsyncGenerator<TreeNode[], void, unknown> {
    const queue: { path: string }[] = [{ path: '' }];
    const visited = new Set<string>();
    let pending = 0;
    let results: TreeNode[] = [];

    while (queue.length > 0 || pending > 0) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      // Dispatch up to MAX_CONCURRENT_REQUESTS requests in parallel
      while (queue.length > 0 && pending < MAX_CONCURRENT_REQUESTS) {
        const { path } = queue.shift()!;
        if (visited.has(path)) continue;
        visited.add(path);

        pending++;
        this.fetchDir(owner, repo, path, branch, signal)
          .then((children) => {
            pending--;
            for (const child of children) {
              if (child.type === 'tree') {
                queue.push({ path: child.path });
              }
              results.push(child);
            }
          })
          .catch((err) => {
            pending--;
            console.error(`Failed to fetch ${path}:`, err);
          });
      }

      if (results.length > 0) {
        yield results;
        results = [];
      }

      // Small sleep to avoid busy loop
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }

  /** 获取文件内容（自动 base64 解码） */
  async fetchFile(
    owner: string,
    repo: string,
    path: string,
    branch: string
  ): Promise<string> {
    const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${path}?ref=${branch}`;
    const data = await this.apiGet<{ content: string; encoding: string }>(url);

    if (data.encoding === 'base64') {
      const binaryString = atob(data.content);
      const bytes = Uint8Array.from(binaryString, (c) => c.charCodeAt(0));
      return new TextDecoder('utf-8').decode(bytes);
    }
    return data.content;
  }

  /** 获取单个文件元数据 */
  async fetchFileMeta(
    owner: string,
    repo: string,
    path: string,
    branch: string
  ): Promise<TreeNode> {
    const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${path}?ref=${branch}`;
    const data = await this.apiGet<GitHubContentItem>(url);

    return {
      id: data.path,
      name: data.name,
      path: data.path,
      type: data.type === 'dir' ? 'tree' : 'blob',
      sha: data.sha,
      size: data.size,
      loaded: false,
      loading: false,
    };
  }
}
