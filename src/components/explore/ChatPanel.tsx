import { useState, useRef, useEffect, useCallback } from 'react';
import { message } from 'antd';
import { useAppStore } from '@/stores/useAppStore';
import { getItem } from '@/utils/storage';
import { AIService } from '@/services/AIService';
import { MemoryManager } from '@/services/MemoryManager';
import { CacheService } from '@/services/CacheService';
import { useSearchParams } from 'react-router-dom';
import type { Message } from '@/types';
import { AI_DEBOUNCE_MS } from '@/config/constants';
import { estimateTokens } from '@/utils/tokenCounter';
import { extractLinks } from '@/utils/linkParser';
import JumpLink from './JumpLink';

interface SessionPreview {
  sessionId: string;
  createdAt: string;
  messageCount: number;
  preview: string;
}

export default function ChatPanel() {
  const [searchParams] = useSearchParams();
  const repoParam = searchParams.get('repo');

  const chatMessages = useAppStore((s) => s.chatMessages);
  const setChatMessages = useAppStore((s) => s.setChatMessages);
  const addMessage = useAppStore((s) => s.addMessage);
  const appendToLastMessage = useAppStore((s) => s.appendToLastMessage);
  const updateLastMessageLinks = useAppStore((s) => s.updateLastMessageLinks);
  const setAiResponding = useAppStore((s) => s.setAiResponding);
  const isAiResponding = useAppStore((s) => s.isAiResponding);
  const activeFile = useAppStore((s) => s.activeFile);
  const treeData = useAppStore((s) => s.treeData);

  const [inputValue, setInputValue] = useState('');
  const [memoryManager, setMemoryManager] = useState<MemoryManager | null>(null);
  const [sessions, setSessions] = useState<SessionPreview[]>([]);
  const [showSessionMenu, setShowSessionMenu] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController>(null);
  const lastSentRef = useRef<string>('');
  const lastSentTimeRef = useRef<number>(0);

  // 初始化 MemoryManager 并恢复历史会话
  useEffect(() => {
    if (!repoParam) return;
    const cache = new CacheService();
    const mm = new MemoryManager(repoParam, cache);
    setMemoryManager(mm);

    // 恢复历史消息
    setIsRestoring(true);
    mm.loadLatestSession().then((messages) => {
      if (messages.length > 0) {
        setChatMessages(messages);
      }
      // 加载会话列表
      mm.listSessions().then(setSessions);
      setIsRestoring(false);
    });
  }, [repoParam, setChatMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  /** 构建增强的 system prompt（Phase 4） */
  const buildSystemPrompt = useCallback(
    (contextSummary: string | null): string => {
      const parts: string[] = [`当前仓库: ${repoParam}`];

      // 注入当前打开的文件
      if (activeFile) {
        parts.push(`用户正在查看: ${activeFile}`);
      }

      // 注入根目录结构（最多 15 项）
      if (treeData.length > 0) {
        const rootItems = treeData
          .slice(0, 15)
          .map((n) => (n.type === 'tree' ? `[dir]${n.name}` : n.name))
          .join(', ');
        parts.push(`根目录: ${rootItems}`);
      }

      // 注入历史摘要
      if (contextSummary) {
        parts.push(`\n之前的对话摘要：\n${contextSummary}`);
      }

      parts.push(
        '请基于代码结构和内容回答问题。回答中引用文件请使用 `path#L行号` 格式。'
      );

      return parts.join('\n');
    },
    [repoParam, activeFile, treeData]
  );

  const sendMessage = useCallback(async () => {
    const text = inputValue.trim();
    if (!text || isAiResponding) return;
    const now = Date.now();
    if (
      text === lastSentRef.current &&
      now - lastSentTimeRef.current < AI_DEBOUNCE_MS
    ) {
      message.info('请勿重复发送相同问题');
      return;
    }
    const openaiKey = getItem<string>('openaiKey');
    if (!openaiKey) {
      message.error('请先配置 API Key');
      return;
    }
    setInputValue('');
    lastSentRef.current = text;
    lastSentTimeRef.current = now;

    // 添加用户消息到 UI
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

    // 创建 AI 占位消息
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

      // 设置 AIService 用于摘要生成
      if (memoryManager) {
        memoryManager.setAIService(aiService);
      }

      // Phase 1: Token 感知上下文窗口
      const systemContent = buildSystemPrompt(null); // 先用空摘要估算
      const systemTokens = estimateTokens(systemContent);
      const contextWindow = memoryManager
        ? memoryManager.buildContextWindow(systemTokens)
        : { messages: chatMessages.slice(-10), summary: null };

      // 如果摘要存在，重新构建带摘要的 system prompt
      const finalSystemContent = contextWindow.summary
        ? buildSystemPrompt(contextWindow.summary)
        : systemContent;

      const aiMessages: Message[] = [
        {
          id: 'system',
          role: 'system',
          content: finalSystemContent,
          timestamp: Date.now(),
        },
        ...contextWindow.messages.map((m) => ({
          ...m,
          id: m.id,
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
        })),
        userMsg,
      ];

      let fullContent = '';
      for await (const chunk of aiService.ask(
        aiMessages,
        abortRef.current.signal
      )) {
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
        const finalMessages = useAppStore.getState().chatMessages;
        const lastMsg = finalMessages[finalMessages.length - 1];
        if (lastMsg && lastMsg.role === 'assistant') {
          await memoryManager.addMessage(lastMsg);
          // Phase 2: 异步触发摘要生成（不阻塞 UI）
          memoryManager.maybeSummarizeOldMessages().catch(() => {});
          await memoryManager.truncateHistory();
        }
      }
    }
  }, [
    inputValue,
    isAiResponding,
    repoParam,
    memoryManager,
    chatMessages,
    addMessage,
    appendToLastMessage,
    updateLastMessageLinks,
    setAiResponding,
    buildSystemPrompt,
  ]);

  /** 新建对话 */
  const handleNewSession = useCallback(async () => {
    if (!memoryManager || isAiResponding) return;
    await memoryManager.createNewSession();
    setChatMessages([]);
    setShowSessionMenu(false);
    // 刷新会话列表
    const updatedSessions = await memoryManager.listSessions();
    setSessions(updatedSessions);
  }, [memoryManager, isAiResponding, setChatMessages]);

  /** 切换会话 */
  const handleSwitchSession = useCallback(
    async (sessionId: string) => {
      if (!memoryManager || isAiResponding) return;
      const messages = await memoryManager.switchSession(sessionId);
      setChatMessages(messages);
      setShowSessionMenu(false);
    },
    [memoryManager, isAiResponding, setChatMessages]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="h-full flex flex-col bg-zinc-900">
      {/* 会话管理头部 */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
        <span className="text-xs text-zinc-500">
          {isRestoring
            ? '加载历史...'
            : `${chatMessages.filter((m) => m.role !== 'system').length} 条消息`}
        </span>
        <div className="relative">
          <div className="flex gap-1">
            <button
              onClick={() => setShowSessionMenu(!showSessionMenu)}
              disabled={isAiResponding}
              className="p-1 rounded text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors disabled:opacity-40"
              title="历史会话"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </button>
            <button
              onClick={handleNewSession}
              disabled={isAiResponding}
              className="p-1 rounded text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors disabled:opacity-40"
              title="新建对话"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>

          {/* 会话列表下拉 */}
          {showSessionMenu && sessions.length > 0 && (
            <div className="absolute right-0 top-8 z-50 w-64 max-h-60 overflow-auto bg-zinc-800 border border-zinc-700 rounded-lg shadow-xl">
              {sessions.map((s) => (
                <button
                  key={s.sessionId}
                  onClick={() => handleSwitchSession(s.sessionId)}
                  className="w-full text-left px-3 py-2 hover:bg-zinc-700 transition-colors border-b border-zinc-700/50 last:border-0"
                >
                  <div className="text-xs text-zinc-300 truncate">
                    {s.preview}
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-0.5">
                    {s.messageCount} 条消息 ·{' '}
                    {new Date(s.createdAt).toLocaleDateString('zh-CN')}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 消息区域 */}
      <div className="flex-1 overflow-auto p-3 space-y-3">
        {chatMessages.length === 0 && !isRestoring && (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <svg className="w-12 h-12 mx-auto text-zinc-700 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
              </svg>
              <p className="text-zinc-500 text-sm">输入问题开始探索代码</p>
            </div>
          </div>
        )}

        {chatMessages
          .filter((m) => m.role !== 'system')
          .map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-violet-500/15 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3.5 h-3.5 text-violet-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 8V4H8" /><rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                    <path d="M16 4v4" /><rect x="4" y="8" width="16" height="12" rx="2" ry="2" />
                    <path d="M2 20h20" /><path d="M9 12h0" /><path d="M15 12h0" />
                  </svg>
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap break-words ${
                  msg.role === 'user'
                    ? 'bg-gradient-to-r from-violet-600 to-blue-500 text-white'
                    : 'bg-zinc-800 text-zinc-200 border border-zinc-700/50'
                }`}
              >
                {msg.content ||
                  (msg.role === 'assistant' && isAiResponding ? (
                    <span className="flex items-center gap-2 text-zinc-500 text-xs">
                      <svg className="animate-spin w-3.5 h-3.5 text-violet-400" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      思考中...
                    </span>
                  ) : '')}
                {msg.role === 'assistant' &&
                  msg.links &&
                  msg.links.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-zinc-700/50 flex flex-wrap gap-1">
                      {msg.links.map((link, i) => (
                        <JumpLink key={i} link={link} />
                      ))}
                    </div>
                  )}
              </div>
              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-gradient-accent flex items-center justify-center flex-shrink-0">
                  <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
              )}
            </div>
          ))}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="border-t border-zinc-800 p-3">
        <div className="flex gap-2">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isAiResponding ? 'AI 正在响应...' : '输入问题，如：项目入口在哪？'}
            disabled={isAiResponding}
            rows={2}
            autoComplete="off"
            data-lpignore="true"
            className="flex-1 bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2
              text-zinc-200 placeholder-zinc-600 outline-none text-sm
              resize-none font-sans
              focus:border-violet-500/40 transition-colors
              disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            onClick={sendMessage}
            disabled={isAiResponding}
            className="self-end px-3 py-2 rounded-lg
              bg-gradient-to-r from-violet-600 to-blue-500
              text-white transition-all duration-200
              hover:from-violet-500 hover:to-blue-400
              hover:shadow-[0_0_16px_rgba(124,58,237,0.25)]
              active:scale-[0.97]
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isAiResponding ? (
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
