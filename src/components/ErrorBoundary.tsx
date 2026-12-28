import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          friendly = `Database operation blocked (${parsed.operationType || 'request'}): ${parsed.error}`;
        }
      } catch {
        // non-JSON message
      }

      const isChunkError = /dynamically imported module|Loading chunk|ChunkLoadError/i.test(friendly);
      if (isChunkError) {
        friendly = 'A newer version of this page was loaded. Please reload to continue smoothly.';
      }

      return (
        <div className="min-h-screen bg-[#070B14] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full mkg-surface rounded-2xl p-8 space-y-4">
            <p className="text-xs font-mono text-[#00D4FF]">Megha Kumari Gupta Cyber Security</p>
            <h1 className="font-display text-2xl font-bold">Application Protection Notice</h1>
            <p className="text-sm text-slate-300 leading-relaxed">{friendly}</p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded-lg bg-[#1677FF] hover:bg-[#1677FF]/90 text-sm font-medium text-white transition-colors"
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="px-5 py-2.5 rounded-lg border border-white/15 hover:border-[#00D4FF]/60 text-sm font-medium text-white transition-colors"
              >
                Return Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
