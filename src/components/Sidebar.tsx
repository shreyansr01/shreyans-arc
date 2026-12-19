import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { roadmapData } from '../data/questions';

interface SidebarProps {
    totalSolved: number;
    totalQuestions: number;
    overallProgress: number;
    solvedIds: Set<string>;
    user: User | null;
    onLogin: () => void;
    onLogout: () => void;
    onResetAll: () => void;
    isOpen: boolean;
    onClose: () => void;
    isConfigured: boolean;
    isInitialLoading: boolean;
    isAuthLoading: boolean;
    syncError: string | null;
}

const Sidebar: React.FC<SidebarProps> = ({
    totalSolved,
    totalQuestions,
    overallProgress,
    solvedIds,
    user,
    onLogin,
    onLogout,
    onResetAll,
    isOpen,
    onClose,
    isConfigured,
    isInitialLoading,
    isAuthLoading,
    syncError,
}) => {
    const [avatarFailed, setAvatarFailed] = useState(false);

    useEffect(() => {
        setAvatarFailed(false);
    }, [user?.photoURL]);

    // Breakdown calculations
    const stats = useMemo(() => {
        let easyTotal = 0, easySolved = 0;
        let medTotal = 0, medSolved = 0;
        let hardTotal = 0, hardSolved = 0;
        let completedPatterns = 0;

        roadmapData.forEach(cat => {
            let catSolved = 0;
            cat.questions.forEach(q => {
                const isSolved = solvedIds.has(q.id);
                if (q.difficulty === 'Easy') {
                    easyTotal++;
                    if (isSolved) easySolved++;
                } else if (q.difficulty === 'Medium') {
                    medTotal++;
                    if (isSolved) medSolved++;
                } else if (q.difficulty === 'Hard') {
                    hardTotal++;
                    if (isSolved) hardSolved++;
                }
                if (isSolved) catSolved++;
            });
            if (cat.questions.length > 0 && catSolved === cat.questions.length) {
                completedPatterns++;
            }
        });

        return {
            easyTotal, easySolved,
            medTotal, medSolved,
            hardTotal, hardSolved,
            completedPatterns,
            totalPatterns: roadmapData.length
        };
    }, [solvedIds]);

    const allSolved = totalQuestions > 0 && totalSolved === totalQuestions;

    return (
        <>
            {/* Backdrop overlay for mobile & outside click */}
            <div
                className={`fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] transition-opacity duration-300 ${
                    isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}
                onClick={onClose}
                aria-hidden="true"
            />

            <aside
                aria-hidden={!isOpen}
                aria-label="Progress and account"
                style={{ top: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
                className={`fixed right-3 sm:right-4 w-[320px] max-w-[calc(100vw-1.5rem)] sm:max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100vh-2rem)] bg-dark-card/95 backdrop-blur-md border border-dark-border z-50 flex flex-col shadow-2xl rounded-2xl transform transition-all duration-300 ease-in-out ${
                    isOpen ? 'translate-x-0 visible opacity-100' : 'translate-x-[115%] invisible opacity-0 pointer-events-none'
                }`}
            >
                {/* Header */}
                <div className="p-4 sm:p-5 border-b border-dark-border/80 flex justify-between items-center">
                    <div className="flex items-center gap-2.5">
                        <img src="/logo.svg" alt="" className="w-5 h-5 flex-shrink-0" />
                        <div>
                            <h2 className="text-[15px] font-semibold text-dark-text tracking-[-0.015em] leading-tight">Shreyan's Arc</h2>
                            <p className="text-xs text-dark-muted mt-0.5 leading-none">DSA Roadmap</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="p-2 sm:p-1.5 -mr-1.5 rounded-lg text-dark-muted hover:text-dark-text hover:bg-dark-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary transition-colors flex-shrink-0"
                        title="Close"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                {/* Scrollable Metrics Content (flattened, no nested borders) */}
                <div className="p-4 sm:p-5 space-y-4 overflow-y-auto custom-scrollbar">
                    {/* Overall Progress Block */}
                    <div className="space-y-2.5">
                        <div className="flex justify-between items-center text-xs">
                            <span className="text-dark-muted font-medium">Progress</span>
                            {isInitialLoading ? (
                                <span className="font-mono text-dark-muted">Loading...</span>
                            ) : (
                                <span className="font-mono tabular-nums font-medium text-dark-text">
                                    {totalSolved} / {totalQuestions} <span className="text-dark-muted font-normal">({overallProgress}%)</span>
                                </span>
                            )}
                        </div>

                        <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                            <div
                                className="h-full bg-brand-accent transition-all duration-500 ease-out rounded-full"
                                style={{ width: `${isInitialLoading ? 0 : overallProgress}%` }}
                            />
                        </div>

                        <div className="flex justify-between items-center pt-0.5 text-xs text-dark-muted">
                            <span>Patterns done</span>
                            <span className="font-mono tabular-nums font-medium text-emerald-400">
                                {isInitialLoading ? '--' : `${stats.completedPatterns} / ${stats.totalPatterns}`}
                            </span>
                        </div>
                    </div>

                    <div className="border-t border-dark-border/60" />

                    {/* Difficulty Breakdown */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="py-2.5 px-2 bg-white/[0.03] rounded-xl">
                            <div className="text-[11px] font-medium text-teal-400">Easy</div>
                            <div className="text-sm font-mono tabular-nums font-medium text-dark-text mt-1">
                                {isInitialLoading ? '--' : stats.easySolved}
                                <span className="text-xs text-dark-muted font-normal">/{stats.easyTotal}</span>
                            </div>
                        </div>

                        <div className="py-2.5 px-2 bg-white/[0.03] rounded-xl">
                            <div className="text-[11px] font-medium text-amber-400">Medium</div>
                            <div className="text-sm font-mono tabular-nums font-medium text-dark-text mt-1">
                                {isInitialLoading ? '--' : stats.medSolved}
                                <span className="text-xs text-dark-muted font-normal">/{stats.medTotal}</span>
                            </div>
                        </div>

                        <div className="py-2.5 px-2 bg-white/[0.03] rounded-xl">
                            <div className="text-[11px] font-medium text-rose-400">Hard</div>
                            <div className="text-sm font-mono tabular-nums font-medium text-dark-text mt-1">
                                {isInitialLoading ? '--' : stats.hardSolved}
                                <span className="text-xs text-dark-muted font-normal">/{stats.hardTotal}</span>
                            </div>
                        </div>
                    </div>

                    {allSolved && (
                        <button
                            type="button"
                            onClick={onResetAll}
                            className="w-full py-2.5 px-3 rounded-xl bg-white/[0.03] hover:bg-rose-500/10 text-xs font-medium text-dark-muted hover:text-rose-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60"
                        >
                            Reset all
                        </button>
                    )}
                </div>

                {/* Bottom Auth Section */}
                <div className="p-3.5 sm:p-4 border-t border-dark-border/80 mt-auto space-y-2">
                    {syncError && (
                        <div className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-xs text-rose-400 leading-snug">
                            {syncError}
                        </div>
                    )}

                    {!isConfigured ? (
                        <div className="w-full py-2 px-3 rounded-lg bg-white/[0.03] text-center text-xs text-dark-muted select-none">
                            Guest mode (saved locally)
                        </div>
                    ) : user ? (
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                {user.photoURL && !avatarFailed ? (
                                    <img
                                        src={user.photoURL}
                                        alt=""
                                        referrerPolicy="no-referrer"
                                        onError={() => setAvatarFailed(true)}
                                        className="w-6 h-6 rounded-full flex-shrink-0 object-cover"
                                    />
                                ) : (
                                    <div className="w-6 h-6 rounded-full bg-brand-primary flex items-center justify-center text-xs font-semibold text-white flex-shrink-0">
                                        {(user.displayName || user.email || 'U')[0].toUpperCase()}
                                    </div>
                                )}
                                <span className="text-xs font-medium text-dark-text truncate">
                                    {user.displayName || user.email || 'Signed in'}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={onLogout}
                                disabled={isAuthLoading}
                                className="px-2.5 py-1.5 sm:py-1 rounded-md border border-dark-border text-dark-muted hover:text-dark-text hover:bg-dark-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary disabled:opacity-50 text-xs font-medium transition-colors flex-shrink-0"
                            >
                                {isAuthLoading ? 'Signing out...' : 'Sign out'}
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={onLogin}
                            disabled={isAuthLoading}
                            className="w-full py-2.5 sm:py-2 px-3.5 rounded-lg bg-white hover:bg-zinc-100 disabled:opacity-60 disabled:cursor-not-allowed text-zinc-900 font-medium text-xs transition-all flex items-center justify-center gap-2 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                        >
                            {!isAuthLoading && (
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" fill="#FBBC05"/>
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                                </svg>
                            )}
                            {isAuthLoading ? 'Signing in...' : 'Sign in with Google'}
                        </button>
                    )}
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
