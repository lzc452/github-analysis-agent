import { useState, useEffect, useRef } from 'react';
import { message } from 'antd';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getItem, setItem, removeItem } from '@/utils/storage';
import { DEFAULT_AI_BASE_URL, DEFAULT_AI_MODEL } from '@/config/constants';

gsap.registerPlugin(ScrollTrigger);

export default function ConfigPanel() {
  const [open, setOpen] = useState(false);
  const [githubToken, setGithubToken] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_AI_BASE_URL);
  const [model, setModel] = useState(DEFAULT_AI_MODEL);
  const [showGithub, setShowGithub] = useState(false);
  const [showOpenai, setShowOpenai] = useState(false);
  const [testing, setTesting] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedGithub = getItem<string>('githubToken');
    const savedOpenai = getItem<string>('openaiKey');
    const savedBaseUrl = getItem<string>('apiBaseUrl');
    const savedModel = getItem<string>('model');

    if (savedGithub) setGithubToken(savedGithub);
    if (savedOpenai) setOpenaiKey(savedOpenai);
    if (savedBaseUrl) setApiBaseUrl(savedBaseUrl);
    if (savedModel) setModel(savedModel);
  }, []);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set('.config-panel-wrapper', { y: 20, opacity: 0 });
      gsap.to('.config-panel-wrapper', {
        y: 0,
        opacity: 1,
        duration: 0.6,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 90%',
          once: true,
        },
      });
    });
  }, { scope: sectionRef });

  const handleSave = () => {
    setItem('githubToken', githubToken);
    setItem('openaiKey', openaiKey);
    setItem('apiBaseUrl', apiBaseUrl);
    setItem('model', model);
    message.success('配置已保存');
  };

  const handleClear = () => {
    removeItem('githubToken');
    removeItem('openaiKey');
    removeItem('apiBaseUrl');
    removeItem('model');
    setGithubToken('');
    setOpenaiKey('');
    setApiBaseUrl(DEFAULT_AI_BASE_URL);
    setModel(DEFAULT_AI_MODEL);
    message.success('配置已清除');
  };

  const handleTestConnection = async () => {
    if (!openaiKey) {
      message.warning('请先输入 OpenAI API Key');
      return;
    }
    setTesting(true);
    try {
      const response = await fetch(`${apiBaseUrl}/models`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok) {
        message.success('连接成功，API Key 有效');
      } else if (response.status === 401) {
        message.error('API Key 无效');
      } else {
        message.error(`连接失败 (${response.status})`);
      }
    } catch {
      message.error('连接失败，请检查 API Base URL 配置');
    } finally {
      setTesting(false);
    }
  };

  const isConfigured = !!(githubToken && openaiKey);

  return (
    <section ref={sectionRef} className="py-20 px-6 lg:px-12" id="config-panel">
      <div className="max-w-2xl mx-auto config-panel-wrapper">
        <div className="bg-zinc-900/50 border border-zinc-800/60 rounded-xl overflow-hidden">
          {/* Header / Toggle */}
          <button
            onClick={() => setOpen(!open)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-zinc-800/30 transition-colors duration-200 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-violet-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
              </svg>
              <span className="text-sm font-medium text-zinc-200">API 配置</span>
              {isConfigured && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                  已配置
                </span>
              )}
            </div>
            <svg
              className={`w-4 h-4 text-zinc-500 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {/* Content */}
          <div
            ref={contentRef}
            className="overflow-hidden transition-all duration-300"
            style={{ maxHeight: open ? '600px' : '0px' }}
          >
            <div className="px-6 pb-6 space-y-4">
              <div className="h-px bg-zinc-800 mb-4" />

              {/* GitHub Token */}
              <div>
                <label className="text-xs text-zinc-500 mb-1.5 block font-medium">
                  GitHub Token
                </label>
                <div className="flex items-center bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2.5 focus-within:border-violet-500/40 transition-colors">
                  <input
                    type={showGithub ? 'text' : 'password'}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    autoComplete="off"
                    data-lpignore="true"
                    data-form-type="other"
                    className="flex-1 bg-transparent text-zinc-200 placeholder-zinc-600 outline-none text-sm font-mono"
                  />
                  <button
                    onClick={() => setShowGithub(!showGithub)}
                    className="text-zinc-500 hover:text-zinc-300 transition-colors ml-2"
                  >
                    {showGithub ? (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                    )}
                  </button>
                </div>
              </div>

              {/* OpenAI Key */}
              <div>
                <label className="text-xs text-zinc-500 mb-1.5 block font-medium">
                  OpenAI Key
                </label>
                <div className="flex items-center bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2.5 focus-within:border-violet-500/40 transition-colors">
                  <input
                    type={showOpenai ? 'text' : 'password'}
                    placeholder="sk-xxxxxxxxxxxxxxxxxxxx"
                    value={openaiKey}
                    onChange={(e) => setOpenaiKey(e.target.value)}
                    autoComplete="off"
                    data-lpignore="true"
                    data-form-type="other"
                    className="flex-1 bg-transparent text-zinc-200 placeholder-zinc-600 outline-none text-sm font-mono"
                  />
                  <button
                    onClick={() => setShowOpenai(!showOpenai)}
                    className="text-zinc-500 hover:text-zinc-300 transition-colors ml-2"
                  >
                    {showOpenai ? (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                    )}
                  </button>
                </div>
              </div>

              {/* API Base URL */}
              <div>
                <label className="text-xs text-zinc-500 mb-1.5 block font-medium">
                  API Base URL
                </label>
                <input
                  type="text"
                  placeholder={DEFAULT_AI_BASE_URL}
                  value={apiBaseUrl}
                  onChange={(e) => setApiBaseUrl(e.target.value)}
                  autoComplete="off"
                  data-lpignore="true"
                  data-form-type="other"
                  className="w-full bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2.5 text-zinc-200 placeholder-zinc-600 outline-none text-sm font-mono focus:border-violet-500/40 transition-colors"
                />
              </div>

              {/* Model */}
              <div>
                <label className="text-xs text-zinc-500 mb-1.5 block font-medium">
                  Model
                </label>
                <input
                  type="text"
                  placeholder={DEFAULT_AI_MODEL}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  autoComplete="off"
                  data-lpignore="true"
                  data-form-type="other"
                  className="w-full bg-zinc-800/60 border border-zinc-700/50 rounded-lg px-3 py-2.5 text-zinc-200 placeholder-zinc-600 outline-none text-sm font-mono focus:border-violet-500/40 transition-colors"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={handleSave}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-gradient-accent hover:bg-gradient-accent-hover transition-all duration-200 active:scale-[0.98]"
                >
                  保存
                </button>
                <button
                  onClick={handleClear}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-400 border border-zinc-700 hover:border-zinc-600 hover:text-zinc-300 transition-all duration-200"
                >
                  清除
                </button>
                <button
                  onClick={handleTestConnection}
                  disabled={testing}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-violet-300 border border-violet-500/30 hover:border-violet-500/50 hover:bg-violet-500/10 transition-all duration-200 disabled:opacity-50"
                >
                  {testing ? '测试中...' : '测试连接'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
