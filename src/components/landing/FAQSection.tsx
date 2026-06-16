"use client"

import { useRef, useState } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

const FAQ_ITEMS = [
  {
    q: "CodeWhisper 需要安装什么吗？",
    a: "不需要。CodeWhisper 是纯浏览器应用，打开网页即可使用。只需准备 GitHub Personal Access Token 和 OpenAI API Key。",
  },
  {
    q: "我的 API Key 安全吗？",
    a: "所有 Key 仅存储在你的浏览器 localStorage 中，不会发送到任何第三方服务器。CodeWhisper 没有后端，无法获取你的密钥。",
  },
  {
    q: "支持私有仓库吗？",
    a: "当前版本仅支持公开仓库。私有仓库需要 GitHub OAuth 授权，计划在第二阶段实现。",
  },
  {
    q: "AI 对话使用什么模型？",
    a: "默认使用 DeepSeek V4 Flash，你可以在配置面板中切换为任何 OpenAI 兼容模型，包括 GPT-4、DeepSeek V4 等。",
  },
  {
    q: "大仓库加载会很慢吗？",
    a: "CodeWhisper 采用广度优先遍历和并发控制（最多 5 个并行请求），500 个文件的仓库初始加载通常在 10 秒内。已加载的内容会缓存到 IndexedDB，二次访问秒开。",
  },
]

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className={`w-5 h-5 text-zinc-500 shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
    >
      <path
        fillRule="evenodd"
        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  )
}

export default function FAQSection() {
  const scopeRef = useRef<HTMLElement>(null)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(".faq-item", { y: 15, opacity: 0 })
        gsap.to(".faq-item", {
          y: 0,
          opacity: 1,
          duration: 0.5,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: scopeRef.current,
            start: "top 90%",
            once: true,
          },
        })
      })
    },
    { scope: scopeRef }
  )

  const toggle = (i: number) =>
    setActiveIndex((prev) => (prev === i ? null : i))

  return (
    <section
      ref={scopeRef}
      className="py-24 px-6"
      style={{
        backgroundImage:
          "repeating-linear-gradient(45deg, transparent, transparent 35px, rgba(255,255,255,0.015) 35px, rgba(255,255,255,0.015) 36px)",
      }}
    >
      <div className="max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold text-center text-zinc-100 mb-12">
          常见问题
        </h2>
        <div className="space-y-3">
          {FAQ_ITEMS.map((item, i) => {
            const open = activeIndex === i
            return (
              <div
                key={i}
                className="faq-item bg-zinc-900/30 border border-zinc-800/50 rounded-xl hover:border-zinc-700 transition-colors"
              >
                <button
                  onClick={() => toggle(i)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="text-zinc-200 font-medium">{item.q}</span>
                  <ChevronIcon open={open} />
                </button>
                <div
                  className="overflow-hidden transition-[max-height] duration-300 ease-in-out"
                  style={{ maxHeight: open ? "12rem" : 0 }}
                >
                  <p className="px-5 pb-4 text-sm text-zinc-500 leading-relaxed">
                    {item.a}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
