'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { StepControls } from '@/components/Algorithms/shared/StepControls';
import { useStepper } from '@/components/Algorithms/shared/useStepper';
import { brent, floyd, rhoShape } from '@/lib/data-structures/linked-list';
import { INK } from '../shared/palette';

/**
 * A list whose last node points back into the middle: a tail of μ nodes and a cycle of λ.
 * Floyd's tortoise moves one node a step and the hare two; inside the cycle the hare gains one
 * node a step, so they must meet.
 */
export function FloydDemo() {
  const [mu, setMu] = useState(6);
  const [lambda, setLambda] = useState(9);
  const next = useMemo(() => rhoShape(mu, lambda), [mu, lambda]);
  const run = useMemo(() => floyd((x) => next[x], 0), [next]);
  const b = useMemo(() => brent((x) => next[x], 0), [next]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run.steps.length, run, 2);
  const k = stepper.step;
  const st = k > 0 ? run.steps[k - 1] : null;
  const N = mu + lambda;
  let callout: string;
  if (!st) callout = `A tail of ${mu} node${mu === 1 ? '' : 's'} runs into a loop of ${lambda}. Following pointers never reaches null. Can we tell, using only two pointers and no record of where we have been?`;
  else if (st.phase === 'meet')
    callout =
      st.tortoise === st.hare
        ? `They meet at node ${st.tortoise}, inside the loop. Now put the tortoise back at the head and move both one step at a time.`
        : `The tortoise (green) moves one node, the hare (pink) two. ${st.tortoise >= mu ? `Both are in the loop, and the hare closes the gap by one node each step.` : 'The tortoise has not reached the loop yet.'}`;
  else if (st.phase === 'find-start')
    callout =
      st.tortoise === st.hare
        ? `They meet again at node ${st.tortoise}: exactly where the loop starts, after μ = ${run.mu} steps. One more lap measures the loop.`
        : 'Both move one step at a time now. The distance from the head to the loop’s start equals the distance from the meeting point onward to it, modulo the loop length.';
  else callout = stepper.finished ? `Found: tail μ = ${run.mu}, loop λ = ${run.lambda}, with ${run.evaluations} pointer follows and two variables of memory. Brent’s method needs ${b.evaluations}.` : 'The hare walks once round the loop to measure λ.';
  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.min(320, Math.max(220, w * 0.55))} label={`A list with a tail of ${mu} and a loop of ${lambda}`}>
          {(w, h) => {
            const R = Math.min(h * 0.36, w * 0.22);
            const cx = w - R - 24;
            const cy = h / 2;
            const tailStep = mu ? Math.min(40, (cx - R - 20) / mu) : 0;
            const pos = (i: number): [number, number] => {
              if (i < mu) return [cx - R - (mu - i) * tailStep, cy];
              const a = Math.PI + ((i - mu) / lambda) * 2 * Math.PI;
              return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
            };
            const r = Math.max(5, Math.min(11, tailStep * 0.38 || 11, ((2 * Math.PI * R) / Math.max(1, lambda)) * 0.38));
            return (
              <g>
                {Array.from({ length: N }, (_, i) => {
                  const [x1, y1] = pos(i);
                  const [x2, y2] = pos(next[i]);
                  return <line key={`l${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.axis} strokeWidth={1.5} />;
                })}
                {Array.from({ length: N }, (_, i) => {
                  const [x, y] = pos(i);
                  const t = st && st.tortoise === i;
                  const hh = st && st.hare === i;
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r={r} fill={t && hh ? INK.current : t ? INK.done : hh ? INK.pointer : i === mu ? INK.special : INK.item} stroke={INK.background} />
                      {r >= 9 && (
                        <text x={x} y={y + 3.5} textAnchor="middle" fontSize={10} fill={INK.background} fontWeight={600}>
                          {i}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Tail length μ" value={mu} min={0} max={30} onValueChange={setMu} />
          <LabeledSlider label="Loop length λ" value={lambda} min={1} max={40} onValueChange={setLambda} />
        </div>
        <StepControls stepper={stepper} label="steps" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={st ? st.phase.replace('-', ' ') : 'start'} label="phase" />
          <DemoStat value={run.evaluations} label="pointer follows (Floyd)" />
          <DemoStat value={b.evaluations} label="pointer follows (Brent)" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Green: tortoise. Pink: hare. Yellow: both on one node. Violet: the node where the loop begins. Remembering every node visited would also work, but needs memory for μ + λ nodes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
