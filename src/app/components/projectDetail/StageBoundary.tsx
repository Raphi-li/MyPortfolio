import { Component, ReactNode } from "react";

/**
 * Catches a failure of the lazily loaded 3D layer (chunk not loaded, error while rendering) so the page keeps its
 * text and still pictures; `onError` lets the page treat the device as "failed".
 */
export class StageBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
