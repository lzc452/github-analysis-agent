export interface RepoMeta {
  repoId: string; // "owner/repo"
  fullName: string;
  branch: string;
  defaultBranch: string;
  lastAccessed: string; // ISO 8601
  lastUpdated: string;
}

export interface TreeNode {
  id: string;
  name: string;
  path: string;
  type: 'blob' | 'tree';
  sha?: string;
  size?: number;
  url?: string;
  children?: TreeNode[];
  description?: string; // AI 生成的语义描述
  loaded?: boolean;
  loading?: boolean;
}

export interface FileContent {
  repoId: string;
  filePath: string;
  content: string;
  sha: string;
  symbols?: SymbolInfo[];
}

export interface SymbolInfo {
  name: string;
  kind: 'function' | 'class' | 'method' | 'variable';
  startLine: number;
  endLine: number;
  filePath?: string;
}

export interface Description {
  repoId: string;
  path: string;
  description: string;
  generatedAt: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  links?: JumpLink[];
  timestamp?: number;
}

export interface JumpLink {
  filePath: string;
  line: number;
  fullText: string;
}

export interface ChatSession {
  sessionId: string;
  repoId: string;
  messages: Message[];
  createdAt: string;
  updatedAt?: string;
  summary?: string; // 历史对话摘要（渐进式压缩）
}

export interface UserSettings {
  githubToken?: string;
  openaiKey?: string;
  apiBaseUrl?: string;
  model?: string;
  panelRatio?: string;
}

export interface ProgressInfo {
  current: number;
  total: number;
  message?: string;
}

export interface AIConfig {
  apiKey: string;
  baseUrl?: string;
  model?: string;
}

export interface PromptContext {
  repoName: string;
  repoDescription?: string;
  rootFiles: string[];
  question: string;
  selectedCode?: string;
  selectedFilePath?: string;
  relatedSymbols?: string;
}

export interface RepoState {
  repoId: string;
  activeFile?: string;
  cursorLine?: number;
  openFiles: string[];
  scrollPosition?: string;
}

export interface AppState {
  currentRepo: string | null;
  treeData: TreeNode[];
  openFiles: string[];
  activeFile: string | null;
  chatMessages: Message[];
  currentSessionId: string | null;
  isLoading: boolean;
  isAiResponding: boolean;
  progress: ProgressInfo | null;
  error: string | null;
}

export interface AppActions {
  setRepo: (repo: string | null) => void;
  setTreeData: (nodes: TreeNode[]) => void;
  updateTreeNode: (path: string, update: Partial<TreeNode>) => void;
  openFile: (path: string) => void;
  setActiveFile: (path: string | null) => void;
  addMessage: (msg: Message) => void;
  setChatMessages: (messages: Message[]) => void;
  appendToLastMessage: (chunk: string) => void;
  updateLastMessageLinks: (links: JumpLink[]) => void;
  setLoading: (v: boolean) => void;
  setProgress: (p: ProgressInfo | null) => void;
  setError: (e: string | null) => void;
  setAiResponding: (v: boolean) => void;
  reset: () => void;
}
