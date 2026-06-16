import { useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getItem } from '@/utils/storage';
import { EditorController } from '@/services/EditorController';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import AppHeader from '@/components/layout/AppHeader';
import ThreePanelLayout from '@/components/layout/ThreePanelLayout';
import FileTree from '@/components/explore/FileTree';
import CodePreview from '@/components/explore/CodePreview';
import ChatPanel from '@/components/explore/ChatPanel';
import { useAppStore } from '@/stores/useAppStore';

function StatusCard({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  action: { label: string; onClick: () => void };
}) {
  return (
    <div className="landing-dark min-h-screen flex items-center justify-center bg-zinc-950 px-6">
      <div className="max-w-sm w-full bg-zinc-900/60 border border-zinc-800 rounded-xl p-8 text-center">
        <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-zinc-800/80 flex items-center justify-center text-violet-400">
          {icon}
        </div>
        <h2 className="text-xl font-bold text-zinc-100 mb-2">{title}</h2>
        <p className="text-sm text-zinc-500 mb-6 leading-relaxed">{subtitle}</p>
        <button
          onClick={action.onClick}
          className="px-6 py-2.5 rounded-lg text-sm font-medium text-white
            bg-gradient-to-r from-violet-600 to-blue-500
            hover:from-violet-500 hover:to-blue-400
            hover:shadow-[0_0_20px_rgba(124,58,237,0.3)]
            transition-all duration-300 active:scale-[0.98]"
        >
          {action.label}
        </button>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const repoParam = searchParams.get('repo');
  const branchParam = searchParams.get('branch') || 'main';
  const reset = useAppStore((s) => s.reset);
  const editorControllerRef = useRef<EditorController | null>(null);

  const githubToken = getItem<string>('githubToken');

  useEffect(() => {
    document.title = repoParam
      ? `CodeWhisper - ${repoParam}`
      : 'CodeWhisper - 探索';
    if (repoParam) {
      useAppStore.getState().setRepo(repoParam);
    }
    return () => {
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
      <StatusCard
        icon={
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        }
        title="未指定仓库"
        subtitle="请从首页输入仓库地址开始探索"
        action={{ label: '返回首页', onClick: () => navigate('/landing') }}
      />
    );
  }

  if (!githubToken) {
    return (
      <StatusCard
        icon={
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        }
        title="缺少 GitHub Token"
        subtitle="请先在配置页面设置 GitHub Token"
        action={{ label: '去配置', onClick: () => navigate('/landing') }}
      />
    );
  }

  return (
    <ErrorBoundary>
      <div className="landing-dark h-screen flex flex-col bg-zinc-950">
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
