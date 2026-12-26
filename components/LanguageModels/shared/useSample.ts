'use client';

import { useEffect, useState } from 'react';

let sample: Promise<string> | null = null;

/**
 * About 450,000 characters drawn at random from the story model's training text (whole paragraphs, in order,
 * less six with dated remarks about peoples), fetched the first time a demo needs it.
 */
export function useSample(): { text: string | null; error: string | null } {
  const [state, setState] = useState<{ text: string | null; error: string | null }>({ text: null, error: null });
  useEffect(() => {
    let live = true;
    sample ??= fetch('/models/sample.txt').then((r) => {
      if (!r.ok) throw new Error(`could not load the sample text (${r.status})`);
      return r.text();
    });
    sample.then(
      (text) => live && setState({ text, error: null }),
      (e: Error) => {
        sample = null;
        if (live) setState({ text: null, error: e.message });
      },
    );
    return () => {
      live = false;
    };
  }, []);
  return state;
}
