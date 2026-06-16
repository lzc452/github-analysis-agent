import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const panels = [
  { title: '文件树导航', desc: '懒加载目录结构，展开即生成 AI 语义描述，点击文件快速预览' },
  { title: 'Monaco 代码预览', desc: 'VS Code 同款编辑器，语法高亮、行号定位，选中代码一键提问' },
  { title: 'AI 智能对话', desc: '多轮流式对话，回答自带代码跳转链接，点击直达目标行号' },
];

/* abstract line colours per panel */
const treeLines = ['#7c3aed', '#6d28d9', '#5b21b6', '#7c3aed', '#4c1d95'];
const codeLines = ['#818cf8', '#60a5fa', '#a78bfa', '#38bdf8', '#818cf8', '#c084fc', '#60a5fa'];
const chatBubbles = [
  { bg: '#7c3aed33', border: '#7c3aed', w: '70%' },
  { bg: '#3b82f620', border: '#3b82f6', w: '55%' },
  { bg: '#7c3aed33', border: '#7c3aed', w: '80%' },
];

export default function WorkflowSection() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set('.workflow-heading', { y: 24, opacity: 0 });
      gsap.to('.workflow-heading', {
        y: 0, opacity: 1, duration: 0.6, ease: 'power3.out',
        scrollTrigger: { trigger: sectionRef.current, start: 'top 90%', once: true },
      });
      gsap.set('.wf-panel', { y: 40, opacity: 0 });
      gsap.to('.wf-panel', {
        y: 0, opacity: 1, duration: 0.7, stagger: 0.15, ease: 'power3.out',
        scrollTrigger: { trigger: sectionRef.current, start: 'top 90%', once: true },
      });
      gsap.set('.wf-desc', { y: 20, opacity: 0 });
      gsap.to('.wf-desc', {
        y: 0, opacity: 1, duration: 0.6, stagger: 0.12, ease: 'power3.out',
        scrollTrigger: { trigger: sectionRef.current, start: 'top 90%', once: true },
      });
    });
  }, { scope: sectionRef });

  return (
    <section
      ref={sectionRef}
      className="relative py-24 px-6 lg:px-12"
      style={{
        backgroundImage: 'radial-gradient(circle, rgba(124,58,237,0.08) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <div className="max-w-5xl mx-auto">
        {/* Heading */}
        <h2 className="workflow-heading text-3xl font-bold text-center text-zinc-100 mb-16 tracking-tight font-display">
          三面板协同工作
        </h2>

        {/* Visual mockup — gradient border wrapper */}
        <div className="workflow-heading p-[1px] rounded-2xl bg-gradient-to-br from-violet-600 to-blue-500 mb-14">
          <div className="rounded-2xl bg-zinc-950 p-4 md:p-6 flex gap-3 md:gap-4">
            {/* Left — file tree */}
            <div className="wf-panel flex-[1] bg-zinc-900/60 rounded-lg p-3 min-h-[180px] flex flex-col gap-1.5">
              {treeLines.map((c, i) => (
                <div key={i} className="flex items-center gap-1.5" style={{ paddingLeft: i % 2 ? 12 : 0 }}>
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: c }} />
                  <span className="h-[3px] rounded-full flex-1 opacity-40" style={{ background: c }} />
                </div>
              ))}
            </div>

            {/* Center — code */}
            <div className="wf-panel flex-[2] bg-zinc-900/60 rounded-lg p-3 min-h-[180px] flex flex-col gap-2 justify-center">
              {codeLines.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-4 text-[8px] text-zinc-600 text-right select-none">{i + 1}</span>
                  <span
                    className="h-[3px] rounded-full"
                    style={{ background: c, width: `${40 + ((i * 17) % 50)}%`, opacity: 0.5 }}
                  />
                </div>
              ))}
            </div>

            {/* Right — chat */}
            <div className="wf-panel flex-[1.3] bg-zinc-900/60 rounded-lg p-3 min-h-[180px] flex flex-col gap-3 justify-center">
              {chatBubbles.map((b, i) => (
                <div
                  key={i}
                  className="rounded-md px-2 py-1.5"
                  style={{ background: b.bg, border: `1px solid ${b.border}40`, width: b.w }}
                >
                  <span className="block h-[3px] rounded-full bg-zinc-500/30 mb-1" />
                  <span className="block h-[3px] rounded-full bg-zinc-500/20 w-2/3" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Descriptions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {panels.map((p, i) => (
            <div key={i} className="wf-desc text-center md:text-left">
              <h3 className="text-base font-semibold text-zinc-100 mb-2 tracking-tight">{p.title}</h3>
              <p className="text-sm text-zinc-500 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
