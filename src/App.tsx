import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Category, getNextRecommendedQuestion, roadmapData, TOTAL_QUESTIONS } from './data/questions';
import { INITIAL_LAYOUT, Position } from './data/layout';
import { useCanvasViewport } from './hooks/useCanvasViewport';
import { useRoadmapProgress } from './hooks/useRoadmapProgress';
import Sidebar from './components/Sidebar';
import RoadmapNode from './components/RoadmapNode';
import ConnectionLines from './components/ConnectionLines';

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

const App: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [highlightedQuestionId, setHighlightedQuestionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const notify = useCallback((message: string) => setToastMessage(message), []);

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
    toggleQuestion,
    uncheckCategoryQuestions,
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
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const totalSolved = solvedIds.size;
  const overallProgress = TOTAL_QUESTIONS > 0 ? Math.round((totalSolved / TOTAL_QUESTIONS) * 100) : 0;

  const nextQuestion = useMemo(
    () => getNextRecommendedQuestion(solvedIds, lastActiveCatId),
    [solvedIds, lastActiveCatId]
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-dark-bg text-dark-text font-sans selection:bg-brand-primary/30">
      {/* Floating Top Controls */}
      <header className="sidebar-ignore fixed top-3 sm:top-4 right-3 sm:right-4 z-40 pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        {nextQuestion ? (
          <button
            onClick={() => {
              setSelectedCategory(nextQuestion.category);
              setHighlightedQuestionId(nextQuestion.question.id);
            }}
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-dark-card/90 backdrop-blur-md border border-dark-border hover:border-blue-500/50 rounded-xl shadow-lg text-xs transition-all group"
            title={`Next up in ${nextQuestion.category.title}: ${nextQuestion.question.title} (${nextQuestion.question.difficulty})`}
          >
            <span className="w-2 h-2 rounded-full bg-brand-primary animate-pulse flex-shrink-0" />
            <span className="hidden sm:inline text-dark-muted">Next up:</span>
            <span className="sm:hidden text-dark-muted">Next:</span>
            <span className="font-medium text-[#ededf0] group-hover:text-white transition-colors truncate max-w-[85px] xs:max-w-[130px] sm:max-w-[200px] lg:max-w-[320px] xl:max-w-[420px]">
              {nextQuestion.question.title}
            </span>
            <svg className="w-3 h-3 text-dark-muted group-hover:text-[#ededf0] group-hover:translate-x-0.5 transition-all flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-dark-card/90 backdrop-blur-md border border-emerald-500/30 rounded-xl shadow-lg text-xs font-medium text-emerald-400">
            <span>All {TOTAL_QUESTIONS} Solved</span>
            <span>🎉</span>
          </div>
        )}

        <button
          onClick={() => setIsSidebarOpen((prev) => !prev)}
          className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-dark-card/90 backdrop-blur-md border border-dark-border hover:border-emerald-500/50 rounded-xl shadow-lg transition-all group flex-shrink-0"
          title="Progress & stats"
        >
          <div className="w-2 h-2 rounded-full bg-brand-accent group-hover:shadow-[0_0_8px_rgba(16,185,129,0.4)] transition-shadow flex-shrink-0" />
          <span className="text-xs font-mono tabular-nums font-medium text-[#ededf0] group-hover:text-white transition-colors">
            {totalSolved} / {TOTAL_QUESTIONS}
          </span>
          <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-dark-muted group-hover:text-[#b4b4bf] transition-colors">
            ({overallProgress}%)
          </span>
        </button>
      </header>

      {/* Floating Canvas Dock (Bottom Center) */}
      <div
        className="sidebar-ignore fixed left-1/2 -translate-x-1/2 z-40 pointer-events-auto flex items-center gap-0.5 p-1 bg-dark-card/90 backdrop-blur-md border border-dark-border/90 rounded-xl shadow-2xl"
        style={{ bottom: 'max(1rem, calc(0.75rem + env(safe-area-inset-bottom, 0px)))' }}
      >
        <button
          onClick={() => handleZoom('out')}
          className="p-2 sm:p-1.5 text-dark-muted hover:text-[#ededf0] hover:bg-dark-highlight rounded-lg transition-colors"
          title="Zoom out (-)"
          aria-label="Zoom out"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>

        <button
          onClick={resetView}
          className="p-2 sm:p-1.5 text-dark-muted hover:text-[#ededf0] hover:bg-dark-highlight rounded-lg transition-colors"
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
          onClick={() => handleZoom('in')}
          className="p-2 sm:p-1.5 text-dark-muted hover:text-[#ededf0] hover:bg-dark-highlight rounded-lg transition-colors"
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
          onClick={() => setIsInfoOpen(true)}
          className="p-2 sm:p-1.5 text-dark-muted hover:text-[#ededf0] hover:bg-dark-highlight rounded-lg transition-colors"
          title="About & shortcuts"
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
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          isConfigured={isConfigured}
        />
      </div>

      {/* Info Modal */}
      <div className="sidebar-ignore">
        <Suspense fallback={null}>
          <InfoModal
            isOpen={isInfoOpen}
            onClose={() => setIsInfoOpen(false)}
            totalQuestions={TOTAL_QUESTIONS}
          />
        </Suspense>
      </div>

      {/* Canvas Container */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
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
          <Suspense fallback={null}>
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
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl bg-dark-card/95 border border-dark-border text-xs sm:text-sm text-dark-text shadow-2xl backdrop-blur-md animate-slide-up flex items-center gap-3">
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-dark-muted hover:text-dark-text p-0.5 rounded transition-colors text-xs"
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
