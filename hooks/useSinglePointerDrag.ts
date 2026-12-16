import { useRef } from 'react';
import type React from 'react';

/**
 * One-pointer drags on an element that keeps two-finger pinch-zoom.
 *
 * Use with `touch-action: pinch-zoom`: one finger then drags instead of
 * scrolling, while two fingers still zoom the page (which people with low
 * vision rely on). A pinch must never leave a half-finished drag behind, so:
 *
 * - only the pointer that started the drag moves it;
 * - a second pointer arriving mid-drag cancels the drag (it is a pinch);
 * - `pointercancel` (the browser taking over for the pinch) and losing
 *   pointer capture without a `pointerup` cancel it too.
 *
 * `onStart` returns the drag's state, or null when the press should not
 * start a drag. `onEnd` runs after a normal release, `onCancel` after any
 * of the cancellations above, so it can undo what the drag changed.
 */
export interface SinglePointerDragOptions<S> {
  onStart: (e: React.PointerEvent<HTMLCanvasElement>) => S | null;
  onMove: (e: React.PointerEvent<HTMLCanvasElement>, state: S) => void;
  onEnd?: (state: S) => void;
  onCancel?: (state: S) => void;
}

export function useSinglePointerDrag<S>(options: SinglePointerDragOptions<S>) {
  const latest = useRef(options);
  latest.current = options;
  const active = useRef<{ pointerId: number; state: S } | null>(null);

  const finish = (pointerId: number, cancelled: boolean) => {
    const drag = active.current;
    if (!drag || drag.pointerId !== pointerId) return;
    active.current = null;
    if (cancelled) latest.current.onCancel?.(drag.state);
    else latest.current.onEnd?.(drag.state);
  };

  return {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (active.current) {
        // A second finger mid-drag: this is a pinch, not a drag.
        if (active.current.pointerId !== e.pointerId) finish(active.current.pointerId, true);
        return;
      }
      if (e.button !== 0) return;
      const state = latest.current.onStart(e);
      if (state === null) return;
      active.current = { pointerId: e.pointerId, state };
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = active.current;
      if (drag && drag.pointerId === e.pointerId) latest.current.onMove(e, drag.state);
    },
    onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => finish(e.pointerId, false),
    onPointerCancel: (e: React.PointerEvent<HTMLCanvasElement>) => finish(e.pointerId, true),
    // Fires after every pointerup too, by which time the drag has already ended.
    onLostPointerCapture: (e: React.PointerEvent<HTMLCanvasElement>) => finish(e.pointerId, true),
  };
}
