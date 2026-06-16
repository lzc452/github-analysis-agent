# CodeWhisper

> AI 驱动的 GitHub 仓库智能探索工具 — 零后端、零部署、开箱即用

CodeWhisper 是一个纯前端应用，帮助你快速理解陌生 GitHub 仓库。输入仓库地址，即可在浏览器中生成语义地图、浏览代码、与 AI 对话式提问，并支持代码跳转。无需服务器，所有数据和 API Key 仅存储在浏览器本地。

---

## 功能特性

- **仓库加载** — 输入 `owner/repo` 或完整 GitHub URL，自动校验并加载文件树
- **语义地图** — AI 为每个目录/文件生成一句职责描述，悬浮即可查看
- **代码预览** — Monaco Editor（VS Code 同款引擎），语法高亮、只读模式
- **AI 对话** — 多轮对话，基于仓库结构和代码上下文回答问题，支持流式输出
- **代码跳转** — AI 回答中的 `path/to/file#L42` 自动转为可点击链接，一键跳转到对应文件和行号
- **选中提问** — 在编辑器中选中代码，浮动按钮一键发送给 AI 解释
- **本地缓存** — IndexedDB 持久化文件树、文件内容、对话历史，刷新不丢失
- **三栏布局** — 可拖拽分隔条调整比例，移动端自动切换为 Tab 模式

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | React 18 + TypeScript |
| 构建工具 | Vite 5 |
| UI 组件库 | Ant Design 5 |
| 代码编辑器 | Monaco Editor (`@monaco-editor/react`) |
| 面板布局 | react-resizable-panels |
| 代码解析 | Tree-sitter WASM（正则回退） |
| 本地存储 | IndexedDB (`idb`) + localStorage |
| 状态管理 | Zustand |
| AI 调用 | 原生 `fetch` + ReadableStream (SSE) |
| 样式 | Tailwind CSS 3 |
| 路由 | react-router-dom v6 |
| 测试 | Vitest + Testing Library |

## 项目结构

```
github-analysis-agent/
├── index.html                    # HTML 入口
├── vite.config.ts                # Vite 配置
├── tailwind.config.ts            # Tailwind 配置
├── tsconfig.json                 # TypeScript 配置
├── package.json
├── PRD.md                        # 产品需求文档
├── architecture.md               # 架构设计文档
├── docs/                         # 设计图（Mermaid）
│   ├── class-diagram.mermaid
│   ├── sequence-diagram-repo-load.mermaid
│   ├── sequence-diagram-ai-chat.mermaid
│   └── sequence-diagram-selection-ask.mermaid
├── public/
│   └── favicon.svg
└── src/
    ├── main.tsx                  # 应用入口
    ├── App.tsx                   # 根组件（RouterProvider）
    ├── routes.tsx                # 路由配置（/landing, /explore）
    ├── vite-env.d.ts
    ├── styles/
    │   └── globals.css           # 全局样式 + Tailwind 指令
    ├── types/
    │   └── index.ts              # 全局类型定义
    ├── config/
    │   └── constants.ts          # 全局常量
    ├── stores/
    │   └── useAppStore.ts        # Zustand 全局状态
    ├── services/
    │   ├── GitHubService.ts      # GitHub REST API 封装
    │   ├── AIService.ts          # OpenAI 兼容 API + 流式响应
    │   ├── CacheService.ts       # IndexedDB 缓存层
    │   ├── ParserService.ts      # 代码符号提取（Tree-sitter / 正则）
    │   ├── EditorController.ts   # Monaco 编辑器控制层
    │   └── MemoryManager.ts      # 对话记忆管理
    ├── hooks/
    │   ├── useAIStream.ts        # AI 流式对话 Hook
    │   ├── useGitHubTree.ts      # 仓库文件树加载 Hook
    │   ├── useMonacoSelection.ts # Monaco 选中事件 Hook
    │   └── useDebounce.ts        # 防抖 / 节流 Hook
    ├── utils/
    │   ├── repoParser.ts         # 仓库输入解析
    │   ├── tokenCounter.ts       # Token 估算（中英文混合）
    │   ├── linkParser.ts         # 跳转链接提取与转换
    │   └── storage.ts            # localStorage 封装
    ├── components/
    │   ├── landing/
    │   │   ├── RepoInput.tsx     # 仓库输入框 + 校验
    │   │   ├── ConfigPanel.tsx   # API Key 配置面板
    │   │   ├── FeaturesSection.tsx
    │   │   └── QuickStartGuide.tsx
    │   ├── explore/
    │   │   ├── FileTree.tsx      # 文件树（Ant Design Tree + 懒加载）
    │   │   ├── CodePreview.tsx   # Monaco 代码预览
    │   │   ├── ChatPanel.tsx     # AI 对话面板
    │   │   ├── FloatActionButton.tsx  # 选中提问浮动按钮
    │   │   ├── JumpLink.tsx      # 代码跳转链接
    │   │   └── SemanticTooltip.tsx    # 语义地图悬浮提示
    │   ├── layout/
    │   │   ├── AppHeader.tsx     # 顶部导航栏
    │   │   └── ThreePanelLayout.tsx   # 三栏可拖拽布局
    │   └── common/
    │       ├── ErrorBoundary.tsx
    │       ├── LoadingOverlay.tsx
    │       └── ProgressBar.tsx
    └── pages/
        ├── LandingPage.tsx       # 落地页
        └── ExplorePage.tsx       # 探索页（主工作区）
```

## 快速开始

### 前置条件

- **Node.js** >= 18
- **GitHub Personal Access Token** — 用于调用 GitHub API（Settings → Developer settings → Personal access tokens → 勾选 `repo`）
- **OpenAI API Key**（或兼容接口）— 用于 AI 对话和语义描述生成

### 安装与运行

```bash
# 克隆仓库
git clone https://github.com/YOUR_USERNAME/github-analysis-agent.git
cd github-analysis-agent

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

浏览器访问 `http://localhost:5173`，按页面提示配置 API Key 后即可使用。

### 使用流程

1. 在落地页展开「配置 API Keys」，填入 GitHub Token 和 OpenAI Key，点击保存
2. 在输入框填入仓库地址（如 `facebook/react` 或完整 GitHub URL），点击「探索」
3. 校验通过后自动跳转到探索页，左侧文件树自动加载
4. 点击文件查看代码，在右侧对话窗向 AI 提问
5. 选中编辑器中的代码，点击浮动按钮让 AI 解释

## 开发命令

```bash
# 开发模式（HMR）
npm run dev

# TypeScript 类型检查 + 构建
npm run build

# 预览构建产物
npm run preview

# 运行测试
npm test
```

## 测试

项目使用 **Vitest** + **@testing-library/react** 作为测试框架，覆盖以下模块：

| 模块 | 测试文件 | 覆盖内容 |
|------|----------|----------|
| repoParser | `src/utils/__tests__/repoParser.test.ts` | URL 和 owner/repo 两种格式解析 |
| tokenCounter | `src/utils/__tests__/tokenCounter.test.ts` | 中英文混合 token 估算 |
| linkParser | `src/utils/__tests__/linkParser.test.ts` | 跳转链接提取与 HTML 替换 |
| storage | `src/utils/__tests__/storage.test.ts` | localStorage 读写封装 |
| GitHubService | `src/services/__tests__/GitHubService.test.ts` | API 调用、错误处理（401/403/404） |
| AIService | `src/services/__tests__/AIService.test.ts` | Prompt 构建、token 截断 |
| EditorController | `src/services/__tests__/EditorController.test.ts` | 接口可用性、空编辑器降级 |
| MemoryManager | `src/services/__tests__/MemoryManager.test.ts` | 消息持久化、上下文检索 |
| useAppStore | `src/stores/__tests__/useAppStore.test.ts` | 全部 Zustand actions |
| 组件 | `src/components/landing/__tests__/` | 渲染冒烟测试 |
| 页面 | `src/pages/__tests__/` | 页面组合冒烟测试 |

## 架构概览

采用**分层架构 + 事件驱动**的混合模式：

```
┌─────────────────────────────────────────────────┐
│              UI 层（页面 + 组件）                  │
│  LandingPage │ ExplorePage │ ThreePanelLayout    │
└──────────────────────┬──────────────────────────┘
                       │ Zustand Store 订阅/更新
┌──────────────────────▼──────────────────────────┐
│           状态管理层（Zustand Store）              │
│  treeData │ activeFile │ chatMessages │ progress │
└──────────────────────┬──────────────────────────┘
                       │ Service 调用
┌──────────────────────▼──────────────────────────┐
│              服务层（Services）                    │
│  GitHubService │ CacheService │ AIService        │
│  ParserService │ MemoryManager │ EditorController │
└──────────────────────┬──────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│              基础设施层                            │
│  IndexedDB │ localStorage │ Tree-sitter WASM     │
│  GitHub REST API │ OpenAI API (SSE)              │
└─────────────────────────────────────────────────┘
```

跨面板通信通过 Zustand Store 和自定义事件实现：Monaco 选中事件触发浮动按钮，AI 回答中的跳转链接通过 `codewhisper:jump` 自定义事件驱动编辑器定位。

## 已知限制

当前为 v0.1 原型版本，以下功能待完善：

- **Tree-sitter WASM** — 代码解析目前使用正则表达式回退方案，Tree-sitter 浏览器端 WASM 集成尚未完成
- **仅支持公开仓库** — 私有仓库需要 GitHub OAuth，计划在第二阶段实现
- **无用户系统** — API Key 存储在浏览器 localStorage 中，不支持跨设备同步
- **IndexedDB 无 LRU 淘汰** — 缓存无大小限制和自动清理策略
- **AI 模型** — 默认使用 `gpt-3.5-turbo`，可通过配置面板切换为其他 OpenAI 兼容模型

## 后续规划

**第二阶段（本地版本）**：引入 Node.js/Python 后端，支持 RAG 检索（向量数据库）、私有仓库 OAuth、多仓库管理。

**第三阶段（云端部署）**：云端 SaaS 版本，支持团队协作和注释功能。

## 许可证

本项目为开源项目，欢迎社区贡献。

<!-- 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s -->
