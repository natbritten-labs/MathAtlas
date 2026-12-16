'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Elements that own the arrow keys while they (or something inside them) have
 * focus: native controls, anything made focusable with tabindex (canvases,
 * SVG sliders), ARIA widgets, and any region a demo marks with
 * `data-keyboard-scope`. Focused buttons and links count too: a reader who has
 * just clicked a demo control is working the demo, not turning the page.
 */
const KEYBOARD_OWNERS = [
  'button',
  'a[href]',
  'summary',
  'input',
  'textarea',
  'select',
  '[tabindex]',
  '[contenteditable]:not([contenteditable="false"])',
  '[data-keyboard-scope]',
  ...[
    'slider', 'spinbutton', 'tablist', 'tab', 'radiogroup', 'radio', 'listbox', 'option',
    'menu', 'menubar', 'menuitem', 'grid', 'tree', 'toolbar', 'combobox', 'scrollbar',
  ].map((role) => `[role="${role}"]`),
].join(',');

function ownsKeys(node: EventTarget | null): boolean {
  return node instanceof Element && node.closest(KEYBOARD_OWNERS) !== null;
}

/** True when an arrow keypress belongs to something other than lesson navigation. */
export function shouldIgnoreKeyNav(e: KeyboardEvent): boolean {
  return (
    e.defaultPrevented ||
    e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
    e.isComposing ||
    ownsKeys(e.target) ||
    ownsKeys(document.activeElement)
  );
}

/**
 * Left and right arrows move to the previous and next lesson, unless the key
 * belongs to a control, widget or keyboard scope (see `shouldIgnoreKeyNav`).
 *
 * The decision waits a tick: window listeners run in the order they were added,
 * so a demo that registers its own window listener after this one could
 * otherwise call `preventDefault()` too late for us to see it.
 */
export function useKeyboardNavigation(
  previousHref: string | null | undefined,
  nextHref: string | null | undefined,
) {
  const router = useRouter();

  useEffect(() => {
    const timers = new Set<ReturnType<typeof setTimeout>>();

    function handleKeyDown(e: KeyboardEvent) {
      const href = e.key === 'ArrowLeft' ? previousHref : e.key === 'ArrowRight' ? nextHref : null;
      if (!href || shouldIgnoreKeyNav(e)) return;
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!e.defaultPrevented) router.push(href);
      }, 0);
      timers.add(timer);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      timers.forEach(clearTimeout);
    };
  }, [previousHref, nextHref, router]);
}
