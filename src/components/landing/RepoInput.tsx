import { useState, useRef } from 'react';
import { Input, Button, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { parseRepoInput } from '@/utils/repoParser';
import { getItem } from '@/utils/storage';
import { GitHubService } from '@/services/GitHubService';

export default function RepoInput() {
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleExplore = async () => {
    const parsed = parseRepoInput(value);
    if (!parsed) {
      message.error('请输入有效的仓库地址（owner/repo 或完整 URL）');
      return;
    }

    // Check token
    const token = getItem<string>('githubToken');
    if (!token) {
      message.warning('请先配置 GitHub Token');
      // Scroll to config panel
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
    <div className="flex items-center gap-3 w-full max-w-2xl mx-auto">
      <Input
        ref={inputRef as any}
        size="large"
        placeholder="输入仓库地址，如 facebook/react 或 https://github.com/facebook/react"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        prefix={<SearchOutlined className="text-gray-400" />}
        className="flex-1 transition-shadow duration-300 focus-within:shadow-lg focus-within:shadow-blue-100"
      />
      <Button
        type="primary"
        size="large"
        loading={loading}
        onClick={handleExplore}
        className="min-w-[100px]"
      >
        {loading ? '校验中…' : '探索'}
      </Button>
    </div>
  );
}
