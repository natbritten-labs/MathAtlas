'use client';

import React, { useMemo, useState } from 'react';
import { leanSteps } from '@/lib/schanuel/hunter';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, Plot, signed, Stat, Verdict } from '../shared/Kit';
import { INK } from '../shared/palette';

const NUMBERS = [
  { id: 'pi', label: 'π', v: Math.PI },
  { id: 'e', label: 'e', v: Math.E },
  { id: 'root', label: '√2', v: Math.SQRT2 },
  { id: 'golden', label: 'golden ratio', v: (1 + Math.sqrt(5)) / 2 },
  { id: 'fraction', label: '19/7', v: 19 / 7 },
];
/** The smallest case of the hunt: a lattice in the plane, straightened one move at a time. */
export function LeanTheLattice() {
  const [id, setId] = useState('pi');
  const [size, setSize] = useState(100);
  const [step, setStep] = useState(1);
  const alpha = NUMBERS.find((n) => n.id === id)!;
  const steps = useMemo(() => leanSteps(alpha.v, size), [alpha, size]);
  const k = Math.min(step, steps.length - 1);
  const { basis: [a, b], what, times } = steps[k];
  const long = Math.max(Math.hypot(...a), Math.hypot(...b));
  const half = long * 1.12;
  const points = useMemo(() => {
    const out: [number, number][] = [];
    for (let q = -Math.floor(half); q <= half && out.length < 6000; q++) {
      const base = size * (q * alpha.v - Math.round(q * alpha.v));
      for (let j = -Math.floor(half / size) - 1; j <= half / size + 1; j++) if (Math.abs(base + j * size) <= half) out.push([q, base + j * size]);
    }
    return out;
  }, [alpha, half, size]);
  const last = k === steps.length - 1;
  const [q, p] = [Math.abs(a[0]), Math.abs(Math.round(a[0] * alpha.v - a[1] / size))];
  const arrow = (v: readonly [number, number], colour: string, s: { x: (n: number) => number; y: (n: number) => number }) => <g><line x1={s.x(0)} y1={s.y(0)} x2={s.x(v[0])} y2={s.y(v[1])} stroke={colour} strokeWidth={3.5} /><circle cx={s.x(v[0])} cy={s.y(v[1])} r={6} fill={colour} stroke={INK.background} strokeWidth={1.5} /></g>;
  return (
    <DemoFrame>
      <Board>
        <Plot height={360} left={44} label={`A lattice with two basis vectors, ${last ? 'fully straightened' : `after ${k} moves`}`} x={[-half, half]} y={[-half, half]} xLabel="q" yLabel={`${size} × (q·${alpha.label} − p)`}>
          {(s) => (
            <g>
              <polygon points={[[0, 0], a, [a[0] + b[0], a[1] + b[1]], b].map(([x, y]) => `${s.x(x)},${s.y(y)}`).join(' ')} fill={INK.input} opacity={0.18} clipPath="url(#lean-window)" />
              <clipPath id="lean-window"><rect x={s.box.left} y={s.box.top} width={s.box.right - s.box.left} height={s.box.bottom - s.box.top} /></clipPath>
              {points.map(([x, y]) => <circle key={`${x},${y.toFixed(3)}`} cx={s.x(x)} cy={s.y(y)} r={points.length > 900 ? 1 : 2.2} fill={INK.slate} opacity={0.75} />)}
              {arrow(b, INK.other, s)}
              {arrow(a, INK.path, s)}
            </g>
          )}
        </Plot>
        <Key items={[[INK.path, 'first vector'], [INK.other, 'second vector']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Number" value={id} onValueChange={(v) => (setId(v), setStep(0))} options={NUMBERS.map((n) => ({ value: n.id, label: n.label }))} />
        <LabeledSlider label="Stretch factor" value={size} min={20} max={1000} step={10} onValueChange={(v) => (setSize(v), setStep(0))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setStep(k + 1)} disabled={last}>Next move</ActionButton>
          <ActionButton onClick={() => setStep(steps.length - 1)} disabled={last}>Finish</ActionButton>
          <ActionButton onClick={() => setStep(0)} disabled={k === 0}>Start over</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={signed(Math.hypot(...a), 1)} label="length of the first vector" />
          <Stat value={q ? `${p} / ${q}` : 'none yet'} label="fraction it stands for" />
        </div>
        <DemoCallout>
          {last ? (
            <><Verdict good>Done.</Verdict> No arrow in this lattice is shorter than the yellow one. {id === 'fraction' && Math.abs(a[1]) < 1e-6 ? <>It lies flat on the axis, because 7 × 19/7 − 19 is exactly 0. That is a true relation.</> : <>It stands for {p}/{q}, which is a good fit to {alpha.label} for its size: {q} × {alpha.label} − {p} ≈ {signed(a[1] / size, 5)}.</>}</>
          ) : what === 'start' ? (
            <>The two arrows are long and almost parallel. Every dot is a whole-number combination of them, but the short ones are hidden.</>
          ) : what === 'swap' ? (
            <>Swap. The shorter arrow goes first.</>
          ) : (
            <>Subtract {Math.abs(times)} × the yellow arrow {times < 0 ? 'backwards ' : ''}from the pink one. The dots stay where they are, and the pair becomes shorter and more upright.</>
          )}
        </DemoCallout>
        <DemoNote>The violet cell always has the same area, so the short arrows cannot get much shorter than its square root. This is how the hunter gets its bound. With more numbers it works in more dimensions, where the LLL algorithm makes the same two moves.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
