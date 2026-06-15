import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Mock dependencies
vi.mock('@/utils/repoParser', () => ({
  parseRepoInput: vi.fn(),
}));

vi.mock('@/utils/storage', () => ({
  getItem: vi.fn(),
}));

vi.mock('@/services/GitHubService', () => ({
  GitHubService: vi.fn(),
}));

// We'll test RepoInput by importing and rendering it
import RepoInput from '@/components/landing/RepoInput';

describe('RepoInput', () => {
  it('应渲染输入框和探索按钮', () => {
    render(
      <MemoryRouter>
        <RepoInput />
      </MemoryRouter>
    );

    expect(screen.getByPlaceholderText(/仓库地址/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '探 索' })).toBeInTheDocument();
  });

  it('输入框应为空初始状态', () => {
    render(
      <MemoryRouter>
        <RepoInput />
      </MemoryRouter>
    );

    const input = screen.getByPlaceholderText(/仓库地址/) as HTMLInputElement;
    expect(input.value).toBe('');
  });
});
