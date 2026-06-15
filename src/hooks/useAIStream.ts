import { useState, useRef, useCallback } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { AIService } from '@/services/AIService';
import { MemoryManager } from '@/services/MemoryManager';
import { CacheService } from '@/services/CacheService';
import { getItem } from '@/utils/storage';
import { extractLinks } from '@/utils/linkParser';
import { AI_DEBOUNCE_MS } from '@/config/constants';
import type { Message } from '@/types';

interface UseAIStreamResult {
  sendMessage: (text: string, repoParam: string) => Promise<void>;
  cancelMessage: () => void;
  isResponding: boolean;
}

/**
 * 封装 AIService.ask() 的 hook
 * 管理 AbortController、流式追加、30 秒超时
 */
export function useAIStream(): UseAIStreamResult {
  const addMessage = useAppStore((s) => s.addMessage);
  const appendToLastMessage = useAppStore((s) => s.appendToLastMessage);
  const updateLastMessageLinks = useAppStore((s) => s.updateLastMessageLinks);
  const setAiResponding = useAppStore((s) => s.setAiResponding);
  const isAiResponding = useAppStore((s) => s.isAiResponding);
  const chatMessages = useAppStore((s) => s.chatMessages);

  const abortRef = useRef<AbortController | null>(null);
  const lastSentRef = useRef<string>('');
  const lastSentTimeRef = useRef<number>(0);
  const [memoryManager, setMemoryManager] = useState<MemoryManager | null>(null);

  const sendMessage = useCallback(async (text: string, repoParam: string) => {
    if (!text.trim() || isAiResponding) return;

    // Debounce check
    const now = Date.now();
    if (text === lastSentRef.current && now - lastSentTimeRef.current < AI_DEBOUNCE_MS) {
      return;
    }

    const openaiKey = getItem<string>('openaiKey');
    if (!openaiKey) return;

    lastSentRef.current = text;
    lastSentTimeRef.current = now;

    // Initialize MemoryManager
    if (!memoryManager) {
      const cache = new CacheService();
      const mm = new MemoryManager(repoParam, cache);
      setMemoryManager(mm);
    }

    // Add user message
    const userMsg: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    addMessage(userMsg);

    if (memoryManager) {
      await memoryManager.addMessage(userMsg);
    }

    // Assistant placeholder
    const assistantMsg: Message = {
      id: `msg_${Date.now() + 1}`,
      role: 'assistant',
      content: '',
      links: [],
      timestamp: Date.now(),
    };
    addMessage(assistantMsg);
    setAiResponding(true);

    abortRef.current = new AbortController();

    try {
      const apiBaseUrl = getItem<string>('apiBaseUrl') || undefined;
      const model = getItem<string>('model') || undefined;

      const aiService = new AIService({
        apiKey: openaiKey,
        baseUrl: apiBaseUrl,
        model,
      });

      const aiMessages: Message[] = [
        {
          id: 'system',
          role: 'system',
          content: `当前仓库: ${repoParam}\n请基于代码结构和内容回答问题。回答中引用文件请使用 \`path#L行号\` 格式。`,
          timestamp: Date.now(),
        },
        ...chatMessages.slice(-8).map((m) => ({
          ...m,
          id: m.id,
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
        })),
        userMsg,
      ];

      let fullContent = '';
      for await (const chunk of aiService.ask(aiMessages, abortRef.current.signal)) {
        fullContent += chunk;
        appendToLastMessage(chunk);

        const links = extractLinks(fullContent);
        if (links.length > 0) {
          updateLastMessageLinks(links);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        appendToLastMessage('\n\n[已取消]');
      } else {
        const errorMsg = err instanceof Error ? err.message : 'AI 响应出错';
        appendToLastMessage(`\n\n[${errorMsg}]`);
      }
    } finally {
      setAiResponding(false);
      abortRef.current = null;

      if (memoryManager) {
        const state = useAppStore.getState();
        const lastMsg = state.chatMessages[state.chatMessages.length - 1];
        if (lastMsg && lastMsg.role === 'assistant') {
          await memoryManager.addMessage(lastMsg);
          await memoryManager.truncateHistory();
        }
      }
    }
  }, [isAiResponding, chatMessages, addMessage, appendToLastMessage, updateLastMessageLinks, setAiResponding, memoryManager]);

  const cancelMessage = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  return { sendMessage, cancelMessage, isResponding };
}
