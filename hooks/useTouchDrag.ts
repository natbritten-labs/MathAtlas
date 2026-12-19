import { useEffect, useRef, type RefObject } from 'react';
import { flushSync } from 'react-dom';

/**
 * Touch support for drags inside a page that scrolls.
 *
 * A browser takes a finger over for scrolling after a few pixels unless the
 * page claims it, and `touch-action` is a blunt way to claim it: browsers
 * ignore it on the shapes inside an <svg>, and on a whole chart it stops a
 * swipe that misses every handle from scrolling the page. These hooks claim
 * the finger only while something is being dragged. Two fingers still zoom.
 *
 * The listeners are native because React's touch listeners are passive, so
 * their `preventDefault` does nothing.
 */

/**
 * For drags already written with pointer events. `held` says whether the
 * press has picked something up; while it has, the page does not scroll.
 */
export function useHoldTouch(ref: RefObject<Element | null>, held: () => boolean) {
  const latest = useRef(held);
  latest.current = held;
  // Runs after every render because the element may mount late; re-adding the listener is cheap.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && e.cancelable && latest.current()) e.preventDefault();
    };
    el.addEventListener('touchmove', onMove as EventListener, { passive: false });
    return () => el.removeEventListener('touchmove', onMove as EventListener);
  });
}

export interface ClientPoint {
  clientX: number;
  clientY: number;
}

/**
 * When a finger starts a drag:
 *
 * - `held`: after the mouse-down handler has run, says whether it picked
 *   something up. For handlers that do nothing when they miss.
 * - `grabs`: asked before the mouse-down handler runs. For handlers that do
 *   something else on a miss, such as adding a point: a tap still does that,
 *   and a swipe does not.
 * - `sideways`: any sideways swipe drags, and an up or down one scrolls.
 */
export type TouchDragStart = { held: () => boolean } | { grabs: (at: ClientPoint) => boolean } | { sideways: true };

/** How far from a handle a fingertip can land, in CSS pixels, and still pick it up. */
const REACH = 20;
const NEARBY: [number, number][] = [
  [0, 0],
  ...[REACH / 2, REACH].flatMap((r) =>
    Array.from({ length: 8 }, (_, i): [number, number] => [r * Math.cos((i * Math.PI) / 4), r * Math.sin((i * Math.PI) / 4)]),
  ),
];
const TAP_SLOP = 8;

/**
 * For drags written with mouse events, which a finger never sends: browsers
 * only imitate the mouse for a tap. A finger that picks something up sends
 * `mousedown`, `mousemove` and `mouseup` to the same handlers, and a cancelled
 * touch sends the mouse leaving. Everything else is left to the browser, so
 * taps and scrolling are unchanged, and so is the mouse.
 */
export function useTouchAsMouse(ref: RefObject<Element | null>, start: TouchDragStart) {
  const latest = useRef(start);
  latest.current = start;
  const drag = useRef<{ id: number; target: Element; from: ClientPoint; last: ClientPoint; phase: 'waiting' | 'dragging'; moved: boolean } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const send = (type: string, target: Element, at: ClientPoint, buttons: number) => {
      const to = target.isConnected ? target : el;
      // Flushed so that `held` and the next handler see the state this one set.
      flushSync(() => {
        to.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: at.clientX, clientY: at.clientY, buttons }));
      });
    };
    const targetAt = (at: ClientPoint, fallback: Element) => {
      const found = document.elementFromPoint?.(at.clientX, at.clientY);
      return found && el.contains(found) ? found : fallback;
    };
    const cancel = () => {
      const d = drag.current;
      drag.current = null;
      if (d?.phase === 'dragging') send('mouseout', d.target, d.last, 0);
    };

    const onStart = (e: TouchEvent) => {
      if (drag.current || e.touches.length !== 1) {
        cancel();
        return;
      }
      const touch = e.touches[0];
      const from = { clientX: touch.clientX, clientY: touch.clientY };
      const pressed = e.target instanceof Element ? e.target : el;
      const begin = (target: Element, phase: 'waiting' | 'dragging') => {
        drag.current = { id: touch.identifier, target, from, last: from, phase, moved: false };
      };
      const mode = latest.current;
      if ('sideways' in mode) {
        begin(pressed, 'waiting');
        return;
      }
      for (const [dx, dy] of NEARBY) {
        const at = { clientX: from.clientX + dx, clientY: from.clientY + dy };
        const target = targetAt(at, pressed);
        if ('grabs' in mode) {
          if (!mode.grabs(at)) continue;
          send('mousedown', target, at, 1);
        } else {
          send('mousedown', target, at, 1);
          const now = latest.current;
          if (!('held' in now) || !now.held()) continue;
        }
        begin(target, 'dragging');
        // Claims the finger, and stops the browser imitating the mouse as well.
        if (e.cancelable) e.preventDefault();
        return;
      }
    };

    const onMove = (e: TouchEvent) => {
      const d = drag.current;
      const touch = d && Array.from(e.touches).find((t) => t.identifier === d.id);
      if (!d || !touch) return;
      const at = { clientX: touch.clientX, clientY: touch.clientY };
      const dx = at.clientX - d.from.clientX;
      const dy = at.clientY - d.from.clientY;
      if (d.phase === 'waiting') {
        if (dx === 0 && dy === 0) return;
        if (Math.abs(dy) >= Math.abs(dx) || !e.cancelable) {
          drag.current = null;
          return;
        }
        d.phase = 'dragging';
        send('mousedown', d.target, d.from, 1);
      }
      if (e.cancelable) e.preventDefault();
      if (Math.hypot(dx, dy) > TAP_SLOP) d.moved = true;
      d.last = at;
      send('mousemove', d.target, at, 1);
    };

    const onEnd = (e: TouchEvent) => {
      const d = drag.current;
      if (!d || Array.from(e.touches).some((t) => t.identifier === d.id)) return;
      drag.current = null;
      if (d.phase === 'waiting') return;
      if (e.cancelable) e.preventDefault();
      send('mouseup', d.target, d.last, 0);
      if (!d.moved) send('click', d.target, d.last, 0);
    };

    const listeners: [string, (e: TouchEvent) => void][] = [
      ['touchstart', onStart],
      ['touchmove', onMove],
      ['touchend', onEnd],
      ['touchcancel', cancel],
    ];
    for (const [type, listener] of listeners) el.addEventListener(type, listener as EventListener, { passive: false });
    return () => {
      for (const [type, listener] of listeners) el.removeEventListener(type, listener as EventListener);
    };
  });
}
