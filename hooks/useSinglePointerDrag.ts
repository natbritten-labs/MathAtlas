import { useRef } from 'react';
import type React from 'react';

/**
 * One-pointer drags on an element that keeps two-finger pinch-zoom.
 *
 * Use with `touch-action: pinch-zoom`: one finger then drags instead of
 * scrolling, while two fingers still zoom the page (which people with low
 * vision rely on). A pinch must never drag, and never leave a half-finished
 * drag behind, so:
 *
 * - a touch starts a drag only as the primary pointer, the lone first finger.
 *   A pinch's other fingers are never primary, even when the first finger
 *   landed outside this element;
 * - only the pointer that started the drag moves it;
 * - a second finger on the element cancels the drag and starts a pinch, and
 *   no touch starts a drag again until every finger on the element has
 *   lifted (or a new primary finger shows they all have);
 * - `pointercancel` (the browser taking over for the pinch) and losing
 *   pointer capture without a `pointerup` cancel the drag too.
 *
 * Mouse and pen drag with the main button, as before.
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
  // Touch contacts down on this element, and whether they make a pinch.
  const touches = useRef(new Set<number>());
  const pinching = useRef(false);

  const finish = (pointerId: number, cancelled: boolean) => {
    const drag = active.current;
    if (!drag || drag.pointerId !== pointerId) return;
    active.current = null;
    if (cancelled) latest.current.onCancel?.(drag.state);
    else latest.current.onEnd?.(drag.state);
  };

  const lift = (e: React.PointerEvent<HTMLCanvasElement>, cancelled: boolean) => {
    touches.current.delete(e.pointerId);
    if (touches.current.size === 0) pinching.current = false;
    finish(e.pointerId, cancelled);
  };

  return {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'touch') {
        // A primary touch is the only finger on the screen, so any contacts
        // still recorded lifted somewhere this element did not hear about.
        if (e.isPrimary) {
          touches.current.clear();
          pinching.current = false;
        }
        touches.current.add(e.pointerId);
        if (touches.current.size > 1) pinching.current = true;
        if (pinching.current || !e.isPrimary) {
          if (active.current) finish(active.current.pointerId, true);
          return;
        }
      } else if (active.current) {
        // Another mouse or pen pointer mid-drag: end the drag rather than mix them.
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
    onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => lift(e, false),
    onPointerCancel: (e: React.PointerEvent<HTMLCanvasElement>) => lift(e, true),
    // Fires after every pointerup too, by which time the drag has already ended.
    onLostPointerCapture: (e: React.PointerEvent<HTMLCanvasElement>) => lift(e, true),
  };
}
