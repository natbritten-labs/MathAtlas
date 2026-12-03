'use client';

import { useSyncExternalStore } from 'react';

/**
 * The word typed in "Any word, any surface", shared with "Reduce to normal form" so the reduction can
 * start from it. A tiny external store: the default is fixed, so server and client render the same.
 */

const DEFAULT_WORD = 'abcda⁻¹b⁻¹c⁻¹d⁻¹';

let current = DEFAULT_WORD;
const listeners = new Set<() => void>();

export function setSharedWord(word: string) {
  if (word === current) return;
  current = word;
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useSharedWord(): string {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => DEFAULT_WORD,
  );
}
