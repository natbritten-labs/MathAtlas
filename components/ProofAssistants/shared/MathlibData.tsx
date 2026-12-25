'use client';

import React, { useEffect, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { type Library, libraryAtHand, loadLibrary } from '@/lib/proof-assistants/mathlib';
import { Board, Caption } from './Kit';

/** Fetches the import graph when the lesson is opened, and says so when it is slow or fails. */
export function WithLibrary({ children }: { children: (lib: Library) => React.ReactNode }) {
  const [state, setState] = useState<Library | 'failed' | null>(libraryAtHand);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    loadLibrary().then((lib) => live && setState(lib), () => live && setState('failed'));
    return () => {
      live = false;
    };
  }, [tries]);
  if (state && state !== 'failed') return <>{children(state)}</>;
  return (
    <DemoFrame>
      <Board className="flex min-h-96 items-center justify-center"><Caption>{state ? 'The data did not arrive.' : 'Fetching the import graph, about a quarter of a megabyte…'}</Caption></Board>
      {state && <DemoControls><ActionButton primary onClick={() => { setState(null); setTries((n) => n + 1); }}>Try again</ActionButton></DemoControls>}
    </DemoFrame>
  );
}
export function MathlibSource({ lib, children }: { lib: Library; children?: React.ReactNode }) {
  return (
    <DemoNote>
      Data: <a className="text-module hover:underline" href={`https://github.com/leanprover-community/mathlib4/tree/${lib.commit}`} target="_blank" rel="noopener noreferrer">Mathlib</a> at commit {lib.commit}, by its contributors, Apache License 2.0. Read {lib.readOn}. {children}
    </DemoNote>
  );
}
/** A file's name with its area first, as people say it. */
export const spoken = (name: string): string => name.replace(/\./g, '.\u200b');
