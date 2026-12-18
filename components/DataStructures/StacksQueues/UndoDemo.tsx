'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { edit, redo, startHistory, undo, type History } from '@/lib/data-structures/stacks-queues';
import { INK } from '../shared/palette';

const WORDS = ['the', 'white', 'rabbit', 'ran', 'down', 'a', 'large', 'hole'];

/** Undo and redo as two stacks of past states: undo moves the present onto redo, a new edit clears redo. */
export function UndoDemo() {
  const [h, setH] = useState<History<string[]>>(() => startHistory<string[]>([]));
  const [lastAction, setLastAction] = useState<string | null>(null);
  const add = (w: string) => {
    setH(edit(h, [...h.present, w]));
    setLastAction(h.redo.length ? `edit-cleared-${h.redo.length}` : 'edit');
  };
  const stackView = (title: string, states: string[][], colour: string) => (
    <div className="min-w-0 flex-1 rounded border p-2" style={{ borderColor: INK.grid }}>
      <div className="mb-1 text-xs font-semibold" style={{ color: colour }}>
        {title} ({states.length})
      </div>
      <div className="flex flex-col-reverse gap-1">
        {states.slice(-6).map((s, i) => (
          <div key={i} className="truncate rounded px-1.5 py-0.5 font-mono text-xs" style={{ background: INK.panelLight, color: INK.text }}>
            {s.join(' ') || '(empty)'}
          </div>
        ))}
        {states.length > 6 && (
          <div className="text-[10px]" style={{ color: INK.faint }}>
            +{states.length - 6} older
          </div>
        )}
      </div>
    </div>
  );
  let callout: string;
  if (!lastAction) callout = 'Build a sentence one word at a time. Every edit pushes the old text onto the undo stack.';
  else if (lastAction === 'undo') callout = 'Undo popped the most recent past state off the undo stack and pushed the present onto the redo stack, so redo can bring it back.';
  else if (lastAction === 'redo') callout = 'Redo is undo in reverse: pop from redo, push the present onto undo.';
  else if (lastAction.startsWith('edit-cleared')) callout = `A new edit after undoing starts a new branch of history, so the redo stack (${lastAction.split('-')[2]} state${lastAction.split('-')[2] === '1' ? '' : 's'}) was cleared. Most editors work this way; a few keep the whole tree of branches.`;
  else callout = 'The undo stack’s top is always the state just before the present: the most recent change is the first undone. Last in, first out.';
  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="rounded border p-3 font-mono text-base" style={{ borderColor: INK.item, color: INK.text }} aria-live="polite">
          {h.present.join(' ') || <span style={{ color: INK.faint }}>(empty document)</span>}
        </div>
        <div className="flex gap-2">
          {stackView('Undo stack', h.undo.map((s) => s), INK.item)}
          {stackView('Redo stack', h.redo.map((s) => s), INK.special)}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {WORDS.map((w) => (
            <ActionButton key={w} onClick={() => add(w)}>
              + {w}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setH(undo(h));
              setLastAction('undo');
            }}
            disabled={!h.undo.length}
          >
            Undo
          </ActionButton>
          <ActionButton
            onClick={() => {
              setH(redo(h));
              setLastAction('redo');
            }}
            disabled={!h.redo.length}
          >
            Redo
          </ActionButton>
          <ActionButton
            onClick={() => {
              setH(startHistory<string[]>([]));
              setLastAction(null);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={h.present.length} label="words" />
          <DemoStat value={h.undo.length} label="can undo" />
          <DemoStat value={h.redo.length} label="can redo" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>This version stores whole states, which is simple but uses memory for every copy. Real editors usually store each change and its inverse instead.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
