"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught exception in component tree:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-red-500/20 bg-slate-950/60 p-8 text-center backdrop-blur-md">
          <div className="rounded-full bg-red-500/10 p-3 text-red-500">
            <AlertCircle className="h-10 w-10" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-slate-100">Something went wrong</h2>
          <p className="mt-2 max-w-md text-sm text-slate-400">
            {this.state.error?.message || "An unexpected rendering error occurred inside the traffic interface components."}
          </p>
          <Button
            variant="outline"
            className="mt-6 border-slate-800 text-slate-300 hover:bg-slate-900"
            onClick={this.handleReset}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Reload Interface
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
