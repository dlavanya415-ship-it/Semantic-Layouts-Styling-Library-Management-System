import {Component, type ErrorInfo, type ReactNode} from 'react';
import {AlertTriangle, RotateCcw} from 'lucide-react';
import {errorLogger} from '../lib/errorLogger';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    errorLogger.log({
      code: 'ERR_BOUNDARY_RENDER',
      context: 'AppErrorBoundary.componentDidCatch',
      message: 'Recovered from an unexpected UI rendering exception.',
      cause: `${error.message}${info.componentStack ? ` (${info.componentStack.trim().split('\n')[0]})` : ''}`,
      severity: 'error',
    });
  }

  private handleReset = (): void => {
    this.setState({hasError: false, errorMessage: ''});
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-2xl rounded-lg border border-red-200 bg-white p-8">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <h2 className="type-section text-stone-900">Display Recovery Notice</h2>
              <p className="prose-measure mt-2 text-sm text-stone-600">
                A view component encountered an unexpected state and was isolated to keep your library catalog intact.
              </p>
              <p className="mt-3 font-mono text-xs text-red-700">{this.state.errorMessage}</p>
              <button
                type="button"
                onClick={this.handleReset}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#172554]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Restore View</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
