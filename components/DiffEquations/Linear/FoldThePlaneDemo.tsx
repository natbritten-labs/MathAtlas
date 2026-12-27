'use client';

import { useRef, useState } from 'react';
import { apply2, expm2, matrixWith, natureOf, type Box, type Kind, type M2 } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, Key, label, LabeledSlider, layout, Legend, line, Pair, Panel, PlayButtons, polyline, restMark, Row, Sliders, SMALL, Stage, Stats, trace, useRunning, useSimLoop, type Axes } from '../shared/kit';

const R = 3;
const VIEW: Box = { x0: -R, x1: R, y0: -R, y1: R };
const MAP: Axes = { x: [-3, 3], y: [-3, 4], xTicks: [-3, -2, -1, 0, 1, 2, 3], yTicks: [-2, 0, 2, 4], xName: 'trace: do areas grow or shrink?', yName: 'determinant', left: 30, bottom: 36 };
/** A fish: easy to see turned, stretched and flipped. */
const FISH: [number, number][] = [
  ...Array.from({ length: 29 }, (_, i): [number, number] => {
    const a = -2.6 + (5.2 * i) / 28;
    return [0.2 + 0.95 * Math.cos(a), 0.52 * Math.sin(a)];
  }),
  [-1.15, 0.5], [-0.98, 0], [-1.15, -0.5], [-0.614, -0.268],
];
const NAMES: Record<Kind, string> = { sink: 'Node in', source: 'Node out', 'spiral sink': 'Spiral in', 'spiral source': 'Spiral out', saddle: 'Saddle', centre: 'Closed loops', degenerate: 'Borderline' };
const PRESETS: { name: string; m: M2 }[] = [
  { name: 'Spiral in', m: [-0.3, -1.4, 1.4, -0.3] },
  { name: 'Saddle', m: [0.9, 0.5, 0.5, -0.9] },
  { name: 'Pure turning', m: [0, -1.2, 1.2, 0] },
  { name: 'Shear', m: [0, 1, 0, 0] },
  { name: 'Node out', m: [0.9, 0.3, 0.2, 0.4] },
];
const near = (v: number) => (Math.abs(v) < 0.005 ? 0 : v);
/** The map of all linear laws in the plane, beside what the chosen one does to a picture. */
export function FoldThePlaneDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<M2>(PRESETS[0].m);
  const [t, setT] = useState(1.1);
  const [running, setRunning] = useRunning();
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(1100);
  useSimLoop((dt) => setT((s) => (s + dt * 0.45 > 3 ? 0 : s + dt * 0.45)), running, box);
  const n = natureOf(m);
  const e = expm2(m, t);
  const area = Math.exp(n.trace * t);
  const law = (x: number, y: number) => apply2(m, x, y);
  const onMap = (tr: number, d: number) => {
    // Close to a border the point snaps on to it: that is where the special cases live.
    let [T, D] = [clamp(tr, -3, 3), clamp(d, -3, 4)];
    if (Math.abs(T) < 0.07) T = 0;
    if (Math.abs(D) < 0.07) D = 0;
    else if (Math.abs(D - (T * T) / 4) < 0.06) D = (T * T) / 4;
    setM(matrixWith(T, D).map((v) => Math.round(v * 1e6) / 1e6) as unknown as M2);
  };
  const entry = (i: number) => (v: number) => setM(m.map((o, k) => (k === i ? v : o)) as unknown as M2);
  const real = n.roots[0][1] === 0;
  // Directions that the law only stretches: eigenvectors.
  const lines = real && !n.border ? n.roots.map(([l]) => {
    const [a, b, c, d] = m;
    const v = Math.abs(b) + Math.abs(l - a) > Math.abs(c) + Math.abs(l - d) ? [b, l - a] : [l - d, c];
    const s = Math.hypot(v[0], v[1]) || 1;
    return [v[0] / s, v[1] / s, l] as const;
  }) : [];
  const root = (r: readonly [number, number]) => fmt(near(r[0]), 2);
  const stir = near(n.trace);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={`What the law does to a fish, after time ${fmt(t, 1)}`}>
            <Stage
              label={`The flow of a linear law: ${NAMES[n.kind]}`}
              height={(w) => clamp(w * 0.95, 300, 420)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-R, R], y: [-R, R], xTicks: [-2, 0, 2], yTicks: [-2, 0, 2], left: 24, right: 8, top: 8, bottom: 22 });
                flow.current!.show(`${m.join()}|${w}`, law, VIEW);
                flow.current!.draw(ctx, c, law, VIEW, running);
                c.inside(() => {
                  for (const [x, y, l] of lines) line(ctx, c.X(-9 * x), c.Y(-9 * y), c.X(9 * x), c.Y(9 * y), l < 0 ? INK.good : l > 0 ? INK.warn : INK.exact, 1.6, [7, 5]);
                  // The grid that was square at time 0.
                  for (let k = -3; k <= 3; k++) for (const s of [0, 1]) {
                    const [p, q] = [-3, 3].map((v) => (s ? apply2(e, k, v) : apply2(e, v, k)));
                    line(ctx, c.X(p[0]), c.Y(p[1]), c.X(q[0]), c.Y(q[1]), 'rgba(251, 191, 36, 0.22)', 1);
                  }
                  const shape = (f: readonly [number, number][]) => f.map(([x, y]) => [c.X(x), c.Y(y)] as [number, number]);
                  polyline(ctx, shape([...FISH, FISH[0]]), 'rgba(251, 191, 36, 0.6)', 1.4, [4, 4]);
                  const now = shape(FISH.map(([x, y]) => apply2(e, x, y) as [number, number]));
                  ctx.fillStyle = 'rgba(34, 211, 238, 0.3)';
                  ctx.beginPath();
                  now.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
                  ctx.fill();
                  polyline(ctx, [...now, now[0]], INK.path, 2.6);
                  const eye = apply2(e, 0.78, 0.14);
                  ctx.fillStyle = INK.exact;
                  ctx.beginPath();
                  ctx.arc(c.X(eye[0]), c.Y(eye[1]), 3, 0, 2 * Math.PI);
                  ctx.fill();
                });
              }}
            />
          </Panel>
          <Panel title="The map of all linear laws. Drag the amber point">
            <Stage
              label="Map of trace and determinant with its regions"
              height={(w) => clamp(w * 0.95, 300, 420)}
              draw={(ctx, w, h) => {
                const c = layout(w, h, MAP);
                for (let x0 = c.left; x0 < c.right; x0 += 2) {
                  const x1 = Math.min(c.right, x0 + 2);
                  const T = c.atX((x0 + x1) / 2);
                  const p = c.Y((T * T) / 4);
                  const fill = (colour: string, a: number, b: number) => {
                    ctx.fillStyle = colour;
                    ctx.fillRect(x0, a, x1 - x0, b - a);
                  };
                  fill(T < 0 ? 'rgba(74, 222, 128, 0.30)' : 'rgba(251, 113, 133, 0.30)', c.top, p);
                  fill(T < 0 ? 'rgba(74, 222, 128, 0.14)' : 'rgba(251, 113, 133, 0.14)', p, c.Y(0));
                  fill('rgba(192, 132, 252, 0.18)', c.Y(0), c.bottom);
                }
                const g = chart(ctx, w, h, MAP);
                g.curve(trace((x) => (x * x) / 4, -3, 3), INK.exact, 1.8);
                g.level(0, INK.exact, [], 1.6);
                g.inside(() => line(ctx, g.X(0), g.top, g.X(0), g.Y(0), INK.exact, 1.6));
                const say = (s: string, x: number, y: number) => label(ctx, s, g.X(x), g.Y(y), INK.text, 'center', SMALL);
                say('spiral in', -1.4, 2.6);
                say('spiral out', 1.4, 2.6);
                say('node in', -2.45, 0.55);
                say('node out', 2.45, 0.55);
                say('saddle', 0, -1.6);
                g.inside(() => restMark(ctx, g.X(n.trace), g.Y(n.det), n.kind, 6));
              }}
              overlay={(w, h) => {
                const c = layout(w, h, MAP);
                return <Grip x={clamp(c.X(n.trace), c.left, c.right)} y={clamp(c.Y(n.det), c.top, c.bottom)} size={24} colour={INK.start} name="Trace and determinant" value={`${fmt(n.trace, 2)}, ${fmt(n.det, 2)}: ${NAMES[n.kind]}`} onMove={(x, y) => onMap(c.atX(x), c.atY(y))} onNudge={(x, y) => onMap(n.trace + 0.1 * x, n.det + 0.1 * y)} />;
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>the fish at time 0</Key>
          <Key colour={INK.path}>the fish now</Key>
          {lines.some((q) => q[2] < 0) && <Key colour={INK.good} dashed>shrinks along this line</Key>}
          {lines.some((q) => q[2] > 0) && <Key colour={INK.warn} dashed>grows along this line</Key>}
          {lines.some((q) => q[2] === 0) && <Key colour={INK.exact} dashed>stands still along this line</Key>}
        </Legend>
        <Row>{PRESETS.map((p) => <ActionButton key={p.name} onClick={() => setM(p.m)}>{p.name}</ActionButton>)}</Row>
        <Sliders>
          {(['x′ = a x: a', '+ b y: b', 'y′ = c x: c', '+ d y: d'] as const).map((name, i) => <LabeledSlider key={name} label={name} value={m[i]} min={-3} max={3} step={0.05} displayValue={fmt(m[i], 2)} onValueChange={entry(i)} />)}
        </Sliders>
        <LabeledSlider label="Time" value={t} min={0} max={3} step={0.02} displayValue={fmt(t, 2)} onValueChange={(v) => { setRunning(false); setT(v); }} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Stats>
          <DemoStat value={NAMES[n.kind]} label="kind of picture" />
          <DemoStat value={real ? `${root(n.roots[0])}, ${root(n.roots[1])}` : `${fmt(near(n.roots[0][0]), 2)} ± ${fmt(Math.abs(n.roots[0][1]), 2)}i`} label="eigenvalues" />
          <DemoStat value={`× ${fmt(area, 2)}`} label="area of the fish, against the start" />
        </Stats>
        <Callout>
          {n.kind === 'centre'
            ? 'Exactly on the border between spirals in and spirals out. Every path closes, and the area never changes. The smallest change of the trace destroys this.'
            : n.kind === 'degenerate'
              ? m.every((v) => v === 0)
                ? 'All four numbers are zero, and nothing moves at all.'
                : `The determinant is zero, so at least one eigenvalue is zero too: along some line nothing moves at all. ${stir ? 'A small change turns this into a saddle or into a node.' : 'The trace is zero as well. This is the corner of the map where all regions meet, so a small change can turn it into any of them.'}`
              : n.border
                ? 'On the parabola, the two eigenvalues are the same. Here nodes turn into spirals.'
                : n.kind === 'saddle'
                  ? 'One eigenvalue is positive and one is negative. The fish is pressed flat along one line and drawn out along the other. Only paths that start exactly on the green line come home.'
                  : real
                    ? `Two real eigenvalues of the same sign: everything ${n.trace < 0 ? 'runs into' : 'runs away from'} the middle without circling it, and most paths line up with one of the two dashed lines.`
                    : `Complex eigenvalues: the law turns the plane by ${fmt(Math.abs(n.roots[0][1]), 2)} radians per unit of time on average, while distances ${n.trace < 0 ? 'shrink' : 'grow'} like e to the ${fmt(n.trace / 2, 2)} t.`}
          {stir && n.kind !== 'centre' ? ` Areas ${stir < 0 ? 'shrink' : 'grow'} at the rate given by the trace.` : ''}
        </Callout>
        <DemoNote>The fish now is e<sup>tA</sup> applied to the fish at time 0. Near a border of the map the point jumps on to it, so that you can visit the special cases.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
