import React from 'react';
import clsx from 'clsx';
import { Category } from '../data/questions';
import { ROADMAP_NODE_WIDTH } from '../data/layout';

interface RoadmapNodeProps {
    category: Category;
    solvedIds: Set<string>;
    onClick: (c: Category) => void;
    x: number;
    y: number;
    isRecommended?: boolean;
}

const RoadmapNode: React.FC<RoadmapNodeProps> = ({
    category,
    solvedIds,
    onClick,
    x,
    y,
    isRecommended = false,
}) => {
    const total = category.questions.length;
    const solved = category.questions.filter(q => solvedIds.has(q.id)).length;
    const isComplete = solved === total && total > 0;
    const isInProgress = solved > 0 && !isComplete;
    const isActiveCue = !isComplete && (isInProgress || isRecommended);
    const progress = total > 0 ? Math.round((solved / total) * 100) : 0;

    // Dynamic styles for positioning and sizing
    const style: React.CSSProperties = {
        transform: `translate(${x}px, ${y}px)`,
        position: 'absolute',
        left: 0,
        top: 0,
        width: `${ROADMAP_NODE_WIDTH}px`,
        zIndex: isRecommended && !isComplete ? 25 : 20,
    };

    return (
        <button
            type="button"
            style={style}
            onClick={() => onClick(category)}
            onDoubleClick={(e) => e.stopPropagation()}
            aria-label={`${category.title}: ${solved} of ${total} solved${isRecommended && !isComplete ? ' (next up)' : ''}`}
            className={clsx(
                "group cursor-pointer select-none overflow-hidden text-left",
                "transition-all duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.55)]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-dark-bg",
                "rounded-xl border shadow-sm",
                isComplete
                    ? "bg-[#131915] border-emerald-500/35 hover:border-emerald-500/65 hover:bg-[#151d18]"
                    : isActiveCue
                        ? "bg-[#141720] border-brand-primary/50 hover:border-blue-400/80 hover:bg-[#161a26]"
                        : "bg-dark-card border-dark-border hover:border-zinc-500/65 hover:bg-dark-highlight/70"
            )}
        >
            {/* Content */}
            <div className="relative flex flex-col items-center justify-center gap-1 h-[74px] px-3 pt-2 pb-3.5">
                <span className="font-medium text-center leading-snug text-[13px] tracking-[-0.01em] line-clamp-2 text-dark-text group-hover:text-white transition-colors max-w-full px-1">
                    {category.title}
                </span>

                {total > 0 && (
                    <span className={clsx(
                        "text-[11px] font-mono tabular-nums leading-none transition-colors",
                        isComplete
                            ? "text-emerald-400"
                            : isActiveCue
                                ? "text-blue-400"
                                : "text-dark-muted group-hover:text-dark-text/85"
                    )}>
                        {solved} / {total}
                    </span>
                )}
            </div>

            {/* Inset Progress Bar */}
            <div className="absolute bottom-2.5 left-4 right-4 h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
                <div
                    className={clsx(
                        "h-full rounded-full transition-all duration-300 ease-out",
                        isComplete
                            ? "bg-emerald-500"
                            : "bg-brand-primary"
                    )}
                    style={{ width: `${progress}%` }}
                />
            </div>
        </button>
    );
};

export default RoadmapNode;
