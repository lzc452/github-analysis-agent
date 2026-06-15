import { useEffect, useState, useRef, useCallback } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import { Spin, Empty } from 'antd';
import { useAppStore } from '@/stores/useAppStore';
import { getItem } from '@/utils/storage';
import { GitHubService } from '@/services/GitHubService';
import { EditorController } from '@/services/EditorController';
import { useSearchParams } from 'react-router-dom';
import { useMonacoSelection } from '@/hooks/useMonacoSelection';
import FloatActionButton from './FloatActionButton';

// Configure Monaco to load from CDN
loader.config({
  paths: {
    vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.50.0/min/vs',
  },
});

const LANGUAGE_MAP: Record<string, string> = {
  js: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  py: 'python',
  go: 'go',
  rs: 'rust',
  java: 'java',
  cpp: 'cpp',
  c: 'c',
  h: 'c',
  hpp: 'cpp',
  css: 'css',
  html: 'html',
  json: 'json',
  yml: 'yaml',
  yaml: 'yaml',
  md: 'markdown',
  sql: 'sql',
  sh: 'shell',
  bash: 'shell',
  toml: 'toml',
  xml: 'xml',
  vue: 'html',
  svelte: 'html',
};

function getLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() || '';
  return LANGUAGE_MAP[ext] || 'plaintext';
}

export default function CodePreview() {
  const [searchParams] = useSearchParams();
  const repoParam = searchParams.get('repo');
  const branchParam = searchParams.get('branch') || 'main';

  const activeFile = useAppStore((s) => s.activeFile);
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const editorRef = useRef<any>(null);
  const editorControllerRef = useRef<EditorController | null>(null);

  // Monaco selection hook
  const { selectedText, selectedPosition, showFloatButton, resetSelection } =
    useMonacoSelection(editorRef.current);

  // Load file content
  useEffect(() => {
    if (!activeFile || !repoParam) return;

    const token = getItem<string>('githubToken');
    if (!token) return;

    const [owner, repo] = repoParam.split('/');
    if (!owner || !repo) return;

    setLoading(true);
    const gh = new GitHubService(token);

    gh.fetchFile(owner, repo, activeFile, branchParam)
      .then((data) => {
        setContent(data);
      })
      .catch((err) => {
        setContent(`// 加载失败: ${err.message}`);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [activeFile, repoParam, branchParam]);

  // Listen for jump events from JumpLink
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.filePath && detail?.line && editorRef.current) {
        editorRef.current.setPosition({
          lineNumber: detail.line,
          column: 1,
        });
        editorRef.current.revealPositionInCenter({
          lineNumber: detail.line,
          column: 1,
        });
        editorRef.current.focus();
      }
    };
    window.addEventListener('codewhisper:jump', handler);
    return () => window.removeEventListener('codewhisper:jump', handler);
  }, []);

  const handleEditorDidMount = useCallback((editor: any) => {
    editorRef.current = editor;

    // Initialize EditorController
    if (!editorControllerRef.current) {
      const controller = new EditorController();
      controller.setEditor(editor);
      editorControllerRef.current = controller;

      // Store on window for external access
      (window as any).__codewhisper_editorController = controller;
    }
  }, []);

  const handleFloatSend = useCallback((question: string) => {
    // Focus the chat input after sending
    setTimeout(() => {
      resetSelection();
    }, 100);
  }, [resetSelection]);

  if (!activeFile) {
    return (
      <div className="h-full flex items-center justify-center">
        <Empty description="选择文件以查看代码" />
      </div>
    );
  }

  return (
    <div className="h-full w-full relative">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 z-10">
          <Spin />
        </div>
      )}
      <Editor
        key={activeFile}
        height="100%"
        language={getLanguage(activeFile)}
        value={content}
        theme="vs"
        options={{
          readOnly: true,
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          folding: true,
          automaticLayout: true,
          wordWrap: 'off',
          renderWhitespace: 'selection',
          tabSize: 2,
        }}
        onMount={handleEditorDidMount}
      />

      <FloatActionButton
        visible={showFloatButton}
        position={selectedPosition}
        selectedText={selectedText}
        onSend={handleFloatSend}
      />
    </div>
  );
}
