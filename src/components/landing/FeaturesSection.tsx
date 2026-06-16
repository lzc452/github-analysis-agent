import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const features = [
  {
    id: 'semantic',
    title: '零克隆语义地图',
    description: '输入 URL 即可生成完整文件结构树，AI 自动为每层目录生成语义描述。无需 clone 到本地，秒级理解项目全貌。',
    detail: '支持懒加载目录、缓存到 IndexedDB、二次访问秒开',
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
    span: 'col-span-1 md:col-span-2',
    featured: true,
    visual: (
      <div className="mt-4 flex items-center gap-2 font-mono text-xs">
        <span className="text-violet-400">src/</span>
        <span className="text-zinc-600">|</span>
        <span className="text-zinc-500">components/</span>
        <span className="text-zinc-600">|</span>
        <span className="text-zinc-400">App.tsx</span>
        <span className="text-emerald-400/60 text-[10px] ml-2">-- 包含路由配置</span>
      </div>
    ),
  },
  {
    id: 'chat',
    title: '多轮对话精准跳转',
    description: 'AI 回答中引用的代码路径自动转为可点击链接，一键跳转到对应文件和行号。',
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
    span: 'col-span-1',
    featured: false,
  },
  {
    id: 'select',
    title: '选中代码提问',
    description: '在编辑器中选中代码，浮动按钮一键向 AI 追问实现细节，上下文自动携带。',
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
    span: 'col-span-1',
    featured: false,
  },
  {
    id: 'local',
    title: '完全本地运行',
    description: '纯前端架构，所有数据存储在浏览器 IndexedDB 中。API Key 仅保存在本地，零服务器依赖，代码不离开你的浏览器。',
    detail: 'GitHub API + OpenAI SSE，无中间代理',
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    span: 'col-span-1 md:col-span-2',
    featured: true,
    visual: (
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-mono bg-zinc-800/60 rounded-md px-2 py-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          localStorage
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-mono bg-zinc-800/60 rounded-md px-2 py-1">
          <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
          IndexedDB
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 font-mono bg-zinc-800/60 rounded-md px-2 py-1">
          <div className="w-1.5 h-1.5 rounded-full bg-violet-400" />
          SSE Stream
        </div>
      </div>
    ),
  },
];

export default function FeaturesSection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set('.feature-card', { y: 30, opacity: 0 });
      gsap.to('.feature-card', {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 90%',
          once: true,
        },
      });

      gsap.set('.features-heading', { y: 20, opacity: 0 });
      gsap.to('.features-heading', {
        y: 0,
        opacity: 1,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 90%',
          once: true,
        },
      });
    });
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="py-24 px-6 lg:px-12 relative">
      {/* Subtle top radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at top center, rgba(124,58,237,0.06) 0%, transparent 50%)',
        }}
      />

      <div className="max-w-5xl mx-auto relative">
        <h2 className="features-heading text-3xl font-bold text-center text-zinc-100 mb-4 tracking-tight font-display">
          核心特性
        </h2>
        <p className="features-heading text-center text-zinc-500 mb-16 text-sm">
          AI + 代码静态分析，显著提升陌生仓库理解效率
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {features.map((feature) => (
            <div
              key={feature.id}
              className={`
                feature-card group p-6 rounded-xl cursor-default
                transition-all duration-300
                ${feature.featured
                  ? 'gradient-border'
                  : 'bg-zinc-900/50 border border-zinc-800/60 hover:border-zinc-700'
                }
                ${feature.span}
              `}
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-zinc-800/80 flex items-center justify-center text-violet-400 group-hover:text-violet-300 transition-colors duration-300">
                  {feature.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-semibold text-zinc-100 mb-2 tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-zinc-500 leading-relaxed">
                    {feature.description}
                  </p>
                  {'detail' in feature && feature.detail && (
                    <p className="text-xs text-zinc-600 mt-2 font-mono">
                      {feature.detail}
                    </p>
                  )}
                  {'visual' in feature && feature.visual}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
