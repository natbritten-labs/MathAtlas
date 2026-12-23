'use client';

import { useSyncExternalStore } from 'react';
import type { Palette } from '@/lib/complex/portrait';

/** The reader's choice of portrait colours: one setting for every portrait, remembered in this browser. */
const KEY = 'mathatlas-portrait-palette';
let current: Palette | null = null;
const listeners = new Set<() => void>();

function read(): Palette {
  if (current === null) {
    current = 'wheel';
    try {
      if (window.localStorage.getItem(KEY) === 'blue-yellow') current = 'blue-yellow';
    } catch {
      // private window or blocked storage: the default will do
    }
  }
  return current;
}

export function setPalette(p: Palette) {
  current = p;
  try {
    window.localStorage.setItem(KEY, p);
  } catch {
    // not remembered, but still applied to this page
  }
  listeners.forEach((l) => l());
}

export function usePalette(): Palette {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => 'wheel',
  );
}
