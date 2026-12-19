import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Category, getNextRecommendedQuestion, roadmapData, TOTAL_QUESTIONS } from './data/questions';
import { INITIAL_LAYOUT, Position } from './data/layout';
import { useCanvasViewport } from './hooks/useCanvasViewport';
import { ToastNotice, useRoadmapProgress } from './hooks/useRoadmapProgress';
import Sidebar from './components/Sidebar';
import RoadmapNode from './components/RoadmapNode';
import ConnectionLines from './components/ConnectionLines';
import { ModalBoundary, ModalLoadingFallback } from './components/ModalBoundary';

const QuestionModal = lazy(async () => {
  const module = await import('./components/QuestionModal');
  return { default: module.QuestionModal };
});
const InfoModal = lazy(() => import('./components/InfoModal'));

const NODE_POSITIONS: Record<string, Position> = roadmapData.reduce<Record<string, Position>>(
  (acc, category) => {
    if (!acc[category.id]) acc[category.id] = { x: 0, y: 0 };
    return acc;
  },
  { ...INITIAL_LAYOUT }
);

interface ActiveToast extends ToastNotice {
  id: number;
}

const App: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [highlightedQuestionId, setHighlightedQuestionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const toastIdRef = useRef(0);

  const notify = useCallback((notice: ToastNotice) => {
    toastIdRef.current += 1;
    setToast({ ...notice, id: toastIdRef.current });
  }, []);

  const closeAllOverlays = useCallback(() => {
    setIsSidebarOpen(false);
    setIsInfoOpen(false);
    setSelectedCategory(null);
    setHighlightedQuestionId(null);
  }, []);

  const {
    user,
    solvedIds,
    lastActiveCatId,
    isConfigured,
    isInitialLoading,
    isAuthLoading,
    syncError,
    toggleQuestion,
    uncheckCategoryQuestions,
    resetAllProgress,
    handleLogin,
    handleLogout,
  } = useRoadmapProgress(notify);

  const {
    containerRef,
    canvasRef,
    resetView,
    handleZoom,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleDoubleTap,
  } = useCanvasViewport({ onEscape: closeAllOverlays });

  useEffect(() => {
    if (!toast) return;
    const duration = toast.action ? 5000 : 3500;
    const timer = setTimeout(() => setToast(null), duration);
    return () => clearTimeout(timer);
  }, [toast]);

  const totalSolved = solvedIds.size;
  const overallProgress = TOTAL_QUESTIONS > 0 ? Math.round((totalSolved / TOTAL_QUESTIONS) * 100) : 0;

  const nextQuestion = useMemo(
    () => (isInitialLoading ? null : getNextRecommendedQuestion(solvedIds, lastActiveCatId)),
    [solvedIds, lastActiveCatId, isInitialLoading]
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-dark-bg text-dark-text font-sans selection:bg-brand-primary/30">
      {/* Quiet Top-Left Brand Anchor (hidden on small phones to preserve header space) */}
      <button
        type="button"
        onClick={resetView}
        title="Center view"
        className="sidebar-ignore hidden sm:flex fixed top-4 left-4 z-40 items-center gap-2 px-2.5 py-1.5 rounded-xl text-dark-text/80 hover:text-dark-text hover:bg-dark-card/75 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
      >
        <img src="/logo.svg" alt="" className="w-4 h-4 flex-shrink-0" />
        <span className="text-[13px] font-medium tracking-[-0.01em]">Shreyan's Arc</span>
      </button>

      {/* Floating Top Controls */}
      <header
        className="sidebar-ignore fixed right-3 sm:right-4 left-3 sm:left-auto z-40 pointer-events-none flex items-center justify-end gap-2"
        style={{ top: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
      >
        {!isInitialLoading && (
          nextQuestion ? (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory(nextQuestion.category);
                setHighlightedQuestionId(nextQuestion.question.id);
              }}
              className="pointer-events-auto inline-flex items-center gap-2 h-9 px-3 bg-dark-card/90 backdrop-blur-md border border-dark-border hover:border-blue-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded-xl shadow-lg text-xs leading-none transition-colors group min-w-0 max-w-full"
              title={`Next up in ${nextQuestion.category.title}: ${nextQuestion.question.title} (${nextQuestion.question.difficulty})`}
            >
              <span className="hidden sm:inline text-dark-muted flex-shrink-0">Next up:</span>
              <span className="sm:hidden text-dark-muted flex-shrink-0">Next:</span>
              <span className="font-medium text-dark-text group-hover:text-white transition-colors truncate max-w-[165px] sm:max-w-[220px] lg:max-w-[320px] xl:max-w-[420px]">
                {nextQuestion.question.title}
              </span>
              <svg className="w-3.5 h-3.5 -mr-0.5 text-dark-muted group-hover:text-dark-text group-hover:translate-x-0.5 transition-all flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="pointer-events-auto inline-flex items-center gap-2 h-9 px-3 bg-dark-card/90 backdrop-blur-md border border-emerald-500/35 hover:border-emerald-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl shadow-lg text-xs leading-none font-medium text-emerald-400 transition-colors flex-shrink-0"
              title="All solved, view stats"
            >
              <span>All {TOTAL_QUESTIONS} solved</span>
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => setIsSidebarOpen((prev) => !prev)}
          className="pointer-events-auto inline-flex items-center gap-2 h-9 px-3 bg-dark-card/90 backdrop-blur-md border border-dark-border hover:border-emerald-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded-xl shadow-lg text-xs leading-none transition-colors group flex-shrink-0"
          title="Progress and stats"
          aria-label="Open progress and account panel"
        >
          {syncError && (
            <span className="w-2 h-2 rounded-full bg-rose-400 flex-shrink-0" aria-hidden="true" />
          )}
          <span className="font-mono tabular-nums font-medium text-dark-text group-hover:text-white transition-colors leading-none">
            {isInitialLoading ? '--' : totalSolved}
            <span className="hidden sm:inline"> / </span>
            <span className="sm:hidden">/</span>
            {TOTAL_QUESTIONS}
          </span>
          <span className="hidden sm:inline font-mono tabular-nums text-dark-muted group-hover:text-dark-text/80 transition-colors leading-none">
            ({isInitialLoading ? '--' : `${overallProgress}%`})
          </span>
        </button>
      </header>

      {/* Floating Canvas Dock (Bottom Center) */}
      <div
        className="sidebar-ignore fixed left-1/2 -translate-x-1/2 z-40 pointer-events-auto flex items-center gap-0.5 p-1 bg-dark-card/90 backdrop-blur-md border border-dark-border/90 rounded-xl shadow-2xl"
        style={{ bottom: 'max(1rem, calc(0.75rem + env(safe-area-inset-bottom, 0px)))' }}
      >
        <button
          type="button"
          onClick={() => handleZoom('out')}
          className="p-2.5 sm:p-1.5 text-dark-muted hover:text-dark-text hover:bg-dark-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded-lg transition-colors"
          title="Zoom out (-)"
          aria-label="Zoom out"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>

        <button
          type="button"
          onClick={resetView}
          className="p-2.5 sm:p-1.5 text-dark-muted hover:text-dark-text hover:bg-dark-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded-lg transition-colors"
          title="Center view (0)"
          aria-label="Center view"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="22" y1="12" x2="18" y2="12" />
            <line x1="6" y1="12" x2="2" y2="12" />
            <line x1="12" y1="6" x2="12" y2="2" />
            <line x1="12" y1="22" x2="12" y2="18" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => handleZoom('in')}
          className="p-2.5 sm:p-1.5 text-dark-muted hover:text-dark-text hover:bg-dark-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded-lg transition-colors"
          title="Zoom in (+)"
          aria-label="Zoom in"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>

        <div className="w-px h-3.5 bg-dark-border mx-0.5" />

        <button
          type="button"
          onClick={() => setIsInfoOpen(true)}
          className="p-2.5 sm:p-1.5 text-dark-muted hover:text-dark-text hover:bg-dark-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded-lg transition-colors"
          title="About and shortcuts"
          aria-label="About"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </button>
      </div>

      {/* Sidebar Drawer */}
      <div className="sidebar-ignore">
        <Sidebar
          totalSolved={totalSolved}
          totalQuestions={TOTAL_QUESTIONS}
          overallProgress={overallProgress}
          solvedIds={solvedIds}
          user={user}
          onLogin={handleLogin}
          onLogout={handleLogout}
          onResetAll={resetAllProgress}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          isConfigured={isConfigured}
          isInitialLoading={isInitialLoading}
          isAuthLoading={isAuthLoading}
          syncError={syncError}
        />
      </div>

      {/* Info Modal */}
      {isInfoOpen && (
        <div className="sidebar-ignore">
          <ModalBoundary onClose={() => setIsInfoOpen(false)}>
            <Suspense fallback={<ModalLoadingFallback />}>
              <InfoModal
                isOpen={isInfoOpen}
                onClose={() => setIsInfoOpen(false)}
                totalQuestions={TOTAL_QUESTIONS}
              />
            </Suspense>
          </ModalBoundary>
        </div>
      )}

      {/* Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full canvas-grid cursor-grab active:cursor-grabbing touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onDoubleClick={handleDoubleTap}
      >
        <div
          ref={canvasRef}
          className="w-full h-full origin-top-left"
          style={{ transform: 'translate(0px, 0px) scale(1)' }}
        >
          <ConnectionLines nodePositions={NODE_POSITIONS} solvedIds={solvedIds} />

          {roadmapData.map((category) => (
            <RoadmapNode
              key={category.id}
              category={category}
              solvedIds={solvedIds}
              isRecommended={nextQuestion?.category.id === category.id}
              onClick={(cat) => {
                setSelectedCategory(cat);
                setHighlightedQuestionId(null);
              }}
              x={NODE_POSITIONS[category.id]?.x || 0}
              y={NODE_POSITIONS[category.id]?.y || 0}
            />
          ))}
        </div>
      </div>

      {/* Question Modal */}
      {selectedCategory && (
        <div className="sidebar-ignore">
          <ModalBoundary
            onClose={() => {
              setSelectedCategory(null);
              setHighlightedQuestionId(null);
            }}
          >
            <Suspense fallback={<ModalLoadingFallback />}>
              <QuestionModal
                category={selectedCategory}
                isOpen={!!selectedCategory}
                onClose={() => {
                  setSelectedCategory(null);
                  setHighlightedQuestionId(null);
                }}
                solvedIds={solvedIds}
                toggleQuestion={toggleQuestion}
                uncheckAll={() => uncheckCategoryQuestions(selectedCategory.id)}
                highlightedQuestionId={highlightedQuestionId}
              />
            </Suspense>
          </ModalBoundary>
        </div>
      )}

      {/* Toast Notification (outer wrapper handles centering so slide-up never fights translate-x) */}
      {toast && (
        <div
          className="fixed inset-x-0 z-[70] flex justify-center px-3 pointer-events-none"
          style={{ bottom: 'max(4.75rem, calc(4.5rem + env(safe-area-inset-bottom, 0px)))' }}
        >
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className={clsx(
              'sidebar-ignore pointer-events-auto min-h-[40px] pl-3.5 pr-2 py-2 rounded-xl border text-xs sm:text-[13px] shadow-2xl backdrop-blur-md animate-slide-up inline-flex items-center gap-2.5 max-w-full',
              toast.variant === 'error'
                ? 'bg-[#1f1416]/95 border-rose-500/50 text-rose-300'
                : 'bg-dark-card/95 border-dark-border text-dark-text'
            )}
          >
            <span className="leading-none">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  setToast(null);
                }}
                className="inline-flex items-center h-6 px-2.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-xs leading-none font-medium text-dark-text transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="inline-flex items-center justify-center w-6 h-6 rounded-lg text-dark-muted hover:text-dark-text hover:bg-white/[0.08] transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              aria-label="Dismiss message"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
