import { useState, useCallback, useRef, useEffect } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { GitHubService } from '@/services/GitHubService';
import { CacheService } from '@/services/CacheService';
import { AIService } from '@/services/AIService';
import { getItem } from '@/utils/storage';
import type { TreeNode, ProgressInfo } from '@/types';

interface UseGitHubTreeResult {
  treeData: TreeNode[];
  progress: ProgressInfo | null;
  loadTree: () => Promise<void>;
  cancelLoading: () => void;
}

/**
 * Background: generate AI semantic descriptions for root-level directories.
 * Runs sequentially after tree load; each description is saved to IndexedDB
 * and the corresponding tree node is updated in the Zustand store.
 */
async function generateDescriptions(
  repoId: string,
  openaiKey: string,
  cache: CacheService,
) {
  const aiService = new AIService({ apiKey: openaiKey });
  const { treeData, updateTreeNode } = useAppStore.getState();

  for (const node of treeData) {
    if (node.type !== 'tree' || node.description) continue;

    // Check cache
    const cached = await cache.getDescription(repoId, node.path);
    if (cached) {
      updateTreeNode(node.path, { description: cached.description });
      continue;
    }

    // Build child name list from loaded children (may be empty on fresh load)
    const currentState = useAppStore.getState();
    const currentNode = findNodeByPath(currentState.treeData, node.path);
    const childNames = currentNode?.children?.map((c) => c.name) || [node.name];

    const desc = await aiService.describePath(node.path, childNames);
    if (desc) {
      await cache.saveDescription({
        repoId,
        path: node.path,
        description: desc,
        generatedAt: new Date().toISOString(),
      });
      updateTreeNode(node.path, { description: desc });
    }
  }
}

function findNodeByPath(nodes: TreeNode[], path: string): TreeNode | null {
  for (const n of nodes) {
    if (n.path === path) return n;
    if (n.children) {
      const found = findNodeByPath(n.children, path);
      if (found) return found;
    }
  }
  return null;
}

export function useGitHubTree(
  owner: string,
  repo: string,
  branch: string
): UseGitHubTreeResult {
  const abortRef = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);

  const treeData = useAppStore((s) => s.treeData);
  const setTreeData = useAppStore((s) => s.setTreeData);
  const setProgress = useAppStore((s) => s.setProgress);
  const progress = useAppStore((s) => s.progress);
  const setError = useAppStore((s) => s.setError);
  const setGlobalLoading = useAppStore((s) => s.setLoading);

  const loadTree = useCallback(async () => {
    const token = getItem<string>('githubToken');
    if (!token) {
      setError('请先配置 GitHub Token');
      return;
    }

    // Cancel previous request
    if (abortRef.current) {
      abortRef.current.abort();
    }
    abortRef.current = new AbortController();
    const signal = abortRef.current.signal;

    setLoading(true);
    setGlobalLoading(true);
    setError(null);

    const gh = new GitHubService(token);
    const cache = new CacheService();
    const repoId = `${owner}/${repo}`;
    const allNodes: TreeNode[] = [];

    try {
      // Check cache first
      const cached = await cache.getTree(repoId);
      if (cached && cached.length > 0) {
        setTreeData(cached.filter((n) => !n.path.includes('/')));
        setLoading(false);
        setGlobalLoading(false);
        // Trigger descriptions in background (don't await)
        const openaiKey = getItem<string>('openaiKey');
        if (openaiKey) {
          generateDescriptions(repoId, openaiKey, cache).catch(() => {});
        }
        return;
      }

      let totalCount = 0;
      for await (const batch of gh.fetchTree(owner, repo, branch, signal)) {
        allNodes.push(...batch);
        totalCount += batch.length;

        // Build root-level tree
        const rootChildren = allNodes.filter((n) => !n.path.includes('/'));
        const rootNodes = rootChildren.map((n) => ({
          ...n,
          children: [],
          loaded: true,
          loading: false,
        }));
        setTreeData(rootNodes);
        setProgress({
          current: totalCount,
          total: totalCount + 10,
          message: `已加载 ${totalCount} 个文件/目录...`,
        });
      }

      // Save to cache
      await cache.saveTree(repoId, allNodes);
      setProgress(null);

      // Trigger descriptions in background (don't await)
      const openaiKey = getItem<string>('openaiKey');
      if (openaiKey) {
        generateDescriptions(repoId, openaiKey, cache).catch(() => {});
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const msg = err instanceof Error ? err.message : '加载文件树失败';
      setError(msg);
    } finally {
      setLoading(false);
      setGlobalLoading(false);
      setProgress(null);
    }
  }, [owner, repo, branch, setTreeData, setProgress, setError, setGlobalLoading]);

  const cancelLoading = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  return { treeData, progress, loadTree, cancelLoading };
}
