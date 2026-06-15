import { Progress } from 'antd';
import type { ProgressInfo } from '@/types';

interface ProgressBarProps {
  progress: ProgressInfo | null;
}

export default function ProgressBar({ progress }: ProgressBarProps) {
  if (!progress) return null;

  const percent =
    progress.total > 0
      ? Math.round((progress.current / progress.total) * 100)
      : 0;

  return (
    <div className="w-full px-4 py-2 bg-white border-b border-gray-200">
      <div className="flex items-center gap-3">
        <Progress
          percent={percent}
          size="small"
          className="flex-1"
          strokeColor="#1677ff"
          showInfo={false}
        />
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {progress.current} / {progress.total}
        </span>
      </div>
      {progress.message && (
        <p className="text-xs text-gray-400 mt-1">{progress.message}</p>
      )}
    </div>
  );
}
