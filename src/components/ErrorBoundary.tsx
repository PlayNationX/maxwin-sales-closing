import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  onClose?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xl animate-in fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-[#1c1c1e] rounded-[28px] shadow-2xl border border-black/10 dark:border-white/10 p-6 sm:p-8 space-y-5 text-center">
            <div className="w-16 h-16 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle size={32} />
            </div>

            <div>
              <h3 className="text-xl font-black text-apple-gray-900 dark:text-apple-gray-100">
                {this.props.fallbackTitle || 'Closing Wizard Encountered an Issue'}
              </h3>
              <p className="text-xs sm:text-sm text-apple-gray-500 dark:text-apple-gray-400 mt-1">
                {this.props.fallbackMessage ||
                  'A temporary display issue occurred. Your entered financial data is safely stored in local memory and cloud.'}
              </p>
              {this.state.error && (
                <div className="mt-3 p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] text-[11px] font-mono text-apple-gray-600 dark:text-apple-gray-400 text-left overflow-x-auto max-h-24">
                  {this.state.error.message}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleRetry}
                className="h-11 px-5 rounded-xl bg-apple-blue hover:bg-apple-blue-hover text-white text-xs font-bold flex items-center gap-1.5 shadow-cupertino-sm transition-all"
              >
                <RefreshCw size={14} />
                <span>Try Again</span>
              </button>

              {this.props.onClose && (
                <button
                  type="button"
                  onClick={this.props.onClose}
                  className="h-11 px-5 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] text-apple-gray-800 dark:text-apple-gray-200 text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  <X size={14} />
                  <span>Return to Daily Closing</span>
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
