import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const steps = [
  {
    number: '01',
    title: '配置 Keys',
    description: '填入 GitHub Token 和 OpenAI API Key，安全存储在浏览器本地。',
  },
  {
    number: '02',
    title: '输入仓库',
    description: '粘贴 owner/repo 或完整 GitHub URL，一键校验。',
  },
  {
    number: '03',
    title: '浏览代码',
    description: '文件树自动加载，点击文件在 Monaco 编辑器中预览。',
  },
  {
    number: '04',
    title: 'AI 对话',
    description: '向 AI 提问，回答自动带跳转链接，选中代码可直接追问。',
  },
];

export default function QuickStartGuide() {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set('.step-heading', { y: 20, opacity: 0 });
      gsap.to('.step-heading', {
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

      gsap.set('.step-card', { x: -30, opacity: 0 });
      gsap.to('.step-card', {
        x: 0,
        opacity: 1,
        duration: 0.6,
        stagger: 0.15,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.steps-container',
          start: 'top 90%',
          once: true,
        },
      });

      gsap.set('.step-connector', { scaleX: 0 });
      gsap.to('.step-connector', {
        scaleX: 1,
        transformOrigin: 'left center',
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.steps-container',
          start: 'top 90%',
          once: true,
        },
      });
    });
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="py-24 px-6 lg:px-12 bg-zinc-950/50">
      <div className="max-w-5xl mx-auto">
        <h2 className="step-heading text-3xl font-bold text-center text-zinc-100 mb-16 tracking-tight font-display">
          快速开始
        </h2>

        <div className="steps-container grid grid-cols-1 md:grid-cols-4 gap-6 md:gap-4 relative justify-items-center">
          {steps.map((step, index) => (
            <div key={step.number} className="step-card relative">
              {/* Connector line (desktop only, not on last item) */}
              {index < steps.length - 1 && (
                <div className="step-connector hidden md:block absolute top-5 left-[calc(50%+24px)] right-[-16px] h-px bg-gradient-to-r from-violet-500/40 to-blue-500/40" />
              )}

              <div className="flex flex-col items-center text-center">
                {/* Step number circle */}
                <div className="w-10 h-10 rounded-full bg-gradient-accent flex items-center justify-center mb-4 flex-shrink-0">
                  <span className="text-xs font-bold text-white font-mono">{step.number}</span>
                </div>

                <h3 className="text-base font-semibold text-zinc-100 mb-2 tracking-tight">
                  {step.title}
                </h3>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
