import { useState } from 'react';
import { message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { parseRepoInput } from '@/utils/repoParser';
import { getItem } from '@/utils/storage';
import { GitHubService } from '@/services/GitHubService';

export default function RepoInput() {
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const navigate = useNavigate();

  const handleExplore = async () => {
    if (!value.trim()) return;

    const parsed = parseRepoInput(value);
    if (!parsed) {
      message.error('请输入有效的仓库地址（owner/repo 或完整 URL）');
      return;
    }

    const token = getItem<string>('githubToken');
    if (!token) {
      message.warning('请先配置 GitHub Token');
      const configEl = document.getElementById('config-panel');
      if (configEl) {
        configEl.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    setLoading(true);
    try {
      const gitHub = new GitHubService(token);
      const meta = await gitHub.validateRepo(parsed.owner, parsed.repo);

      message.success(`仓库验证通过: ${meta.fullName}`);
      navigate(
        `/explore?repo=${parsed.owner}/${parsed.repo}&branch=${meta.defaultBranch}`
      );
    } catch (err) {
      if (err instanceof Error) {
        message.error(err.message);
      } else {
        message.error('验证失败，请稍后重试');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleExplore();
    }
  };

  return (
    <div className="flex items-center gap-3 w-full max-w-xl">
      <div
        className={`
          flex-1 flex items-center gap-3 rounded-lg px-4 py-3
          bg-zinc-900 border transition-all duration-300
          ${focused
            ? 'border-violet-500/50 shadow-[0_0_20px_rgba(124,58,237,0.1)]'
            : 'border-zinc-800 hover:border-zinc-700'
          }
        `}
      >
        <svg
          className="w-4 h-4 text-zinc-500 flex-shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          placeholder="facebook/react 或 GitHub URL"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoComplete="off"
          data-lpignore="true"
          data-form-type="other"
          className="flex-1 bg-transparent text-zinc-100 placeholder-zinc-600 outline-none text-sm font-mono"
        />
      </div>
      <button
        onClick={handleExplore}
        disabled={loading}
        className={`
          px-6 py-3 rounded-lg font-medium text-sm text-white
          bg-gradient-accent bg-[length:200%_200%]
          transition-all duration-300
          hover:bg-gradient-accent-hover hover:shadow-[0_0_24px_rgba(124,58,237,0.25)]
          active:scale-[0.98]
          disabled:opacity-50 disabled:cursor-not-allowed
          min-w-[100px]
        `}
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            校验中
          </span>
        ) : (
          '探索'
        )}
      </button>
    </div>
  );
}
