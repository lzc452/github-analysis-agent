import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import FeaturesSection from '@/components/landing/FeaturesSection';

describe('FeaturesSection', () => {
  it('应渲染核心特性标题', () => {
    render(<FeaturesSection />);
    expect(screen.getByText('核心特性')).toBeInTheDocument();
  });

  it('应渲染所有四个特性卡片', () => {
    render(<FeaturesSection />);

    expect(screen.getByText('零克隆语义地图')).toBeInTheDocument();
    expect(screen.getByText('多轮对话精准跳转')).toBeInTheDocument();
    expect(screen.getByText('选中代码提问')).toBeInTheDocument();
    expect(screen.getByText('完全本地运行')).toBeInTheDocument();
  });
});
