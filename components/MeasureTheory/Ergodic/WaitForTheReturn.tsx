'use client';

import React, { useMemo, useState } from 'react';
import { returns, shuffle, type Shuffle } from '@/lib/measure-theory/ergodic';
import { Board, axes, box, type Pen } from '../shared/Board';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, clamp, count, disc, fmt, label, line } from '../shared/kit';

/** On a grid of this size the cat map has few short cycles, so it comes close to being ergodic. */
const N = 127;
const BINS = 24;

export function WaitForTheReturn() {
  const [kind, setKind] = useState<Exclude<Shuffle, 'baker'>>('cat');
  const [at, setAt] = useState<[number, number]>([0.6, 0.35]);
  const [size, setSize] = useState(0.2);
  const to = useMemo(() => shuffle(kind, N), [kind]);
  const [cx, cy, w] = [Math.floor(at[0] * N), Math.floor(at[1] * N), Math.max(1, Math.round(size * N))];
  const A = useMemo(() => Uint8Array.from(to, (_, i) => Number((((i % N) - cx + N) % N) < w && ((Math.floor(i / N) - cy + N) % N) < w)), [to, cx, cy, w]);
  const r = useMemo(() => returns(to, A), [to, A]);
  const share = r.size / (N * N);
  // Rounded down, so that 100% means all of it.
  const visited = fmt(Math.floor((1000 * r.reached) / (N * N)) / 10, 1);
  const longest = Math.max(...r.times.keys());
  const wide = Math.max(1, Math.ceil(Math.min(longest, 6 * r.mean) / BINS));
  const bars = useMemo(() => {
    const out = Array<number>(BINS + 1).fill(0);
    for (const [t, n] of r.times) out[Math.min(BINS, Math.floor((t - 1) / wide))] += n / r.size;
    return out;
  }, [r, wide]);
  const track = useMemo(() => {
    // From the middle of A until it is back.
    let i = ((cy + (w >> 1)) % N) * N + ((cx + (w >> 1)) % N);
    const out = [i];
    do {
      i = to[i];
      out.push(i);
    } while (!A[i]);
    return out;
  }, [to, A, cx, cy, w]);
  const picture = (pen: Pen) => {
    box(pen, 0, 0, 1, 1, 'rgba(148,163,184,0.07)', INK.axis);
    pen.ctx.save();
    pen.ctx.beginPath();
    pen.ctx.rect(pen.x(0), pen.y(1), pen.x(1) - pen.x(0), pen.y(0) - pen.y(1));
    pen.ctx.clip();
    for (const dx of [0, -1]) for (const dy of [0, -1]) box(pen, cx / N + dx, cy / N + dy, (cx + w) / N + dx, (cy + w) / N + dy, INK.setSoft, INK.set, 1.5);
    pen.ctx.restore();
    const spot = (i: number): [number, number] => [pen.x(((i % N) + 0.5) / N), pen.y((Math.floor(i / N) + 0.5) / N)];
    track.slice(0, 160).forEach((i, k) => {
      if (k && track.length < 40) line(pen.ctx, ...spot(track[k - 1]), ...spot(i), 'rgba(251,191,36,0.3)', 1);
    });
    track.slice(0, 160).forEach((i, k) => disc(pen.ctx, ...spot(i), k === 0 || k === track.length - 1 ? 5 : 2.8, INK.inner));
  };
  const top = Math.max(0.1, ...bars) * 1.12;
  const chart = (pen: Pen) => {
    axes(pen, [0, BINS / 2, BINS], [], { yName: 'share of A, by the time to return', xName: 'steps', fx: (v) => count(v * wide) });
    bars.forEach((v, i) => box(pen, i + 0.08, 0, i + 0.92, v, i === BINS ? INK.muted : INK.mass));
    if (r.mean / wide <= BINS) {
      line(pen.ctx, pen.x(r.mean / wide), pen.top, pen.x(r.mean / wide), pen.bottom, INK.inner, 2);
      label(pen.ctx, `mean ${fmt(r.mean, 1)}`, pen.x(r.mean / wide) + (r.mean / wide > BINS / 2 ? -6 : 6), pen.top + 10, INK.inner, r.mean / wide > BINS / 2 ? 'right' : 'left');
    }
  };
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <Board view={[-0.02, 1.02, -0.02, 1.02]} height={350} even draw={picture} label="A square region A, and one of its points on its way back" handles={[{ id: 'region', label: 'the region A', x: at[0], y: at[1], colour: INK.set, step: 0.02, onMove: (x, y) => setAt([clamp(x, 0, 0.99), clamp(y, 0, 0.99)]) }]} />
        <Board view={[0, BINS + 1, 0, top]} height={350} margin={{ left: 16, right: 16, top: 30, bottom: 42 }} draw={chart} label="How long the points of A take to return" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Map" value={kind} onValueChange={setKind} options={[{ value: 'cat', label: 'Cat map' }, { value: 'shift', label: 'Slide' }, { value: 'shear', label: 'Shear' }]} />
        <LabeledSlider label="Side of A" displayValue={fmt(w / N, 2)} value={size} min={0.02} max={0.9} step={0.01} onValueChange={setSize} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(r.mean, 3)} label="mean time to return" />
          <DemoStat value={fmt(1 / share, 3)} label="1 divided by the size of A" />
          <DemoStat value={count(longest)} label="longest wait" />
          <DemoStat value={`${visited}%`} label="of the square is visited by points of A" />
        </div>
        <DemoCallout>
          Every one of the {count(r.size)} cells of A comes back.{' '}
          {r.reached === N * N
            ? 'The points of A visit the whole square between them, so the mean waiting time is exactly 1 divided by the size of A. The smaller the set, the longer you wait.'
            : `They do not visit the whole square, only ${visited}% of it. So they wait less than 1 divided by the size of A: the mean is that share divided by the size of A.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
