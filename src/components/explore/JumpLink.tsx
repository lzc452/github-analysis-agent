import { useCallback } from 'react';
import type { JumpLink as JumpLinkType } from '@/types';
import { useAppStore } from '@/stores/useAppStore';

interface JumpLinkProps {
  link: JumpLinkType;
  children?: React.ReactNode;
}

export default function JumpLink({ link, children }: JumpLinkProps) {
  const setActiveFile = useAppStore((s) => s.setActiveFile);

  const handleClick = useCallback(() => {
    setActiveFile(link.filePath);
    // Dispatch jump event — CodePreview will queue it if content is still loading
    window.dispatchEvent(
      new CustomEvent('codewhisper:jump', {
        detail: { filePath: link.filePath, line: link.line },
      })
    );
  }, [link, setActiveFile]);

  return (
    <span
      title={`跳转到 ${link.filePath}:${link.line}`}
      className="text-violet-400 cursor-pointer hover:text-violet-300 hover:underline font-mono text-xs transition-colors"
      onClick={handleClick}
    >
      {children || link.fullText}
    </span>
  );
}
