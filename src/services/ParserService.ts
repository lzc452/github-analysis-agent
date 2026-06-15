import type { SymbolInfo } from '@/types';

/**
 * ParserService - 代码解析服务
 *
 * 优先使用 Tree-sitter WASM 进行 AST 解析，
 * 如果 WASM 加载失败或不支持的语言，使用正则表达式作为 fallback。
 */
export class ParserService {
  private initialized = false;
  private supportedLanguages = new Set([
    '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
    '.py', '.go', '.rs',
  ]);

  async initialize(): Promise<void> {
    try {
      // Try to load web-tree-sitter
      // In a browser environment, we'd need the WASM file at public/tree-sitter/
      // For now, we initialize with fallback mode
      this.initialized = true;
    } catch (err) {
      console.warn('Tree-sitter WASM 加载失败，将使用正则回退模式:', err);
      this.initialized = true;
    }
  }

  isLanguageSupported(filePath: string): boolean {
    const ext = this.getExtension(filePath);
    return this.supportedLanguages.has(ext);
  }

  getSupportedLanguages(): string[] {
    return Array.from(this.supportedLanguages);
  }

  /**
   * 解析文件中的符号（函数、类、方法等）。
   * 使用正则 fallback 实现。
   */
  async parseFile(filePath: string, content: string): Promise<SymbolInfo[]> {
    const symbols: SymbolInfo[] = [];
    const ext = this.getExtension(filePath);

    if (['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'].includes(ext)) {
      symbols.push(...this.parseJavaScript(content));
    } else if (ext === '.py') {
      symbols.push(...this.parsePython(content));
    } else if (ext === '.go') {
      symbols.push(...this.parseGo(content));
    } else if (ext === '.rs') {
      symbols.push(...this.parseRust(content));
    }

    // Attach filePath to all symbols
    for (const sym of symbols) {
      sym.filePath = filePath;
    }

    return symbols;
  }

  private getExtension(filePath: string): string {
    const dotIndex = filePath.lastIndexOf('.');
    if (dotIndex === -1) return '';
    return filePath.substring(dotIndex).toLowerCase();
  }

  // ---- Regex-based parsers ----

  private parseJavaScript(content: string): SymbolInfo[] {
    const symbols: SymbolInfo[] = [];
    const lines = content.split('\n');

    // Match function declarations
    const funcRegex = /^(?:export\s+)?(?:async\s+)?function\s+(?:\*\s+)?(\w+)/gm;
    let match: RegExpExecArray | null;
    while ((match = funcRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'function',
        startLine,
        endLine: startLine,
      });
    }

    // Match arrow functions assigned to const/let/var
    const arrowRegex = /^(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?\(/gm;
    while ((match = arrowRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'function',
        startLine,
        endLine: startLine,
      });
    }

    // Match class declarations
    const classRegex = /^(?:export\s+)?(?:abstract\s+)?class\s+(\w+)/gm;
    while ((match = classRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'class',
        startLine,
        endLine: startLine,
      });
    }

    // Match method definitions inside classes
    const methodRegex = /^\s*(?:async\s+)?(\w+)\s*\([^)]*\)\s*\{/gm;
    while ((match = methodRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      // Skip non-method keywords
      if (['if', 'for', 'while', 'switch', 'catch', 'function'].includes(match[1])) continue;
      symbols.push({
        name: match[1],
        kind: 'method',
        startLine,
        endLine: startLine,
      });
    }

    return symbols;
  }

  private parsePython(content: string): SymbolInfo[] {
    const symbols: SymbolInfo[] = [];
    const lines = content.split('\n');

    // Match function definitions
    const funcRegex = /^def\s+(\w+)\s*\(/gm;
    let match: RegExpExecArray | null;
    while ((match = funcRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'function',
        startLine,
        endLine: startLine,
      });
    }

    // Match class definitions
    const classRegex = /^class\s+(\w+)/gm;
    while ((match = classRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'class',
        startLine,
        endLine: startLine,
      });
    }

    return symbols;
  }

  private parseGo(content: string): SymbolInfo[] {
    const symbols: SymbolInfo[] = [];
    const lines = content.split('\n');

    // Match function declarations
    const funcRegex = /^func\s+(?:\([^)]*\)\s+)?(\w+)/gm;
    let match: RegExpExecArray | null;
    while ((match = funcRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'function',
        startLine,
        endLine: startLine,
      });
    }

    // Match struct definitions
    const structRegex = /^type\s+(\w+)\s+struct/gm;
    while ((match = structRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'class',
        startLine,
        endLine: startLine,
      });
    }

    return symbols;
  }

  private parseRust(content: string): SymbolInfo[] {
    const symbols: SymbolInfo[] = [];
    const lines = content.split('\n');

    // Match function declarations
    const funcRegex = /^fn\s+(\w+)/gm;
    let match: RegExpExecArray | null;
    while ((match = funcRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'function',
        startLine,
        endLine: startLine,
      });
    }

    // Match struct definitions
    const structRegex = /^struct\s+(\w+)/gm;
    while ((match = structRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'class',
        startLine,
        endLine: startLine,
      });
    }

    // Match impl blocks
    const implRegex = /^impl\s+(\w+)/gm;
    while ((match = implRegex.exec(content)) !== null) {
      const startLine = this.getLineNumber(lines, match.index);
      symbols.push({
        name: match[1],
        kind: 'class',
        startLine,
        endLine: startLine,
      });
    }

    return symbols;
  }

  private getLineNumber(lines: string[], charIndex: number): number {
    let lineNum = 1;
    let charCount = 0;
    for (let i = 0; i < lines.length; i++) {
      charCount += lines[i].length + 1; // +1 for newline
      if (charCount > charIndex) return lineNum;
      lineNum++;
    }
    return lines.length;
  }
}
