import { useState } from 'react';
import { Modal } from 'antd';
import { useNavigate } from 'react-router-dom';
import ConfigPanel from '@/components/landing/ConfigPanel';

interface AppHeaderProps {
  repoName: string;
  onRefresh?: () => void;
}

function IconButton({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className="w-8 h-8 flex items-center justify-center rounded-md
        text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800
        transition-colors duration-200"
    >
      {children}
    </button>
  );
}

export default function AppHeader({ repoName, onRefresh }: AppHeaderProps) {
  const navigate = useNavigate();
  const [configOpen, setConfigOpen] = useState(false);

  return (
    <>
      <header className="flex items-center justify-between h-11 px-3 bg-zinc-900 border-b border-zinc-800">
        <div className="flex items-center gap-2 min-w-0">
          <IconButton title="返回首页" onClick={() => navigate('/landing')}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </IconButton>
          <div className="w-5 h-5 rounded bg-gradient-accent flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-[7px]">CW</span>
          </div>
          <span className="text-sm font-medium text-zinc-200 truncate max-w-[300px] font-mono">
            {repoName}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {onRefresh && (
            <IconButton title="刷新文件树" onClick={onRefresh}>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" />
              </svg>
            </IconButton>
          )}
          <IconButton title="API 配置" onClick={() => setConfigOpen(true)}>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </IconButton>
        </div>
      </header>

      <Modal
        title="API 配置"
        open={configOpen}
        onCancel={() => setConfigOpen(false)}
        footer={null}
        width={480}
        className="landing-dark"
      >
        <ConfigPanel />
      </Modal>
    </>
  );
}
