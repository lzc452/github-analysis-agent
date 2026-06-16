import { create } from 'zustand';
import type { AppState, AppActions, TreeNode, Message, JumpLink, ProgressInfo } from '@/types';

type AppStore = AppState & AppActions;

const initialState: AppState = {
  currentRepo: null,
  treeData: [],
  openFiles: [],
  activeFile: null,
  chatMessages: [],
  currentSessionId: null,
  isLoading: false,
  isAiResponding: false,
  progress: null,
  error: null,
};

export const useAppStore = create<AppStore>((set, get) => ({
  ...initialState,

  setRepo: (repo: string | null) => set({ currentRepo: repo }),

  setTreeData: (nodes: TreeNode[]) => set({ treeData: nodes }),

  updateTreeNode: (path: string, update: Partial<TreeNode>) =>
    set((state) => ({
      treeData: updateTreeNodeRecursive(state.treeData, path, update),
    })),

  openFile: (path: string) =>
    set((state) => {
      if (state.openFiles.includes(path)) return state;
      return { openFiles: [...state.openFiles, path] };
    }),

  setActiveFile: (path: string | null) =>
    set((state) => {
      if (path && !state.openFiles.includes(path)) {
        return {
          activeFile: path,
          openFiles: [...state.openFiles, path],
        };
      }
      return { activeFile: path };
    }),

  addMessage: (msg: Message) =>
    set((state) => ({
      chatMessages: [...state.chatMessages, msg],
    })),

  setChatMessages: (messages: Message[]) => set({ chatMessages: messages }),

  appendToLastMessage: (chunk: string) =>
    set((state) => {
      const messages = [...state.chatMessages];
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && lastMsg.role === 'assistant') {
        messages[messages.length - 1] = {
          ...lastMsg,
          content: lastMsg.content + chunk,
        };
      }
      return { chatMessages: messages };
    }),

  updateLastMessageLinks: (links: JumpLink[]) =>
    set((state) => {
      const messages = [...state.chatMessages];
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && lastMsg.role === 'assistant') {
        messages[messages.length - 1] = {
          ...lastMsg,
          links: [...(lastMsg.links || []), ...links].filter(
            (link, index, self) =>
              index === self.findIndex((l) => l.fullText === link.fullText)
          ),
        };
      }
      return { chatMessages: messages };
    }),

  setLoading: (v: boolean) => set({ isLoading: v }),

  setProgress: (p: ProgressInfo | null) => set({ progress: p }),

  setError: (e: string | null) => set({ error: e }),

  setAiResponding: (v: boolean) => set({ isAiResponding: v }),

  reset: () => set(initialState),
}));

/** 递归更新树节点 */
function updateTreeNodeRecursive(
  nodes: TreeNode[],
  path: string,
  update: Partial<TreeNode>
): TreeNode[] {
  return nodes.map((node) => {
    if (node.path === path) {
      return { ...node, ...update };
    }
    if (node.children && node.children.length > 0) {
      return {
        ...node,
        children: updateTreeNodeRecursive(node.children, path, update),
      };
    }
    return node;
  });
}
