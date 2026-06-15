import { describe, it, expect, beforeEach, vi } from 'vitest';
import { MemoryManager } from '@/services/MemoryManager';
import type { CacheService } from '@/services/CacheService';
import type { Message, SymbolInfo } from '@/types';

describe('MemoryManager', () => {
  let manager: MemoryManager;
  let mockCache: CacheService;

  beforeEach(() => {
    mockCache = {
      getChatSessions: vi.fn().mockResolvedValue([]),
      saveChatSession: vi.fn().mockResolvedValue(undefined),
      setSetting: vi.fn().mockResolvedValue(undefined),
      getSetting: vi.fn().mockResolvedValue(null),
    } as unknown as CacheService;

    manager = new MemoryManager('facebook/react', mockCache);
  });

  describe('constructor', () => {
    it('应使用 repoId 和 cacheService 创建实例', () => {
      expect(manager).toBeInstanceOf(MemoryManager);
    });
  });

  describe('addMessage', () => {
    it('应添加消息到本地缓存并保存到 IndexedDB', async () => {
      const msg: Message = {
        id: 'msg1',
        role: 'user',
        content: '你好',
        timestamp: Date.now(),
      };

      await manager.addMessage(msg);

      const recent = manager.getRecentMessages(10);
      expect(recent).toHaveLength(1);
      expect(recent[0]).toEqual(msg);
      expect(mockCache.saveChatSession).toHaveBeenCalledTimes(1);
    });

    it('多条消息应依次保存', async () => {
      const msg1: Message = { id: '1', role: 'user', content: 'hi', timestamp: 100 };
      const msg2: Message = { id: '2', role: 'assistant', content: 'hello', timestamp: 200 };

      await manager.addMessage(msg1);
      await manager.addMessage(msg2);

      expect(manager.getRecentMessages(10)).toHaveLength(2);
    });
  });

  describe('getRecentMessages', () => {
    it('应返回最近的 N 条消息', async () => {
      for (let i = 0; i < 10; i++) {
        await manager.addMessage({
          id: `msg${i}`,
          role: 'user',
          content: `msg${i}`,
          timestamp: i,
        });
      }

      const recent5 = manager.getRecentMessages(5);
      expect(recent5).toHaveLength(5);
      expect(recent5[0].id).toBe('msg5');
      expect(recent5[4].id).toBe('msg9');
    });

    it('当消息数少于请求数时应返回全部', async () => {
      await manager.addMessage({
        id: '1', role: 'user', content: 'hi', timestamp: 1,
      });

      expect(manager.getRecentMessages(10)).toHaveLength(1);
    });
  });

  describe('getContextForQuery', () => {
    it('应基于查询关键词匹配符号', async () => {
      const symbols: SymbolInfo[] = [
        { name: 'handleClick', kind: 'function', startLine: 10, endLine: 20, filePath: 'app.tsx' },
        { name: 'handleSubmit', kind: 'function', startLine: 30, endLine: 40, filePath: 'app.tsx' },
        { name: 'Button', kind: 'class', startLine: 50, endLine: 100, filePath: 'button.tsx' },
      ];

      const context = await manager.getContextForQuery('handle', symbols);

      expect(context).toContain('function: handleClick');
      expect(context).toContain('function: handleSubmit');
      expect(context).not.toContain('Button');
    });

    it('无匹配时应返回空字符串', async () => {
      const symbols: SymbolInfo[] = [
        { name: 'handleClick', kind: 'function', startLine: 10, endLine: 20, filePath: 'app.tsx' },
      ];

      const context = await manager.getContextForQuery('nonexistent', symbols);
      expect(context).toBe('');
    });

    it('空符号表应返回空字符串', async () => {
      const context = await manager.getContextForQuery('test', []);
      expect(context).toBe('');
    });

    it('应支持中文关键词匹配', async () => {
      const symbols: SymbolInfo[] = [
        { name: '用户登录', kind: 'function', startLine: 10, endLine: 20, filePath: 'auth.ts' },
        { name: 'getUser', kind: 'function', startLine: 30, endLine: 40, filePath: 'user.ts' },
      ];

      const context = await manager.getContextForQuery('用户', symbols);
      expect(context).toContain('用户登录');
    });
  });

  describe('updateRepoState / getRepoState', () => {
    it('应保存并读取仓库状态', async () => {
      const state = {
        repoId: 'facebook/react',
        activeFile: 'src/index.js',
        cursorLine: 42,
        openFiles: ['src/index.js'],
      };

      await manager.updateRepoState(state);

      mockCache.getSetting = vi.fn().mockResolvedValue(state);
      const retrieved = await manager.getRepoState();
      expect(retrieved).toEqual(state);
    });
  });

  describe('truncateHistory', () => {
    it('应裁剪过期会话', async () => {
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 60); // 60 days ago

      mockCache.getChatSessions = vi.fn().mockResolvedValue([
        {
          sessionId: 'old_session',
          repoId: 'facebook/react',
          messages: [{ id: '1', role: 'user', content: 'old' }],
          createdAt: oldDate.toISOString(),
          updatedAt: oldDate.toISOString(),
        },
      ]);

      await manager.truncateHistory();

      expect(mockCache.saveChatSession).toHaveBeenCalled();
    });
  });
});
