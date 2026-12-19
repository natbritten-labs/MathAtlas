'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { runChain, undoChain, type Op } from '@/lib/functions/inverse';
import { INK } from '../shared/palette';
import { Stage } from '../shared/ui';

const CHOICES: Op[] = [
  { kind: 'add', by: 3 },
  { kind: 'add', by: -5 },
  { kind: 'times', by: 2 },
  { kind: 'times', by: -0.5 },
  { kind: 'cube', by: 0 },
  { kind: 'square', by: 0 },
  { kind: 'reciprocal', by: 0 },
  { kind: 'exp2', by: 0 },
];
const DO = ({ kind, by }: Op) =>
  ({ add: by < 0 ? `subtract ${show(-by)}` : `add ${show(by)}`, times: `multiply by ${show(by)}`, cube: 'cube', square: 'square', reciprocal: 'one over it', exp2: '2 to that power' })[kind];
const UNDO = ({ kind, by }: Op) =>
  ({ add: by < 0 ? `add ${show(-by)}` : `subtract ${show(by)}`, times: `divide by ${show(by)}`, cube: 'cube root', square: 'square root', reciprocal: 'one over it', exp2: 'logarithm, base 2' })[kind];
const EXAMPLES: { label: string; ops: Op[]; x: number }[] = [
  { label: 'Celsius to Fahrenheit', ops: [{ kind: 'times', by: 1.8 }, { kind: 'add', by: 32 }], x: 20 },
  { label: 'With a square', ops: [{ kind: 'add', by: -5 }, { kind: 'square', by: 0 }, { kind: 'times', by: 2 }], x: 8 },
];
const MOST = 5;

function Row({ values, names, colour, label }: { values: number[]; names: string[]; colour: string; label: string }) {
  return (
    <div>
      <p className="mb-1.5 text-xs opacity-70">{label}</p>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
        {values.map((v, i) => (
          <React.Fragment key={i}>
            {i > 0 && (
              <span className="rounded border px-2 py-1 text-xs" style={{ borderColor: colour, color: colour }}>
                {names[i - 1]}
              </span>
            )}
            <span className="font-mono" style={{ color: i === 0 ? INK.input : i === values.length - 1 ? INK.output : INK.text }}>
              {show(v, 5)}
            </span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

/** Undo a chain of steps: each step reversed, last one first. */
export function UndoTheChain() {
  const [ops, setOps] = useState<Op[]>(EXAMPLES[0].ops);
  const [x, setX] = useState(EXAMPLES[0].x);
  const there = runChain(ops, x);
  const end = there[there.length - 1];
  const back = Number.isFinite(end) ? undoChain(ops, end) : [];
  const home = back[back.length - 1];
  const jammed = ops.some((op, i) => op.kind === 'reciprocal' && there[i] === 0);
  const returned = Number.isFinite(home) && Math.abs(home - x) < 1e-6 * Math.max(1, Math.abs(x));
  const lost = ops.findIndex((op, i) => op.kind === 'square' && there[i] < 0);
  // With no sign lost, only rounding or overflow along the way can spoil the trip back.
  const safe = Number.isFinite(end) && (returned || (lost >= 0 && there.every((v) => Math.abs(v) < 1e12 && (v === 0 || Math.abs(v) > 1e-12))));
  return (
    <DemoFrame>
      <Stage className="space-y-4">
        <Row values={there} names={ops.map(DO)} colour={INK.f} label="There" />
        {safe ? <Row values={back} names={[...ops].reverse().map(UNDO)} colour={INK.g} label="And back" /> : <p className="text-sm opacity-70">{jammed ? 'One of the steps has no value here, so there is nothing to bring back.' : 'The numbers have become too large or too small for a computer to bring back exactly.'}</p>}
      </Stage>
      <DemoControls>
        <LabeledSlider label="Start with" value={x} min={-10} max={40} displayValue={show(x)} onValueChange={setX} tone="amber" />
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Add a step</p>
          <div className="flex flex-wrap gap-2">
            {CHOICES.map((op) => (
              <ActionButton key={DO(op)} onClick={() => setOps([...ops, op])} disabled={ops.length >= MOST}>
                {DO(op)}
              </ActionButton>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t pt-3">
          <ActionButton onClick={() => setOps(ops.slice(0, -1))} disabled={ops.length === 0}>
            Remove the last step
          </ActionButton>
          {EXAMPLES.map((e) => (
            <ActionButton
              key={e.label}
              onClick={() => {
                setOps(e.ops);
                setX(e.x);
              }}
            >
              {e.label}
            </ActionButton>
          ))}
        </div>
        <DemoCallout tone={lost >= 0 ? 'rose' : undefined}>
          {ops.length === 0
            ? 'With no steps there is nothing to undo.'
            : jammed
              ? 'Dividing by zero has no answer, so this start does not survive the chain.'
              : !safe
                ? 'Take a step or two away, or start nearer to 1, to see the way back.'
                : lost >= 0 && !returned
                  ? `Going back gave ${show(home)} instead of ${show(x)}. Squaring turned ${show(there[lost])} into ${show(there[lost + 1])}, which also comes from ${show(-there[lost])}, and the square root has to pick the positive one. Squaring forgets the sign.`
                  : `Every step is undone, and the last one done is the first one undone${returned ? `, so ${show(end, 5)} comes back to ${show(x)}` : ''}.`}
        </DemoCallout>
        <DemoNote>Up to {MOST} steps. Numbers are shown to five figures.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
