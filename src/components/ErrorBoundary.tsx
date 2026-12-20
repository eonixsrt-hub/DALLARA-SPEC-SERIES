import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error) {
    console.error('Application error:', error);
  }

  render() {
    if (this.state.hasError) {
      let readable = 'Something went wrong while loading the paddock.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) readable = parsed.error;
      } catch {
        // Keep friendly fallback message
      }
      return (
        <div className="min-h-screen bg-[#0B0D11] text-[#F5F7FA] flex items-center justify-center px-6">
          <div className="max-w-md w-full border border-white/10 bg-[#13161D] p-8 rounded-lg">
            <p className="text-xs font-mono-num text-[#FF6B00] mb-3">
              Paddock notice
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight mb-3">
              Unable to load this view
            </h1>
            <p className="text-sm text-[#9AA3B2] mb-6 leading-relaxed">
              {readable}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#FF6B00] text-white text-sm font-medium rounded-md hover:bg-[#E05E00] transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
