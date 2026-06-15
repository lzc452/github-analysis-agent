# 产品需求文档（PRD）- 第一阶段：纯前端原型

> **项目名称**：CodeWhisper (预览版)  
> **版本**：v0.1 - 纯前端原型  
> **目标用户**：本人（开发者/个人使用），后续开源供社区早期体验  
> **核心理念**：零后端、零部署、开箱即用的 GitHub 仓库智能探索工具  

---

## 1. 项目背景与目标

### 1.1 背景
当前阅读陌生 GitHub 仓库需要 clone 到本地、用 IDE 打开、人工寻找入口和关键逻辑，效率低下。希望通过 AI 辅助快速生成项目地图、支持对话式提问、代码跳转，节省代码走读时间。

### 1.2 第一阶段目标
- **快速验证核心假设**：AI + 代码静态分析能否显著提升陌生仓库理解效率  
- **低成本实现**：纯前端，零服务器，用户自备 GitHub Token 和 AI API Key  
- **为后续迭代打下基础**：模块化设计，关键逻辑与后端解耦（如解析、存储抽象层），便于未来替换为后端服务  

### 1.3 成功标准（MVP 验收指标）
| 指标 | 目标值 |
|------|--------|
| 可成功加载任意公开 GitHub 仓库（≤500 个文件）的文件树 | 100% |
| 可展示每个文件/目录的 AI 生成简介（语义地图） | 覆盖根目录及用户展开的目录 |
| 支持多轮对话提问（如“入口文件在哪？”），回答中包含跳转链接 | 连续 5 个问题不丢失上下文 |
| 点击跳转链接，右侧代码面板定位到正确文件与行号 | 准确率 ≥90% |
| 选中代码段，可向 AI 提问并得到合理解释 | 功能可用 |
| 全流程在 Chrome 最新版上运行流畅，无明显卡顿 | 打开 300 文件仓库，初始加载 ≤10 秒 |

---

## 2. 功能范围

### 2.1 核心功能（Must Have）
| 功能模块 | 详细描述 |
|----------|----------|
| **仓库加载** | 输入 `owner/repo` 或完整 GitHub URL，支持指定分支（默认 main/master） |
| **文件树浏览** | 懒加载树形组件，展示仓库目录结构，支持展开/折叠 |
| **语义地图** | 对每个目录/文件，调用 AI 生成一句职责描述（如“包含路由配置”），悬浮显示；根目录生成项目概览 |
| **代码预览** | 点击文件在右侧 Monaco Editor（只读）中高亮显示代码 |
| **AI 对话** | 右侧聊天窗，支持多轮对话，AI 能基于仓库结构和部分代码片段回答问题 |
| **代码跳转** | AI 回答中形如 `src/main.js#L42` 的文本自动转为链接，点击后左侧编辑器跳转并高亮行 |
| **选中提问** | 在代码编辑器中选中文字，出现浮动按钮“向 AI 提问”，自动将选中内容作为上下文发送到对话 |
| **记忆系统** | 会话内记忆：保存对话历史、最近打开的文件、当前仓库的符号索引（函数/类位置） |
| **本地缓存** | 已加载的文件树、文件内容、符号索引存入 IndexedDB，刷新页面/下次打开相同仓库时快速恢复 |

### 2.2 附加功能（Nice to Have，可第二阶段）
- 依赖图可视化（力导向图）  
- 多仓库切换（同一会话可打开多个仓库标签）  
- 导出对话记录为 Markdown  
- 深色/浅色主题切换  

### 2.3 明确不做（第一阶段）
- 用户登录/账号系统  
- 私有仓库支持（需要 OAuth，增加复杂度）  
- 跨设备记忆同步  
- 后端任何代理或存储  
- 团队协作功能  

---

## 3. 用户流程与交互设计

### 3.1 首次访问流程
```
1. 用户打开网页（如 index.html）
   → 显示欢迎界面，提示需要配置 GitHub Token 和 OpenAI API Key
   → 提供输入框（密码类型），并说明如何获取（附链接）
   → 用户保存后，Key 存入 localStorage

2. 显示仓库输入框（默认示例：facebook/react）
   → 用户点击“加载”

3. 应用开始递归获取文件树（显示进度条和当前请求数）
   → 完成后渲染左侧树形图

4. 自动对根目录下第一层目录/文件调用 AI 生成描述（展示加载状态）
   → 用户可展开树节点，展开时触发该节点的描述生成

5. 右侧对话窗初始化欢迎消息：“我准备好了，问吧~”

6. 用户开始探索
```

### 3.2 界面设计

#### 3.2.1 Landing Page
```
+--------------------------------------------------+
|                CodeWhisper (Logo)                |
|            AI 驱动的 GitHub 代码探索器            |
+--------------------------------------------------+
|                                                  |
|   [ https://github.com/facebook/react    ] [探索] |
|         支持 owner/repo 或完整 URL               |
|                                                  |
+--------------------------------------------------+
|  ✨ 特性                                        |
|  • 零克隆，秒级生成语义地图                       |
|  • 多轮对话，精准跳转                            |
|  • 选中代码提问，像专家一样走读代码                 |
|  • 完全本地运行，你的 API Key 只存在浏览器中        |
+--------------------------------------------------+
|  📖 快速开始                                     |
|  1. 准备 GitHub Personal Access Token (勾选 repo) |
|  2. 准备 OpenAI API Key (或兼容接口)              |
|  3. 在上方输入框粘贴仓库地址，点击探索              |
|  4. 首次使用会提示配置 Keys（浏览器本地存储）        |
+--------------------------------------------------+
|  🔧 配置区（折叠/展开）                           |
|  GitHub Token: [输入框] (存储到 localStorage)     |
|  OpenAI Key:   [输入框]                          |
|  API Base URL: [可选，默认 OpenAI]               |
|  Model:        [gpt-3.5-turbo]                  |
|  [测试连接]                                      |
+--------------------------------------------------+
|  ❓ 常见问题 / 开源地址 / 反馈                    |
+--------------------------------------------------+
```
1、Landing page 仓库校验逻辑（前端）
用户在输入框输入后点击“Explore”：

1. 解析输入：支持 owner/repo 或 https://github.com/owner/repo，提取 owner 和 repo。
2. 检查是否已配置 GitHub Token（localStorage 中是否存在）。若无 → 弹出轻提示，滚动到配置区。
3. 调用 GitHub API：GET /repos/{owner}/{repo}（使用用户 Token）。
4. 若返回 200 → 通过，跳转到 /explore?repo=${owner}/${repo}&branch=${defaultBranch}。
5. 若返回 404 → 提示“仓库不存在”。
6. 若返回 401 → 提示“Token 无效或权限不足”。
7. 若触发限流（403 且包含 rate limit）→ 提示“GitHub API 限流，请稍后再试或使用高配额 Token”。
8. 校验期间显示 loading 按钮文案“校验中…”。

2、配置区设计
默认折叠，点击“配置 API Keys”展开。
1. 所有 Key 输入类型为 password，提供一个“显示/隐藏”眼睛图标。
2. 提供“保存”按钮，将 Key 存入 localStorage；提供“清除”按钮。
3. “测试连接”按钮：使用当前填写的 OpenAI Key 发送一条简单请求（如 list models 或 1+1=?）验证有效性。

3、落地页渐动效
1. 输入框 focus 时轻微放大阴影。
2. “探索”按钮点击时有波纹效果（ripple）。
3. 特性区域使用卡片 hover 上浮动画。

#### 3.2.2 Explore页面
```
+---------------------------------------------------------------------------------+
|  ← 返回落地页  当前仓库: facebook/react (main)  [刷新] [⚙️配置]                    |
+-----------------------+------------------------+--------------------------------+
|  📁 文件树             |  📄 代码预览             |  💬 AI 对话                     |
| (可横向拉伸)           | (可横向拉伸)             | (可横向拉伸)                    |
|                       |                        |                                |
|  ├── package.json     |  Monaco Editor         |  [用户] 哪里定义路由？          |
|  ├── src/             |  1  import ...         |  [AI] 在 `src/router.js#L23`   |
|  │   ├── App.js       |  2  function App() {   |       中找到... [跳转]          |
|  │   └── index.js     |  3    // ...          |                                |
|  └── README.md        |                        |  [输入框]                      |
|                       |                        |                                |
| (可垂直拉伸?)          |                        |                                |
+-----------------------+------------------------+--------------------------------+
```
拉伸规则：
水平方向：三栏之间有两个分隔条（splitter），可左右拖动调整宽度，使用react-resizable-panels。
最小宽度：文件树 200px，代码预览 300px，对话窗 250px。
支持双击分隔条重置为默认比例（25% / 50% / 25%）。
记忆：用户调整后的比例存入 localStorage，下次打开同一页面时恢复。

落地页和探索页是独立路由，但需要共享：

1. 用户配置的 GitHub Token / OpenAI Key（存储在 localStorage，两页均可读写）。
2. 当前正在加载的仓库（通过 URL 参数传递，无需全局共享）。

额外细节：

1. 从落地页跳转到探索页时，探索页立即读取 localStorage 中的 Key 和仓库参数，开始加载。
2. 若探索页加载时发现 Key 缺失，显示错误提示并提供跳回落地页配置的链接。
3. 支持在探索页顶部直接修改配置（弹窗），无需返回落地页。

### 3.3 关键交互细节
- **Token 失效处理**：任何 GitHub API 返回 401，提示用户重新输入 Token。  
- **AI 限流**：用户请求频繁时，前端做简单去抖（同一问题 3 秒内不重复发送）。  
- **长文本加载**：对话中如果 AI 回答较长，使用流式输出（SSE）提升感知速度。  
- **跳转链接解析**：正则匹配 `[`\`]?(\S+\.\w+#L\d+)` 并转换为 `<a>` 标签，`onClick` 调用 `jumpToFile(line, filePath)`。

---

## 4. 技术架构设计（纯前端）

### 4.1 整体技术栈

| 层级 | 技术选型 | 理由 |
|------|----------|------|
| 前端框架 | React 18 + TypeScript | 生态丰富，类型安全，便于后期重构 |
| 构建工具 | Vite | 极速热更新，对 WASM 支持好 |
| UI 组件库 | Ant Design / shadcn/ui | 快速搭建，但需保持轻量（可按需引入） |
| 代码编辑器 | Monaco Editor (`@monaco-editor/react`) | VS Code 同款，支持跳转、高亮 |
| 树形组件 | React-arborist / 自定义递归 | 支持懒加载、虚拟滚动（大仓库） |
| 代码解析 | Tree-sitter (WASM) | 多语言 AST 提取，浏览器内运行 |
| 本地存储 | IndexedDB (封装为 `idb`) | 存储文件树、内容、符号表、对话历史 |
| AI 调用 | 原生 `fetch` + ReadableStream | 支持流式响应 |
| GitHub API | REST API v3 | 获取目录和文件内容 |
| 状态管理 | Zustand | 轻量，适合纯前端原型 |
| 样式 | Tailwind CSS | 快速定制，减少 CSS 体积 |

### 4.2 核心模块划分

```typescript
// 模块职责
- GitHubService: 封装 GitHub API 请求，支持 Token、递归获取目录树、获取文件内容。
- CacheService: IndexedDB 读写，管理仓库元数据、文件内容、符号表。
- ParserService: Tree-sitter 封装，按需解析文件，提取函数/类位置和导入关系。
- AIService: 调用 OpenAI 兼容 API，管理 prompt 构建、流式响应。
- MemoryManager: 管理对话历史、最近文件、当前仓库上下文。
- EditorController: Monaco 实例控制，跳转、高亮、选中事件监听。
- Store (Zustand): 全局状态：当前仓库、文件树、打开的文件、对话消息列表等。
```

### 4.3 数据流设计

```
[用户输入URL] → GitHubService.fetchTree() → 存储到 CacheService → 更新 Zustand tree
      ↓
[用户展开目录] → GitHubService.fetchDir() → 合并到 tree → 后台调用 AIService.describePath() → 缓存描述
      ↓
[用户单击文件] → 检查 CacheService 是否有内容 → 若无则 GitHubService.fetchFile() → 存入缓存 → Monaco 显示 → ParserService.parseForSymbols() → 存入符号表
      ↓
[用户提问] → AIService.ask() 需要检索相关代码：查询符号表 + 文件名匹配 + 关键词检索 → 构建 messages → 调用 AI API → 流式显示 → 存入对话历史
      ↓
[回答中有跳转链接] → 正则解析 → 调用 EditorController.jumpToFile()
      ↓
[用户选中代码] → Monaco 事件 → 弹出浮动按钮 → 将选中文本 + 当前文件路径 拼接到对话输入框
```

### 4.4 关键实现要点

#### 4.4.1 递归获取文件树（避免深度嵌套请求过多）
- 采用广度优先，限制并行请求数为 5（避免被 GitHub 封 IP）。  
- 每层请求加入去重（相同路径不重复请求）。  
- 支持取消（AbortController），当用户切换仓库时取消未完成请求。  
- 缓存策略：IndexedDB 存储路径树，每次加载时先读取缓存，再后台刷新（对比文件 SHA，仅更新变化部分）。

#### 4.4.2 Tree-sitter 解析
- 只解析用户实际打开的文件，以及 AI 问题中可能涉及的文件（通过关键词匹配文件名）。  
- 解析结果（函数名+行号、类名+行号）存入 IndexedDB 的 `symbols` 存储。  
- 支持语言：JavaScript、TypeScript、Python、Go、Rust（根据文件扩展名动态加载对应的 `.wasm`）。

#### 4.4.3 AI Prompt 构建策略
- 系统提示词：当前仓库名、主要语言、根目录文件列表（最多 20 项）。  
- 用户问题检索：从当前打开的文件的符号表中，找出与问题关键词相关的函数（如用户问“登录” → 搜索包含 `login`, `auth` 的函数）。  
- 上下文片段：选取最多 3 个相关代码段，每个代码段包含函数定义及上下 5 行，总 token 控制在 3000 以内（适合 GPT-3.5-turbo）。  
- 若无相关代码，让 AI 基于文件结构常识回答（如“通常在 `routes/` 目录下”）。

#### 4.4.4 记忆系统设计（IndexedDB）
- **会话存储**：`chat_history` 对象存储，key 为 `repoName_sessionId`（sessionId 在页面加载时生成），value 为消息列表。  
- **仓库状态**：`repo_state` 存储当前仓库的打开文件路径、光标位置等（便于刷新恢复）。  
- **清理策略**：会话保留最近 30 天，超过则删除；单个仓库的缓存大小限制为 50MB，使用 LRU 策略。

#### 4.4.5 选中提问实现
- 监听 Monaco 的 `onDidChangeCursorSelection`，若 `selection` 不为空且不是正在拖动，则计算浮动按钮位置（使用 `getDomNode()` 获取编辑器坐标）。  
- 按钮为绝对定位的 div，点击时调用 AIService 发送预设 prompt：“请解释以下代码：\n```文件路径: {path}\n{selectedText}```”。  
- 发送后自动聚焦聊天输入框。

---

## 5. 非功能性需求

| 需求 | 指标 |
|------|------|
| 首屏加载时间 | 首次访问加载所有 JS/CSS < 3 秒（Vite 打包优化） |
| 大仓库响应 | 支持 500 个文件的仓库，完整文件树拉取 ≤15 秒（依赖网络，需显示进度） |
| 内存占用 | 单仓库缓存占用 ≤ 200MB（超出时提示用户清理） |
| AI 请求超时 | 设置 30 秒超时，超时后提示“请稍后再试” |
| 错误处理 | 所有网络请求有友好错误提示（如 Token 无效、GitHub 限流） |
| 兼容性 | Chrome/Edge 最新版，Safari 基本可用（需要支持 IndexedDB 和 WASM） |

---

## 6. 数据模型设计（前端存储）

### 6.1 IndexedDB 表结构

| 表名 | 主键 | 索引 | 字段 |
|------|------|------|------|
| `repos` | `repoId` (owner/repo) | `lastAccessed` | `fullName`, `branch`, `tree`(JSON), `lastUpdated` |
| `files` | `repoId:filePath` | `repoId` | `content`(文本), `sha`, `symbols`(JSON) |
| `descriptions` | `repoId:path` | `repoId` | `description`(AI生成), `generatedAt` |
| `chat_sessions` | `sessionId` | `repoId, createdAt` | `repoId`, `messages`(JSON), `createdAt` |
| `settings` | `key` | - | `value`(如 openaiKey, githubToken) |

### 6.2 全局状态（Zustand）

```typescript
interface AppState {
  currentRepo: string | null;
  treeData: TreeNode[];          // 树形结构
  openFiles: string[];           // 当前打开的文件路径
  activeFile: string | null;     // 当前编辑器中显示的文件
  chatMessages: Message[];
  isLoading: boolean;
  progress: { current: number; total: number } | null;
  setRepo: (repo: string) => void;
  addMessage: (msg: Message) => void;
  // ... 其他 actions
}
```

---

## 7. 开发计划与里程碑

| 阶段 | 时间 | 交付内容 |
|------|------|----------|
| **第 1 周** | Day 1-3 | 项目初始化（Vite + React + TS），GitHub API 集成，基础文件树组件（无 AI） |
| | Day 4-5 | IndexedDB 缓存层，Monaco Editor 集成，文件内容加载与显示 |
| | Day 6-7 | Tree-sitter WASM 集成，提取函数/类位置，符号表存储 |
| **第 2 周** | Day 8-10 | AI 对话界面，OpenAI API 调用（流式），简单上下文构建（仅当前文件符号） |
| | Day 11-12 | 跳转链接解析与实现，选中提问浮动按钮 |
| | Day 13-14 | AI 生成目录描述（语义地图），悬浮显示，整体集成测试 |
| **第 3 周** | Day 15-16 | 错误处理优化、进度提示、Token 管理界面 |
| | Day 17-18 | 性能调优（虚拟滚动、请求节流）、浏览器兼容性测试 |
| | Day 19-20 | 编写文档（README，使用教程），开源发布（GitHub） |

---

## 8. 验收标准
测试场景	预期结果
落地页输入 vuejs/vue，点击探索，校验通过后跳转到 /explore?repo=vuejs/vue	跳转成功，探索页正常加载仓库
落地页输入不存在的仓库 abc/def	提示“仓库不存在”，不跳转
落地页未配置 Token，点击探索	提示需要配置，自动滚动到配置区
探索页中拖拽分隔条	三栏宽度实时变化，松手后比例不跳回；刷新页面后比例恢复
拖拽到最小宽度限制	拖拽无法继续缩小，提示光标禁止
窗口宽度缩小到 800px	三栏自动变为选项卡模式，拉伸手柄隐藏

## 9. 风险与应对

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| GitHub API 限流（未认证 60 次/小时） | 无法完成大型仓库加载 | 强烈提示用户提供 Token，并在界面上显示剩余请求数；对目录树请求做缓存，减少重复请求 |
| 浏览器内存溢出（大文件内容） | 页面崩溃 | 限制单个文件缓存大小（超过 1MB 不存入全文，只保留摘要和符号表）；提示用户“文件过大，无法预览” |
| Tree-sitter WASM 加载慢 | 首次解析延迟 | 预加载常用语言的 WASM，后台静默加载；显示 loading 状态 |
| AI 回答不准确 | 用户体验差 | 提供反馈按钮（👍/👎），记录用户反馈，用于后续优化 prompt；允许用户手动添加代码片段到上下文 |
| 用户忘记保存 API Key | 功能不可用 | 首次进入强制提示，并提供测试按钮“验证 Key”，将 Key 明文显示一次（可选） |

---

## 10. 成功后的下一步（第二阶段预告）

第一阶段验证通过后，将启动**前后端分离的本地版本**（部署在用户自己的机器或局域网内）：
- 后端采用 Node.js/Python，提供 REST API  
- 前端指向本地后端，但保留相同的 UI 逻辑  
- 引入更强大的 RAG 检索（向量数据库）  
- 支持私有仓库 OAuth（GitHub App）  
- 多仓库管理、团队注释功能  

之后再考虑**云端部署**（第三阶段）。

---

## 11. 附录

### A. 环境配置示例（`.env` 仅用于开发，实际用户需通过 UI 输入）
```bash
VITE_GITHUB_TOKEN=ghp_xxx
VITE_OPENAI_API_KEY=sk-xxx
VITE_OPENAI_BASE_URL=https://api.openai.com/v1
VITE_MODEL=gpt-3.5-turbo
```

### B. 用户操作指南（产品内置）
- 获取 GitHub Token：Settings → Developer settings → Personal access tokens → Tokens (classic) → 勾选 `repo` 和 `read:org`  
- 获取 OpenAI Key：platform.openai.com → API Keys  
- 首次加载仓库后，建议等待根目录描述生成完毕再提问，以获得更佳体验  

---

**文档状态**：已定稿，可进入开发阶段。  