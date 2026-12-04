import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Rendered in place of the failed subtree (default: nothing) */
  fallback?: ReactNode
  /** Shown in the console so failures stay diagnosable */
  label: string
  onFail?: () => void
}

/**
 * Keeps a decorative subtree (the WebGL scene, the physics chunk) from taking
 * the readable page down with it.
 */
export default class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn(`[${this.props.label}] unavailable:`, error.message, info.componentStack)
    this.props.onFail?.()
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children
  }
}
