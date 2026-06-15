import type { editor } from 'monaco-editor';

type SelectionCallback = (text: string) => void;

type Disposer = { dispose: () => void };

export class EditorController {
  private editor: editor.IStandaloneCodeEditor | null = null;
  private decorationCollection: string[] = [];
  private selectionCallbacks: SelectionCallback[] = [];
  private disposer: Disposer | null = null;

  /** 注入 Monaco Editor 实例 */
  setEditor(editorInstance: editor.IStandaloneCodeEditor): void {
    this.editor = editorInstance;

    // Clean up previous listener
    if (this.disposer) {
      this.disposer.dispose();
      this.disposer = null;
    }

    // Listen for selection changes
    const disposable = editorInstance.onDidChangeCursorSelection((e) => {
      const selection = e.selection;
      if (!selection || selection.isEmpty()) return;

      // Ignore if it's just cursor movement (no selection)
      if (selection.startLineNumber === selection.endLineNumber &&
          selection.startColumn === selection.endColumn) {
        return;
      }

      const text = editorInstance.getModel()?.getValueInRange(selection) || '';
      if (text.trim()) {
        for (const cb of this.selectionCallbacks) {
          cb(text);
        }
      }
    });
    this.disposer = { dispose: () => disposable.dispose() };
  }

  /** 跳转到指定文件的指定行 */
  async jumpToFile(filePath: string, line: number): Promise<void> {
    if (!this.editor) return;

    const model = this.editor.getModel();
    if (!model) return;

    // Set position
    this.editor.setPosition({ lineNumber: line, column: 1 });

    // Highlight the line
    this.highlightLine(line);

    // Reveal position
    this.revealPosition(line);

    // Focus editor
    this.editor.focus();
  }

  /** 高亮指定行 */
  highlightLine(line: number): void {
    if (!this.editor) return;

    // Clear previous decorations
    this.clearHighlights();

    const decorations = this.editor.createDecorationsCollection([
      {
        range: {
          startLineNumber: line,
          startColumn: 1,
          endLineNumber: line,
          endColumn: 1,
        },
        options: {
          isWholeLine: true,
          className: 'editor-highlight-line',
          linesDecorationsClassName: 'editor-highlight-gutter',
        },
      },
    ]);

    this.decorationCollection = decorations as unknown as string[];
  }

  /** 获取当前选中文本 */
  getSelection(): string | null {
    if (!this.editor) return null;

    const selection = this.editor.getSelection();
    if (!selection || selection.isEmpty()) return null;

    return this.editor.getModel()?.getValueInRange(selection) || null;
  }

  /** 监听选中事件 */
  onSelectionChanged(callback: SelectionCallback): void {
    this.selectionCallbacks.push(callback);
  }

  /** 滚动到指定行 */
  revealPosition(line: number): void {
    if (!this.editor) return;
    this.editor.revealPositionInCenter({ lineNumber: line, column: 1 });
  }

  /** 清理高亮 */
  private clearHighlights(): void {
    if (!this.editor) return;
    // Monaco decorations API - use deltaDecorations for simplicity
    // Note: This is a simplified approach
    try {
      this.editor.deltaDecorations(this.decorationCollection, []);
    } catch {
      // Ignore errors
    }
    this.decorationCollection = [];
  }

  /** 销毁 */
  destroy(): void {
    if (this.disposer) {
      this.disposer.dispose();
      this.disposer = null;
    }
    this.editor = null;
    this.selectionCallbacks = [];
  }
}
