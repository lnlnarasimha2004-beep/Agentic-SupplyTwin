/**
 * ErrorBoundary – catches render-time errors and shows a recovery UI.
 * Wrap with ErrorBoundaryWrapper (function component) so that
 * `useLocation()` can be used to reset the boundary on route changes.
 */
import React, { Component, type ReactNode, type ErrorInfo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertTriangle, ChevronDown, ChevronUp, Home, RotateCcw } from "lucide-react";

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  showStack: boolean;
}

interface ErrorBoundaryClassProps {
  children: ReactNode;
  key?: React.Key;
}

class ErrorBoundaryClass extends Component<ErrorBoundaryClassProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    showStack: false,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary] Unhandled render error:", error, info);
  }

  override render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <ErrorFallbackUI
        error={this.state.error}
        showStack={this.state.showStack}
        onToggleStack={() => this.setState((s) => ({ showStack: !s.showStack }))}
      />
    );
  }
}

interface ErrorFallbackUIProps {
  error: Error | null;
  showStack: boolean;
  onToggleStack: () => void;
}

function ErrorFallbackUI({ error, showStack, onToggleStack }: ErrorFallbackUIProps) {
  const navigate = useNavigate();
  const isDev = import.meta.env.DEV;

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-lg w-full rounded-2xl glass border border-red-500/30 bg-red-500/[0.04] p-6 sm:p-8 space-y-5">
        {/* Header */}
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Something went wrong</h2>
            <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
              An unexpected error occurred while rendering this page.
            </p>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 font-mono text-xs text-red-300 break-words">
            {error.message || String(error)}
          </div>
        )}

        {/* Collapsible stack trace (dev only) */}
        {isDev && error?.stack && (
          <div>
            <button
              type="button"
              onClick={onToggleStack}
              className="flex items-center gap-1.5 text-[11px] text-gray-400 hover:text-white transition-colors cursor-pointer"
            >
              {showStack ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>{showStack ? "Hide" : "Show"} stack trace</span>
            </button>
            {showStack && (
              <pre className="mt-2 p-3 rounded-xl bg-black/60 border border-white/5 font-mono text-[10px] text-gray-400 overflow-x-auto whitespace-pre-wrap max-h-48 overflow-y-auto">
                {error.stack}
              </pre>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate("/app")}
            className="h-10 min-h-[40px] px-4 rounded-xl bg-brand-blue hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Go to Command Center</span>
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-10 min-h-[40px] px-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-gray-200 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reload</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * ErrorBoundaryWrapper – function component wrapper so we can use
 * `useLocation()` to get a key that changes on every route change,
 * causing the class boundary to unmount and reset its error state.
 */
export function ErrorBoundaryWrapper({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  return (
    // key={location.key} causes the boundary to remount on navigation,
    // clearing any stored error from the previous route.
    <ErrorBoundaryClass key={location.key}>{children}</ErrorBoundaryClass>
  );
}

export default ErrorBoundaryWrapper;

