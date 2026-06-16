import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const TECH_ITEMS = [
  {
    name: "React 18 + TypeScript",
    desc: "Hooks 函数式组件，完整类型安全，严格模式开发",
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="2" />
        <ellipse cx="12" cy="12" rx="10" ry="4" />
        <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" />
      </svg>
    ),
  },
  {
    name: "Vite 5 + Tailwind",
    desc: "极速 HMR 开发体验，WASM 原生支持，原子化 CSS",
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
  },
  {
    name: "Monaco Editor",
    desc: "VS Code 同款引擎，语法高亮，智能补全，多语言",
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
  {
    name: "IndexedDB + Zustand",
    desc: "纯前端持久化，轻量状态管理，零服务器依赖",
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
];

export default function TechStackSection() {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(".tech-heading", { y: 20, opacity: 0 });
        gsap.to(".tech-heading", {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: "power3.out",
          scrollTrigger: {
            trigger: scope.current,
            start: "top 90%",
            once: true,
          },
        });

        gsap.set(".tech-card", { y: 30, opacity: 0 });
        gsap.to(".tech-card", {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".tech-grid",
            start: "top 90%",
            once: true,
          },
        });
      });
    },
    { scope }
  );

  return (
    <section
      ref={scope}
      className="relative py-24 px-6 lg:px-12 bg-zinc-950"
    >
      {/* Soft blue radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at bottom center, rgba(59,130,246,0.08) 0%, transparent 60%)",
        }}
      />

      <div className="relative max-w-4xl mx-auto text-center">
        <div className="tech-heading">
          <h2 className="text-3xl font-bold text-zinc-100 tracking-tight font-display">
            技术架构
          </h2>
          <p className="mt-2 text-zinc-500 text-sm">
            纯前端，零后端，开箱即用
          </p>
        </div>

        <div className="tech-grid mt-12 grid grid-cols-1 md:grid-cols-2 gap-5">
          {TECH_ITEMS.map((item) => (
            <div
              key={item.name}
              className="tech-card group relative bg-zinc-900/50 border border-zinc-800/50 rounded-xl p-6
                hover:border-violet-500/30
                transition-all duration-300 cursor-default
                hover:shadow-[0_0_30px_rgba(124,58,237,0.08)]"
            >
              {/* Hover glow overlay */}
              <div
                className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{
                  background:
                    "radial-gradient(circle at 50% 0%, rgba(124,58,237,0.06) 0%, transparent 60%)",
                }}
              />

              <div className="relative flex flex-col items-center text-center gap-4">
                {/* Icon circle */}
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500/10 to-blue-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 group-hover:scale-110 group-hover:border-violet-500/40 transition-all duration-300">
                  {item.icon}
                </div>

                <div>
                  <h3 className="text-base font-semibold text-zinc-100 tracking-tight mb-1.5">
                    {item.name}
                  </h3>
                  <p className="text-sm text-zinc-500 leading-relaxed">
                    {item.desc}
                  </p>
                </div>

                {/* Bottom accent bar */}
                <div className="w-12 h-0.5 rounded-full bg-gradient-to-r from-violet-500/30 to-blue-500/30 group-hover:w-20 transition-all duration-500" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
