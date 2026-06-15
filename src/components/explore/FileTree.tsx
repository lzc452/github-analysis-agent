import { useEffect, useState, useCallback } from 'react';
import { Tree, Spin } from 'antd';
import { FolderOutlined, FileOutlined } from '@ant-design/icons';
import type { TreeNode } from '@/types';
import { useAppStore } from '@/stores/useAppStore';
import { getItem } from '@/utils/storage';
import { GitHubService } from '@/services/GitHubService';
import { useGitHubTree } from '@/hooks/useGitHubTree';
import ProgressBar from '@/components/common/ProgressBar';
import { useSearchParams } from 'react-router-dom';
import type { DataNode, EventDataNode } from 'antd/es/tree';

interface AntTreeNode extends DataNode {
  path: string;
  type: 'blob' | 'tree';
}

/** Convert our TreeNode to Ant Design Tree DataNode */
function toAntNodes(nodes: TreeNode[]): AntTreeNode[] {
  return nodes.map((node) => ({
    key: node.path,
    title: node.name,
    path: node.path,
    type: node.type,
    isLeaf: node.type === 'blob',
    icon:
      node.type === 'tree' ? (
        <FolderOutlined className="text-yellow-500" />
      ) : (
        <FileOutlined className="text-blue-400" />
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

  // Parse owner/repo from URL
  const owner = repoParam?.split('/')[0] || '';
  const repo = repoParam?.split('/')[1] || '';

  // Use the useGitHubTree hook
  const { loadTree } = useGitHubTree(owner, repo, branchParam);

  // Update path map when treeData changes
  useEffect(() => {
    setPathMap(buildPathMap(treeData));
  }, [treeData]);

  // Load tree on mount
  useEffect(() => {
    if (owner && repo) {
      loadTree();
    }
  }, [owner, repo, branchParam, loadTree]);

  /** Handle directory expansion - lazy load children */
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
      <div className="flex items-center justify-center h-full text-gray-400 text-sm">
        未指定仓库
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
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
            className="text-sm"
          />
        )}
      </div>
    </div>
  );
}
