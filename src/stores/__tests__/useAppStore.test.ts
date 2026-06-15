import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore } from '@/stores/useAppStore';
import type { TreeNode, Message, JumpLink, ProgressInfo } from '@/types';

describe('useAppStore', () => {
  beforeEach(() => {
    // Reset store to initial state before each test
    useAppStore.getState().reset();
  });

  describe('initial state', () => {
    it('应设置正确的初始状态', () => {
      const state = useAppStore.getState();
      expect(state.currentRepo).toBeNull();
      expect(state.treeData).toEqual([]);
      expect(state.openFiles).toEqual([]);
      expect(state.activeFile).toBeNull();
      expect(state.chatMessages).toEqual([]);
      expect(state.currentSessionId).toBeNull();
      expect(state.isLoading).toBe(false);
      expect(state.isAiResponding).toBe(false);
      expect(state.progress).toBeNull();
      expect(state.error).toBeNull();
    });
  });

  describe('setRepo', () => {
    it('应设置仓库地址', () => {
      useAppStore.getState().setRepo('facebook/react');
      expect(useAppStore.getState().currentRepo).toBe('facebook/react');
    });

    it('应接受 null 值', () => {
      useAppStore.getState().setRepo('facebook/react');
      useAppStore.getState().setRepo(null);
      expect(useAppStore.getState().currentRepo).toBeNull();
    });
  });

  describe('setTreeData', () => {
    it('应设置树数据', () => {
      const nodes: TreeNode[] = [
        {
          id: 'src', name: 'src', path: 'src', type: 'tree',
          children: [{ id: 'index.js', name: 'index.js', path: 'src/index.js', type: 'blob' }],
        },
      ];
      useAppStore.getState().setTreeData(nodes);
      expect(useAppStore.getState().treeData).toEqual(nodes);
    });

    it('应覆盖之前的树数据', () => {
      useAppStore.getState().setTreeData([{ id: 'a', name: 'a', path: 'a', type: 'blob' }]);
      useAppStore.getState().setTreeData([]);
      expect(useAppStore.getState().treeData).toEqual([]);
    });
  });

  describe('updateTreeNode', () => {
    it('应更新指定路径的节点', () => {
      const nodes: TreeNode[] = [
        { id: 'src', name: 'src', path: 'src', type: 'tree', loaded: false },
        { id: 'index.js', name: 'index.js', path: 'index.js', type: 'blob' },
      ];
      useAppStore.getState().setTreeData(nodes);
      useAppStore.getState().updateTreeNode('index.js', { loaded: true });
      expect(useAppStore.getState().treeData[1].loaded).toBe(true);
    });

    it('应递归更新子节点', () => {
      const nodes: TreeNode[] = [{
        id: 'src', name: 'src', path: 'src', type: 'tree',
        children: [{ id: 'src/index.js', name: 'index.js', path: 'src/index.js', type: 'blob', loaded: false }],
      }];
      useAppStore.getState().setTreeData(nodes);
      useAppStore.getState().updateTreeNode('src/index.js', { loaded: true });
      expect(useAppStore.getState().treeData[0].children![0].loaded).toBe(true);
    });
  });

  describe('openFile', () => {
    it('应打开新文件', () => {
      useAppStore.getState().openFile('src/index.js');
      expect(useAppStore.getState().openFiles).toContain('src/index.js');
    });

    it('重复打开同一文件不应增加', () => {
      useAppStore.getState().openFile('src/index.js');
      useAppStore.getState().openFile('src/index.js');
      expect(useAppStore.getState().openFiles).toHaveLength(1);
    });
  });

  describe('setActiveFile', () => {
    it('应设置当前活跃文件', () => {
      useAppStore.getState().setActiveFile('src/index.js');
      expect(useAppStore.getState().activeFile).toBe('src/index.js');
    });

    it('设置已打开文件时不应重复添加', () => {
      useAppStore.getState().openFile('src/index.js');
      useAppStore.getState().setActiveFile('src/index.js');
      expect(useAppStore.getState().openFiles).toHaveLength(1);
    });

    it('未打开的文件应自动添加到 openFiles', () => {
      useAppStore.getState().setActiveFile('src/new.js');
      expect(useAppStore.getState().openFiles).toContain('src/new.js');
    });

    it('接受 null 应清空活跃文件', () => {
      useAppStore.getState().setActiveFile('src/index.js');
      useAppStore.getState().setActiveFile(null);
      expect(useAppStore.getState().activeFile).toBeNull();
    });
  });

  describe('addMessage', () => {
    it('应添加消息到聊天记录', () => {
      const msg: Message = { id: '1', role: 'user', content: '你好' };
      useAppStore.getState().addMessage(msg);
      expect(useAppStore.getState().chatMessages).toHaveLength(1);
      expect(useAppStore.getState().chatMessages[0]).toEqual(msg);
    });

    it('应追加多条消息', () => {
      useAppStore.getState().addMessage({ id: '1', role: 'user', content: 'hi' });
      useAppStore.getState().addMessage({ id: '2', role: 'assistant', content: 'hello' });
      expect(useAppStore.getState().chatMessages).toHaveLength(2);
    });
  });

  describe('appendToLastMessage', () => {
    it('应追加内容到最后一条 assistant 消息', () => {
      useAppStore.getState().addMessage({ id: '1', role: 'assistant', content: '你好' });
      useAppStore.getState().appendToLastMessage('，请问有什么可以帮助？');
      expect(useAppStore.getState().chatMessages[0].content).toBe('你好，请问有什么可以帮助？');
    });

    it('最后一条不是 assistant 消息时不应追加', () => {
      useAppStore.getState().addMessage({ id: '1', role: 'user', content: '你好' });
      useAppStore.getState().appendToLastMessage('回复');
      expect(useAppStore.getState().chatMessages[0].content).toBe('你好');
    });

    it('无消息时不报错', () => {
      expect(() => useAppStore.getState().appendToLastMessage('test')).not.toThrow();
    });
  });

  describe('updateLastMessageLinks', () => {
    it('应更新最后一条 assistant 消息的链接', () => {
      const msg: Message = { id: '1', role: 'assistant', content: '查看文件' };
      useAppStore.getState().addMessage(msg);

      const links: JumpLink[] = [{ filePath: 'src/index.js', line: 42, fullText: 'src/index.js#L42' }];
      useAppStore.getState().updateLastMessageLinks(links);

      expect(useAppStore.getState().chatMessages[0].links).toHaveLength(1);
      expect(useAppStore.getState().chatMessages[0].links![0].filePath).toBe('src/index.js');
    });

    it('应去重添加链接', () => {
      const msg: Message = { id: '1', role: 'assistant', content: '查看文件' };
      useAppStore.getState().addMessage(msg);

      const link: JumpLink = { filePath: 'src/index.js', line: 42, fullText: 'src/index.js#L42' };
      useAppStore.getState().updateLastMessageLinks([link]);
      useAppStore.getState().updateLastMessageLinks([link]);

      expect(useAppStore.getState().chatMessages[0].links).toHaveLength(1);
    });
  });

  describe('setLoading / setAiResponding', () => {
    it('应设置 loading 状态', () => {
      useAppStore.getState().setLoading(true);
      expect(useAppStore.getState().isLoading).toBe(true);
      useAppStore.getState().setLoading(false);
      expect(useAppStore.getState().isLoading).toBe(false);
    });

    it('应设置 AI 响应状态', () => {
      useAppStore.getState().setAiResponding(true);
      expect(useAppStore.getState().isAiResponding).toBe(true);
      useAppStore.getState().setAiResponding(false);
      expect(useAppStore.getState().isAiResponding).toBe(false);
    });
  });

  describe('setProgress', () => {
    it('应设置进度信息', () => {
      const progress: ProgressInfo = { current: 5, total: 10, message: '处理中' };
      useAppStore.getState().setProgress(progress);
      expect(useAppStore.getState().progress).toEqual(progress);
    });

    it('应接受 null 清除进度', () => {
      useAppStore.getState().setProgress({ current: 5, total: 10 });
      useAppStore.getState().setProgress(null);
      expect(useAppStore.getState().progress).toBeNull();
    });
  });

  describe('setError', () => {
    it('应设置错误信息', () => {
      useAppStore.getState().setError('出错了');
      expect(useAppStore.getState().error).toBe('出错了');
    });

    it('应接受 null 清除错误', () => {
      useAppStore.getState().setError('出错了');
      useAppStore.getState().setError(null);
      expect(useAppStore.getState().error).toBeNull();
    });
  });

  describe('reset', () => {
    it('应重置所有状态到初始值', () => {
      useAppStore.getState().setRepo('test/repo');
      useAppStore.getState().addMessage({ id: '1', role: 'user', content: 'test' });
      useAppStore.getState().setLoading(true);
      useAppStore.getState().setError('error');

      useAppStore.getState().reset();

      const state = useAppStore.getState();
      expect(state.currentRepo).toBeNull();
      expect(state.chatMessages).toEqual([]);
      expect(state.isLoading).toBe(false);
      expect(state.error).toBeNull();
    });
  });
});
