import { useRef } from 'react';

const THRESHOLD = 50; // px of horizontal travel that counts as a swipe

/**
 * Horizontal swipe on touch/pen/mouse drag. Spread the handlers on the element.
 * `swiped()` is true right after a swipe so the trailing click (e.g. a card flip) can be ignored.
 */
export function useSwipe(onLeft: () => void, onRight: () => void, enabled = true) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const justSwiped = useRef(false);
  return {
    handlers: {
      onPointerDown: (e: React.PointerEvent) => { start.current = enabled ? { x: e.clientX, y: e.clientY } : null; },
      onPointerUp: (e: React.PointerEvent) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.clientX - s.x, dy = e.clientY - s.y;
        if (Math.abs(dx) < THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
        justSwiped.current = true;
        setTimeout(() => { justSwiped.current = false; }, 0);
        if (dx < 0) onLeft(); else onRight();
      },
      onPointerCancel: () => { start.current = null; },
    },
    swiped: () => justSwiped.current,
  };
}
