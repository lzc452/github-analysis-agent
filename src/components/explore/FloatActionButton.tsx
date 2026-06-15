import { useState, useEffect } from 'react';
import { Button } from 'antd';
import { MessageOutlined } from '@ant-design/icons';
import { useAppStore } from '@/stores/useAppStore';
import type { Message } from '@/types';

interface FloatActionButtonProps {
  visible: boolean;
  position: { x: number; y: number } | null;
  selectedText: string | null;
  onSend?: (question: string) => void;
}

export default function FloatActionButton({
  visible,
  position,
  selectedText,
  onSend,
}: FloatActionButtonProps) {
  const activeFile = useAppStore((s) => s.activeFile);

  if (!visible || !position || !selectedText) return null;

  const handleClick = () => {
    const question = [
      '请解释以下代码：',
      `\`\`\`文件路径: ${activeFile || '未知文件'}`,
      selectedText,
      '```',
    ].join('\n');

    // Add as user message
    const userMsg: Message = {
      id: `msg_float_${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: Date.now(),
    };
    useAppStore.getState().addMessage(userMsg);

    // Trigger send via callback
    if (onSend) {
      onSend(question);
    }
  };

  return (
    <div
      className="fixed z-50 animate-fade-in"
      style={{
        left: Math.min(position.x, window.innerWidth - 160),
        top: Math.min(position.y, window.innerHeight - 60),
      }}
    >
      <Button
        type="primary"
        size="small"
        icon={<MessageOutlined />}
        onClick={handleClick}
        className="shadow-lg hover:shadow-xl transition-shadow"
      >
        向 AI 提问
      </Button>
    </div>
  );
}
