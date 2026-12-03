'use client';

import React, { useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type SegKind = 'plain' | 'hole' | 'new' | 'dead';

interface Seg {
  t: string;
  kind?: SegKind;
}

interface ProofStep {
  /** The English proof sentence the user clicks */
  sentence: string;
  /** The proof term after this step, as styled segments */
  term: Seg[];
  /** Short note shown under the term for this step */
  note?: string;
}

interface Script {
  id: 'forward' | 'converse';
  tabLabel: string;
  goal: string;
  goalGloss: string;
  /** term before any step is taken */
  initial: Seg[];
  steps: ProofStep[];
  outcome: 'proved' | 'stuck';
  outcomeText: string;
}

const FORWARD: Script = {
  id: 'forward',
  tabLabel: 'Provable: ¬A × ¬B → ¬(A + B)',
  goal: '(¬A × ¬B) → ¬(A + B)',
  goalGloss:
    'If A is refutable and B is refutable, then “A or B” is refutable.',
  initial: [{ t: '□', kind: 'hole' }],
  steps: [
    {
      sentence:
        'To prove an implication, assume the hypothesis. We are handed a refutation f of A and a refutation g of B.',
      term: [
        { t: 'λf. λg. ', kind: 'new' },
        { t: '□', kind: 'hole' },
      ],
      note: 'Remaining hole : ¬(A + B). One assumption, two named parts.',
    },
    {
      sentence:
        'A refutation of “A or B” is a function: it eats any proof x of A + B and must produce absurdity.',
      term: [
        { t: 'λf. λg. ' },
        { t: 'λx. ', kind: 'new' },
        { t: '□', kind: 'hole' },
      ],
      note: 'Remaining hole : 𝟘 (the empty type). We must reach a contradiction.',
    },
    {
      sentence:
        'Every element of A + B was built by exactly one constructor: it is inl(a) or inr(b). Case on x — the hole forks in two.',
      term: [
        { t: 'λf. λg. λx. ' },
        { t: 'case x of', kind: 'new' },
        { t: '\n  inl(a) → ' },
        { t: '□', kind: 'hole' },
        { t: '\n  inr(b) → ' },
        { t: '□', kind: 'hole' },
      ],
      note: 'Two holes now, both of type 𝟘 — one per constructor.',
    },
    {
      sentence:
        'First case: a proves A, but f refutes A. Applying f to a produces the absurdity we need.',
      term: [
        { t: 'λf. λg. λx. case x of' },
        { t: '\n  inl(a) → ' },
        { t: 'f(a)', kind: 'new' },
        { t: '\n  inr(b) → ' },
        { t: '□', kind: 'hole' },
      ],
      note: 'Application closes a hole. One left.',
    },
    {
      sentence: 'Second case: the same move on the other side — apply g to b.',
      term: [
        { t: 'λf. λg. λx. case x of' },
        { t: '\n  inl(a) → f(a)' },
        { t: '\n  inr(b) → ' },
        { t: 'g(b)', kind: 'new' },
      ],
      note: 'No holes remain.',
    },
  ],
  outcome: 'proved',
  outcomeText:
    'No holes left — the finished term IS the proof. Every English sentence became a piece of syntax.',
};

const CONVERSE: Script = {
  id: 'converse',
  tabLabel: 'Stuck: ¬(A × B) → ¬A + ¬B',
  goal: '¬(A × B) → ¬A + ¬B',
  goalGloss:
    'If “A and B” is refutable, then A is refutable or B is refutable. Classically true — watch what happens here.',
  initial: [{ t: '□', kind: 'hole' }],
  steps: [
    {
      sentence: 'Assume the hypothesis: h refutes the pair type A × B.',
      term: [
        { t: 'λh. ', kind: 'new' },
        { t: '□', kind: 'hole' },
      ],
      note: 'Remaining hole : ¬A + ¬B. So far so good.',
    },
    {
      sentence:
        'To build an element of a sum type you must pick a constructor: inl or inr. Nothing in h tells us which — but let us try the left.',
      term: [
        { t: 'λh. ' },
        { t: 'inl(', kind: 'new' },
        { t: '□', kind: 'hole' },
        { t: ')', kind: 'new' },
      ],
      note: 'Remaining hole : ¬A. We have committed to refuting A.',
    },
    {
      sentence:
        'So assume a : A and hunt for absurdity. Our only weapon is h — but h only fires when fed a complete pair (a, b), and no b : B exists anywhere in scope.',
      term: [
        { t: 'λh. inl(' },
        { t: 'λa. h((a, ', kind: 'new' },
        { t: '□', kind: 'dead' },
        { t: '))', kind: 'new' },
        { t: ')' },
      ],
      note: 'Dead hole : B — with only a : A and h in scope, nothing can fill it.',
    },
    {
      sentence:
        'Back up and try the right side instead. The same wall, mirrored: now we would need an a : A that we do not have.',
      term: [
        { t: 'λh. ' },
        { t: 'inr(', kind: 'new' },
        { t: 'λb. h((', kind: 'new' },
        { t: '□', kind: 'dead' },
        { t: ', b))', kind: 'new' },
        { t: ')', kind: 'new' },
      ],
      note: 'Dead hole : A. Both branches dead-end.',
    },
  ],
  outcome: 'stuck',
  outcomeText:
    'Stuck. A proof of an “or” must say which side holds, and ¬(A × B) never decides. This direction has no proof term — constructive logic keeps the information classical logic throws away.',
};

const SCRIPTS: Script[] = [FORWARD, CONVERSE];

const SEG_CLASS: Record<SegKind, string> = {
  plain: 'text-gray-300',
  new: 'text-violet-300 bg-violet-500/15 rounded-sm',
  hole: 'text-amber-300 bg-amber-500/15 rounded-sm px-0.5',
  dead: 'text-red-300 bg-red-500/25 rounded-sm px-0.5',
};

/**
 * A proof-assistant storyboard for the constructive de Morgan law (HoTT book
 * section 1.11). Clicking each English sentence fills a hole in the growing
 * proof term; the converse tab runs into a hole that cannot be filled.
 */
export function HoleFillingProof({ className = '' }: { className?: string }) {
  const [scriptId, setScriptId] = useState<'forward' | 'converse'>('forward');
  const [done, setDone] = useState(0);

  const script = SCRIPTS.find((s) => s.id === scriptId) ?? FORWARD;
  const finished = done === script.steps.length;
  const current = done === 0 ? null : script.steps[done - 1];
  const term = current ? current.term : script.initial;

  const selectScript = (id: 'forward' | 'converse') => {
    setScriptId(id);
    setDone(0);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {SCRIPTS.map((s) => (
          <ToggleButton
            pressed={scriptId === s.id}
            onPressedChange={() => selectScript(s.id)}
            size="default"
            key={s.id}
            className="font-mono"
          >
            {s.tabLabel}
          </ToggleButton>
        ))}
        <ActionButton onClick={() => setDone(0)} size="default" disabled={done === 0}>
          Reset
        </ActionButton>
      </div>

      <div className="rounded-md border border-violet-200 dark:border-violet-900 bg-violet-50/60 dark:bg-violet-950/30 px-4 py-3">
        <div className="text-xs uppercase tracking-wide text-module mb-1">
          Goal
        </div>
        <div className="font-mono text-sm text-module">{script.goal}</div>
        <p className="text-xs text-muted-foreground mt-1">{script.goalGloss}</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* English proof, sentence by sentence */}
        <div className="flex-1 space-y-2">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">
            The proof in English &mdash; click each sentence
          </div>
          {script.steps.map((step, i) => {
            const isDone = i < done;
            const isNext = i === done;
            return (
              <button
                key={i}
                onClick={() => isNext && setDone(done + 1)}
                disabled={!isNext}
                className={`w-full text-left text-sm rounded-md border px-3 py-2 transition-colors ${
                  isDone
                    ? 'border-primary/30 bg-primary/10 text-foreground/80'
                    : isNext
                      ? 'border-violet-500 bg-card text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40 cursor-pointer shadow-sm'
                      : 'border-border bg-muted/50 text-muted-foreground'
                }`}
              >
                <span
                  className={`font-mono text-xs mr-2 ${
                    isDone
                      ? 'text-violet-500 dark:text-violet-400'
                      : isNext
                        ? 'text-module'
                        : 'text-gray-400 dark:text-gray-600'
                  }`}
                >
                  {isDone ? '✓' : `${i + 1}.`}
                </span>
                {step.sentence}
              </button>
            );
          })}
        </div>

        {/* The growing proof term */}
        <div className="flex-1 space-y-2">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">
            The proof term &mdash; holes are &#9633;
          </div>
          <div className="rounded-lg border border-border bg-gray-950 p-4 min-h-[150px]">
            <pre className="font-mono text-sm leading-relaxed whitespace-pre-wrap">
              {term.map((seg, i) => (
                <span key={`${done}-${i}`} className={SEG_CLASS[seg.kind ?? 'plain']}>
                  {seg.t}
                </span>
              ))}
            </pre>
            {current?.note && (
              <div className="mt-3 text-xs text-gray-400 border-t border-gray-800 pt-2">
                {current.note}
              </div>
            )}
            {done === 0 && (
              <div className="mt-3 text-xs text-gray-500">
                One hole, whose type is the whole theorem. Filling it completely is proving the
                theorem.
              </div>
            )}
          </div>

          {finished && (
            <div
              className={`rounded-md border px-4 py-3 text-sm ${
                script.outcome === 'proved'
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300'
              }`}
            >
              <span className="font-semibold">
                {script.outcome === 'proved' ? 'Proved. ' : 'Unprovable. '}
              </span>
              {script.outcomeText}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
