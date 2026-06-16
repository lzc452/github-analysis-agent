import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import RepoInput from '@/components/landing/RepoInput';

gsap.registerPlugin(ScrollTrigger);

export default function CTASection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set('.cta-animate', { y: 24, opacity: 0 });
      gsap.to('.cta-animate', {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 90%',
          once: true,
        },
      });
    });
  }, { scope: sectionRef });

  const handleClick = () => {
    document.getElementById('config-panel')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      className="relative py-32 px-6"
    >
      {/* Radial glow background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(124,58,237,0.1) 0%, transparent 60%)',
        }}
      />

      <div className="relative max-w-2xl mx-auto text-center flex flex-col items-center">
        <h2 className="cta-animate text-3xl md:text-4xl font-bold text-zinc-100 tracking-tight">
          开始探索你的第一个仓库
        </h2>

        <p className="cta-animate text-zinc-400 mt-4">
          输入任意 GitHub 仓库地址，AI 会在几秒内为你生成语义地图
        </p>

        <div className="cta-animate mt-8 w-full flex justify-center">
          <RepoInput />
        </div>

        <button
          onClick={handleClick}
          className="cta-animate mt-6 inline-flex items-center px-8 py-3 rounded-lg
            bg-gradient-to-r from-violet-600 to-blue-500
            text-white font-medium text-sm
            transition-all duration-300
            hover:shadow-[0_0_24px_rgba(124,58,237,0.4)]
            hover:from-violet-500 hover:to-blue-400
            focus:outline-none focus:ring-2 focus:ring-violet-500/50"
        >
          开始使用
        </button>

        <p className="cta-animate text-zinc-600 text-xs mt-6">
          无需注册，无需安装，打开即用
        </p>
      </div>
    </section>
  );
}
