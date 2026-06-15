# CodeWhisper 系统架构设计文档 v0.1

> **项目**：CodeWhisper — AI 驱动的 GitHub 仓库智能探索工具（纯前端预览版）  
> **架构师**：Bob  
> **版本**：v0.1（第一阶段纯前端原型）  
> **日期**：2025-06-15  

---

## Part A：系统设计

---

## 1. 实现方案 & 框架选型说明

### 1.1 核心技术挑战

| 挑战 | 说明 |
|------|------|
| **GitHub API 限流** | 未认证 60 次/小时，递归获取大仓库文件树时需要大量请求 |
| **浏览器端 WASM 运行** | Tree-sitter 需在浏览器内通过 WASM 解析多语言代码 |
| **流式 AI 响应** | SSE 流式渲染需要精确的文本流处理与跳转链接实时解析 |
| **大文件 / 大仓库性能** | 500+ 文件仓库的文件树、代码内容、符号表在浏览器中高效管理 |
| **纯前端数据持久化** | IndexedDB 的 API 较底层，需要封装为易用的 Service 层 |
| **三栏面板联动** | 文件树、Monaco 编辑器、AI 对话三者之间的事件驱动通信 |

### 1.2 框架与库选型分析

| 技术 | 选型 | 理由 |
|------|------|------|
| **前端框架** | React 18 + TypeScript | 类型安全、hooks 机制适合事件驱动、生态完善 |
| **构建工具** | Vite 5.x | 极速 HMR、原生 WASM 加载支持、Rollup 打包优化 |
| **UI 组件库** | Ant Design 5.x（按需引入） | Tree 组件开箱支持懒加载、Message 轻提示、Modal 弹窗、Form 表单等 |
| **代码编辑器** | `@monaco-editor/react` | VS Code 同款引擎，支持语法高亮、行号、selection 事件、跳转 |
| **树形组件** | Ant Design Tree + 自定义异步加载 | Ant Design Tree 的 `loadData` 支持懒加载，搭配自定义广度优先数据加载 |
| **面板布局** | `react-resizable-panels` | 轻量级、支持拖拽分隔条、最小宽度、双击重置、比例存储 |
| **代码解析** | Tree-sitter WASM（`web-tree-sitter`） | 浏览器内 AST 解析，支持 JS/TS/Python/Go/Rust |
| **本地存储** | `idb`（IndexedDB 封装） | Promise 化 API，简化 IndexedDB 读写 |
| **状态管理** | Zustand | 轻量、无 boilerplate、支持中间件、TypeScript 友好 |
| **AI 调用** | 原生 `fetch` + `ReadableStream` | 无需第三方 SDK，直接处理 SSE 流 |
| **样式方案** | Tailwind CSS 3.x + CSS Modules | 快速 UI 迭代，Tree-shaking 减少冗余样式 |
| **路由** | `react-router-dom` v6 | 支持 `/landing` 和 `/explore` 两个页面路由 |
| **GitHub API** | 原生 `fetch` | 直接调用 REST API v3，无额外依赖 |

### 1.3 架构模式

采用 **分层架构 + 事件驱动** 的混合模式：

```
┌──────────────────────────────────────────────────────────┐
│                     UI 层（页面 + 组件）                    │
│  LandingPage  │  ExplorePage  │  ThreePanelLayout         │
└──────────────────────┬───────────────────────────────────┘
                       │  Zustand Store 订阅/更新
┌──────────────────────▼───────────────────────────────────┐
│                  状态管理层（Zustand Store）                │
│  treeData  │  activeFile  │  chatMessages  │  progress    │
└──────────────────────┬───────────────────────────────────┘
                       │  Service 调用
┌──────────────────────▼───────────────────────────────────┐
│                   服务层（Services）                       │
│  GitHubService  │  CacheService  │  AIService            │
│  ParserService  │  MemoryManager │  EditorController     │
└──────────────────────────────────────────────────────────┘
                       │
┌──────────────────────▼───────────────────────────────────┐
│                  基础设施层                                 │
│  IndexedDB  │  localStorage  │  Tree-sitter WASM         │
│  GitHub API  │  OpenAI API (SSE)                         │
└──────────────────────────────────────────────────────────┘
```

- **分层架构**：UI 层 → 状态管理层 → 服务层 → 基础设施层，职责清晰
- **事件驱动**：Monaco selection 事件 → 浮动按钮 → AI 对话；AI 回答流 → 跳转链接解析 → 编辑器跳转

---

## 2. 文件列表

所有文件以 `src/` 为源码根目录，相对于项目根目录 `github-analysis-agent/`。

```
project-root/
├── index.html                          # Vite 入口 HTML
├── package.json                        # 依赖声明
├── tsconfig.json                       # TypeScript 配置
├── tsconfig.node.json                  # Vite 专用的 TS 配置
├── vite.config.ts                      # Vite 构建配置
├── tailwind.config.ts                  # Tailwind CSS 配置
├── postcss.config.js                   # PostCSS 配置（Tailwind 需要）
├── .env.example                        # 环境变量示例（仅开发参考）
├── .gitignore                          # Git 忽略规则
├── public/
│   └── favicon.svg                     # 网站图标
└── src/
    ├── main.tsx                        # 应用入口，ReactDOM.createRoot
    ├── App.tsx                         # 根组件，路由挂载
    ├── routes.tsx                      # 路由定义（/ 重定向到 /landing, /explore）
    ├── vite-env.d.ts                   # Vite 类型声明
    ├── types/
    │   └── index.ts                    # 所有核心 TypeScript 类型定义
    ├── config/
    │   └── constants.ts                # 全局常量（并发数、超时时间、默认模型等）
    ├── services/
    │   ├── GitHubService.ts            # GitHub REST API 封装
    │   ├── CacheService.ts             # IndexedDB 读写封装（idb）
    │   ├── ParserService.ts            # Tree-sitter WASM 封装
    │   ├── AIService.ts                # OpenAI 兼容 API 封装（流式 SSE）
    │   ├── MemoryManager.ts            # 对话记忆管理 + 上下文检索
    │   └── EditorController.ts         # Monaco Editor 实例控制（跳转、高亮、事件）
    ├── stores/
    │   └── useAppStore.ts              # Zustand 全局状态
    ├── pages/
    │   ├── LandingPage.tsx             # 落地页容器
    │   └── ExplorePage.tsx             # 探索页容器
    ├── components/
    │   ├── layout/
    │   │   ├── AppHeader.tsx           # 探索页顶部导航栏
    │   │   └── ThreePanelLayout.tsx    # 三栏分隔布局（react-resizable-panels）
    │   ├── landing/
    │   │   ├── RepoInput.tsx           # 仓库地址输入 + 校验 + 跳转
    │   │   ├── ConfigPanel.tsx         # API Keys 配置面板（折叠/展开）
    │   │   ├── FeaturesSection.tsx     # 特性展示区
    │   │   └── QuickStartGuide.tsx     # 快速开始指南
    │   ├── explore/
    │   │   ├── FileTree.tsx            # 文件树组件（Ant Design Tree + 自定义加载）
    │   │   ├── CodePreview.tsx         # Monaco Editor 只读预览容器
    │   │   ├── ChatPanel.tsx           # AI 对话面板（消息列表 + 输入框）
    │   │   ├── SemanticTooltip.tsx     # 语义地图悬浮提示组件
    │   │   ├── FloatActionButton.tsx   # 选中代码浮动按钮
    │   │   └── JumpLink.tsx            # AI 回答中的跳转链接渲染组件
    │   └── common/
    │       ├── ErrorBoundary.tsx        # 全局错误边界
    │       ├── LoadingOverlay.tsx       # 全屏加载遮罩
    │       └── ProgressBar.tsx          # 仓库加载进度条
    ├── hooks/
    │   ├── useGitHubTree.ts            # 文件树加载逻辑封装
    │   ├── useMonacoSelection.ts       # Monaco 选中事件监听 hook
    │   ├── useAIStream.ts              # AI 流式响应 hook
    │   └── useDebounce.ts              # 通用去抖 hook
    ├── utils/
    │   ├── repoParser.ts               # URL / owner/repo 解析
    │   ├── linkParser.ts               # 跳转链接正则解析
    │   ├── tokenCounter.ts             # 简单 token 估算（按字符/4）
    │   └── storage.ts                  # localStorage 读写封装
    └── styles/
        └── globals.css                 # 全局样式 + Tailwind directives
```

**文件数量统计**：共 **39 个源文件**（含配置文件）

---

## 3. 数据结构与接口

### 3.1 核心类型定义（`src/types/index.ts`）

```mermaid
classDiagram
    %% ===== 数据模型 =====
    class RepoMeta {
        +string repoId
        +string fullName
        +string branch
        +string defaultBranch
        +string lastAccessed
        +string lastUpdated
    }

    class TreeNode {
        +string id
        +string name
        +string path
        +string type  "blob" | "tree"
        +string~?~ sha
        +number~?~ size
        +string~?~ url
        +TreeNode[] children
        +string~?~ description  "AI 生成的语义描述"
        +boolean loaded
        +boolean loading
    }

    class FileContent {
        +string repoId
        +string filePath
        +string content
        +string sha
        +SymbolInfo[]~?~ symbols
    }

    class SymbolInfo {
        +string name
        +string kind  "function" | "class" | "method" | "variable"
        +number startLine
        +number endLine
        +string~?~ filePath
    }

    class Description {
        +string repoId
        +string path
        +string description
        +string generatedAt
    }

    class Message {
        +string id
        +string role  "user" | "assistant" | "system"
        +string content
        +JumpLink[]~?~ links
        +number~?~ timestamp
    }

    class JumpLink {
        +string filePath
        +number line
        +string fullText
    }

    class ChatSession {
        +string sessionId
        +string repoId
        +Message[] messages
        +string createdAt
        +string~?~ updatedAt
    }

    class UserSettings {
        +string~?~ githubToken
        +string~?~ openaiKey
        +string~?~ apiBaseUrl
        +string~?~ model
        +string~?~ panelRatio  "三栏比例 JSON 字符串"
    }

    %% ===== 服务接口 =====
    class GitHubService {
        +constructor(token: string)
        +validateRepo(owner: string, repo: string) Promise~RepoMeta~
        +fetchTree(owner: string, repo: string, branch: string, signal: AbortSignal) AsyncGenerator~TreeNode[]
        +fetchDir(owner: string, repo: string, path: string, branch: string, signal: AbortSignal) Promise~TreeNode[]
        +fetchFile(owner: string, repo: string, path: string, branch: string) Promise~string~
        +fetchFileMeta(owner: string, repo: string, path: string, branch: string) Promise~TreeNode~
    }

    class CacheService {
        +saveRepoMeta(meta: RepoMeta) Promise~void~
        +getRepoMeta(repoId: string) Promise~RepoMeta~|~null~
        +saveTree(repoId: string, nodes: TreeNode[]) Promise~void~
        +getTree(repoId: string) Promise~TreeNode[]~|~null~
        +saveFile(content: FileContent) Promise~void~
        +getFile(repoId: string, path: string) Promise~FileContent~|~null~
        +saveDescription(desc: Description) Promise~void~
        +getDescription(repoId: string, path: string) Promise~Description~|~null~
        +saveChatSession(session: ChatSession) Promise~void~
        +getChatSession(sessionId: string) Promise~ChatSession~|~null~
        +getChatSessions(repoId: string) Promise~ChatSession[]~
        +getSetting(key: string) Promise~any~
        +setSetting(key: string, value: any) Promise~void~
        +clearRepo(repoId: string) Promise~void~
    }

    class ParserService {
        +initialize() Promise~void~
        +parseFile(filePath: string, content: string) Promise~SymbolInfo[]~
        +isLanguageSupported(filePath: string) boolean
        +getSupportedLanguages() string[]
    }

    class AIService {
        +constructor(config: AIConfig)
        +ask(messages: Message[], signal: AbortSignal) AsyncGenerator~string~
        +describePath(repoPath: string, childrenNames: string[]) Promise~string~
        -buildPrompt(context: PromptContext) Message[]
        +validateKey() Promise~boolean~
    }

    class MemoryManager {
        +constructor(repoId: string, cacheService: CacheService)
        +addMessage(msg: Message) Promise~void~
        +getRecentMessages(count: number) Message[]
        +getContextForQuery(query: string, symbols: SymbolInfo[]) Promise~string~
        +updateRepoState(state: RepoState) Promise~void~
        +getRepoState() Promise~RepoState~|~null~
        -truncateHistory() void
    }

    class EditorController {
        +setEditor(editor: monaco.editor.IStandaloneCodeEditor) void
        +jumpToFile(filePath: string, line: number) Promise~void~
        +highlightLine(line: number) void
        +getSelection() string~|~null
        +onSelectionChanged(callback: (text: string) => void) void
        +revealPosition(line: number) void
    }

    %% ===== 状态类型 =====
    class AppState {
        <<Zustand Store>>
        +string~?~ currentRepo
        +TreeNode[] treeData
        +string[] openFiles
        +string~?~ activeFile
        +Message[] chatMessages
        +string~?~ currentSessionId
        +boolean isLoading
        +boolean isAiResponding
        +ProgressInfo~?~ progress
        +string~?~ error
        +actions: AppActions
    }

    class AppActions {
        <<Interfaces>>
        +setRepo(repo: string) void
        +setTreeData(nodes: TreeNode[]) void
        +updateTreeNode(path: string, update: Partial~TreeNode~) void
        +openFile(path: string) void
        +setActiveFile(path: string~|~null) void
        +addMessage(msg: Message) void
        +appendToLastMessage(chunk: string) void
        +setLoading(v: boolean) void
        +setProgress(p: ProgressInfo~|~null) void
        +setError(e: string~|~null) void
        +setAiResponding(v: boolean) void
        +reset() void
    }

    class ProgressInfo {
        +number current
        +number total
        +string~?~ message
    }

    class AIConfig {
        +string apiKey
        +string~?~ baseUrl
        +string~?~ model
    }

    class PromptContext {
        +string repoName
        +string~?~ repoDescription
        +string[] rootFiles
        +string question
        +string~?~ selectedCode
        +string~?~ selectedFilePath
        +string~?~ relatedSymbols
    }

    class RepoState {
        +string repoId
        +string~?~ activeFile
        +number~?~ cursorLine
        +string[] openFiles
        +string~?~ scrollPosition
    }

    %% ===== 关系 =====
    TreeNode "1" --> "0..*" TreeNode : children
    FileContent "1" --> "0..*" SymbolInfo : symbols
    ChatSession "1" --> "0..*" Message : messages
    Message "1" --> "0..*" JumpLink : links
    MemoryManager --> CacheService : uses
    MemoryManager --> AIService : uses
    AIService --> AIConfig : configuredBy
    MemoryManager --> PromptContext : builds
    AppState ..> AppActions : contains
    AppState --> TreeNode : treeData
    AppState --> Message : chatMessages
    AppState --> ProgressInfo : progress
```

### 3.2 关键接口说明

#### GitHubService 接口

```typescript
// 使用 fetch 直接调用 GitHub REST API v3
// 所有请求携带 Authorization: Bearer ${token}
// fetchTree() 使用广度优先 + 并发控制（最大 5）
// 通过 yield 逐步返回已获取的节点，支持进度展示
```

#### CacheService 接口

```typescript
// 基于 idb 封装 IndexedDB
// 数据库名称: 'codewhisper-v1'
// 对象存储: repos, files, descriptions, chat_sessions, settings
// 所有方法返回 Promise，支持 TypeScript 泛型
```

#### AIService 接口

```typescript
// ask() 返回 AsyncGenerator<string>，逐 chunk 产出 SSE 内容
// describePath() 返回完整字符串（非流式，简短请求）
// 30 秒超时控制，通过 AbortSignal 取消
// 兼容 OpenAI / OneAPI / Azure OpenAI 等接口
```

#### EditorController 接口

```typescript
// 不直接依赖 React，通过回调与 React 组件通信
// jumpToFile() 先通过 Zustand 确保文件已加载到 Monaco，再跳转行号
// onSelectionChanged() 传递选中文本给 FloatActionButton
```

---

## 4. 程序调用流程

### 4.1 仓库加载流程

```mermaid
sequenceDiagram
    actor User
    participant LP as LandingPage
    participant RI as RepoInput
    participant AppStore as useAppStore (Zustand)
    participant GH as GitHubService
    participant Cache as CacheService
    participant FT as FileTree
    participant AI as AIService

    User->>RI: 输入 "facebook/react" 并点击 "探索"
    RI->>RI: 解析输入 → owner="facebook", repo="react"
    RI->>RI: 检查 localStorage 是否有 Token
    
    alt Token 缺失
        RI->>LP: 触发提示 "请配置 API Keys"
        LP->>User: 轻提示 + 滚动到 ConfigPanel
    else Token 存在
        RI->>GH: validateRepo("facebook", "react")
        GH->>GitHub API: GET /repos/facebook/react
        GitHub API-->>GH: 200 { default_branch: "main", ... }
        GH-->>RI: RepoMeta { fullName, branch, ... }
        
        RI->>Cache: getRepoMeta("facebook/react")
        alt 有缓存
            Cache-->>RI: RepoMeta
            RI->>Cache: getTree("facebook/react")
            Cache-->>RI: TreeNode[]
            RI->>AppStore: setTreeData(cachedNodes)
        end
        
        RI->>AppStore: setRepo("facebook/react")
        RI->>LP: navigate("/explore?repo=facebook/react&branch=main")
    end

    Note over FT: ExplorePage 加载完成

    FT->>AppStore: 读取 currentRepo, treeData
    FT->>Cache: getTree("facebook/react")
    
    alt 缓存命中
        Cache-->>FT: TreeNode[]（含描述）
        FT->>AppStore: setTreeData(nodes)
    else 首次加载
        FT->>GH: fetchTree("facebook", "react", "main", signal)
        Note over GH: 广度优先，并发 5，AbortController
        
        loop 每批节点到达
            GH-->>FT: yield TreeNode[]
            FT->>AppStore: setTreeData(accumulatedNodes)
            FT->>AppStore: setProgress({ current, total })
        end
        
        FT->>Cache: saveTree("facebook/react", fullTree)
        
        par 自动生成根目录描述
            FT->>AI: describePath("/", [子节点名列表])
            AI-->>FT: "React 核心库，包含..."
            FT->>Cache: saveDescription({ ... })
            FT->>AppStore: updateTreeNode("/", { description })
        end
    end
    
    FT-->>User: 文件树渲染完成
    FT->>AppStore: setProgress(null)
```

### 4.2 AI 对话流程

```mermaid
sequenceDiagram
    actor User
    participant CP as ChatPanel
    participant AppStore as useAppStore
    participant AIS as AIService
    participant MM as MemoryManager
    participant Cache as CacheService
    participant EC as EditorController
    participant AI_API as OpenAI API

    User->>CP: 输入问题 "项目入口在哪？"
    CP->>CP: 去抖检查（3秒内相同问题不重复发送）
    CP->>AppStore: addMessage({ role: "user", content: "项目入口在哪？" })
    CP->>AppStore: setAiResponding(true)

    CP->>MM: getContextForQuery("项目入口", symbols)
    
    MM->>Cache: 获取当前仓库符号表 (SymbolInfo[])
    Cache-->>MM: SymbolInfo[]
    MM->>MM: 检索相关符号（关键词匹配 "入口", "main", "index"）
    
    MM->>MM: buildPrompt({
    ...     repoName: "facebook/react",
    ...     rootFiles: ["package.json", "src/", ...],
    ...     question: "项目入口在哪？",
    ...     relatedSymbols: [...相关函数/文件...]
    ... })
    MM-->>CP: 构建好的 Message[]（总 token < 3000）
    
    CP->>AIS: ask(messages, signal)
    AIS->>AI_API: POST /v1/chat/completions (stream: true)
    
    Note over AI_API, AIS: SSE 流式响应开始
    
    loop 每个 data chunk
        AI_API-->>AIS: data: {"choices":[{"delta":{"content":"在 "}}]}
        AIS-->>CP: yield "在 "
        CP->>AppStore: appendToLastMessage("在 ")
        
        AI_API-->>AIS: data: {"choices":[{"delta":{"content":"`src/index.js#L1`"}}]}
        AIS-->>CP: yield "`src/index.js#L1`"
        CP->>AppStore: appendToLastMessage("`src/index.js#L1`")
        CP->>CP: linkParser.extractLinks("`src/index.js#L1`")
        CP->>AppStore: 更新 lastMessage.links
        
        AI_API-->>AIS: data: {"choices":[{"delta":{"content":" 中..."}}]}
        AIS-->>CP: yield " 中..."
        CP->>AppStore: appendToLastMessage(" 中...")
    end
    
    AI_API-->>AIS: data: [DONE]
    AIS-->>CP: 流结束
    CP->>AppStore: setAiResponding(false)
    
    MM->>MM: addMessage(assistantMessage) 写入 IndexedDB
    MM->>MM: truncateHistory() 截断历史（保留最新 N 条）
    
    User->>CP: 点击跳转链接 "src/index.js#L1"
    CP->>EC: jumpToFile("src/index.js", 1)
    EC->>AppStore: setActiveFile("src/index.js")
    
    alt 文件未加载
        EC->>AppStore: 等待文件加载完成
        AppStore-->>EC: 文件已加载
    end
    
    EC->>Monaco: setPosition({ lineNumber: 1 })
    EC->>Monaco: highlightLine(1)
    EC->>Monaco: revealPosition(1)
    Monaco-->>User: 跳转并高亮
```

### 4.3 选中代码提问流程

```mermaid
sequenceDiagram
    actor User
    participant Monaco as Monaco Editor
    participant FAB as FloatActionButton
    participant AppStore as useAppStore
    participant CP as ChatPanel
    participant EC as EditorController

    User->>Monaco: 用鼠标选中一段代码
    Monaco->>Monaco: onDidChangeCursorSelection 触发
    
    Note over EC: 通过 useMonacoSelection hook 监听
    EC->>EC: 检测 isSelection（非空且非拖动）
    EC->>FAB: show(position: { x, y })
    
    FAB-->>User: 在选中区域附近显示浮动按钮 "向 AI 提问"
    
    User->>FAB: 点击按钮
    FAB->>EC: getSelection()
    EC-->>FAB: "function App() { ... }"
    
    FAB->>AppStore: 读取 activeFile
    AppStore-->>FAB: "src/App.js"
    
    FAB->>FAB: 构建提问文本
    Note over FAB: "请解释以下代码：\n```文件路径: src/App.js\n{selectedText}```"
    
    FAB->>AppStore: addMessage({ role: "user", content: 提问文本 })
    FAB->>CP: 触发 AI 发送
    FAB->>FAB: hide() 隐藏浮动按钮
    
    CP->>CP: 开始 AI 请求（接对话流程 4.2）
    CP-->>User: AI 回答开始流式输出
    
    CP->>CP: focus() 聊天输入框
```

---

## 5. 待明确事项

| 序号 | 问题 | 我的假设 / 建议 |
|------|------|----------------|
| 1 | Tree-sitter WASM 文件如何引入？通过 CDN 加载还是放在 `public/` 下？ | 建议 WASM 文件放在 `public/tree-sitter/` 下，通过 Vite 的 static assets 方式引入 |
| 2 | Monaco Editor 是否需要自定义语言注册（比如 JSX/TSX 的支持）？ | Monaco 默认支持 JS/TS，JSX 需要额外配置 `typescript.javascriptDefaults` 的 `extraLib` |
| 3 | AI 模型选择：是否支持用户选择不同模型？ | PRD 中 Model 默认为 gpt-3.5-turbo，建议支持用户自定义 model 名称（兼容 OpenAI 格式） |
| 4 | IndexedDB 每次操作是否需要版本迁移策略？ | 建议 CacheService 内部维护一个版本号 `DB_VERSION = 1`，使用 `idb` 的升级回调 |
| 5 | 文件树加载进度如何准确计算？广度优先发送请求时难以提前知道总文件数 | 建议先通过 GitHub API 获取仓库统计数据（近似估算），或先加载第一层后逐步计数 |
| 6 | 是否需要支持 Safari 浏览器？ | PRD 提到 Safari 基本可用（支持 IndexedDB 和 WASM），需注意 Safari 的 IndexedDB 隐私模式限制 |
| 7 | Ant Design 按需引入的具体策略？使用 babel-plugin-import 还是 vite 插件？ | Vite 下使用 `@ant-design-vite-plugin-import` 或手动按需 import |
| 8 | 跳转链接格式：PRD 说 `src/main.js#L42`，是否支持行范围如 `#L10-L20`？ | 第一阶段只支持单行跳转 `#L42` |
| 9 | 配置区 API Base URL 的默认值是否留空还是预填 OpenAI 的地址？ | 建议预填 `https://api.openai.com/v1` |

---

## Part B：任务分解

---

## 6. 依赖包列表

### package.json dependencies

```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0",
    "antd": "^5.20.0",
    "@ant-design/icons": "^5.4.0",
    "@monaco-editor/react": "^4.6.0",
    "monaco-editor": "^0.50.0",
    "react-resizable-panels": "^2.1.0",
    "zustand": "^4.5.4",
    "idb": "^8.0.0",
    "web-tree-sitter": "^0.22.2",
    "tree-sitter-javascript": "^0.21.0",
    "tree-sitter-typescript": "^0.21.0",
    "tree-sitter-python": "^0.21.0",
    "tree-sitter-go": "^0.21.0",
    "tree-sitter-rust": "^0.21.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "vite": "^5.4.0",
    "@vitejs/plugin-react": "^4.3.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0"
  }
}
```

---

## 7. 任务列表（有序，按依赖关系排列）

### T01：项目基础设施

| 属性 | 值 |
|------|-----|
| **Task ID** | T01 |
| **名称** | 项目初始化与基础设施搭建 |
| **优先级** | P0 |
| **依赖** | 无 |
| **文件数** | 10 |

**创建/修改文件**：
- `package.json` — 项目依赖声明
- `index.html` — Vite 入口 HTML
- `vite.config.ts` — Vite 构建配置（React 插件、路径 alias）
- `tsconfig.json` — TypeScript 配置（路径映射、严格模式）
- `tsconfig.node.json` — Vite 专用 TS 配置
- `tailwind.config.ts` — Tailwind 主题配置（content 路径）
- `postcss.config.js` — PostCSS 配置
- `.env.example` — 环境变量参考
- `.gitignore` — Git 忽略规则
- `src/main.tsx` — 应用入口
- `src/App.tsx` — 根组件（RouterProvider 挂载）
- `src/routes.tsx` — 路由定义
- `src/vite-env.d.ts` — Vite 类型声明
- `src/styles/globals.css` — Tailwind directives + 全局样式
- `public/favicon.svg` — 网站图标

**验收标准**：
- [ ] `npm run dev` 启动无报错
- [ ] 浏览器访问 http://localhost:5173 显示空白页（路由就绪）
- [ ] TypeScript 编译通过，无类型错误
- [ ] Tailwind CSS 生效（可测试任意 className）
- [ ] 路径 alias `@/` 映射到 `src/`

---

### T02：服务层 + 状态管理层

| 属性 | 值 |
|------|-----|
| **Task ID** | T02 |
| **名称** | 核心类型定义、服务层与全局状态 |
| **优先级** | P0 |
| **依赖** | T01 |
| **文件数** | 12 |

**创建文件**：
- `src/types/index.ts` — 所有 TypeScript 类型定义（TreeNode, Message, SymbolInfo 等 12+ 类型）
- `src/config/constants.ts` — 全局常量（API 地址、并发数、超时时间）
- `src/services/GitHubService.ts` — GitHub API 封装（validateRepo, fetchTree, fetchDir, fetchFile）
- `src/services/CacheService.ts` — IndexedDB 封装（5 个对象存储的 CRUD）
- `src/services/ParserService.ts` — Tree-sitter WASM 封装（初始化、解析、语言检测）
- `src/services/AIService.ts` — OpenAI API 封装（流式 ask, describePath, validateKey）
- `src/services/MemoryManager.ts` — 对话记忆管理（上下文构建、历史截断、符号检索）
- `src/services/EditorController.ts` — Monaco 实例控制（跳转、高亮、选中监听）
- `src/stores/useAppStore.ts` — Zustand 全局状态（treeData, messages, 文件状态等）
- `src/utils/repoParser.ts` — 仓库地址解析（owner/repo 提取）
- `src/utils/linkParser.ts` — 跳转链接正则解析
- `src/utils/tokenCounter.ts` — Token 估算工具
- `src/utils/storage.ts` — localStorage 封装

**验收标准**：
- [ ] GitHubService 可成功调用 GitHub API（需 Token），支持 AbortController 取消
- [ ] CacheService CRUD 全部通过，错误处理覆盖
- [ ] GitHubService.fetchTree() 广度优先并发 ≤5，逐步 yield 节点
- [ ] ParserService 能解析 JS/TS/Python 文件的符号表
- [ ] AIService.ask() 支持流式 SSE，AsyncGenerator 逐步产出
- [ ] MemoryManager 能构建 <3000 token 的 Prompt，含符号检索
- [ ] EditorController 跳转接口定义清晰
- [ ] Zustand store 所有 actions 类型安全

---

### T03：落地页（Landing Page）

| 属性 | 值 |
|------|-----|
| **Task ID** | T03 |
| **名称** | Landing Page 开发 |
| **优先级** | P0 |
| **依赖** | T01, T02 |
| **文件数** | 6 |

**创建文件**：
- `src/pages/LandingPage.tsx` — 落地页容器（布局 + 各 Section 组合）
- `src/components/landing/RepoInput.tsx` — 仓库地址输入框（校验逻辑、loading 状态、错误提示）
- `src/components/landing/ConfigPanel.tsx` — API Keys 配置区（折叠/展开，password 类型，保存/清除/测试连接）
- `src/components/landing/FeaturesSection.tsx` — 特性卡片展示（hover 上浮动效）
- `src/components/landing/QuickStartGuide.tsx` — 快速开始步骤指南
- `src/components/common/ErrorBoundary.tsx` — 全局错误边界

**验收标准**：
- [ ] 输入 `owner/repo` 或完整 URL 均可正确解析
- [ ] Token 缺失时弹出提示并滚动到配置区
- [ ] 校验通过后跳转到 `/explore?repo=owner/repo&branch=main`
- [ ] 仓库不存在显示友好错误
- [ ] Token 无效显示友好错误
- [ ] 限流触发显示友好提示
- [ ] 校验期间按钮显示 "校验中…" 并 disabled
- [ ] 配置区可折叠/展开，Key 输入为 password 类型，有显示/隐藏切换
- [ ] "测试连接" 按钮可验证 Key 有效性
- [ ] 特性卡片 hover 上浮动效
- [ ] 输入框 focus 放大阴影

---

### T04：探索页核心三栏

| 属性 | 值 |
|------|-----|
| **Task ID** | T04 |
| **名称** | Explore Page 三栏布局与核心组件 |
| **优先级** | P0 |
| **依赖** | T01, T02 |
| **文件数** | 7 |

**创建文件**：
- `src/pages/ExplorePage.tsx` — 探索页容器（初始化仓库加载、Key 校验）
- `src/components/layout/AppHeader.tsx` — 探索页顶栏（返回、仓库信息、刷新、配置按钮）
- `src/components/layout/ThreePanelLayout.tsx` — 三栏分隔布局（react-resizable-panels + 比例记忆）
- `src/components/explore/FileTree.tsx` — 文件树组件（Ant Design Tree + 广度优先数据加载 + 懒加载）
- `src/components/explore/CodePreview.tsx` — Monaco Editor 只读预览（语法高亮、文件加载）
- `src/components/explore/ChatPanel.tsx` — AI 对话面板（消息列表、输入框、流式渲染）
- `src/components/explore/SemanticTooltip.tsx` — 语义地图悬浮提示
- `src/components/common/LoadingOverlay.tsx` — 加载遮罩
- `src/components/common/ProgressBar.tsx` — 进度条

**验收标准**：
- [ ] 三栏布局可拖拽分隔条，最小宽度限制生效（200px / 300px / 250px）
- [ ] 双击分隔条重置为默认比例（25% / 50% / 25%）
- [ ] 调整后的比例刷新后恢复
- [ ] 窗口缩小时三栏变为选项卡模式（800px 断点）
- [ ] 文件树懒加载，展开目录时异步获取子节点
- [ ] 文件树加载显示进度条
- [ ] 点击文件在 Monaco 中显示代码（语法高亮）
- [ ] 对话面板可发送消息，流式渲染 AI 回答
- [ ] 语义地图悬浮显示目录/文件描述
- [ ] Token 缺失时显示错误跳转配置页
- [ ] 支持在顶栏修改配置（弹窗）

---

### T05：高级交互功能 + 集成

| 属性 | 值 |
|------|-----|
| **Task ID** | T05 |
| **名称** | 高级交互功能开发与集成收尾 |
| **优先级** | P1 |
| **依赖** | T03, T04 |
| **文件数** | 6 |

**创建/修改文件**：
- `src/components/explore/FloatActionButton.tsx` — 选中代码浮动按钮 + Monaco 选中事件处理
- `src/components/explore/JumpLink.tsx` — AI 回答中跳转链接渲染 + 点击跳转
- `src/hooks/useGitHubTree.ts` — 文件树加载逻辑 hook（封装 GitHubService + CacheService 调用）
- `src/hooks/useMonacoSelection.ts` — Monaco 选中事件监听 hook
- `src/hooks/useAIStream.ts` — AI 流式响应 hook（管理 AbortController、chunk 累积）
- `src/hooks/useDebounce.ts` — 通用去抖 hook

**修改文件**：
- `src/components/explore/ChatPanel.tsx` — 集成 JumpLink 渲染
- `src/components/explore/CodePreview.tsx` — 集成 Monaco selection 事件 + FloatActionButton
- `src/pages/ExplorePage.tsx` — 集成 EditorController 实例
- `src/components/explore/FileTree.tsx` — 集成 useGitHubTree hook

**验收标准**：
- [ ] 选中代码后浮动按钮出现在选中区域附近
- [ ] 点击浮动按钮将选中代码+文件路径作为问题发送到对话
- [ ] 发送后按钮消失，聊天输入框自动聚焦
- [ ] AI 回答中 `path#L42` 自动转为可点击链接
- [ ] 点击链接跳转到 Monaco 对应文件的行号并高亮
- [ ] AI 回答流式输出时跳转链接可实时转换
- [ ] 同一问题 3 秒内不重复发送（去抖）
- [ ] AI 请求 30 秒超时，超时后友好提示
- [ ] 切换仓库时取消未完成请求（AbortController）
- [ ] 会话历史保存到 IndexedDB，刷新后恢复
- [ ] 所有网络错误友好提示（401、404、403限流等）
- [ ] 整体流程端到端可用

---

## 8. 任务依赖图

```mermaid
graph TD
    T01[T01: 项目基础设施] --> T02[T02: 类型定义 + 服务层 + Zustand]
    T01 --> T03[T03: Landing Page]
    T01 --> T04[T04: Explore Page 三栏布局]
    T02 --> T03
    T02 --> T04
    T03 --> T05[T05: 高级交互 + 集成收尾]
    T04 --> T05

    style T01 fill:#4CAF50,color:white
    style T02 fill:#2196F3,color:white
    style T03 fill:#FF9800,color:white
    style T04 fill:#FF9800,color:white
    style T05 fill:#9C27B0,color:white
```

**关键设计说明**：
- T03（Landing Page）和 T04（Explore Page）可**并行开发**，它们都只依赖 T01+T02
- T05 依赖于 T03 和 T04 完成，因为需要将功能集成到两个页面中
- 所有服务层（T02）虽然可能无法在 T03/T04 中完全测试，但接口定义清晰，不影响组件开发

---

## 9. 共享知识

### 9.1 代码规范

| 规范 | 约定 |
|------|------|
| **路径别名** | `@/` → `src/`（`vite.config.ts` + `tsconfig.json` 中配置） |
| **命名规范** | 组件 PascalCase，hooks `useXxx`，services `XxxService`，utils camelCase |
| **导入顺序** | 1. React/第三方库 2. 本地服务/工具 3. 组件 4. 类型 5. 样式 |
| **错误处理** | 所有 Service 方法返回 `Promise`，错误统一抛出，由调用方用 try/catch 处理 |
| **异步风格** | 流式接口使用 `AsyncGenerator`，非流式使用 `Promise` |
| **CSS 策略** | Tailwind utility classes 优先；复杂样式写 CSS Modules |

### 9.2 跨文件约定

```
- 所有 API 请求返回格式错误时，统一抛出 Error 对象，message 为用户可读的中文提示
- localStorage Key 命名：codewhisper_githubToken, codewhisper_openaiKey, codewhisper_panelRatio
- IndexedDB 数据库名：codewhisper-v1
- Zustand store 文件名以 "use" 开头，以 "Store" 结尾
- Monaco Editor 实例通过 EditorController 单例管理，不直接暴露给组件
- AbortController 在 hooks 层面创建/管理，传递给 Service 方法
- 所有日期时间使用 ISO 8601 字符串格式存储
- Token 估算规则：中文 ≈ 2 token/字，英文 ≈ 1 token/4字符
```

### 9.3 状态管理原则

```
- Zustand store 不存储 UI 布局状态（如面板比例），UI 状态存 localStorage
- 服务层（Services）不直接依赖 Zustand，通过参数传递数据
- hooks 是组件和服务的桥梁，负责创建 AbortController、管理 loading/error 状态
- 每个 Service 是纯函数类，无副作用
```

### 9.4 缓存策略

```
- 文件树：首次加载后缓存到 IndexedDB，再次打开先读缓存再后台刷新
- 文件内容：缓存已打开的文件，超过 1MB 只存符号表和摘要
- 对话历史：保存最近 30 天，每次新增消息后检查清理过期会话
- 单仓库缓存上限 50MB（统计 files + descriptions + chat_sessions 总和）
- 语义描述：缓存后不主动刷新，除非用户手动触发"重新生成描述"
```

### 9.5 错误边界

```
- 全局 ErrorBoundary 捕获渲染异常，显示"出错了，请刷新页面"提示
- 每个 Service 方法内部捕获网络错误，包装为用户可读的中文消息
- GitHub API 401 → "Token 无效或已过期，请重新配置"
- GitHub API 403 rate limit → "GitHub API 请求频率已达上限，请稍后再试"
- GitHub API 404 → "仓库/文件不存在"
- AI API 超时 → "AI 响应超时，请稍后再试"
- AI API 401 → "API Key 无效，请在配置中更新"
```

---

## 附录：关键实现要点备忘

### 广度优先文件树加载（伪代码）

```typescript
async function* fetchTree(owner, repo, branch, signal) {
  const queue = [{ path: '', sha: null }];
  const visited = new Set<string>();
  let pending = 0;
  let results: TreeNode[] = [];

  while (queue.length > 0 || pending > 0) {
    // 并发控制：最多 5 个同时请求
    while (queue.length > 0 && pending < 5) {
      const { path } = queue.shift()!;
      if (visited.has(path)) continue;
      visited.add(path);
      pending++;
      fetchDir(owner, repo, path, branch, signal)
        .then(children => {
          pending--;
          for (const child of children) {
            if (child.type === 'tree') queue.push({ path: child.path, sha: child.sha });
            results.push(child);
          }
        });
    }
    if (results.length > 0) {
      yield results;
      results = [];
    }
    await sleep(50); // 避免 busy loop
  }
}
```

### AI Prompt 构建策略

```
系统消息：
- 当前仓库: {repoName}
- 主要编程语言: {language}
- 根目录文件列表（最多20项）: {fileList}
- 你需要基于代码结构和内容回答问题。回答中引用文件使用 `path#L行号` 格式。

用户消息构建：
1. 如果用户选中了代码 → 前置 "用户选中的代码：\n```\n{path}\n{selectedCode}\n```"
2. 检索符号表中与问题关键词匹配的符号 → 加入 "相关代码结构：\n{符号列表}"
3. 当前文件路径 + 问题文本
4. 总 token 超过 3000 时，截断符号列表部分
```

### 跳转链接正则

```typescript
// PRD 超链接格式: `path#L42` 或 `src/main.js#L42`
// 正则匹配规则
const JUMP_LINK_REGEX = /[`\u2018]?(\S+\.\w+#L\d+)[`\u2019]?/g;

// 解析结果
interface ParsedLink {
  filePath: string;  // "src/main.js"
  line: number;      // 42
  fullText: string;  // "src/main.js#L42"
}
```

---

> **文档结束** — 本架构文档已覆盖全部 PRD 需求，共规划 5 个实现任务、39 个源文件、7 个核心服务模块。
