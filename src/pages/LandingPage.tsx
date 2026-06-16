import { useEffect, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import RepoInput from '@/components/landing/RepoInput';
import ConfigPanel from '@/components/landing/ConfigPanel';
import FeaturesSection from '@/components/landing/FeaturesSection';
import QuickStartGuide from '@/components/landing/QuickStartGuide';
import WorkflowSection from '@/components/landing/WorkflowSection';
import TechStackSection from '@/components/landing/TechStackSection';
import StatsSection from '@/components/landing/StatsSection';
import FAQSection from '@/components/landing/FAQSection';
import CTASection from '@/components/landing/CTASection';
import ErrorBoundary from '@/components/common/ErrorBoundary';

gsap.registerPlugin(useGSAP, ScrollTrigger);

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-gradient-accent flex items-center justify-center">
        <span className="text-white font-bold text-sm tracking-tight">CW</span>
      </div>
      <span className="text-lg font-semibold text-zinc-100 tracking-tight">CodeWhisper</span>
    </div>
  );
}

function HeroSection() {
  const heroRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.from('.hero-logo', {
        y: 20,
        opacity: 0,
        duration: 0.6,
      })
      .from('.hero-headline span', {
        y: 40,
        opacity: 0,
        duration: 0.8,
        stagger: 0.08,
      }, '-=0.2')
      .from('.hero-subtext', {
        y: 20,
        opacity: 0,
        duration: 0.6,
      }, '-=0.4')
      .from('.hero-input', {
        y: 20,
        opacity: 0,
        duration: 0.6,
      }, '-=0.3')
      .from('.hero-visual', {
        scale: 0.92,
        opacity: 0,
        duration: 0.8,
      }, '-=0.5');
    });
  }, { scope: heroRef });

  return (
    <section
      ref={heroRef}
      className="min-h-[100dvh] flex items-center hero-grid-bg relative overflow-hidden"
    >
      {/* Subtle radial glow behind hero content */}
      <div
        className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-20 pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)',
        }}
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-12 w-full py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: Content */}
          <div className="max-w-xl">
            <div className="hero-logo mb-8">
              <Logo />
            </div>

            <h1 className="hero-headline text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter leading-[1.1] text-zinc-50 mb-6 font-display">
              <span className="inline-block">AI 驱动的</span>{' '}
              <span className="inline-block">GitHub 仓库</span>
              <br />
              <span className="inline-block gradient-text">智能探索</span>
            </h1>

            <p className="hero-subtext text-lg text-zinc-400 mb-10 max-w-[50ch] leading-relaxed">
              无需克隆，在浏览器中浏览、提问、理解任意开源项目
            </p>

            <div className="hero-input">
              <RepoInput />
            </div>
          </div>

          {/* Right: Decorative visual element */}
          <div className="hero-visual hidden lg:block">
            <HeroVisual />
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroVisual() {
  return (
    <div className="relative">
      {/* Main card with gradient border */}
      <div className="gradient-border p-6 animate-float">
        {/* Fake code preview - abstract representation, not a fake terminal */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-3 h-3 rounded-full bg-zinc-700" />
            <div className="w-3 h-3 rounded-full bg-zinc-700" />
            <div className="w-3 h-3 rounded-full bg-zinc-700" />
            <div className="ml-4 h-5 w-48 rounded bg-zinc-800" />
          </div>
          <div className="space-y-2 font-mono text-xs">
            <div className="flex gap-3">
              <span className="text-zinc-600 select-none w-6 text-right">1</span>
              <span className="text-violet-400">import</span>
              <span className="text-zinc-300">{'{ analyze }'}</span>
              <span className="text-violet-400">from</span>
              <span className="text-emerald-400">'./ai'</span>
            </div>
            <div className="flex gap-3">
              <span className="text-zinc-600 select-none w-6 text-right">2</span>
              <span className="text-zinc-500" />
            </div>
            <div className="flex gap-3">
              <span className="text-zinc-600 select-none w-6 text-right">3</span>
              <span className="text-blue-400">const</span>
              <span className="text-zinc-200">insights</span>
              <span className="text-zinc-500">=</span>
              <span className="text-blue-400">await</span>
              <span className="text-yellow-300">analyze</span>
              <span className="text-zinc-400">(repo)</span>
            </div>
            <div className="flex gap-3">
              <span className="text-zinc-600 select-none w-6 text-right">4</span>
              <span className="text-zinc-500" />
            </div>
            <div className="flex gap-3">
              <span className="text-zinc-600 select-none w-6 text-right">5</span>
              <span className="text-zinc-500">{'// 语义地图已生成'}</span>
            </div>
            <div className="flex gap-3">
              <span className="text-zinc-600 select-none w-6 text-right">6</span>
              <span className="text-blue-400">return</span>
              <span className="text-zinc-200">insights</span>
            </div>
          </div>
        </div>
      </div>

      {/* Small floating badge */}
      <div className="absolute -bottom-4 -right-4 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 flex items-center gap-2 animate-pulse-glow">
        <div className="w-2 h-2 rounded-full bg-emerald-400" />
        <span className="text-xs text-zinc-400 font-mono">AI ready</span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  useEffect(() => {
    document.title = 'CodeWhisper - AI 驱动的 GitHub 仓库智能探索';
  }, []);

  return (
    <ErrorBoundary>
      <div className="landing-dark min-h-screen">
        <HeroSection />
        <FeaturesSection />
        <WorkflowSection />
        <QuickStartGuide />
        <StatsSection />
        <TechStackSection />
        <FAQSection />
        <CTASection />
        <ConfigPanel />
        <footer className="border-t border-zinc-800/50">
          <div className="max-w-5xl mx-auto px-6 py-12 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-md bg-gradient-accent flex items-center justify-center">
                <span className="text-white font-bold text-[10px]">CW</span>
              </div>
              <span className="text-sm font-medium text-zinc-400">CodeWhisper</span>
            </div>
            <div className="flex items-center gap-6 text-xs text-zinc-600">
              <span>纯前端架构</span>
              <span>数据本地存储</span>
              <span>开源项目</span>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
