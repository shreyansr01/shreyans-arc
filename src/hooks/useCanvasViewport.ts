import React, { useCallback, useEffect, useRef } from 'react';
import { getDefaultViewport, Position, ViewportTransform } from '../data/layout';

const MIN_SCALE = 0.25;
const MAX_SCALE = 2.5;
const DRAG_THRESHOLD_PX = 5;

// Roadmap world bounding box (matches layout.ts)
const WORLD_MIN_X = -50;
const WORLD_MAX_X = 760;
const WORLD_MIN_Y = 0;
const WORLD_MAX_Y = 714;
const MIN_VISIBLE_MARGIN_PX = 120;

const clampScale = (scale: number) => Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE);

const clampTransform = (next: ViewportTransform): ViewportTransform => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const { scale } = next;

  const minX = MIN_VISIBLE_MARGIN_PX - WORLD_MAX_X * scale;
  const maxX = vw - MIN_VISIBLE_MARGIN_PX - WORLD_MIN_X * scale;
  const minY = MIN_VISIBLE_MARGIN_PX - WORLD_MAX_Y * scale;
  const maxY = vh - MIN_VISIBLE_MARGIN_PX - WORLD_MIN_Y * scale;

  return {
    x: minX <= maxX ? Math.min(Math.max(next.x, minX), maxX) : (minX + maxX) / 2,
    y: minY <= maxY ? Math.min(Math.max(next.y, minY), maxY) : (minY + maxY) / 2,
    scale,
  };
};

const getCentroid = (points: Map<number, Position>): Position => {
  let x = 0;
  let y = 0;
  for (const p of points.values()) {
    x += p.x;
    y += p.y;
  }
  return { x: x / points.size, y: y / points.size };
};

const getDistance = (p1: Position, p2: Position) => Math.hypot(p1.x - p2.x, p1.y - p2.y);

interface UseCanvasViewportOptions {
  onEscape?: () => void;
}

/** Manages imperative pan, pinch/wheel zoom, and keyboard viewport controls. */
export const useCanvasViewport = ({ onEscape }: UseCanvasViewportOptions = {}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const transform = useRef<ViewportTransform>({ x: 0, y: 0, scale: 1 });

  const pointers = useRef<Map<number, Position>>(new Map());
  const pointerStartPos = useRef<Map<number, Position>>(new Map());
  const hasCaptured = useRef<Map<number, boolean>>(new Map());
  const hasUserMoved = useRef(false);

  const updateTransform = useCallback((shouldClamp = true) => {
    if (shouldClamp) {
      transform.current = clampTransform(transform.current);
    }
    if (canvasRef.current) {
      const { x, y, scale } = transform.current;
      canvasRef.current.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    }
  }, []);

  const zoomAtPoint = useCallback((anchorX: number, anchorY: number, targetScale: number) => {
    const newScale = clampScale(targetScale);
    const { x, y, scale } = transform.current;
    hasUserMoved.current = true;
    transform.current = {
      x: anchorX - (anchorX - x) * (newScale / scale),
      y: anchorY - (anchorY - y) * (newScale / scale),
      scale: newScale,
    };
    updateTransform();
  }, [updateTransform]);

  const resetView = useCallback(() => {
    hasUserMoved.current = false;
    transform.current = getDefaultViewport(window.innerWidth, window.innerHeight);
    updateTransform(false);
  }, [updateTransform]);

  const handleZoom = useCallback((direction: 'in' | 'out') => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const factor = direction === 'in' ? 1.25 : 0.8;
    zoomAtPoint(rect.width / 2, rect.height / 2, transform.current.scale * factor);
  }, [zoomAtPoint]);

  useEffect(() => {
    resetView();
  }, [resetView]);

  useEffect(() => {
    const onResize = () => {
      if (!hasUserMoved.current) {
        transform.current = getDefaultViewport(window.innerWidth, window.innerHeight);
        updateTransform(false);
      } else {
        updateTransform(true);
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [updateTransform]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        handleZoom('in');
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoom('out');
      } else if (e.key === '0') {
        e.preventDefault();
        resetView();
      } else if (e.key === 'Escape') {
        onEscape?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleZoom, resetView, onEscape]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Windows trackpad pinch emits Ctrl + small deltaY wheel events
      const multiplier = e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaY) < 50 ? 0.015 : 0.001;
      const scaleAmount = -e.deltaY * multiplier;
      const rect = container.getBoundingClientRect();
      zoomAtPoint(e.clientX - rect.left, e.clientY - rect.top, transform.current.scale * (1 + scaleAmount));
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [zoomAtPoint]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.sidebar-ignore')) return;
    const pos = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, pos);
    pointerStartPos.current.set(e.pointerId, pos);
    hasCaptured.current.set(e.pointerId, false);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;

    const currentPos = { x: e.clientX, y: e.clientY };
    const startPos = pointerStartPos.current.get(e.pointerId)!;

    if (!hasCaptured.current.get(e.pointerId)) {
      if (getDistance(currentPos, startPos) < DRAG_THRESHOLD_PX) return;
      containerRef.current?.setPointerCapture(e.pointerId);
      hasCaptured.current.set(e.pointerId, true);
    }

    const prevPointers = new Map<number, Position>(pointers.current);
    pointers.current.set(e.pointerId, currentPos);

    if (pointers.current.size === 1) {
      const prev = prevPointers.get(e.pointerId)!;
      hasUserMoved.current = true;
      transform.current.x += currentPos.x - prev.x;
      transform.current.y += currentPos.y - prev.y;
      updateTransform();
    } else if (pointers.current.size === 2) {
      const [p1Id, p2Id] = Array.from(pointers.current.keys());
      const prevDist = getDistance(prevPointers.get(p1Id)!, prevPointers.get(p2Id)!);
      const currDist = getDistance(pointers.current.get(p1Id)!, pointers.current.get(p2Id)!);
      if (prevDist === 0) return;

      const oldScale = transform.current.scale;
      const newScale = clampScale(oldScale * (currDist / prevDist));
      const prevCenter = getCentroid(prevPointers);
      const currCenter = getCentroid(pointers.current);

      hasUserMoved.current = true;
      transform.current = {
        x: currCenter.x - (prevCenter.x - transform.current.x) * (newScale / oldScale) + (currCenter.x - prevCenter.x),
        y: currCenter.y - (prevCenter.y - transform.current.y) * (newScale / oldScale) + (currCenter.y - prevCenter.y),
        scale: newScale,
      };
      updateTransform();
    }
  }, [updateTransform]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (hasCaptured.current.get(e.pointerId)) {
      containerRef.current?.releasePointerCapture(e.pointerId);
    }
    pointers.current.delete(e.pointerId);
    pointerStartPos.current.delete(e.pointerId);
    hasCaptured.current.delete(e.pointerId);
  }, []);

  const handleDoubleTap = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.sidebar-ignore, button, a')) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const targetScale = transform.current.scale < 1 ? 1.2 : 0.75;
    zoomAtPoint(e.clientX - rect.left, e.clientY - rect.top, targetScale);
  }, [zoomAtPoint]);

  return {
    containerRef,
    canvasRef,
    resetView,
    handleZoom,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleDoubleTap,
  };
};
