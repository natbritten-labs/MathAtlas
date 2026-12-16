'use client';

import { useEffect, useRef, type RefObject } from 'react';

/** One wheel or pinch step, already normalised for the handler. */
export interface WheelZoomEvent {
  /** Magnification for this step: above 1 zooms in, below 1 zooms out. */
  factor: number;
  /** Vertical delta in CSS pixels, clamped. Positive means scroll down (zoom out). */
  deltaY: number;
  /** True for a trackpad pinch, which browsers report as a wheel event with ctrlKey. */
  pinch: boolean;
  /** Pointer position relative to the element's top-left corner, in CSS pixels. */
  x: number;
  y: number;
}

/**
 * Apply the step and say whether anything changed. Return false at a zoom
 * limit (or a scroll end): the event is then left alone and the page scrolls.
 */
export type WheelZoomHandler = (e: WheelZoomEvent) => boolean;

export interface WheelZoomOptions {
  enabled?: boolean;
  /** Zoom per pixel of wheel delta. */
  sensitivity?: number;
  /** Zoom per unit of pinch delta (pinch deltas are much smaller than scroll deltas). */
  pinchSensitivity?: number;
  /** Whether a ctrl+wheel pinch is handled. When false it is ignored and the browser zooms the page. */
  pinch?: boolean;
  /**
   * A wheel event arriving within this many milliseconds of one that scrolled
   * the page is treated as the same gesture and scrolls on, so the page does
   * not snag when a canvas slides under the pointer mid-scroll.
   */
  scrollThroughMs?: number;
}

const LINE_HEIGHT = 16;
const MAX_STEP = 150;

/** Convert a wheel delta to CSS pixels, whatever its deltaMode, and clamp it. */
export function normalizeWheelDelta(delta: number, deltaMode: number, pageHeight: number): number {
  const px = deltaMode === 1 ? delta * LINE_HEIGHT : deltaMode === 2 ? delta * pageHeight : delta;
  return Math.max(-MAX_STEP, Math.min(MAX_STEP, px));
}

/**
 * Zoom with the wheel or a trackpad pinch without scrolling the page.
 *
 * React registers wheel listeners as passive, so `preventDefault` in an
 * `onWheel` prop is ignored and the page scrolls under the zoom. This attaches
 * a native non-passive listener instead, and only cancels the event when the
 * demo actually used it:
 * - at a zoom limit the handler returns false and the page scrolls on;
 * - horizontal-dominant swipes are left alone;
 * - wheel events that continue a page scroll scroll on (see `scrollThroughMs`);
 * - uncancelable wheel events are ignored, since the page scrolls regardless;
 * - a pinch is always cancelled while pinch is enabled, so the browser never
 *   zooms the whole page from over the canvas.
 */
export function useWheelZoom<T extends HTMLElement>(
  ref: RefObject<T | null>,
  handler: WheelZoomHandler,
  {
    enabled = true,
    sensitivity = 0.0015,
    pinchSensitivity = 0.01,
    pinch = true,
    scrollThroughMs = 400,
  }: WheelZoomOptions = {}
) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let lastScroll = -Infinity;

    const onWindowWheel = (e: WheelEvent) => {
      if (!(e.target instanceof Node && el.contains(e.target))) lastScroll = performance.now();
    };

    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      // The browser has already committed to scrolling (Chrome sends some
      // mid-gesture wheel events uncancelable): zooming too would do both.
      if (!e.cancelable) {
        lastScroll = now;
        return;
      }
      const isPinch = e.ctrlKey;
      if (isPinch && !pinch) return;
      if (!isPinch) {
        if (now - lastScroll < scrollThroughMs) {
          lastScroll = now;
          return;
        }
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.deltaY === 0) return;
      }
      const deltaY = normalizeWheelDelta(e.deltaY, e.deltaMode, el.clientHeight || 800);
      const rect = el.getBoundingClientRect();
      const used = handlerRef.current({
        factor: Math.exp(-deltaY * (isPinch ? pinchSensitivity : sensitivity)),
        deltaY,
        pinch: isPinch,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
      if (used || isPinch) e.preventDefault();
      else lastScroll = now;
    };

    window.addEventListener('wheel', onWindowWheel, { passive: true, capture: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', onWindowWheel, { capture: true });
      el.removeEventListener('wheel', onWheel);
    };
  }, [ref, enabled, sensitivity, pinchSensitivity, pinch, scrollThroughMs]);
}

/** What a pan/zoom key asks for; pan is in steps of the view, with +y pointing up. */
export type PanZoomKeyAction = { zoom: 1 | -1 } | { pan: [number, number] };

/**
 * Map a key press to a pan or zoom for keyboard-operable demos:
 * `+`/`=` zoom in, `-` zooms out, arrows pan. Returns null for any other key
 * or when a modifier is held, so browser shortcuts keep working.
 */
export function panZoomKey(e: { key: string; altKey: boolean; ctrlKey: boolean; metaKey: boolean }): PanZoomKeyAction | null {
  if (e.altKey || e.ctrlKey || e.metaKey) return null;
  switch (e.key) {
    case '+':
    case '=':
      return { zoom: 1 };
    case '-':
    case '_':
      return { zoom: -1 };
    case 'ArrowLeft':
      return { pan: [-1, 0] };
    case 'ArrowRight':
      return { pan: [1, 0] };
    case 'ArrowUp':
      return { pan: [0, 1] };
    case 'ArrowDown':
      return { pan: [0, -1] };
    default:
      return null;
  }
}
