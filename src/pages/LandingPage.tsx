import { useEffect } from 'react';
import RepoInput from '@/components/landing/RepoInput';
import ConfigPanel from '@/components/landing/ConfigPanel';
import FeaturesSection from '@/components/landing/FeaturesSection';
import QuickStartGuide from '@/components/landing/QuickStartGuide';
import ErrorBoundary from '@/components/common/ErrorBoundary';

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-blue-500 flex items-center justify-center text-white font-bold text-lg">
        CW
      </div>
      <span className="text-xl font-bold text-gray-900">CodeWhisper</span>
    </div>
  );
}

function HeroSection() {
  return (
    <div className="text-center py-20 px-6">
      <div className="flex justify-center mb-6">
        <Logo />
      </div>
      <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
        AI 驱动的 GitHub 仓库智能探索
      </h1>
      <p className="text-lg text-gray-500 mb-10 max-w-xl mx-auto">
        无需克隆仓库，在浏览器中即可浏览、搜索和理解任意开源项目
      </p>
      <RepoInput />
    </div>
  );
}

export default function LandingPage() {
  useEffect(() => {
    document.title = 'CodeWhisper - AI 驱动的 GitHub 仓库智能探索';
  }, []);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-white">
        <HeroSection />
        <FeaturesSection />
        <QuickStartGuide />
        <ConfigPanel />
        <footer className="text-center py-6 text-sm text-gray-400 border-t border-gray-100">
          CodeWhisper v0.1 · 纯前端 · 数据本地存储
        </footer>
      </div>
    </ErrorBoundary>
  );
}
