import React from 'react';
import { RotateCcw } from 'lucide-react';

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
      message: error.message || 'An unexpected display error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something went wrong while loading this section.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error && parsed.error.toLowerCase().includes('quota')) {
          friendlyMessage = 'Daily database usage quota exceeded. Please try again tomorrow.';
        } else if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
          friendlyMessage = 'Access was denied for this action. Please sign in and retry.';
        }
      } catch {
        // Keep clean fallback message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F9F4] px-6 py-12">
          <div className="max-w-md w-full bg-white border border-[#D8E4D5] rounded-2xl p-8 text-center">
            <h2 className="font-display text-2xl font-semibold text-[#14532D] mb-3">
              Unable to display this view
            </h2>
            <p className="text-sm text-[#46604E] leading-relaxed mb-6">{friendlyMessage}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
