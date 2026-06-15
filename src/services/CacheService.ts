import { openDB, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION } from '@/config/constants';
import type { RepoMeta, TreeNode, FileContent, Description, ChatSession } from '@/types';

interface CodewhisperDB {
  repos: RepoMeta;
  files: FileContent;
  descriptions: Description;
  chat_sessions: ChatSession;
  settings: { key: string; value: any };
  repo_state: { id: string; state: any };
}

export class CacheService {
  private db: IDBPDatabase<CodewhisperDB> | null = null;

  async init(): Promise<void> {
    this.db = await openDB<CodewhisperDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('repos')) {
          db.createObjectStore('repos', { keyPath: 'repoId' });
        }
        if (!db.objectStoreNames.contains('files')) {
          const fileStore = db.createObjectStore('files', { keyPath: 'filePath' });
          fileStore.createIndex('repoId', 'repoId');
        }
        if (!db.objectStoreNames.contains('descriptions')) {
          const descStore = db.createObjectStore('descriptions', { keyPath: 'path' });
          descStore.createIndex('repoId', 'repoId');
        }
        if (!db.objectStoreNames.contains('chat_sessions')) {
          const sessionStore = db.createObjectStore('chat_sessions', { keyPath: 'sessionId' });
          sessionStore.createIndex('repoId', 'repoId');
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('repo_state')) {
          db.createObjectStore('repo_state', { keyPath: 'id' });
        }
      },
    });
  }

  private async getDb(): Promise<IDBPDatabase<CodewhisperDB>> {
    if (!this.db) {
      await this.init();
    }
    return this.db!;
  }

  // ---- repos ----
  async saveRepoMeta(meta: RepoMeta): Promise<void> {
    const db = await this.getDb();
    await db.put('repos', meta);
  }

  async getRepoMeta(repoId: string): Promise<RepoMeta | null> {
    const db = await this.getDb();
    return (await db.get('repos', repoId)) ?? null;
  }

  // ---- files ----
  async saveFile(content: FileContent): Promise<void> {
    const db = await this.getDb();
    await db.put('files', content);
  }

  async getFile(repoId: string, path: string): Promise<FileContent | null> {
    const db = await this.getDb();
    const file = await db.get('files', path);
    if (file && file.repoId === repoId) return file;
    return null;
  }

  // ---- trees ----
  async saveTree(repoId: string, nodes: TreeNode[]): Promise<void> {
    const db = await this.getDb();
    await db.put('settings', { key: `tree_${repoId}`, value: nodes });
  }

  async getTree(repoId: string): Promise<TreeNode[] | null> {
    const db = await this.getDb();
    const entry = await db.get('settings', `tree_${repoId}`);
    return entry?.value ?? null;
  }

  // ---- descriptions ----
  async saveDescription(desc: Description): Promise<void> {
    const db = await this.getDb();
    await db.put('descriptions', desc);
  }

  async getDescription(repoId: string, path: string): Promise<Description | null> {
    const db = await this.getDb();
    const desc = await db.get('descriptions', path);
    if (desc && desc.repoId === repoId) return desc;
    return null;
  }

  // ---- chat_sessions ----
  async saveChatSession(session: ChatSession): Promise<void> {
    const db = await this.getDb();
    await db.put('chat_sessions', session);
  }

  async getChatSession(sessionId: string): Promise<ChatSession | null> {
    const db = await this.getDb();
    return (await db.get('chat_sessions', sessionId)) ?? null;
  }

  async getChatSessions(repoId: string): Promise<ChatSession[]> {
    const db = await this.getDb();
    const index = db.transaction('chat_sessions').store.index('repoId');
    return index.getAll(repoId);
  }

  // ---- settings ----
  async getSetting(key: string): Promise<any> {
    const db = await this.getDb();
    const entry = await db.get('settings', key);
    return entry?.value ?? null;
  }

  async setSetting(key: string, value: any): Promise<void> {
    const db = await this.getDb();
    await db.put('settings', { key, value });
  }

  // ---- clear repo data ----
  async clearRepo(repoId: string): Promise<void> {
    const db = await this.getDb();

    // Clear tree
    await db.delete('settings', `tree_${repoId}`);

    // Clear descriptions
    const descTx = db.transaction('descriptions', 'readwrite');
    const descIndex = descTx.store.index('repoId');
    let descCursor = await descIndex.openCursor(repoId);
    while (descCursor) {
      descCursor.delete();
      descCursor = await descCursor.continue();
    }
    await descTx.done;

    // Clear files
    const fileTx = db.transaction('files', 'readwrite');
    const fileIndex = fileTx.store.index('repoId');
    let fileCursor = await fileIndex.openCursor(repoId);
    while (fileCursor) {
      fileCursor.delete();
      fileCursor = await fileCursor.continue();
    }
    await fileTx.done;

    // Clear chat sessions
    const sessionTx = db.transaction('chat_sessions', 'readwrite');
    const sessionIndex = sessionTx.store.index('repoId');
    let sessionCursor = await sessionIndex.openCursor(repoId);
    while (sessionCursor) {
      sessionCursor.delete();
      sessionCursor = await sessionCursor.continue();
    }
    await sessionTx.done;
  }
}
