'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Hook that enables arrow key navigation between module sections.
 * Left arrow navigates to the previous section, right arrow to the next.
 * Navigation is suppressed when the user is focused on an input, textarea,
 * select, or contentEditable element to avoid interfering with text editing.
 */
export function useKeyboardNavigation(
  previousHref: string | null | undefined,
  nextHref: string | null | undefined,
) {
  const router = useRouter();

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Don't navigate when user is typing in an input
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' && previousHref) {
        router.push(previousHref);
      } else if (e.key === 'ArrowRight' && nextHref) {
        router.push(nextHref);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previousHref, nextHref, router]);
}
