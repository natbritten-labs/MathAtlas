'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { TextField } from '@/components/Algorithms/shared/TextField';
import { StepControls } from '@/components/Algorithms/shared/StepControls';
import { useStepper } from '@/components/Algorithms/shared/useStepper';
import { matchBrackets } from '@/lib/data-structures/stacks-queues';
import { INK } from '../shared/palette';

const PRESETS = [
  { label: 'Balanced code', text: 'f(a[i], {x: g(b[j])})' },
  { label: 'Crossed', text: '([)]' },
  { label: 'Left open', text: 'if (x[0] > 1 {' },
  { label: 'Deep', text: '((([[[{{{}}}]]])))' },
];

/** Check brackets with a stack: push each opener; a closer must match the opener on top. */
export function BracketDemo() {
  const [text, setText] = useState(PRESETS[0].text);
  const t = text.slice(0, 80);
  const run = useMemo(() => matchBrackets(t), [t]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run.steps.length, run, 3);
  const k = stepper.step;
  const st = k > 0 ? run.steps[k - 1] : null;
  const stack = st ? st.stack : [];
  const done = stepper.finished;
  // Pairs matched so far, for colouring.
  const matched = new Set<number>();
  const open: number[] = [];
  for (const s of run.steps.slice(0, k)) {
    if (s.action === 'push') open.push(s.index);
    if (s.action === 'pop') {
      matched.add(s.index);
      matched.add(open.pop()!);
    }
  }
  const colour = (i: number) => {
    if (st && i === st.index) return st.action === 'mismatch' || st.action === 'unexpected' ? INK.wrong : INK.current;
    if (done && run.error && run.error.kind === 'unclosed' && stack.includes(i)) return INK.wrong;
    if (matched.has(i)) return INK.done;
    if (stack.includes(i)) return INK.item;
    return INK.dim;
  };
  let callout: string;
  if (!st) callout = 'Read left to right. Each opening bracket is pushed onto the stack; each closing bracket must match the one on top.';
  else if (st.action === 'push') callout = `“${st.char}” opens: push it. The stack holds ${st.stack.length} open bracket${st.stack.length === 1 ? '' : 's'}, innermost on top.`;
  else if (st.action === 'pop') callout = `“${st.char}” matches the opener on top of the stack: pop it. ${st.stack.length} still open.`;
  else if (st.action === 'mismatch') callout = `“${st.char}” cannot close “${t[st.stack[st.stack.length - 1]]}”, the innermost open bracket: the brackets cross. Error at position ${st.index}.`;
  else callout = `“${st.char}” has nothing to close: the stack is empty. Error at position ${st.index}.`;
  if (done) {
    if (run.ok) callout = `Balanced. The stack was never more than ${run.maxDepth} deep and ends empty.`;
    else if (run.error?.kind === 'unclosed') callout = `The text ends with ${stack.length} bracket${stack.length === 1 ? '' : 's'} still open (red). The first one never closed is at position ${stack[0]}.`;
  }
  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-3 sm:grid-cols-[1fr_auto]" style={{ background: INK.background }}>
        <div className="break-all font-mono text-lg leading-relaxed" aria-label="The text, coloured by bracket state">
          {[...t].map((c, i) => (
            <span key={i} style={{ color: colour(i), fontWeight: '([{}])'.includes(c) ? 700 : 400 }}>
              {c}
            </span>
          ))}
        </div>
        <div className="flex min-h-[7rem] min-w-[5rem] flex-col-reverse items-center justify-start gap-1 rounded border p-2" style={{ borderColor: INK.grid }} aria-label="The stack">
          <span className="text-[10px]" style={{ color: INK.faint }}>
            bottom
          </span>
          {stack.slice(-8).map((i, j) => (
            <span key={j} className="w-12 rounded text-center font-mono text-sm font-bold" style={{ background: INK.item, color: INK.background }}>
              {t[i]} <span className="text-[10px] opacity-70">@{i}</span>
            </span>
          ))}
          {stack.length > 8 && <span className="text-[10px]" style={{ color: INK.dim }}>+{stack.length - 8} below</span>}
        </div>
      </div>
      <DemoControls>
        <TextField label="Text to check (up to 80 characters)" value={text} onChange={setText} maxLength={80} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setText(p.text)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <StepControls stepper={stepper} label="brackets" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={stack.length} label="on the stack now" />
          <DemoStat value={run.maxDepth} label="deepest nesting" />
          <DemoStat value={done ? (run.ok ? 'balanced' : 'error') : '…'} label="verdict" alarming={done && !run.ok} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Green: matched pairs. Cyan: open brackets on the stack. Red: the error. Characters other than brackets are skipped.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
