import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error(`[ErrorBoundary] ${this.props.name || 'Widget'}:`, error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const { fallback, name } = this.props;
      if (fallback) return fallback;
      return (
        <div role="alert" className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-center">
          <p className="text-xs text-red-400 font-medium mb-1">
            {name || 'Widget'} failed to load
          </p>
          <p className="text-[10px] text-slate-500 mb-2">
            {this.state.error?.message || 'An unexpected error occurred'}
          </p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="text-[10px] text-cyan-400 hover:text-cyan-300 underline"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
