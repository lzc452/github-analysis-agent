import { useState, useRef, useEffect, useCallback } from 'react';
import { Input, Button, Spin, Empty, message } from 'antd';
import { SendOutlined, RobotOutlined, UserOutlined } from '@ant-design/icons';
import { useAppStore } from '@/stores/useAppStore';
import { getItem } from '@/utils/storage';
import { AIService } from '@/services/AIService';
import { MemoryManager } from '@/services/MemoryManager';
import { CacheService } from '@/services/CacheService';
import { useSearchParams } from 'react-router-dom';
import type { Message } from '@/types';
import { AI_DEBOUNCE_MS } from '@/config/constants';
import { extractLinks } from '@/utils/linkParser';
import JumpLink from './JumpLink';

export default function ChatPanel() {
  const [searchParams] = useSearchParams();
  const repoParam = searchParams.get('repo');

  const chatMessages = useAppStore((s) => s.chatMessages);
  const addMessage = useAppStore((s) => s.addMessage);
  const appendToLastMessage = useAppStore((s) => s.appendToLastMessage);
  const updateLastMessageLinks = useAppStore((s) => s.updateLastMessageLinks);
  const setAiResponding = useAppStore((s) => s.setAiResponding);
  const isAiResponding = useAppStore((s) => s.isAiResponding);

  const [inputValue, setInputValue] = useState('');
  const [memoryManager, setMemoryManager] = useState<MemoryManager | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastSentRef = useRef<string>('');
  const lastSentTimeRef = useRef<number>(0);

  // Initialize MemoryManager
  useEffect(() => {
    if (!repoParam) return;
    const cache = new CacheService();
    const mm = new MemoryManager(repoParam, cache);
    setMemoryManager(mm);
  }, [repoParam]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const sendMessage = useCallback(async () => {
    const text = inputValue.trim();
    if (!text || isAiResponding) return;

    // Debounce: same question within 3 seconds
    const now = Date.now();
    if (text === lastSentRef.current && now - lastSentTimeRef.current < AI_DEBOUNCE_MS) {
      message.info('请勿重复发送相同问题');
      return;
    }

    const openaiKey = getItem<string>('openaiKey');
    if (!openaiKey) {
      message.error('请先配置 OpenAI API Key');
      return;
    }

    setInputValue('');
    lastSentRef.current = text;
    lastSentTimeRef.current = now;

    // Add user message
    const userMsg: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    addMessage(userMsg);

    // Save to memory
    if (memoryManager) {
      await memoryManager.addMessage(userMsg);
    }

    // Create assistant placeholder
    const assistantMsg: Message = {
      id: `msg_${Date.now() + 1}`,
      role: 'assistant',
      content: '',
      links: [],
      timestamp: Date.now(),
    };
    addMessage(assistantMsg);
    setAiResponding(true);

    // Create abort controller
    abortRef.current = new AbortController();

    try {
      const apiBaseUrl = getItem<string>('apiBaseUrl') || undefined;
      const model = getItem<string>('model') || undefined;

      const aiService = new AIService({
        apiKey: openaiKey,
        baseUrl: apiBaseUrl,
        model,
      });

      // Build messages for AI
      const aiMessages: Message[] = [
        {
          id: 'system',
          role: 'system',
          content: `当前仓库: ${repoParam}\n请基于代码结构和内容回答问题。回答中引用文件请使用 \`path#L行号\` 格式。`,
          timestamp: Date.now(),
        },
        ...chatMessages.slice(-10).map((m) => ({
          ...m,
          id: m.id,
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
        })),
        userMsg,
      ];

      // Stream AI response
      let fullContent = '';
      for await (const chunk of aiService.ask(aiMessages, abortRef.current.signal)) {
        fullContent += chunk;
        appendToLastMessage(chunk);

        // Extract links from current content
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

      // Save assistant message to memory
      if (memoryManager) {
        const finalMessages = useAppStore.getState().chatMessages;
        const lastMsg = finalMessages[finalMessages.length - 1];
        if (lastMsg && lastMsg.role === 'assistant') {
          await memoryManager.addMessage(lastMsg);
          await memoryManager.truncateHistory();
        }
      }
    }
  }, [inputValue, isAiResponding, repoParam, memoryManager, chatMessages, addMessage, appendToLastMessage, updateLastMessageLinks, setAiResponding]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Messages */}
      <div className="flex-1 overflow-auto p-3 space-y-3">
        {chatMessages.length === 0 && (
          <div className="h-full flex items-center justify-center">
            <Empty
              description="输入问题开始探索代码"
              image={<RobotOutlined style={{ fontSize: 48, color: '#1677ff' }} />}
            />
          </div>
        )}

        {chatMessages
          .filter((m) => m.role !== 'system')
          .map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-2 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <RobotOutlined className="text-blue-500 text-xs" />
                </div>
              )}

              <div
                className={`max-w-[80%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap break-words ${
                  msg.role === 'user'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-50 text-gray-800 border border-gray-100'
                }`}
              >
                {msg.content || (msg.role === 'assistant' && isAiResponding ? (
                  <Spin size="small" />
                ) : (
                  ''
                ))}

                {msg.role === 'assistant' && msg.links && msg.links.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-200 flex flex-wrap gap-1">
                    {msg.links.map((link, i) => (
                      <JumpLink key={i} link={link} />
                    ))}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                  <UserOutlined className="text-white text-xs" />
                </div>
              )}
            </div>
          ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 p-3">
        <div className="flex gap-2">
          <Input.TextArea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isAiResponding ? 'AI 正在响应...' : '输入问题，如：项目入口在哪？'
            }
            disabled={isAiResponding}
            rows={2}
            className="flex-1"
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={sendMessage}
            loading={isAiResponding}
            className="self-end"
          />
        </div>
      </div>
    </div>
  );
}
