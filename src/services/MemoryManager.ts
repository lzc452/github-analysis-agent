import { CACHE_EXPIRY_DAYS } from '@/config/constants';
import type { CacheService } from './CacheService';
import type { Message, SymbolInfo, RepoState, ChatSession } from '@/types';
import { estimateTokens } from '@/utils/tokenCounter';
import { MAX_TOKEN_LIMIT } from '@/config/constants';

export class MemoryManager {
  private repoId: string;
  private cache: CacheService;
  private recentMessages: Message[] = [];

  constructor(repoId: string, cacheService: CacheService) {
    this.repoId = repoId;
    this.cache = cacheService;
  }

  /** 保存消息到 IndexedDB 并更新本地缓存 */
  async addMessage(msg: Message): Promise<void> {
    this.recentMessages.push(msg);

    // Load existing session or create new one
    const sessions = await this.cache.getChatSessions(this.repoId);
    let session: ChatSession;

    if (sessions.length > 0) {
      session = sessions[sessions.length - 1];
      session.messages.push(msg);
      session.updatedAt = new Date().toISOString();
    } else {
      session = {
        sessionId: `session_${this.repoId}_${Date.now()}`,
        repoId: this.repoId,
        messages: [msg],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    await this.cache.saveChatSession(session);
  }

  /** 获取最近 N 条消息 */
  getRecentMessages(count: number): Message[] {
    return this.recentMessages.slice(-count);
  }

  /** 基于查询关键词匹配符号表，构建代码上下文片段 */
  async getContextForQuery(
    query: string,
    symbols: SymbolInfo[]
  ): Promise<string> {
    if (!symbols || symbols.length === 0) return '';

    // Extract keywords from query (Chinese chars and English words)
    const keywords = this.extractKeywords(query);

    // Score symbols by keyword match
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
      .slice(0, 10); // Top 10 matches

    if (scored.length === 0) return '';

    return scored
      .map(
        (s) =>
          `${s.sym.kind}: ${s.sym.name} (${s.sym.filePath || '?'}:${s.sym.startLine})`
      )
      .join('\n');
  }

  /** 保存/恢复仓库状态 */
  async updateRepoState(state: RepoState): Promise<void> {
    await this.cache.setSetting(`repo_state_${this.repoId}`, state);
  }

  async getRepoState(): Promise<RepoState | null> {
    const state = await this.cache.getSetting(`repo_state_${this.repoId}`);
    return state || null;
  }

  /** 保留最近 30 天的会话历史，删除旧会话 */
  async truncateHistory(): Promise<void> {
    const sessions = await this.cache.getChatSessions(this.repoId);
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - CACHE_EXPIRY_DAYS);

    for (const session of sessions) {
      if (new Date(session.createdAt) < cutoff) {
        // Remove old sessions - we clear from the store
        // For simplicity, we just mark by clearing old data
        const updatedSession = session;
        updatedSession.messages = [];
        updatedSession.updatedAt = new Date().toISOString();
        await this.cache.saveChatSession(updatedSession);
      }
    }
  }

  /** 提取搜索关键词 */
  private extractKeywords(text: string): string[] {
    const keywords: string[] = [];

    // Extract Chinese words (2+ characters)
    const chineseWords = text.match(/[\u4e00-\u9fff]{2,}/g);
    if (chineseWords) keywords.push(...chineseWords);

    // Extract English words (3+ characters)
    const englishWords = text.match(/\b[a-zA-Z_]\w{2,}\b/g);
    if (englishWords) keywords.push(...englishWords);

    return [...new Set(keywords)];
  }
}
