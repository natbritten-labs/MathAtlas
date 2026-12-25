'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { components } from '@/lib/graph-theory/graph';
import { sunflower } from '@/lib/graph-theory/random';
import { growing, inTheLimit, onsets, scaleOf, type Onset, type Property } from '@/lib/graph-theory/thresholds';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, Key, Legend, PIECES, chart, count, disc, label, percent, polyline, several, useCanvas, useSimLoop, valueUnder } from '../shared/kit';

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
  const [at, setAt] = useState(1);
  const c = Math.min(at, wide);
  const [seed, setSeed] = useState(3);
  /** One graph of each size, which gains edges as the line moves. */
  const samples = useMemo(() => {
    const rand = makeRandom(seed);
    return SIZES.map((n) => growing(n, Math.max(...(Object.keys(WHAT) as Property[]).map((k) => WHAT[k][2] * scaleOf(k, n))), rand));
  }, [seed]);
  const seen = useMemo(() => samples.map((g) => {
    const p = c * scaleOf(what, g.n);
    let m = 0;
    while (m < g.edges.length && g.from[m] < p) m++;
    const edges = g.edges.slice(0, m);
    const pattern = what === 'triangle' ? g.triangle : what === 'four' ? g.four : null;
    if (what === 'triangle' || what === 'four') {
      const who = pattern && pattern.from < p ? pattern.who : [];
      return { edges, who, odd: false, said: `${who.length ? 'has' : 'no'} ${what === 'four' ? 'four' : 'triangle'}` };
    }
    const { of, sizes } = components({ n: g.n, edges });
    const main = sizes.indexOf(Math.max(...sizes));
    const who = Array.from(of.keys()).filter((v) => (what === 'joined' ? of[v] !== main : sizes[of[v]] === 1));
    return { edges, who, odd: true, said: what === 'joined' ? several(sizes.length, 'piece') : `${who.length || 'nobody'} alone` };
  }), [samples, what, c]);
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
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(plot.x(c), plot.top);
    ctx.lineTo(plot.x(c), plot.top + plot.height);
    ctx.stroke();
    disc(ctx, plot.x(c), plot.top + plot.height, 5, '#ffffff');
  }, [trials, what, wide, axis, c]);
  const picture = useCanvas((ctx, w, h) => {
    samples.forEach((g, i) => {
      const [x0, y0, r] = [(w * (i + 0.5)) / 3, 22 + (h - 30) / 2, Math.min(w / 6 - 8, (h - 30) / 2 - 4)];
      const place = (v: number): [number, number] => {
        const [x, y] = sunflower(v, g.n);
        return [x0 + r * x, y0 + r * y];
      };
      const { edges, who, odd, said } = seen[i];
      ctx.lineWidth = 1;
      ctx.strokeStyle = `rgba(148, 163, 184, ${Math.max(0.1, Math.min(0.5, 60 / Math.max(1, edges.length))).toFixed(3)})`;
      ctx.beginPath();
      for (const [a, b] of edges) {
        ctx.moveTo(...place(a));
        ctx.lineTo(...place(b));
      }
      ctx.stroke();
      const size = g.n > 200 ? 1.6 : g.n > 50 ? 2.4 : 4;
      for (let v = 0; v < g.n; v++) disc(ctx, ...place(v), size, TINT[i]);
      if (!odd && who.length) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const a of who) for (const b of who) if (a < b) {
          ctx.moveTo(...place(a));
          ctx.lineTo(...place(b));
        }
        ctx.stroke();
      }
      for (const v of who) disc(ctx, ...place(v), size + 1.6, odd ? INK.warn : '#ffffff');
      label(ctx, said, x0, 12, INK.text, 'center');
    });
  }, [samples, seen]);
  const drag = useSinglePointerDrag<true>({ onStart: (e) => (setAt(valueUnder(e, [0, wide])), true), onMove: (e) => setAt(valueUnder(e, [0, wide])) });
  const large = trials[2];
  const together = large.filter((o) => o.joined === o.nobodyAlone).length;
  const width = (i: number) => {
    const s = trials[i].map((o) => o[what] / scaleOf(what, SIZES[i])).sort((a, b) => a - b);
    return s.length ? s[Math.floor(0.9 * (s.length - 1))] - s[Math.floor(0.1 * (s.length - 1))] : 0;
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas ref={canvas} {...drag} role="img" aria-label={`Share of random graphs that have the property, by the chance of an edge, for ${SIZES.join(', ')} vertices.`} className="block h-[290px] w-full cursor-ew-resize sm:h-[380px]" style={{ background: INK.background, touchAction: 'pan-y pinch-zoom' }} />
        <canvas ref={picture} role="img" aria-label={samples.map((g, i) => `One graph with ${g.n} vertices: ${seen[i].said}`).join('. ')} className="block h-[150px] w-full border-t border-white/10 sm:h-[270px]" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          {SIZES.map((n, i) => <Key key={n} colour={TINT[i]}>{n} vertices</Key>)}
          <Key colour={INK.exact} dashed>as n grows without end</Key>
        </Legend>
        <OptionGroup aria-label="Property" value={what} onValueChange={(k) => (setWhat(k), setAt(k === 'triangle' || k === 'four' ? 1.6 : 1))} options={(Object.keys(WHAT) as Property[]).map((k) => ({ value: k, label: WHAT[k][0] }))} />
        <LabeledSlider label="The line: how likely an edge is" value={c} displayValue={`${c.toFixed(2)} of these units`} min={0} max={wide} step={0.01} onValueChange={setAt} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSeed(seed + 1)}>Three other graphs</ActionButton>
          <ActionButton onClick={() => (setTrials(SIZES.map(() => [])), setRun(true))}>Count afresh</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(done.reduce((a, b) => a + b, 0))} label={`random graphs drawn, of ${count(FULL * SIZES.length)}`} />
          <DemoStat value={width(2).toFixed(2)} label={`width of the change with ${SIZES[2]} vertices, against ${width(0).toFixed(2)} with ${SIZES[0]}`} />
          <DemoStat value={large.length ? percent(together / large.length, 0) : '—'} label={`with ${SIZES[2]} vertices became whole at the very edge that ended loneliness`} />
        </div>
        <DemoCallout>{say} {what === 'triangle' || what === 'four' ? 'In the lower pictures the first one to appear is drawn in white.' : what === 'joined' ? 'In the lower pictures, rose vertices are cut off from the largest piece.' : 'In the lower pictures, rose vertices have no link.'}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
