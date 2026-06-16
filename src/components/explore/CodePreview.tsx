import { useEffect, useState, useRef, useCallback } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import { Spin } from 'antd';
import { useAppStore } from '@/stores/useAppStore';
import { getItem } from '@/utils/storage';
import { GitHubService } from '@/services/GitHubService';
import { EditorController } from '@/services/EditorController';
import { useSearchParams } from 'react-router-dom';
import { useMonacoSelection } from '@/hooks/useMonacoSelection';
import FloatActionButton from './FloatActionButton';

loader.config({
  paths: {
    vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.50.0/min/vs',
  },
});

const LANGUAGE_MAP: Record<string, string> = {
  js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
  py: 'python', go: 'go', rs: 'rust', java: 'java', cpp: 'cpp', c: 'c',
  h: 'c', hpp: 'cpp', css: 'css', html: 'html', json: 'json',
  yml: 'yaml', yaml: 'yaml', md: 'markdown', sql: 'sql',
  sh: 'shell', bash: 'shell', toml: 'toml', xml: 'xml',
  vue: 'html', svelte: 'html',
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
  const pendingJumpLine = useRef<number | null>(null);

  const { selectedText, selectedPosition, showFloatButton, resetSelection } =
    useMonacoSelection(editorRef.current);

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
        // Execute pending jump after content is loaded
        if (pendingJumpLine.current !== null && editorRef.current) {
          const line = pendingJumpLine.current;
          pendingJumpLine.current = null;
          requestAnimationFrame(() => {
            if (editorRef.current) {
              editorRef.current.setPosition({ lineNumber: line, column: 1 });
              editorRef.current.revealPositionInCenter({ lineNumber: line, column: 1 });
              editorRef.current.focus();
            }
          });
        }
      })
      .catch((err) => { setContent(`// 加载失败: ${err.message}`); })
      .finally(() => { setLoading(false); });
  }, [activeFile, repoParam, branchParam]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.line) {
        if (loading) {
          // Content still loading — queue the jump
          pendingJumpLine.current = detail.line;
        } else if (editorRef.current) {
          // Content ready — jump immediately
          editorRef.current.setPosition({ lineNumber: detail.line, column: 1 });
          editorRef.current.revealPositionInCenter({ lineNumber: detail.line, column: 1 });
          editorRef.current.focus();
        }
      }
    };
    window.addEventListener('codewhisper:jump', handler);
    return () => window.removeEventListener('codewhisper:jump', handler);
  }, [loading]);

  const handleEditorDidMount = useCallback((editor: any) => {
    editorRef.current = editor;
    if (!editorControllerRef.current) {
      const controller = new EditorController();
      editorControllerRef.current = controller;
      (window as any).__codewhisper_editorController = controller;
    }
    editorControllerRef.current.setEditor(editor);
  }, []);

  const handleFloatSend = useCallback((question: string) => {
    setTimeout(() => { resetSelection(); }, 100);
  }, [resetSelection]);

  if (!activeFile) {
    return (
      <div className="h-full flex items-center justify-center bg-zinc-950">
        <div className="text-center">
          <svg className="w-12 h-12 mx-auto text-zinc-700 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
          <p className="text-zinc-500 text-sm">选择文件以查看代码</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full relative">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/70 z-10">
          <Spin />
        </div>
      )}
      <Editor
        key={activeFile}
        height="100%"
        language={getLanguage(activeFile)}
        value={content}
        theme="vs-dark"
        options={{
          readOnly: true, minimap: { enabled: false }, fontSize: 13,
          lineNumbers: 'on', scrollBeyondLastLine: false, folding: true,
          automaticLayout: true, wordWrap: 'off', renderWhitespace: 'selection', tabSize: 2,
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
