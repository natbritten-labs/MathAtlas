'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { SEQUENCES, bolzanoWeierstrass } from '@/lib/topology/compactness';
import { INK } from '../shared/palette';

/**
 * Bolzano–Weierstrass bisection, run on the first N terms of a bounded sequence: halve the
 * interval, keep the half with more of the remaining terms, take the next term in it.
 */

const W = 480;
const H = 260;
const PLOT_R = 400;
const MAX_DOTS = 2500;

export function BolzanoWeierstrass() {
  const [id, setId] = useState('sin');
  const [N, setN] = useState(2000);
  const [steps, setSteps] = useState(6);
  const seq = SEQUENCES.find((s) => s.id === id)!;
  const all = useMemo(() => bolzanoWeierstrass(seq, N, 16), [seq, N]);
  const shown = all.slice(0, steps);
  const last = shown[shown.length - 1];
  const M = seq.bound;
  const sx = (n: number) => 20 + ((n - 1) / Math.max(1, N - 1)) * (PLOT_R - 30);
  const sy = (v: number) => H / 2 - (v / M) * (H / 2 - 16);
  const stride = Math.max(1, Math.ceil(N / MAX_DOTS));
  const dots = useMemo(() => {
    const out: [number, number][] = [];
    for (let n = 1; n <= N; n += stride) out.push([n, seq.term(n)]);
    return out;
  }, [seq, N, stride]);

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`The first ${N} terms of ${seq.label}, with ${shown.length} bisection steps and the chosen subsequence marked.`}>
          <line x1={20} x2={PLOT_R - 10} y1={sy(0)} y2={sy(0)} stroke={INK.grid} />
          {last && <rect x={20} y={sy(last.hi)} width={PLOT_R - 30} height={Math.max(1, sy(last.lo) - sy(last.hi))} fill={INK.highlight} opacity={0.12} />}
          {dots.map(([n, v]) => (
            <circle key={n} cx={sx(n)} cy={sy(v)} r={1.2} fill={INK.space} opacity={0.6} />
          ))}
          <polyline points={shown.map((s) => `${sx(s.index)},${sy(s.value)}`).join(' ')} fill="none" stroke={INK.highlight} strokeWidth={1} opacity={0.7} />
          {shown.map((s, k) => (
            <circle key={k} cx={sx(s.index)} cy={sy(s.value)} r={4} fill={INK.highlight} />
          ))}
          {shown.map((s, k) => (
            <rect key={k} x={PLOT_R + 6 + k * 4.5} y={sy(s.hi)} width={3} height={Math.max(1, sy(s.lo) - sy(s.hi))} fill={INK.path} />
          ))}
          <text x={PLOT_R + 6} y={12} fontSize={9} fill={INK.dim}>
            intervals
          </text>
          <text x={20} y={12} fontSize={9} fill={INK.dim}>
            term aₙ against n, n = 1 … {N}
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Sequence" options={SEQUENCES.map((s) => ({ value: s.id, label: s.label }))} value={id} onValueChange={setId} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Bisection steps" value={steps} min={0} max={16} onValueChange={setSteps} />
          <LabeledSlider label="Terms looked at, N" value={N} min={100} max={20000} step={100} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={last ? `[${last.lo.toFixed(4)}, ${last.hi.toFixed(4)}]` : `[−${M}, ${M}]`} label="Current interval" />
          <DemoStat value={last ? last.value.toFixed(5) : '–'} label="Latest chosen term" />
          <DemoStat value={shown.length ? shown.map((s) => s.index).slice(-4).join(', ') : '–'} label="Its indices (latest four)" />
          <DemoStat value={last ? last.remaining : N} label="Terms left in the kept half" alarming={!!last && last.remaining < 3} />
        </div>
        <DemoCallout>
          {!last ? (
            <>
              Every term lies in [−{M}, {M}]. Halve it: one half must hold infinitely many terms. Add steps to keep halving, choosing a later term each time.
            </>
          ) : all.length < steps ? (
            <>
              After {all.length} steps the kept half had no terms left among the first {N}: a finite list runs out. The theorem’s halves hold infinitely many terms;
              raise N to see further.
            </>
          ) : (
            <>
              After {shown.length} steps the chosen terms (yellow), at indices {shown.map((s) => s.index).slice(-3).join(', ')}, all lie in an interval of width{' '}
              {(last.hi - last.lo).toPrecision(2)}. The intervals are nested and halve each time, so the subsequence is forced to converge
              {id === 'alternating' ? ', here to 1 or −1' : id === 'sin' ? ': sin n comes back near every value in [−1, 1], and bisection picks one' : ''}.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          A computer can only look at finitely many terms, so “the half with infinitely many” becomes “the half with more of the first N terms after the last one chosen”;
          the sequences here spread out evenly enough for that to work. The random sequence is synthetic (a fixed pseudo-random seed).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
