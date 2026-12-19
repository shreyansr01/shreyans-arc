import React, { useMemo, useEffect, useState, useRef } from 'react';
import { Category } from '../data/questions';
import clsx from 'clsx';

interface QuestionModalProps {
  category: Category;
  isOpen: boolean;
  onClose: () => void;
  solvedIds: Set<string>;
  toggleQuestion: (id: string) => void;
  uncheckAll?: () => void;
  highlightedQuestionId?: string | null;
}

export const QuestionModal: React.FC<QuestionModalProps> = ({
  category,
  isOpen,
  onClose,
  solvedIds,
  toggleQuestion,
  uncheckAll,
  highlightedQuestionId
}) => {
  const [highlightedId, setHighlightedId] = useState<string | null>(highlightedQuestionId || null);
  const highlightItemRef = useRef<HTMLDivElement | null>(null);

  // Handle auto-scroll and subtle hover-effect highlight that smoothly fades away without delay
  useEffect(() => {
    if (highlightedQuestionId && isOpen) {
      setHighlightedId(highlightedQuestionId);

      const scrollTimer = setTimeout(() => {
        highlightItemRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 50);

      const fadeTimer = setTimeout(() => {
        setHighlightedId(null);
      }, 800);

      return () => {
        clearTimeout(scrollTimer);
        clearTimeout(fadeTimer);
      };
    } else {
      setHighlightedId(null);
    }
  }, [highlightedQuestionId, isOpen]);

  const total = category.questions.length;
  const solvedCount = category.questions.filter(q => solvedIds.has(q.id)).length;
  const progress = total > 0 ? Math.round((solvedCount / total) * 100) : 0;

  // Sorting Logic: Easy -> Medium -> Hard
  const sortedQuestions = useMemo(() => {
    const difficultyWeight = { Easy: 0, Medium: 1, Hard: 2 };
    return [...category.questions].sort((a, b) => difficultyWeight[a.difficulty] - difficultyWeight[b.difficulty]);
  }, [category.questions]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center sm:p-6"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))',
        paddingLeft: '0.75rem',
        paddingRight: '0.75rem',
      }}
    >
      <div
        className="absolute inset-0 bg-dark-bg/80 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl bg-dark-card/95 backdrop-blur-md border border-dark-border rounded-2xl shadow-2xl animate-slide-up max-h-[calc(100dvh-1.5rem)] sm:max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-dark-border bg-dark-card/80">
          <div className="flex items-start justify-between mb-3">
            <div className="min-w-0 pr-3">
              <h2 className="text-lg sm:text-xl font-semibold text-dark-text tracking-[-0.02em] leading-snug truncate">{category.title}</h2>
              <p className="text-xs text-dark-muted mt-1 leading-relaxed">Tap a row to check off. Open the title for LeetCode.</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 sm:p-1.5 -mr-1.5 -mt-1 rounded-lg text-dark-muted hover:text-dark-text hover:bg-dark-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary transition-colors flex-shrink-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex items-center justify-between text-xs font-medium mb-2">
            {total > 0 && progress === 100 ? (
              <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                <span className="flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400">
                  <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="2.5 6.2 4.8 8.5 9.5 3.5" />
                  </svg>
                </span>
                <span>Completed</span>
              </div>
            ) : (
              <span className="text-dark-muted">Progress</span>
            )}
            <div className="flex items-center gap-2.5">
              {solvedCount > 0 && uncheckAll && (
                <button
                  type="button"
                  onClick={uncheckAll}
                  className="text-xs font-medium text-dark-muted hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 transition-colors flex items-center gap-1 px-2 py-1 -my-0.5 rounded-md hover:bg-rose-500/10"
                  title="Clear this pattern"
                >
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                  <span>Reset</span>
                </button>
              )}
              <span className="font-mono tabular-nums font-medium text-dark-text">
                {solvedCount} / {total} ({progress}%)
              </span>
            </div>
          </div>

          <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
            <div
              className={clsx(
                "h-full transition-all duration-500 rounded-full",
                total > 0 && progress === 100 ? "bg-emerald-500" : "bg-brand-primary"
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* List */}
        <div className="overflow-y-auto p-3 sm:p-5 space-y-1.5 custom-scrollbar bg-dark-bg/20">
          {sortedQuestions.length === 0 ? (
            <div className="py-10 px-4 text-center text-sm text-dark-muted">
              No problems in this pattern yet.
            </div>
          ) : sortedQuestions.map((q) => {
            const isSolved = solvedIds.has(q.id);
            const isHighlighted = highlightedId === q.id;

            return (
              <div
                key={q.id}
                ref={isHighlighted ? highlightItemRef : undefined}
                onClick={() => toggleQuestion(q.id)}
                className={clsx(
                  "flex items-center gap-3 px-3 py-2.5 min-h-[44px] rounded-xl transition-colors duration-300 ease-out cursor-pointer select-none border",
                  isHighlighted
                    ? "bg-[#1a1f2c] border-brand-primary/50"
                    : isSolved
                      ? "bg-white/[0.015] border-transparent hover:bg-white/[0.035]"
                      : "bg-white/[0.025] border-white/[0.06] hover:border-white/[0.14] hover:bg-white/[0.045]"
                )}
              >
                {/* Checkbox */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isSolved}
                  aria-label={`Mark ${q.title} as ${isSolved ? 'unsolved' : 'solved'}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleQuestion(q.id);
                  }}
                  className={clsx(
                    "w-5 h-5 border rounded-md transition-all duration-150 flex items-center justify-center flex-shrink-0",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-1 focus-visible:ring-offset-dark-card",
                    isSolved
                      ? "bg-emerald-500 border-emerald-500 text-white"
                      : isHighlighted
                        ? "border-blue-400/70 bg-dark-bg"
                        : "border-zinc-600 bg-dark-bg hover:border-zinc-400"
                  )}
                >
                  {isSolved && (
                    <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>

                {/* Title (independent LeetCode link) */}
                <div className="flex-grow min-w-0 pr-2">
                  <a
                    href={q.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className={clsx(
                      "link-title font-medium text-sm leading-snug transition-colors inline-flex items-center gap-1.5 max-w-full rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary hover:underline underline-offset-2",
                      isSolved ? "text-dark-muted font-normal hover:text-dark-text" : "text-dark-text hover:text-blue-400"
                    )}
                    title="Open on LeetCode"
                  >
                    <span className="truncate">{q.title}</span>
                    <svg className="w-3.5 h-3.5 opacity-45 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>

                {/* Difficulty */}
                <div className="flex-shrink-0">
                  <span className={clsx(
                    "inline-flex items-center text-[11px] font-medium px-2.5 py-1 rounded-md leading-none",
                    q.difficulty === 'Easy' && "bg-teal-500/15 text-teal-400",
                    q.difficulty === 'Medium' && "bg-amber-500/15 text-amber-400",
                    q.difficulty === 'Hard' && "bg-rose-500/15 text-rose-400",
                  )}>
                    {q.difficulty}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};