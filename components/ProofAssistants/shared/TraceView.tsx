'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, LabeledSlider } from '@/components/shared/DemoControls';
import type { RuleName } from '@/lib/proof-assistants/kernel';
import type { Trace } from '@/lib/proof-assistants/reduce';
import { Box, useLoop } from './Kit';
import { INK } from './palette';

const SAYS: Partial<Record<RuleName, string>> = {
  compute: 'A function meets its input, and the input goes in wherever the function mentions it.',
  unfold: 'A name is replaced by what it was defined to be.',
  recurse: 'Something is taken apart. The matching case is chosen, and gets the parts.',
};
/** Where the reader is in a run, kept in range when the run changes. */
export function useSteps(trace: { frames: { length: number } }, key: string, opening = 0) {
  const [state, setState] = useState({ key, at: opening });
  const last = trace.frames.length - 1;
  const at = Math.min(state.key === key ? state.at : opening, last);
  return { at, last, set: (n: number) => setState({ key, at: Math.max(0, Math.min(last, n)) }) };
}
type Steps = ReturnType<typeof useSteps>;

export function TraceView({ trace, steps, title }: { trace: Trace; steps: Steps; title: string }) {
  const f = trace.frames[steps.at];
  return (
    <Box tone={INK.picked} title={`${title}: ${steps.at === steps.last ? (trace.finished ? 'finished' : 'stopped at the step limit') : steps.at === 0 ? 'the start' : `after ${steps.at} step${steps.at === 1 ? '' : 's'}`}`}>
      <div className="max-h-56 min-h-24 overflow-y-auto" tabIndex={0} role="region" aria-label={title}>
        <code className="block whitespace-pre-wrap font-mono text-[13px] leading-relaxed" style={{ overflowWrap: 'anywhere' }}>
          {f.before}
          {f.part && <mark className="rounded px-0.5" style={{ background: 'rgba(254, 240, 138, 0.22)', color: INK.picked }}>{f.part}</mark>}
          {f.after}
        </code>
      </div>
      <p className="mt-2 min-h-8 text-xs" style={{ color: INK.dim }}>{f.rule ? SAYS[f.rule] : trace.finished ? 'Nothing is left to compute.' : 'The page stops here, though more could be computed.'}</p>
    </Box>
  );
}
export function StepButtons({ steps }: { steps: Steps }) {
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);
  const running = playing && steps.at < steps.last;
  useLoop(box, running, (dt) => {
    clock.current += dt;
    if (clock.current < 0.7) return;
    clock.current = 0;
    steps.set(steps.at + 1);
    if (steps.at + 1 >= steps.last) setPlaying(false);
  });
  return (
    <div ref={box} className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <ActionButton primary disabled={steps.at >= steps.last} onClick={() => steps.set(steps.at + 1)}>One step</ActionButton>
        <ActionButton disabled={steps.at === 0} onClick={() => steps.set(steps.at - 1)}>Back</ActionButton>
        <ActionButton disabled={steps.at >= steps.last} onClick={() => setPlaying(!running)}>{running ? 'Pause' : 'Run'}</ActionButton>
        <ActionButton disabled={steps.at >= steps.last} onClick={() => steps.set(steps.last)}>To the end</ActionButton>
      </div>
      {steps.last > 0 && <LabeledSlider label="Step" value={steps.at} min={0} max={steps.last} displayValue={`${steps.at} of ${steps.last}`} onValueChange={steps.set} />}
    </div>
  );
}
