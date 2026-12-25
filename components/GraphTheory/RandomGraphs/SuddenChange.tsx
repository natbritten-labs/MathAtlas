'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { inTheLimit, onsets, scaleOf, type Onset, type Property } from '@/lib/graph-theory/thresholds';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, Key, Legend, PIECES, chart, count, percent, polyline, useCanvas, useSimLoop } from '../shared/kit';

const SIZES = [20, 100, 500] as const;
const TINT = [PIECES[1], PIECES[2], PIECES[0]];
const FULL = 300;
const WHAT: Record<Property, [string, string, number, string]> = {
  joined: ['In one piece', 'p, in units of (ln n)/n', 3, 'The larger the graph, the steeper the rise. For very large graphs it is a jump: just below the threshold the graph is almost surely in pieces, and just above it almost surely whole.'],
  nobodyAlone: ['Nobody alone', 'p, in units of (ln n)/n', 3, 'The curves are nearly the same as for being in one piece. The last obstacle to a whole graph is nearly always a single vertex without a link.'],
  triangle: ['A triangle', 'p, in units of 1/n', 5, 'This one stays gentle. The curves for all sizes lie close together, so the chance goes from small to large over a wide stretch, however large the graph is.'],
  four: ['Four who all know each other', 'p, in units of 1/n to the power 2/3', 4, 'A gentle rise as well. Small patterns like this appear gradually, while properties of the whole graph can switch on suddenly.'],
};

/** The share of trials in which the property had begun by x. */
export const begun = (sorted: readonly number[], x: number) => {
  let [lo, hi] = [0, sorted.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= x) lo = mid + 1;
    else hi = mid;
  }
  return sorted.length ? lo / sorted.length : 0;
};

export function SuddenChange() {
  const box = useRef<HTMLDivElement>(null);
  const [what, setWhat] = useState<Property>('joined');
  const rand = useRef(makeRandom(5));
  const [trials, setTrials] = useState<Onset[][]>(() => SIZES.map((n) => Array.from({ length: n > 200 ? 4 : 40 }, () => onsets(n, rand.current))));
  const [run, setRun] = useState(true);
  const done = trials.map((t) => t.length);
  useSimLoop(() => {
    // As many graphs as fit in a small part of a frame.
    const until = performance.now() + 9;
    const add: Onset[][] = SIZES.map(() => []);
    do {
      const least = SIZES.map((_, i) => done[i] + add[i].length).reduce((b, c, i, all) => (c < all[b] ? i : b), 0);
      if (done[least] + add[least].length >= FULL) break;
      add[least].push(onsets(SIZES[least], rand.current));
    } while (performance.now() < until);
    if (add.every((a) => !a.length)) setRun(false);
    else setTrials(trials.map((t, i) => [...t, ...add[i]]));
  }, run, box);
  const [, axis, wide, say] = WHAT[what];
  const canvas = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [0, wide], y: [0, 1], xName: axis, yName: 'share of graphs that have it', yTicks: [0, 0.25, 0.5, 0.75, 1], fmtY: (v) => percent(v, 0) });
    const xs = Array.from({ length: 401 }, (_, i) => (wide * i) / 400);
    ctx.setLineDash([5, 5]);
    polyline(ctx, xs.map((x): [number, number] => [plot.x(x), plot.y(inTheLimit(what, x))]), INK.exact, 1.3);
    ctx.setLineDash([]);
    SIZES.forEach((n, i) => {
      const s = trials[i].map((o) => o[what] / scaleOf(what, n)).sort((a, b) => a - b);
      polyline(ctx, xs.map((x): [number, number] => [plot.x(x), plot.y(begun(s, x))]), TINT[i], 2.5);
    });
  }, [trials, what, wide, axis]);
  const large = trials[2];
  const together = large.filter((o) => o.joined === o.nobodyAlone).length;
  const width = (i: number) => {
    const s = trials[i].map((o) => o[what] / scaleOf(what, SIZES[i])).sort((a, b) => a - b);
    return s.length ? s[Math.floor(0.9 * (s.length - 1))] - s[Math.floor(0.1 * (s.length - 1))] : 0;
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas ref={canvas} role="img" aria-label={`Share of random graphs that have the property, by the chance of an edge, for ${SIZES.join(', ')} vertices.`} className="block h-[320px] w-full sm:h-[420px]" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          {SIZES.map((n, i) => <Key key={n} colour={TINT[i]}>{n} vertices</Key>)}
          <Key colour={INK.exact} dashed>as n grows without end</Key>
        </Legend>
        <OptionGroup aria-label="Property" value={what} onValueChange={setWhat} options={(Object.keys(WHAT) as Property[]).map((k) => ({ value: k, label: WHAT[k][0] }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setTrials(SIZES.map(() => [])), setRun(true))}>Start again with new graphs</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(done.reduce((a, b) => a + b, 0))} label={`random graphs drawn, of ${count(FULL * SIZES.length)}`} />
          <DemoStat value={width(2).toFixed(2)} label={`width of the change with ${SIZES[2]} vertices, against ${width(0).toFixed(2)} with ${SIZES[0]}`} />
          <DemoStat value={large.length ? percent(together / large.length, 0) : '—'} label={`with ${SIZES[2]} vertices became whole at the very edge that ended loneliness`} />
        </div>
        <DemoCallout>{say}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
