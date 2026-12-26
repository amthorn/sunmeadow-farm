import React from 'react';
import {
  debugLog,
  flushDebugLogsNow,
  getDebugSessionId,
  streamDiagnosticSnapshot,
} from '../debug/debugLogger';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    debugLog('error', 'react', `React render error: ${error?.message || 'Unknown error'}`, {
      name: error?.name,
      message: error?.message,
      stack: error?.stack?.split('\n').slice(0, 10),
      componentStack: info?.componentStack?.split('\n').slice(0, 12),
    });
    void streamDiagnosticSnapshot('react_error_boundary', {
      errorMessage: error?.message || 'Unknown error',
    }).finally(() => {
      void flushDebugLogsNow(false);
    });
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        style={{
          maxWidth: 520,
          margin: '48px auto',
          padding: 24,
          background: '#fffdf5',
          border: '3px solid #2b2118',
          borderRadius: 12,
          fontFamily: 'system-ui, sans-serif',
          color: '#2b2118',
        }}
      >
        <h1 style={{ marginTop: 0, fontSize: '1.3rem' }}>Something went wrong in Sunmeadow Farm</h1>
        <p style={{ marginBottom: 12 }}>
          An unexpected error occurred and diagnostics have been automatically streamed to Cloud
          Logging.
        </p>
        <p style={{ fontSize: '0.85rem', fontFamily: 'monospace', wordBreak: 'break-word' }}>
          {this.state.errorMessage}
        </p>
        <p style={{ fontSize: '0.8rem', opacity: 0.8 }}>
          Session ID: <code>{getDebugSessionId()}</code>
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => window.location.reload()}
        >
          Reload Sunmeadow Farm
        </button>
      </div>
    );
  }
}
