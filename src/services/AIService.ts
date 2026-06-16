import { AI_TIMEOUT_MS, DEFAULT_AI_BASE_URL, DEFAULT_AI_MODEL } from '@/config/constants';
import type { AIConfig, Message, PromptContext } from '@/types';
import { estimateTokens } from '@/utils/tokenCounter';
import { MAX_TOKEN_LIMIT } from '@/config/constants';

export class AIService {
  private config: AIConfig;

  constructor(config: AIConfig) {
    this.config = {
      baseUrl: DEFAULT_AI_BASE_URL,
      model: DEFAULT_AI_MODEL,
      ...config,
    };
  }

  /** 验证 API Key 是否有效 */
  async validateKey(): Promise<boolean> {
    try {
      const url = `${this.config.baseUrl}/models`;
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      });

      if (response.status === 401) {
        throw new Error('API Key 无效，请在配置中更新');
      }
      return response.ok;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'TimeoutError') {
        throw new Error('连接 AI 服务超时，请检查 API Base URL 配置');
      }
      if (err instanceof Error && err.message.includes('API Key 无效')) {
        throw err;
      }
      console.error('AI Key validation failed:', err);
      return false;
    }
  }

  /** 流式 SSE 请求，逐 chunk 产出 AI 回复内容 */
  async *ask(
    messages: Message[],
    signal?: AbortSignal
  ): AsyncGenerator<string, void, unknown> {
    const url = `${this.config.baseUrl}/chat/completions`;
    const controller = new AbortController();

    // Combine signals
    const combinedSignal = signal
      ? this.combineSignals(signal, controller.signal)
      : controller.signal;

    // Timeout
    const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          stream: true,
        }),
        signal: combinedSignal,
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('API Key 无效，请在配置中更新');
        }
        throw new Error(`AI 请求失败 (${response.status})`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('无法读取 AI 响应流');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.substring(6);
          if (data === '[DONE]') return;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';
            if (content) {
              yield content;
            }
          } catch {
            // Skip malformed JSON chunks
          }
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('AI 响应超时，请稍后再试');
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /** 生成路径描述（非流式） */
  async describePath(repoPath: string, childrenNames: string[]): Promise<string> {
    const systemMsg = '你是一个代码库分析助手。请用一句话简要描述以下目录的内容。';
    const userMsg = `目录路径: ${repoPath || '/'}\n子项: ${childrenNames.slice(0, 20).join(', ')}`;

    try {
      const url = `${this.config.baseUrl}/chat/completions`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            { role: 'system', content: systemMsg },
            { role: 'user', content: userMsg },
          ],
          stream: false,
        }),
        signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      });

      if (!response.ok) return '';

      const data = await response.json();
      return data.choices?.[0]?.message?.content || '';
    } catch {
      return '';
    }
  }

  /** 生成对话摘要（非流式） */
  async summarizeMessages(
    existingSummary: string | null,
    messages: Message[]
  ): Promise<string> {
    // 每条消息截取前 500 字，避免摘要请求本身过大
    const conversationText = messages
      .map(
        (m) =>
          `${m.role === 'user' ? '用户' : 'AI'}: ${m.content.substring(0, 500)}`
      )
      .join('\n');

    const prompt = existingSummary
      ? `已有摘要：${existingSummary}\n\n新增对话：\n${conversationText}\n\n请合并更新摘要，保留关键结论和用户偏好，300字以内。`
      : `请为以下对话生成一段摘要，保留关键结论、用户关注点和已解决的问题，300字以内：\n${conversationText}`;

    try {
      const url = `${this.config.baseUrl}/chat/completions`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            {
              role: 'system',
              content: '你是一个对话摘要助手，负责压缩代码分析对话的历史记录。',
            },
            { role: 'user', content: prompt },
          ],
          stream: false,
          max_tokens: 500,
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!response.ok) return existingSummary || '';
      const data = await response.json();
      return data.choices?.[0]?.message?.content || existingSummary || '';
    } catch {
      return existingSummary || '';
    }
  }

  /** 构建 Prompt 上下文 */
  buildPrompt(context: PromptContext): Message[] {
    const systemMsg: Message = {
      id: 'system',
      role: 'system',
      content: [
        `当前仓库: ${context.repoName}`,
        context.repoDescription ? `仓库描述: ${context.repoDescription}` : '',
        `根目录文件列表（最多 20 项）: ${context.rootFiles.slice(0, 20).join(', ')}`,
        '你需要基于代码结构和内容回答问题。回答中引用文件请使用 `path#L行号` 格式。',
      ]
        .filter(Boolean)
        .join('\n'),
      timestamp: Date.now(),
    };

    let userContent = '';
    if (context.selectedCode && context.selectedFilePath) {
      userContent += `用户选中的代码：\n\`\`\`\n${context.selectedFilePath}\n${context.selectedCode}\n\`\`\`\n\n`;
    }
    if (context.relatedSymbols) {
      userContent += `相关代码结构：\n${context.relatedSymbols}\n\n`;
    }
    userContent += context.question;

    // Token 估算与截断
    const totalTokens = estimateTokens(systemMsg.content + userContent);
    if (totalTokens > MAX_TOKEN_LIMIT) {
      // Truncate user content if too long
      const excess = totalTokens - MAX_TOKEN_LIMIT;
      const charsToRemove = excess * 4;
      if (userContent.length > charsToRemove + 50) {
        userContent =
          userContent.substring(0, userContent.length - charsToRemove) +
          '\n\n[内容已截断...]';
      }
    }

    const userMsg: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: userContent,
      timestamp: Date.now(),
    };

    return [systemMsg, userMsg];
  }

  private combineSignals(...signals: AbortSignal[]): AbortSignal {
    const controller = new AbortController();
    for (const signal of signals) {
      if (signal.aborted) {
        controller.abort(signal.reason);
        return controller.signal;
      }
      signal.addEventListener('abort', () => controller.abort(signal.reason), {
        once: true,
      });
    }
    return controller.signal;
  }
}
