import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { logOpsEvent } from '../lib/logger';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    logOpsEvent('error', 'ui', `Unhandled UI error: ${error?.message || 'unknown'}`);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="h-full flex items-center justify-center p-6 bg-[#0B1120] text-slate-100"
        >
          <div className="max-w-xs w-full rounded-xl bg-[#111A2E] border border-rose-500/40 p-5 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
            </div>
            <h2 className="text-sm font-semibold text-slate-100">Command Center Error</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Recover View
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
