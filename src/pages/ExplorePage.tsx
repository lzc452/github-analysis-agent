import { useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Result, Button } from 'antd';
import { getItem } from '@/utils/storage';
import { EditorController } from '@/services/EditorController';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import AppHeader from '@/components/layout/AppHeader';
import ThreePanelLayout from '@/components/layout/ThreePanelLayout';
import FileTree from '@/components/explore/FileTree';
import CodePreview from '@/components/explore/CodePreview';
import ChatPanel from '@/components/explore/ChatPanel';
import { useAppStore } from '@/stores/useAppStore';

export default function ExplorePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const repoParam = searchParams.get('repo');
  const branchParam = searchParams.get('branch') || 'main';
  const reset = useAppStore((s) => s.reset);
  const editorControllerRef = useRef<EditorController | null>(null);

  // Check keys
  const githubToken = getItem<string>('githubToken');

  useEffect(() => {
    document.title = repoParam
      ? `CodeWhisper - ${repoParam}`
      : 'CodeWhisper - 探索';
    // Reset store on new repo
    if (repoParam) {
      useAppStore.getState().setRepo(repoParam);
    }
    return () => {
      // Cleanup EditorController on unmount
      if (editorControllerRef.current) {
        editorControllerRef.current.destroy();
        editorControllerRef.current = null;
      }
      if ((window as any).__codewhisper_editorController) {
        (window as any).__codewhisper_editorController.destroy();
        (window as any).__codewhisper_editorController = null;
      }
    };
  }, [repoParam]);

  const repoDisplayName = repoParam
    ? `${repoParam} (${branchParam})`
    : '未选择仓库';

  if (!repoParam) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Result
          status="warning"
          title="未指定仓库"
          subTitle="请从首页输入仓库地址开始探索"
          extra={
            <Button type="primary" onClick={() => navigate('/landing')}>
              返回首页
            </Button>
          }
        />
      </div>
    );
  }

  if (!githubToken) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Result
          status="error"
          title="缺少 GitHub Token"
          subTitle="请先在配置页面设置 GitHub Token"
          extra={
            <Button type="primary" onClick={() => navigate('/landing')}>
              去配置
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="h-screen flex flex-col">
        <AppHeader
          repoName={repoDisplayName}
          onRefresh={() => {
            reset();
            navigate(`/explore?repo=${repoParam}&branch=${branchParam}`);
          }}
        />
        <div className="flex-1 overflow-hidden">
          <ThreePanelLayout
            leftPanel={<FileTree />}
            centerPanel={<CodePreview />}
            rightPanel={<ChatPanel />}
          />
        </div>
      </div>
    </ErrorBoundary>
  );
}
