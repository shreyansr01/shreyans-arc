import React from 'react';

interface InfoModalProps {
    isOpen: boolean;
    onClose: () => void;
    totalQuestions: number;
}

const InfoModal: React.FC<InfoModalProps> = ({ isOpen, onClose, totalQuestions }) => {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in"
            style={{
                paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
                paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
                paddingLeft: '0.75rem',
                paddingRight: '0.75rem',
            }}
            onClick={onClose}
        >
            <div
                className="bg-dark-card/95 backdrop-blur-md border border-dark-border rounded-2xl p-5 sm:p-6 shadow-2xl w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto custom-scrollbar animate-slide-up relative"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                    <div className="min-w-0 pr-3">
                        <h2 className="text-lg font-semibold text-dark-text tracking-[-0.02em] leading-snug">Shreyan's Arc</h2>
                        <p className="text-sm text-dark-muted mt-1 leading-snug">
                            8 core patterns. {totalQuestions} problems. No repeats.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="p-2 sm:p-1.5 -mr-1.5 -mt-1 rounded-lg text-dark-muted hover:text-dark-text hover:bg-dark-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary transition-colors flex-shrink-0"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                <div className="space-y-4">
                    {/* Shortcuts */}
                    <div className="bg-white/[0.03] rounded-xl divide-y divide-dark-border/50 overflow-hidden text-xs">
                        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <span className="text-dark-muted">Zoom</span>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                                <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[11px] font-mono text-dark-text">+</kbd>
                                <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[11px] font-mono text-dark-text">-</kbd>
                                <span className="text-dark-subtle text-[11px]">or</span>
                                <span className="text-dark-muted text-[11px]">scroll / pinch</span>
                            </div>
                        </div>

                        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <span className="text-dark-muted">Center</span>
                            <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[11px] font-mono text-dark-text">0</kbd>
                        </div>

                        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <span className="text-dark-muted">Pan</span>
                            <span className="text-[11px] text-dark-muted">Drag</span>
                        </div>

                        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <span className="text-dark-muted">Close</span>
                            <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[11px] font-mono text-dark-text">Esc</kbd>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="pt-3 border-t border-dark-border/60 flex items-center justify-between text-xs text-dark-muted">
                        <a
                            href="https://shreyansr.vercel.app/"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-dark-muted hover:text-dark-text transition-colors group rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                        >
                            <span>Shreyan Sardar</span>
                            <svg
                                className="w-[13px] h-[13px] transition-transform duration-200 ease-out group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <line x1="7" y1="17" x2="17" y2="7" />
                                <polyline points="7 7 17 7 17 17" />
                            </svg>
                        </a>

                        <a
                            href="https://github.com/shreyansr01/shreyans-arc"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-dark-muted hover:text-dark-text transition-colors group rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                        >
                            <svg
                                className="w-[13px] h-[13px] transition-transform duration-200 ease-out group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                                <path d="M9 18c-4.51 2-5-2-7-2" />
                            </svg>
                            <span>GitHub</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InfoModal;
