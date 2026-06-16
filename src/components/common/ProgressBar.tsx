import type { ProgressInfo } from '@/types';

interface ProgressBarProps {
  progress: ProgressInfo | null;
}

export default function ProgressBar({ progress }: ProgressBarProps) {
  if (!progress) return null;
  const percent = progress.total > 0
    ? Math.round((progress.current / progress.total) * 100)
    : 0;

  return (
    <div className="w-full px-4 py-2 bg-zinc-900 border-b border-zinc-800">
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500 transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className="text-xs text-zinc-500 whitespace-nowrap font-mono">
          {progress.current} / {progress.total}
        </span>
      </div>
      {progress.message && <p className="text-xs text-zinc-600 mt-1">{progress.message}</p>}
    </div>
  );
}
