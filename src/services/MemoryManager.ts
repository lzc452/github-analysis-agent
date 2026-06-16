import { CACHE_EXPIRY_DAYS, CONTEXT_TOKEN_BUDGET } from '@/config/constants';
import type { CacheService } from './CacheService';
import type { AIService } from './AIService';
import type { Message, SymbolInfo, RepoState, ChatSession } from '@/types';
import { estimateTokens } from '@/utils/tokenCounter';

interface ContextWindowResult {
  messages: Message[];
  summary: string | null;
}

interface SessionPreview {
  sessionId: string;
  createdAt: string;
  messageCount: number;
  preview: string;
}

export class MemoryManager {
  private repoId: string;
  private cache: CacheService;
  private recentMessages: Message[] = [];
  private summary: string = '';
  private currentSessionId: string | null = null;
  private aiService: AIService | null = null;

  constructor(repoId: string, cacheService: CacheService) {
    this.repoId = repoId;
    this.cache = cacheService;
  }

  /** 设置 AIService 实例（用于生成摘要） */
  setAIService(ai: AIService): void {
    this.aiService = ai;
  }

  // ========== 消息持久化 ==========

  /** 保存消息到 IndexedDB 并更新本地缓存 */
  async addMessage(msg: Message): Promise<void> {
    this.recentMessages.push(msg);

    const sessions = await this.cache.getChatSessions(this.repoId);
    let session: ChatSession;

    if (this.currentSessionId) {
      // 优先用 currentSessionId 查找
      session = sessions.find((s) => s.sessionId === this.currentSessionId) ||
        sessions[sessions.length - 1];
      session.messages.push(msg);
      session.updatedAt = new Date().toISOString();
      if (this.summary) {
        session.summary = this.summary;
      }
    } else if (sessions.length > 0) {
      session = sessions[sessions.length - 1];
      session.messages.push(msg);
      session.updatedAt = new Date().toISOString();
      this.currentSessionId = session.sessionId;
    } else {
      const sessionId = `session_${this.repoId}_${Date.now()}`;
      session = {
        sessionId,
        repoId: this.repoId,
        messages: [msg],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      this.currentSessionId = sessionId;
    }

    await this.cache.saveChatSession(session);
  }

  /** 获取最近 N 条消息（向后兼容） */
  getRecentMessages(count: number): Message[] {
    return this.recentMessages.slice(-count);
  }

  // ========== Token 感知上下文窗口 ==========

  /**
   * 构建 token 感知的上下文窗口。
   * 从最新消息向前累加，直到超出 CONTEXT_TOKEN_BUDGET。
   * 返回选中的消息和历史摘要（如有）。
   */
  buildContextWindow(systemPromptTokens: number): ContextWindowResult {
    const availableBudget = CONTEXT_TOKEN_BUDGET - systemPromptTokens;
    const messages = this.recentMessages;

    const selected: Message[] = [];
    let usedTokens = 0;

    for (let i = messages.length - 1; i >= 0; i--) {
      const msgTokens = estimateTokens(messages[i].content) + 4; // 4 tokens per-message overhead
      if (usedTokens + msgTokens > availableBudget) break;
      selected.unshift(messages[i]);
      usedTokens += msgTokens;
    }

    return {
      messages: selected,
      summary: this.summary || null,
    };
  }

  // ========== 渐进式摘要 ==========

  /**
   * 当消息总量超过 CONTEXT_TOKEN_BUDGET * 1.5 时，
   * 将窗口外的旧消息压缩成摘要。
   * 应在 AI 响应完成后调用（非阻塞，异步执行）。
   */
  async maybeSummarizeOldMessages(): Promise<void> {
    if (!this.aiService) return;

    const totalTokens = this.recentMessages.reduce(
      (sum, m) => sum + estimateTokens(m.content),
      0
    );

    // 未超限，不需要摘要
    if (totalTokens <= CONTEXT_TOKEN_BUDGET * 1.5) return;

    // 找到窗口起始位置
    const windowStart = this.findWindowStartIndex();
    if (windowStart <= 0) return;

    const oldMessages = this.recentMessages.slice(0, windowStart);

    try {
      const newSummary = await this.aiService.summarizeMessages(
        this.summary || null,
        oldMessages
      );

      if (newSummary) {
        this.summary = newSummary;
        // 从内存中裁剪掉已摘要的旧消息
        this.recentMessages = this.recentMessages.slice(windowStart);
        // 持久化摘要到 session
        await this.saveSummaryToSession(newSummary);
      }
    } catch (err) {
      console.warn('摘要生成失败，保留原始消息:', err);
    }
  }

  /** 找到 token 窗口起始索引（从后向前累加到 budget 的边界） */
  private findWindowStartIndex(): number {
    let usedTokens = 0;
    for (let i = this.recentMessages.length - 1; i >= 0; i--) {
      const msgTokens = estimateTokens(this.recentMessages[i].content) + 4;
      if (usedTokens + msgTokens > CONTEXT_TOKEN_BUDGET) {
        return i + 1;
      }
      usedTokens += msgTokens;
    }
    return 0; // 所有消息都在窗口内
  }

  /** 将摘要保存到当前会话 */
  private async saveSummaryToSession(summary: string): Promise<void> {
    if (!this.currentSessionId) return;
    const sessions = await this.cache.getChatSessions(this.repoId);
    const session = sessions.find((s) => s.sessionId === this.currentSessionId);
    if (session) {
      session.summary = summary;
      session.updatedAt = new Date().toISOString();
      await this.cache.saveChatSession(session);
    }
  }

  // ========== 会话管理 ==========

  /** 加载最近的会话，返回消息列表 */
  async loadLatestSession(): Promise<Message[]> {
    const sessions = await this.cache.getChatSessions(this.repoId);
    if (sessions.length === 0) return [];

    const latest = sessions[sessions.length - 1];
    this.recentMessages = [...latest.messages];
    this.summary = latest.summary || '';
    this.currentSessionId = latest.sessionId;
    return latest.messages;
  }

  /** 创建新会话，返回 sessionId */
  async createNewSession(): Promise<string> {
    const sessionId = `session_${this.repoId}_${Date.now()}`;
    const session: ChatSession = {
      sessionId,
      repoId: this.repoId,
      messages: [],
      createdAt: new Date().toISOString(),
      summary: '',
    };
    await this.cache.saveChatSession(session);
    this.recentMessages = [];
    this.summary = '';
    this.currentSessionId = sessionId;
    return sessionId;
  }

  /** 列出所有会话预览 */
  async listSessions(): Promise<SessionPreview[]> {
    const sessions = await this.cache.getChatSessions(this.repoId);
    return sessions
      .map((s) => ({
        sessionId: s.sessionId,
        createdAt: s.createdAt,
        messageCount: s.messages.length,
        preview:
          s.messages.find((m) => m.role === 'user')?.content.substring(0, 50) ||
          '新对话',
      }))
      .reverse() // 最新的排最前
      .slice(0, 10); // 最多显示 10 个
  }

  /** 切换到指定会话 */
  async switchSession(sessionId: string): Promise<Message[]> {
    const session = await this.cache.getChatSession(sessionId);
    if (!session) return [];
    this.recentMessages = [...session.messages];
    this.summary = session.summary || '';
    this.currentSessionId = session.sessionId;
    return session.messages;
  }

  /** 获取当前会话 ID */
  getCurrentSessionId(): string | null {
    return this.currentSessionId;
  }

  // ========== 代码上下文（向后兼容） ==========

  /** 基于查询关键词匹配符号表，构建代码上下文片段 */
  async getContextForQuery(
    query: string,
    symbols: SymbolInfo[]
  ): Promise<string> {
    if (!symbols || symbols.length === 0) return '';

    const keywords = this.extractKeywords(query);

    const scored = symbols
      .map((sym) => {
        let score = 0;
        for (const kw of keywords) {
          if (sym.name.toLowerCase().includes(kw.toLowerCase())) {
            score += kw.length;
          }
        }
        return { sym, score };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    if (scored.length === 0) return '';

    return scored
      .map(
        (s) =>
          `${s.sym.kind}: ${s.sym.name} (${s.sym.filePath || '?'}:${s.sym.startLine})`
      )
      .join('\n');
  }

  // ========== 仓库状态 ==========

  async updateRepoState(state: RepoState): Promise<void> {
    await this.cache.setSetting(`repo_state_${this.repoId}`, state);
  }

  async getRepoState(): Promise<RepoState | null> {
    const state = await this.cache.getSetting(`repo_state_${this.repoId}`);
    return state || null;
  }

  // ========== 历史裁剪 ==========

  /** 保留最近 30 天的会话历史，删除旧会话 */
  async truncateHistory(): Promise<void> {
    const sessions = await this.cache.getChatSessions(this.repoId);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - CACHE_EXPIRY_DAYS);

    for (const session of sessions) {
      if (new Date(session.createdAt) < cutoff) {
        const updatedSession = session;
        updatedSession.messages = [];
        updatedSession.updatedAt = new Date().toISOString();
        await this.cache.saveChatSession(updatedSession);
      }
    }
  }

  // ========== 内部工具 ==========

  private extractKeywords(text: string): string[] {
    const keywords: string[] = [];

    const chineseWords = text.match(/[\u4e00-\u9fff]{2,}/g);
    if (chineseWords) keywords.push(...chineseWords);

    const englishWords = text.match(/\b[a-zA-Z_]\w{2,}\b/g);
    if (englishWords) keywords.push(...englishWords);

    return [...new Set(keywords)];
  }
}
