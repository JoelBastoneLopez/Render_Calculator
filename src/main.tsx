import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { getViewMode } from './platform/env';
import { STORAGE_KEY } from './platform/storage';

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled via friendly fallback UI
  }

  private handleResetAndReload = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="pine-chassis rounded-[26px] p-6 max-w-sm w-full text-center space-y-3">
            <h1 className="text-base font-bold text-white">PineRender encountered an issue</h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Saved browser state may be outdated or corrupted. Resetting local state restores the app cleanly.
            </p>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="tactile-orange rounded-2xl px-4 py-2 text-xs font-bold w-full"
            >
              Reset saved data & reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

if (getViewMode() === 'web' && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => {
      // Ignore registration issues in non-HTTPS local preview
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
