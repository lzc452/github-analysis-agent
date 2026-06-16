import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

// Mock GSAP
vi.mock('gsap', () => ({
  default: {
    registerPlugin: vi.fn(),
    matchMedia: vi.fn(() => ({ add: vi.fn() })),
    from: vi.fn(),
  },
  gsap: {
    registerPlugin: vi.fn(),
    matchMedia: vi.fn(() => ({ add: vi.fn() })),
    from: vi.fn(),
  },
}));

vi.mock('gsap/ScrollTrigger', () => ({
  ScrollTrigger: {},
}));

vi.mock('@gsap/react', () => ({
  useGSAP: vi.fn(),
}));

// Mock storage utilities
vi.mock('@/utils/storage', () => ({
  getItem: vi.fn().mockReturnValue(null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
}));

import ConfigPanel from '@/components/landing/ConfigPanel';

describe('ConfigPanel', () => {
  it('应渲染配置面板的标题', () => {
    render(<ConfigPanel />);
    expect(screen.getByText('API 配置')).toBeInTheDocument();
  });

  it('应渲染已配置状态指示器（初始未配置时不显示）', () => {
    render(<ConfigPanel />);
    expect(screen.queryByText('已配置')).not.toBeInTheDocument();
  });

  it('应渲染配置面板区域', () => {
    render(<ConfigPanel />);
    const section = document.getElementById('config-panel');
    expect(section).toBeInTheDocument();
  });
});
