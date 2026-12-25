'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { clustering } from '@/lib/graph-theory/connectivity';
import { distances, neighbours } from '@/lib/graph-theory/graph';
import { meanDistance } from '@/lib/graph-theory/networks';
import { smallWorld } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, Key, Legend, chart, cssPoint, percent, polyline, several, useCanvas } from '../shared/kit';

const N = 200;
const EACH = 4;
/** The slider runs over powers of ten: 0 for none, then from one link in a thousand to all of them. */
const chance = (s: number) => (s <= 0 ? 0 : 10 ** (-3 + (3 * (s - 1)) / 60));
const STEPS = 61;
/** From near (teal) over white to far (rose). */
const shade = (d: number, most: number) => {
  const u = Math.min(1, (d - 1) / Math.max(1, most - 1));
  const [a, b, t] = u < 0.5 ? [[45, 212, 191], [226, 232, 240], 2 * u] : [[226, 232, 240], [251, 113, 133], 2 * u - 1];
  return `rgb(${a.map((c, i) => Math.round(c + t * (b[i] - c))).join(', ')})`;
};

export function SmallWorldDemo() {
  const [s, setS] = useState(24);
  const [seed, setSeed] = useState(4);
  const [from, setFrom] = useState(0);
  const p = chance(s);
  const graph = useMemo(() => smallWorld(N, EACH, p, makeRandom(seed)), [p, seed]);
  const ring = useMemo(() => smallWorld(N, EACH, 0, makeRandom(1)), []);
  const start = useMemo(() => ({ far: meanDistance(ring), close: clustering(ring).average, most: 25 }), [ring]);
  const now = useMemo(() => ({ far: meanDistance(graph), close: clustering(graph).average }), [graph]);
  const steps = useMemo(() => distances(neighbours(graph), [from]), [graph, from]);
  const long = graph.edges.filter(([a, b]) => Math.min(b - a, N - b + a) > EACH);
  const curve = useMemo(() => Array.from({ length: 21 }, (_, i) => {
    const q = chance(1 + 3 * i);
    const g = smallWorld(N, EACH, q, makeRandom(seed));
    return { q, far: meanDistance(g) / start.far, close: clustering(g).average / start.close };
  }), [seed, start]);
  const canvas = useCanvas((ctx, w, h) => {
    const R = Math.min(w, h) / 2 - 16;
    const at = (v: number): [number, number] => [w / 2 + R * Math.sin((2 * Math.PI * v) / N), h / 2 - R * Math.cos((2 * Math.PI * v) / N)];
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.beginPath();
    for (const [a, b] of graph.edges) {
      ctx.moveTo(...at(a));
      ctx.lineTo(...at(b));
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
    ctx.lineWidth = long.length > 150 ? 0.7 : 1.4;
    ctx.beginPath();
    for (const [a, b] of long) {
      ctx.moveTo(...at(a));
      ctx.lineTo(...at(b));
    }
    ctx.stroke();
    for (let v = 0; v < N; v++) {
      const [x, y] = at(v);
      ctx.fillStyle = v === from ? '#ffffff' : steps[v] < 0 ? '#334155' : shade(steps[v], start.most);
      ctx.beginPath();
      ctx.arc(x, y, v === from ? 8 : Math.min(5, (2.6 * R) / N + 1.4), 0, 2 * Math.PI);
      ctx.fill();
    }
  }, [graph, steps, from]);
  const plotted = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [-3, 0], y: [0, 1], xName: 'share of links moved', yName: 'compared with the ring', xTicks: [-3, -2, -1, 0], fmtX: (v) => percent(10 ** v, v < -2 ? 1 : 0), yTicks: [0, 0.5, 1], fmtY: (v) => percent(v, 0) });
    for (const [key, c] of [['close', INK.other], ['far', INK.warn]] as const) polyline(ctx, curve.map((o): [number, number] => [plot.x(Math.log10(o.q)), plot.y(o[key])]), c, 2.5);
    const x = plot.x(Math.log10(Math.max(1e-3, p)));
    for (const [v, c] of [[now.close / start.close, INK.other], [now.far / start.far, INK.warn]] as const) {
      ctx.fillStyle = c;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, plot.y(v), 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }, [curve, now, p, start]);
  const aim = (e: { clientX: number; clientY: number; currentTarget: Element }) => {
    const [x, y] = cssPoint(e);
    const t = Math.atan2(x - e.currentTarget.clientWidth / 2, e.currentTarget.clientHeight / 2 - y) / (2 * Math.PI);
    setFrom(((Math.round(t * N) % N) + N) % N);
  };
  const drag = useSinglePointerDrag<true>({ onStart: (e) => (aim(e), true), onMove: aim });
  return (
    <DemoFrame>
      <canvas
        ref={canvas}
        {...drag}
        tabIndex={0}
        role="slider"
        data-keyboard-scope
        aria-label="Vertex from which the steps are counted"
        aria-valuemin={1}
        aria-valuemax={N}
        aria-valuenow={from + 1}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
          e.preventDefault();
          setFrom((from + by + N) % N);
        }}
        className="block h-[340px] w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[460px]"
        style={{ background: INK.background, touchAction: 'pan-y pinch-zoom' }}
      />
      <canvas ref={plotted} role="img" aria-label={`Mean distance ${percent(now.far / start.far, 0)} and closeness of friends ${percent(now.close / start.close, 0)} of those in the ring.`} className="block h-[210px] w-full border-t border-white/10" style={{ background: INK.background }} />
      <DemoControls>
        <Legend>
          <Key colour={INK.warn}>mean number of steps</Key>
          <Key colour={INK.other}>how often two friends know each other</Key>
          <Key colour={INK.pick}>moved links</Key>
        </Legend>
        <LabeledSlider label="Chance that a link is moved" value={s} displayValue={p === 0 ? 'none' : percent(p, p < 0.01 ? 2 : p < 0.1 ? 1 : 0)} min={0} max={STEPS} step={1} onValueChange={setS} />
        <ActionButton onClick={() => setSeed(seed + 1)}>Move other links</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={long.length} label={`of ${graph.edges.length} links are now shortcuts`} />
          <DemoStat value={now.far.toFixed(1)} label={`steps apart on average, ${start.far.toFixed(1)} in the ring`} />
          <DemoStat value={percent(now.close, 0)} label={`of the pairs of friends know each other, ${percent(start.close, 0)} in the ring`} />
        </div>
        <DemoCallout>
          {long.length === 0
            ? `Everyone knows the ${EACH} nearest on each side, and nobody else. From the white vertex to the far side takes ${Math.max(...steps)} steps.`
            : now.close > 0.7 * start.close && now.far < 0.6 * start.far
              ? `A small world. ${several(long.length, 'shortcut')} brought everyone much closer, and yet the friends of one person still mostly know each other.`
              : now.close <= 0.7 * start.close
                ? 'So many links have been moved that the neighbourhoods dissolve. The world is small, but friends of friends are strangers.'
                : `${several(long.length, 'shortcut')} so far. Each one helps not only its own two ends, but everybody who lives near them.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
