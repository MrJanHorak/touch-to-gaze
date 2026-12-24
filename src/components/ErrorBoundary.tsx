import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Shown while broken. Call `retry` to render the children again. */
  fallback?: (retry: () => void) => ReactNode;
  /** Close / clean up; without a `fallback` the children are then rendered again. */
  onError?: () => void;
}

/** A second failure this soon after recovering means recovering doesn't help: stay hidden. */
const LOOP_MS = 200;

/**
 * Keeps one failing part from taking the whole app down (D-025). React has no hook
 * for this, so it is the one class component. Errors are logged to this device's
 * console only, never sent anywhere (docs/PRIVACY.md).
 */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };
  private lastRecovery = -Infinity;

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error('[app] a screen failed', error, info.componentStack);
    this.props.onError?.();
    if (this.props.fallback) return;
    const now = performance.now();
    if (now - this.lastRecovery < LOOP_MS) return;
    this.lastRecovery = now;
    this.retry();
  }

  private retry = () => this.setState({ failed: false });

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback?.(this.retry) ?? null;
  }
}
