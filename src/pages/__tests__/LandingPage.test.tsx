import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Mock GSAP
vi.mock('gsap', () => ({
  default: {
    registerPlugin: vi.fn(),
    matchMedia: vi.fn(() => ({ add: vi.fn() })),
    timeline: vi.fn(() => ({ from: vi.fn().mockReturnThis() })),
    from: vi.fn(),
    to: vi.fn(),
    context: vi.fn(() => ({ revert: vi.fn() })),
  },
  gsap: {
    registerPlugin: vi.fn(),
    matchMedia: vi.fn(() => ({ add: vi.fn() })),
    timeline: vi.fn(() => ({ from: vi.fn().mockReturnThis() })),
    from: vi.fn(),
    to: vi.fn(),
  },
}));

vi.mock('gsap/ScrollTrigger', () => ({
  ScrollTrigger: {},
}));

vi.mock('@gsap/react', () => ({
  useGSAP: vi.fn(),
}));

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

vi.mock('@/components/landing/WorkflowSection', () => ({
  default: () => <div data-testid="workflow-section">WorkflowSection</div>,
}));

vi.mock('@/components/landing/TechStackSection', () => ({
  default: () => <div data-testid="tech-stack-section">TechStackSection</div>,
}));

vi.mock('@/components/landing/StatsSection', () => ({
  default: () => <div data-testid="stats-section">StatsSection</div>,
}));

vi.mock('@/components/landing/FAQSection', () => ({
  default: () => <div data-testid="faq-section">FAQSection</div>,
}));

vi.mock('@/components/landing/CTASection', () => ({
  default: () => <div data-testid="cta-section">CTASection</div>,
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

    expect(screen.getByText('AI 驱动的')).toBeInTheDocument();
    expect(screen.getByText('GitHub 仓库')).toBeInTheDocument();
    expect(screen.getByText('智能探索')).toBeInTheDocument();
  });

  it('应渲染 CodeWhisper 品牌标识', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    const elements = screen.getAllByText('CodeWhisper');
    expect(elements.length).toBeGreaterThanOrEqual(1);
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

    const footer = document.querySelector('footer');
    expect(footer).toBeInTheDocument();
    expect(footer?.textContent).toContain('CodeWhisper');
    expect(footer?.textContent).toContain('纯前端');
  });
});
