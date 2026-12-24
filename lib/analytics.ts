import { track } from '@vercel/analytics';

/**
 * Anonymous engagement events, sent to Vercel Web Analytics beside the page
 * views that `<Analytics />` already records.
 *
 * Lesson events carry only the module and lesson they happened on. Never add
 * anything a visitor typed, or anything that could identify them. Vercel's
 * Pro plan also caps custom events at two properties.
 */
export type LessonEvent = 'Demo Interaction' | 'Narration Play' | 'Narration Complete' | 'Lesson Share';

export interface LessonRef {
  /** Module route without the leading slash, e.g. `fractals`. */
  module: string;
  /** Lesson slug, e.g. `mandelbrot`. */
  lesson: string;
}

export function trackLessonEvent(event: LessonEvent, ref: LessonRef): void {
  track(event, { module: ref.module, lesson: ref.lesson });
}

export function trackEmbedAction(event: 'Embed Dialog Opened' | 'Embed Code Copied', demo: string): void {
  track(event, { demo });
}

/** Compare views and click-throughs on the same set of published iframes. */
export function trackEmbedFrame(event: 'Embed View' | 'Embed Lesson Clicked', demo: string): void {
  if (window.parent === window || new URLSearchParams(window.location.search).has('preview')) return;
  let host = 'unknown';
  try {
    host = new URL(document.referrer).hostname || host;
  } catch {
    // A host may omit the referrer. Never send the full URL.
  }
  // Viewer can mount before <Analytics /> hydrates. The SDK's track()
  // silently drops events until its queue exists. Use the same bootstrap
  // as @vercel/analytics, leaving an existing queue or live handler intact.
  window.va ??= (...args) => {
    (window.vaq ??= []).push(args);
  };
  track(event, { demo, host });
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
 * rather than selecting text, following a link or opening a "Go deeper"
 * disclosure.
 */
export function isDemoInteraction(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('a, summary, [data-demo-share], [data-embed-action]')) return false;
  // Lucide icons are decoration, not demo SVGs: they count only inside a control.
  const icon = target.closest('svg.lucide');
  const from = icon ? icon.parentElement : target;
  return from?.closest(DEMO_CONTROL_SELECTOR) != null;
}
