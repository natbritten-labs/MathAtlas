'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FUNCTIONS, bestDelta, findFunction, violations } from '@/lib/topology/epsilonDelta';
import { INK } from '../shared/palette';

/**
 * The ε–δ game. The reader picks a point and an ε, then proposes a δ; the page marks every point
 * within δ whose value misses the ε-band, and separately searches for the largest δ that works.
 */

const W = 480;
const H = 300;
const PAD = 28;

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** A short number: three decimals, or m × 10⁻ᵏ when it is tiny. */
function fmt(x: number): string {
  if (x === 0) return '0';
  if (Math.abs(x) >= 1e-3) return x.toFixed(3);
  const k = Math.ceil(-Math.log10(Math.abs(x)));
  const m = x * 10 ** k;
  return `${m.toFixed(1)}×10⁻${String(k).replace(/\d/g, (c) => SUPERSCRIPT[Number(c)])}`;
}

export function EpsilonDeltaGame() {
  const [id, setId] = useState('jump');
  const fn = findFunction(id);
  const [lo, hi] = fn.domain;
  const [x0Raw, setX0] = useState(0);
  // Rounded to the slider's step, so x₀ = 0 is exactly 0.
  const x0 = Math.round(Math.min(hi, Math.max(lo, x0Raw)) * 100) / 100;
  const [eps, setEps] = useState(0.3);
  const [delta, setDelta] = useState(0.2);
  const y0 = fn.f(x0);

  const best = useMemo(() => bestDelta(fn, x0, eps), [fn, x0, eps]);
  const bad = useMemo(() => violations(fn, x0, eps, delta), [fn, x0, eps, delta]);

  const samples = useMemo(() => {
    const pts: [number, number][] = [];
    const steps = id === 'sin-inv' ? 4000 : 600;
    for (let k = 0; k <= steps; k++) {
      const x = lo + ((hi - lo) * k) / steps;
      pts.push([x, fn.f(x)]);
    }
    return pts;
  }, [fn, id, lo, hi]);
  const ys = samples.map(([, y]) => y);
  const yMin = Math.min(...ys, y0 - eps) - 0.2;
  const yMax = Math.max(...ys, y0 + eps) + 0.2;
  const sx = (x: number) => PAD + ((x - lo) / (hi - lo)) * (W - 2 * PAD);
  const sy = (y: number) => H - PAD - ((y - yMin) / (yMax - yMin)) * (H - 2 * PAD);
  // Break the polyline at jumps so a discontinuity is drawn as a gap.
  const pathD = samples
    .map(([x, y], k) => {
      const jump = k > 0 && Math.abs(y - samples[k - 1][1]) > 0.5 && fn.discontinuities.some((d) => d > samples[k - 1][0] && d <= x);
      return `${k === 0 || jump ? 'M' : 'L'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`;
    })
    .join(' ');
  const works = bad.length === 0 && delta > 0;
  const atDiscontinuity = fn.discontinuities.includes(x0);

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Graph of ${fn.label} near x = ${x0.toFixed(2)}, with a band of half-height ε = ${eps.toFixed(2)} and a strip of half-width δ = ${delta.toFixed(3)}.`}>
          <rect x={PAD} y={sy(y0 + eps)} width={W - 2 * PAD} height={Math.max(0, sy(y0 - eps) - sy(y0 + eps))} fill="rgba(52, 211, 153, 0.14)" />
          <rect x={sx(x0 - delta)} y={PAD} width={Math.max(0, sx(x0 + delta) - sx(x0 - delta))} height={H - 2 * PAD} fill="rgba(56, 189, 248, 0.14)" />
          {!best.unbounded && best.delta > 0 && (
            <g stroke={INK.path} strokeDasharray="4 4" strokeWidth={1}>
              <line x1={sx(x0 - best.delta)} x2={sx(x0 - best.delta)} y1={PAD} y2={H - PAD} />
              <line x1={sx(x0 + best.delta)} x2={sx(x0 + best.delta)} y1={PAD} y2={H - PAD} />
            </g>
          )}
          <line x1={PAD} x2={W - PAD} y1={sy(0)} y2={sy(0)} stroke={INK.grid} />
          <line x1={sx(0)} x2={sx(0)} y1={PAD} y2={H - PAD} stroke={INK.grid} />
          <path d={pathD} fill="none" stroke={INK.space} strokeWidth={id === 'sin-inv' ? 0.8 : 2} />
          {bad.slice(0, 300).map((x, k) => (
            <circle key={k} cx={sx(x)} cy={sy(fn.f(x))} r={2.2} fill={INK.closed} />
          ))}
          <circle cx={sx(x0)} cy={sy(y0)} r={5} fill={INK.highlight} />
          <text x={PAD} y={16} fontSize={11} fill={INK.dim}>
            y = {fn.label}
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Function" options={FUNCTIONS.map((f) => ({ value: f.id, label: f.label }))} value={id} onValueChange={(v) => setId(v)} />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Point x₀" value={x0} min={lo} max={hi} step={0.01} displayValue={x0.toFixed(2)} onValueChange={setX0} />
          <LabeledSlider label="ε (green band)" value={eps} min={0.01} max={1} step={0.01} displayValue={eps.toFixed(2)} onValueChange={setEps} />
          <LabeledSlider label="Your δ (blue strip)" value={delta} min={0} max={1} step={0.001} displayValue={delta.toFixed(3)} onValueChange={setDelta} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(y0)} label="f(x₀)" />
          <DemoStat value={bad.length} label="Points in your strip outside the band" alarming={bad.length > 0} />
          <DemoStat value={best.unbounded ? 'any' : fmt(best.delta)} label="Largest δ that works (dashed)" tone={best.delta > 0 || best.unbounded ? 'emerald' : 'rose'} />
          <DemoStat value={works ? 'yes' : 'no'} label="Does your δ work?" tone={works ? 'emerald' : undefined} alarming={!works} />
        </div>
        <DemoCallout tone={works ? 'emerald' : best.delta === 0 && !best.unbounded ? 'rose' : undefined}>
          {best.delta === 0 && !best.unbounded ? (
            <>
              No δ works here. However narrow the blue strip, the graph inside it leaves the green band: the search found failures at distance{' '}
              {best.witness !== null ? fmt(Math.abs(best.witness - x0)) : '0'} from x₀, the finest it looks. {id === 'sin-inv' ? 'sin(1/x) swings between −1 and 1 infinitely often on every interval around 0.' : 'The jump is bigger than ε.'} So f is not
              continuous at x₀ = {x0.toFixed(2)}{atDiscontinuity ? '' : ' (or ε is smaller than the search can resolve)'}.
            </>
          ) : works ? (
            <>
              Your δ works: every point of the graph inside the blue strip stays inside the green band. The largest that works is {best.unbounded ? 'as wide as the window' : fmt(best.delta)}.
              Now shrink ε. Continuity at x₀ means you can always answer with some δ, however small ε is.
            </>
          ) : (
            <>
              Your δ is too wide: {bad.length} sampled point{bad.length === 1 ? '' : 's'} of the graph in the strip (rose) miss the band. A δ of at most {fmt(best.delta)}{' '}
              works{atDiscontinuity ? ' for this ε, but try a smaller ε at this jump' : ''}.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The largest δ is found numerically: the page scans outwards from x₀ on a scale that is geometric down to 10⁻⁹ near x₀ and uniform further out, then refines the
          first failure by bisection. It searches the window shown, so “any” means no failure was found inside it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
