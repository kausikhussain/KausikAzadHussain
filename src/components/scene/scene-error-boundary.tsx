"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Called once when the 3D subtree fails; the owner switches to the static lattice. */
  onError: () => void;
}

interface State {
  failed: boolean;
}

/**
 * Catches anything thrown by the WebGL scene: a failed chunk load, renderer
 * creation, or errors rethrown by React Three Fiber from inside the canvas.
 * The page never breaks because of decoration: it renders nothing and lets the
 * static lattice (always mounted underneath) take over.
 */
export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[scene] WebGL scene failed; showing the static lattice instead.", error, info.componentStack);
    }
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
