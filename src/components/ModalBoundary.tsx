import React from 'react';

interface ModalBoundaryProps {
  children: React.ReactNode;
  onClose?: () => void;
}

interface ModalBoundaryState {
  hasError: boolean;
}

export class ModalBoundary extends React.Component<ModalBoundaryProps, ModalBoundaryState> {
  state: ModalBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModalBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
          onClick={() => {
            this.setState({ hasError: false });
            this.props.onClose?.();
          }}
        >
          <div
            className="bg-dark-card/95 backdrop-blur-md border border-dark-border rounded-2xl p-6 shadow-2xl max-w-sm w-full text-center animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-semibold text-dark-text tracking-[-0.01em]">Couldn't load this view.</p>
            <p className="text-xs text-dark-muted mt-1 leading-relaxed">Check your connection and retry.</p>
            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="inline-flex items-center justify-center h-9 px-4 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                Retry
              </button>
              {this.props.onClose && (
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false });
                    this.props.onClose?.();
                  }}
                  className="inline-flex items-center justify-center h-9 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-dark-text text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export const ModalLoadingFallback: React.FC = () => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 backdrop-blur-[2px] pointer-events-none animate-fade-in">
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2.5 h-10 px-4 rounded-xl bg-dark-card/95 border border-dark-border text-xs font-medium leading-none text-dark-text shadow-2xl"
    >
      <span
        aria-hidden="true"
        className="w-3.5 h-3.5 rounded-full border-2 border-white/15 border-t-brand-primary animate-spin flex-shrink-0"
      />
      <span>Loading</span>
    </div>
  </div>
);
