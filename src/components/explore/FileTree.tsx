import { useEffect, useState, useCallback } from 'react';
import { Tree, Spin } from 'antd';
import { FolderOutlined, FileOutlined } from '@ant-design/icons';
import type { TreeNode } from '@/types';
import { useAppStore } from '@/stores/useAppStore';
import { getItem } from '@/utils/storage';
import { GitHubService } from '@/services/GitHubService';
import { AIService } from '@/services/AIService';
import { CacheService } from '@/services/CacheService';
import { useGitHubTree } from '@/hooks/useGitHubTree';
import ProgressBar from '@/components/common/ProgressBar';
import { useSearchParams } from 'react-router-dom';
import type { DataNode, EventDataNode } from 'antd/es/tree';

interface AntTreeNode extends DataNode {
  path: string;
  type: 'blob' | 'tree';
  description?: string;
}

/** Convert our TreeNode to Ant Design Tree DataNode */
function toAntNodes(nodes: TreeNode[]): AntTreeNode[] {
  return nodes.map((node) => ({
    key: node.path,
    title: node.name,
    path: node.path,
    type: node.type,
    description: node.description,
    isLeaf: node.type === 'blob',
    icon:
      node.type === 'tree' ? (
        <FolderOutlined className="text-amber-400" />
      ) : (
        <FileOutlined className="text-violet-400" />
      ),
    children: node.children ? toAntNodes(node.children) : undefined,
  }));
}

/** Build a map from path -> TreeNode for quick lookups */
function buildPathMap(nodes: TreeNode[]): Map<string, TreeNode> {
  const map = new Map<string, TreeNode>();
  function walk(list: TreeNode[]) {
    for (const n of list) {
      map.set(n.path, n);
      if (n.children) walk(n.children);
    }
  }
  walk(nodes);
  return map;
}

/** Custom title renderer: shows name + description hint */
function titleRender(nodeData: AntTreeNode) {
  const desc = nodeData.description;
  return (
    <span className="group inline-flex items-center gap-1.5 max-w-full" title={desc || ''}>
      <span className="truncate">{String(nodeData.title)}</span>
      {desc && (
        <span className="hidden group-hover:inline text-[10px] text-zinc-500 truncate max-w-[180px] flex-shrink-0">
          — {desc}
        </span>
      )}
    </span>
  );
}

/** Background: generate descriptions for child directories after expand */
async function describeChildren(
  parentPath: string,
  children: TreeNode[],
  repoId: string,
  openaiKey: string,
) {
  const aiService = new AIService({ apiKey: openaiKey });
  const cache = new CacheService();

  for (const child of children) {
    if (child.type !== 'tree' || child.description) continue;

    const cached = await cache.getDescription(repoId, child.path);
    if (cached) {
      useAppStore.getState().updateTreeNode(child.path, { description: cached.description });
      continue;
    }

    const childNames = child.children?.map((c) => c.name) || [child.name];
    const desc = await aiService.describePath(child.path, childNames);
    if (desc) {
      await cache.saveDescription({
        repoId,
        path: child.path,
        description: desc,
        generatedAt: new Date().toISOString(),
      });
      useAppStore.getState().updateTreeNode(child.path, { description: desc });
    }
  }
}

export default function FileTree() {
  const [searchParams] = useSearchParams();
  const repoParam = searchParams.get('repo');
  const branchParam = searchParams.get('branch') || 'main';

  const treeData = useAppStore((s) => s.treeData);
  const setActiveFile = useAppStore((s) => s.setActiveFile);
  const progress = useAppStore((s) => s.progress);
  const updateTreeNode = useAppStore((s) => s.updateTreeNode);
  const isLoading = useAppStore((s) => s.isLoading);

  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [pathMap, setPathMap] = useState<Map<string, TreeNode>>(new Map());

  const owner = repoParam?.split('/')[0] || '';
  const repo = repoParam?.split('/')[1] || '';
  const repoId = repoParam || '';

  const { loadTree } = useGitHubTree(owner, repo, branchParam);

  useEffect(() => {
    setPathMap(buildPathMap(treeData));
  }, [treeData]);

  useEffect(() => {
    if (owner && repo) {
      loadTree();
    }
  }, [owner, repo, branchParam, loadTree]);

  /** Handle directory expansion — lazy load children + trigger description */
  const handleLoadData = async (node: EventDataNode<AntTreeNode>) => {
    const { path, type } = node as unknown as AntTreeNode;
    if (type !== 'tree') return;

    const existing = pathMap.get(path);
    if (existing?.loaded) return;

    updateTreeNode(path, { loading: true });

    const token = getItem<string>('githubToken');
    if (!token) return;

    const repoParts = repoParam?.split('/');
    if (!repoParts || repoParts.length < 2) return;

    try {
      const gh = new GitHubService(token);
      const children = await gh.fetchDir(
        repoParts[0],
        repoParts[1],
        path,
        branchParam
      );
      updateTreeNode(path, { children, loaded: true, loading: false });

      // Background: generate descriptions for child directories
      const openaiKey = getItem<string>('openaiKey');
      if (openaiKey) {
        describeChildren(path, children, repoId, openaiKey).catch(() => {});
      }
    } catch (err) {
      updateTreeNode(path, { loading: false });
      console.error(`Failed to load ${path}:`, err);
    }
  };

  const handleSelect = (
    _keys: React.Key[],
    info: { node: EventDataNode<AntTreeNode> }
  ) => {
    const node = info.node as unknown as AntTreeNode;
    if (node.type === 'blob') {
      setActiveFile(node.path);
    }
  };

  const antTreeData = toAntNodes(treeData);

  if (!repoParam) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-500 text-sm bg-zinc-900">
        未指定仓库
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-zinc-900">
      <ProgressBar progress={progress} />
      <div className="flex-1 overflow-auto p-2">
        {isLoading && treeData.length === 0 ? (
          <div className="flex items-center justify-center h-32">
            <Spin tip="加载中..." />
          </div>
        ) : (
          <Tree
            showIcon
            treeData={antTreeData}
            loadData={handleLoadData as any}
            onSelect={handleSelect as any}
            expandedKeys={expandedKeys}
            onExpand={(keys) => setExpandedKeys(keys)}
            titleRender={titleRender as any}
            className="text-sm"
          />
        )}
      </div>
    </div>
  );
}
