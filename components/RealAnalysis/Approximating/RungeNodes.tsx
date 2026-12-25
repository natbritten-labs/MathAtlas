'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { chebyshevNodes, evenNodes, interpolant, lebesgueFunction } from '@/lib/real-analysis/approximate';
import { formula, tryFormula } from '@/lib/real-analysis/formula';
import { INK, Key, Legend, Stage, Stat, TypeBox, DemoCallout, axes, caption, clamp, disc, line, makeFrame, plain, powerTick, sci, spanOf, trace } from '../shared/kit';

const PRESETS = ['1/(1 + 25x^2)', 'abs(x)', 'e^x', 'sin(6x)'];
const GRID = 1200;
const X = Float64Array.from({ length: GRID + 1 }, (_, i) => -1 + (2 * i) / GRID);
type Layout = 'even' | 'chebyshev' | 'yours';

/** Where should a polynomial be pinned to a curve? */
export function RungeNodes() {
  const [source, setSource] = useState(PRESETS[0]);
  const [nodes, setNodes] = useState(() => evenNodes(13));
  const [layout, setLayout] = useState<Layout>('even');
  const f = useMemo(() => formula(source), [source]);
  const n = nodes.length;
  const heights = nodes.map((x) => f.f(x));
  const ok = heights.every(Number.isFinite);
  const made = useMemo(() => {
    const p = interpolant(nodes, nodes.map((x) => f.f(x)));
    const l = lebesgueFunction(nodes);
    let [sup, at, most] = [0, 0, 0];
    const y = X.map(p);
    const lam = X.map(l);
    X.forEach((x, i) => {
      const e = Math.abs(y[i] - f.f(x));
      if (e > sup) [sup, at] = [e, x];
      most = Math.max(most, lam[i]);
    });
    return { y, lam, sup, at, most };
  }, [nodes, f]);
  const lay = (kind: Layout, k: number) => {
    setLayout(kind);
    setNodes(kind === 'chebyshev' ? chebyshevNodes(k) : evenNodes(k));
  };
  const move = (k: number, x: number) => {
    const lo = k ? nodes[k - 1] + 0.004 : -1;
    const hi = k < n - 1 ? nodes[k + 1] - 0.004 : 1;
    if (lo > hi) return;
    setLayout('yours');
    setNodes(nodes.map((v, i) => (i === k ? clamp(x, lo, hi) : v)));
  };
  const span = useMemo(() => {
    const [lo, hi] = spanOf(X.map(f.f).filter(Number.isFinite), 0.7, 5);
    return [lo, hi] as [number, number];
  }, [f]);
  const top = Math.max(2, Math.ceil(Math.log10(made.most) + 0.2));
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.7, 430, 560)}
        label={`Polynomial of degree ${n - 1} through ${n} points of ${source}`}
        frame={(w, h) => makeFrame(w, h, [-1.04, 1.04], span, { left: 46, right: 14, top: 26, bottom: h * 0.32 + 24 })}
        deps={[f, made]}
        handles={ok ? nodes.map((x, k) => ({ id: String(k), label: `node ${k + 1}`, axis: 'x' as const, x, y: heights[k], colour: INK.point, step: 0.005, set: (t: number) => move(k, t) })) : []}
        draw={(ctx, g) => {
          axes(ctx, g, [-1, -0.5, 0, 0.5, 1], [Math.ceil(span[0]), 0, 1].filter((v, i, a) => a.indexOf(v) === i && v < span[1]));
          trace(ctx, g, Array.from(X, (x): [number, number] => [x, f.f(x)]), INK.exact, 2.2);
          trace(ctx, g, Array.from(X, (x, i): [number, number] => [x, made.y[i]]), INK.curve, 2.8, [], 8);
          line(ctx, g.x(made.at), g.top, g.x(made.at), g.top + g.height, INK.fail, 1.4, [4, 4]);
          caption(ctx, 'value', 8, 11);
          const q = makeFrame(g.w, g.h, [-1.04, 1.04], [0, top], { left: 46, right: 14, top: g.h * 0.68 + 42, bottom: 24 });
          axes(ctx, q, [-1, -0.5, 0, 0.5, 1], [0, Math.floor(top / 2), top].filter((v, i, a) => a.indexOf(v) === i), plain, powerTick);
          trace(ctx, q, Array.from(X, (x, i): [number, number] => [x, Math.log10(made.lam[i])]), INK.epsilon, 2.2);
          nodes.forEach((x) => disc(ctx, q.x(x), q.y(0), 2.5, INK.point));
          caption(ctx, 'how much an error at the nodes can be magnified', 8, q.top - 24);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>f</Key>
          <Key colour={INK.curve}>the polynomial through the nodes</Key>
          <Key colour={INK.point} dot>nodes: drag them</Key>
          <Key colour={INK.epsilon}>magnification</Key>
        </Legend>
        <TypeBox label="f(x) =" aria-label="function" value={source} check={(s) => tryFormula(s).error} onChange={setSource} presets={PRESETS} />
        <LabeledSlider label="Nodes" value={n} min={2} max={41} onValueChange={(k) => lay(layout === 'chebyshev' ? 'chebyshev' : 'even', k)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={layout === 'even'} onClick={() => lay('even', n)}>Evenly spaced</ActionButton>
          <ActionButton primary={layout === 'chebyshev'} onClick={() => lay('chebyshev', n)}>Chebyshev’s nodes</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={ok ? sci(made.sup) : 'none'} label="largest error between −1 and 1" alarming={made.sup > 0.3} />
          <Stat value={sci(made.most)} label="largest magnification" tone="purple" />
        </div>
        <DemoCallout>
          {!ok
            ? 'At one of the nodes the function has no value, so nothing can be pinned there. Move that node or change the number of nodes.'
            : layout === 'even'
              ? n > 8
                ? 'With evenly spaced nodes the magnification near the ends grows roughly like 2 to the power of the number of nodes. For Runge’s function this makes a polynomial with more nodes worse. Use Chebyshev’s, or push the outer nodes towards the ends yourself.'
                : 'With so few nodes the spacing hardly matters. Add some.'
              : layout === 'chebyshev'
                ? 'These nodes are the shadows of points evenly spaced on a half circle. They crowd at the ends, and the magnification grows only like the logarithm of their number.'
                : 'Your own nodes. Crowding them at the ends lowers the violet curve there; leaving a wide gap anywhere raises it.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
