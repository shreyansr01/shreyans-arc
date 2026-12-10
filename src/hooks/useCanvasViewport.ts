import React, { useCallback, useEffect, useRef } from 'react';
import { getDefaultViewport, Position, ViewportTransform } from '../data/layout';

const MIN_SCALE = 0.1;
const MAX_SCALE = 3;
const DRAG_THRESHOLD_PX = 5;

const clampScale = (scale: number) => Math.min(Math.max(scale, MIN_SCALE), MAX_SCALE);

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

  const updateTransform = useCallback(() => {
    if (canvasRef.current) {
      const { x, y, scale } = transform.current;
      canvasRef.current.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    }
  }, []);

  const zoomAtPoint = useCallback((anchorX: number, anchorY: number, targetScale: number) => {
    const newScale = clampScale(targetScale);
    const { x, y, scale } = transform.current;
    transform.current = {
      x: anchorX - (anchorX - x) * (newScale / scale),
      y: anchorY - (anchorY - y) * (newScale / scale),
      scale: newScale,
    };
    updateTransform();
  }, [updateTransform]);

  const resetView = useCallback(() => {
    transform.current = getDefaultViewport(window.innerWidth, window.innerHeight);
    updateTransform();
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
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const targetScale = transform.current.scale < 1 ? 1.2 : 0.6;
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
