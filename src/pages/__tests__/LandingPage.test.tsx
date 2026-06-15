import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Mock all child components
vi.mock('@/components/landing/RepoInput', () => ({
  default: () => <div data-testid="repo-input">RepoInput</div>,
}));

vi.mock('@/components/landing/ConfigPanel', () => ({
  default: () => <div data-testid="config-panel">ConfigPanel</div>,
}));

vi.mock('@/components/landing/FeaturesSection', () => ({
  default: () => <div data-testid="features-section">FeaturesSection</div>,
}));

vi.mock('@/components/landing/QuickStartGuide', () => ({
  default: () => <div data-testid="quick-start-guide">QuickStartGuide</div>,
}));

vi.mock('@/components/common/ErrorBoundary', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div data-testid="error-boundary">{children}</div>,
}));

import LandingPage from '@/pages/LandingPage';

describe('LandingPage', () => {
  it('应渲染页面标题', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByText('AI 驱动的 GitHub 仓库智能探索')).toBeInTheDocument();
  });

  it('应渲染 CodeWhisper 品牌标识', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByText('CodeWhisper')).toBeInTheDocument();
  });

  it('应包含所有主要子组件', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByTestId('repo-input')).toBeInTheDocument();
    expect(screen.getByTestId('features-section')).toBeInTheDocument();
    expect(screen.getByTestId('config-panel')).toBeInTheDocument();
    expect(screen.getByTestId('quick-start-guide')).toBeInTheDocument();
  });

  it('应渲染页脚', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/CodeWhisper v0.1/)).toBeInTheDocument();
  });
});
