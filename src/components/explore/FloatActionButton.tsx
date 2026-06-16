import { useAppStore } from '@/stores/useAppStore';
import type { Message } from '@/types';

interface FloatActionButtonProps {
  visible: boolean;
  position: { x: number; y: number } | null;
  selectedText: string | null;
  onSend?: (question: string) => void;
}

export default function FloatActionButton({ visible, position, selectedText, onSend }: FloatActionButtonProps) {
  const activeFile = useAppStore((s) => s.activeFile);

  if (!visible || !position || !selectedText) return null;

  const handleClick = () => {
    const question = [
      '请解释以下代码：',
      `\`\`\`文件路径: ${activeFile || '未知文件'}`,
      selectedText,
      '```',
    ].join('\n');

    const userMsg: Message = {
      id: `msg_float_${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: Date.now(),
    };
    useAppStore.getState().addMessage(userMsg);
    if (onSend) { onSend(question); }
  };

  return (
    <div
      className="fixed z-50 animate-fade-in"
      style={{
        left: Math.min(position.x, window.innerWidth - 160),
        top: Math.min(position.y, window.innerHeight - 60),
      }}
    >
      <button
        onClick={handleClick}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white
          bg-gradient-to-r from-violet-600 to-blue-500
          shadow-lg shadow-violet-500/20
          hover:from-violet-500 hover:to-blue-400
          hover:shadow-xl hover:shadow-violet-500/30
          active:scale-[0.97] transition-all duration-200"
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
        向 AI 提问
      </button>
    </div>
  );
}
