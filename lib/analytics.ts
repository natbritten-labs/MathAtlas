import { track } from '@vercel/analytics';

/**
 * Anonymous engagement events, sent to Vercel Web Analytics beside the page
 * views that `<Analytics />` already records.
 *
 * Events carry only the module and lesson they happened on. Never add
 * anything a visitor typed, or anything that could identify them. Vercel's
 * Pro plan also caps custom events at two properties.
 */
export type LessonEvent = 'Demo Interaction' | 'Narration Play' | 'Narration Complete';

export interface LessonRef {
  /** Module route without the leading slash, e.g. `fractals`. */
  module: string;
  /** Lesson slug, e.g. `mandelbrot`. */
  lesson: string;
}

export function trackLessonEvent(event: LessonEvent, ref: LessonRef): void {
  track(event, { module: ref.module, lesson: ref.lesson });
}

/** Controls a visitor uses to drive a demo. Plain text and links don't count. */
const DEMO_CONTROL_SELECTOR = [
  'canvas',
  'svg',
  'button',
  'input',
  'select',
  'textarea',
  '[role="slider"]',
  '[role="button"]',
  '[role="tab"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
].join(', ');

/**
 * Whether a pointer or key event on `target` means someone is using a demo,
 * rather than selecting text or following a link.
 */
export function isDemoInteraction(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('a')) return false;
  return target.closest(DEMO_CONTROL_SELECTOR) !== null;
}
