import { useCallback } from 'react';
import type { JumpLink as JumpLinkType } from '@/types';
import { useAppStore } from '@/stores/useAppStore';
import { Tooltip } from 'antd';

interface JumpLinkProps {
  link: JumpLinkType;
  children?: React.ReactNode;
}

/**
 * 从 Message.links 渲染可点击的跳转链接
 * 点击后设置 activeFile 并尝试跳转到对应行号
 */
export default function JumpLink({ link, children }: JumpLinkProps) {
  const setActiveFile = useAppStore((s) => s.setActiveFile);

  const handleClick = useCallback(() => {
    setActiveFile(link.filePath);
    // Scroll to line after a short delay to let the file load
    setTimeout(() => {
      const state = useAppStore.getState();
      if (state.activeFile === link.filePath) {
        // The EditorController or Monaco will handle the line jump
        window.dispatchEvent(
          new CustomEvent('codewhisper:jump', {
            detail: { filePath: link.filePath, line: link.line },
          })
        );
      }
    }, 300);
  }, [link, setActiveFile]);

  return (
    <Tooltip title={`跳转到 ${link.filePath}:${link.line}`}>
      <span
        className="text-blue-500 cursor-pointer hover:text-blue-700 hover:underline font-mono text-xs"
        onClick={handleClick}
      >
        {children || link.fullText}
      </span>
    </Tooltip>
  );
}
