import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const stats = [
  { number: '500+', label: '文件仓库支持', desc: '广度优先遍历，并发限制避免 API 限流' },
  { number: '<10s', label: '初始加载时间', desc: 'IndexedDB 缓存加速，二次访问秒开' },
  { number: '5 种', label: '编程语言解析', desc: 'JavaScript, TypeScript, Python, Go, Rust' },
  { number: '3000', label: 'Token 上下文窗口', desc: '智能检索符号表，精准匹配相关代码段' },
];

export default function StatsSection() {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set('[data-stat]', { y: 40, opacity: 0 });
      gsap.to('[data-stat]', {
        scrollTrigger: {
          trigger: scope.current,
          start: 'top 90%',
          once: true,
        },
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.12,
        ease: 'power2.out',
      });
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set('[data-stat]', { opacity: 1 });
    });
  }, { scope });

  return (
    <section ref={scope} className="relative py-20">
      {/* Subtle wide gradient band */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-64 bg-gradient-to-r from-violet-500/[0.03] via-transparent to-blue-500/[0.03] pointer-events-none" />

      <div className="relative max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-0">
          {stats.map((s, i) => (
            <div
              key={s.label}
              data-stat
              className={`relative text-center lg:px-6 ${
                i < stats.length - 1 ? 'lg:border-r lg:border-zinc-800' : ''
              }`}
            >
              <div className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
                {s.number}
              </div>
              <p className="text-zinc-200 font-medium mt-2">{s.label}</p>
              <p className="text-zinc-500 text-sm mt-1">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
