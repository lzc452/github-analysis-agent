import React from 'react';

interface ErrorBoundaryProps { children: React.ReactNode; }
interface ErrorBoundaryState { hasError: boolean; error: Error | null; }

export default class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }
  handleReload = () => { window.location.reload(); };

  render() {
    if (this.state.hasError) {
      return (
        <div className="landing-dark flex items-center justify-center h-screen w-screen bg-zinc-950">
          <div className="max-w-sm w-full bg-zinc-900/60 border border-zinc-800 rounded-xl p-8 text-center">
            <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-red-500/10 flex items-center justify-center">
              <svg className="w-6 h-6 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-zinc-100 mb-2">出错了，请刷新页面</h2>
            <p className="text-sm text-zinc-500 mb-6 leading-relaxed">
              {this.state.error?.message || '发生了未知错误'}
            </p>
            <button
              onClick={this.handleReload}
              className="px-6 py-2.5 rounded-lg text-sm font-medium text-white
                bg-gradient-to-r from-violet-600 to-blue-500
                hover:from-violet-500 hover:to-blue-400
                hover:shadow-[0_0_20px_rgba(124,58,237,0.3)]
                transition-all duration-300 active:scale-[0.98]"
            >
              重新加载
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
