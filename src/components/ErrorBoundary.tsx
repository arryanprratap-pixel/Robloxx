import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { RobloxLogoMark } from './RobloxIcons';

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
    let parsedMessage = error.message || 'An unexpected error occurred.';
    try {
      const json = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (json && json.error) {
        parsedMessage = `${json.error}${json.path ? ` (${json.operationType || 'op'} on ${json.path})` : ''}`;
      }
    } catch {
      // Non-JSON error message
    }
    return {
      hasError: true,
      message: parsedMessage,
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen bg-[#111214] text-white flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#191b1d] border border-white/[0.12] rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <RobloxLogoMark className="w-7 h-7 text-white shrink-0" />
              <div className="flex items-center gap-2 text-red-400">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h1 className="text-[17px] font-bold text-white">
                  Something went wrong
                </h1>
              </div>
            </div>
            <p className="text-[13px] text-[#bdbebf] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-10 rounded-lg bg-white hover:bg-[#e4e4e7] text-[#111214] text-[13px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Application</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
