'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fitThrough, KINDS, type KindId } from '@/lib/functional-analysis/functionals';
import { Callout, chart, clamp, disc, fmt, Grip, INK, Key, LabeledSlider, layout, Legend, Stage } from '../shared/kit';

type Spot = [number, number];
const MOST = 12;
const START: Spot[] = [[0.12, -0.4], [0.3, 0.6], [0.52, 0.1], [0.68, -0.7], [0.9, 0.5]];
const AXES = { x: [0, 1] as const, y: [-1.6, 1.6] as const, xTicks: [0, 0.5, 1], yTicks: [-1, 0, 1], left: 34, right: 12, top: 24, bottom: 30 };
const SAYS: Record<KindId, string> = {
  smooth: 'Length grows fast with wiggles, so the curve is as gentle as the points allow.',
  rough: 'Here length counts the slope and the height, so the curve hangs between the points like a slack rope with corners at them.',
  thread: 'Length is the root of the total squared slope. The answer is a taut thread from height 0 at the start, straight between points.',
  waves: 'Only waves up to a fixed speed are allowed. The bumps are the ones used to rebuild sound from samples.',
};
export function KernelMachineDemo() {
  const [points, setPoints] = useState<Spot[]>(START);
  const [kind, setKind] = useState<KindId>('smooth');
  const [width, setWidth] = useState(0.12);
  const [slack, setSlack] = useState(0);
  const [bend, setBend] = useState(0);
  const w0 = kind === 'thread' ? 1 : width;
  // From exact to loose, evenly in the logarithm.
  const loose = slack ? 10 ** (slack / 10 - 4) : 0;
  const fit = useMemo(() => fitThrough(points, kind, w0, loose), [points, kind, w0, loose]);
  // A rival through the same points: add anything that is 0 at all of them.
  const rival = useMemo(() => {
    if (!fit || !points.length || !bend) return null;
    const c = 0.41;
    const exact = fitThrough(points.map(([x]): Spot => [x, KINDS[kind].at(c, x, w0)]), kind, w0);
    if (!exact) return null;
    const free = KINDS[kind].at(c, c, w0) - exact.at(c);
    if (free < 1e-6) return null;
    const k = bend / Math.sqrt(free);
    return { at: (x: number) => fit.at(x) + k * (KINDS[kind].at(c, x, w0) - exact.at(x)), length: Math.sqrt(fit.length ** 2 + bend * bend) };
  }, [fit, points, kind, w0, bend]);
  // Bumps that are nearly alike ask more of the arithmetic than it can give, and then the curve misses.
  const miss = fit && !loose ? points.reduce((m, [x, y]) => Math.max(m, Math.abs(fit.at(x) - y)), 0) : 0;
  const strained = !fit || miss > 0.02;
  const put = (i: number, x: number, y: number, step = 0) => setPoints((p) => {
    let to = clamp(x, 0.01, 0.99);
    // Two points in the same place would ask for two values at once: stay on this side, or step over with the keys.
    const other = p.find(([a], k) => k !== i && Math.abs(a - to) < 0.02 - 1e-9);
    if (other) to = other[0] + 0.02 * (step || (to < other[0] ? -1 : 1));
    if (to < 0.01 || to > 0.99 || p.some(([a], k) => k !== i && Math.abs(a - to) < 0.02 - 1e-9)) to = p[i][0];
    return p.map((q, k) => (k === i ? [to, clamp(y, -1.5, 1.5)] : q));
  });
  const add = (x: number, y: number) => setPoints((p) => (p.length < MOST && p.every(([a]) => Math.abs(a - x) > 0.02) ? [...p, [clamp(x, 0.01, 0.99), clamp(y, -1.5, 1.5)]] : p));
  const line = (f: (x: number) => number): Spot[] => Array.from({ length: 241 }, (_, i) => [i / 240, f(i / 240)]);
  return (
    <DemoFrame>
      <Stage<number>
        label={`The shortest function through ${points.length} points. Click to add a point.`}
        height={(w) => clamp(w * 0.52, 240, 380)}
        pointer={{ start: (px, py, w, h) => { const l = layout(w, h, AXES); add(l.atX(px), l.atY(py)); return 0; }, move: () => {} }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, AXES);
          if (!fit) return;
          points.forEach(([x], i) => c.curve(line((t) => fit.weights[i] * KINDS[kind].at(t, x, w0)), 'rgba(163, 230, 53, 0.5)', 1.3));
          if (rival) c.curve(line(rival.at), INK.two, 1.8, [6, 4]);
          c.curve(line(fit.at), INK.one, 3);
          if (loose) for (const [x, y] of points) c.inside(() => { ctx.strokeStyle = INK.gap; ctx.beginPath(); ctx.moveTo(c.X(x), c.Y(y)); ctx.lineTo(c.X(x), c.Y(fit.at(x))); ctx.stroke(); });
          for (const [x, y] of points) disc(ctx, c.X(x), c.Y(y), 5, INK.exact);
        }}
        overlay={(w, h) => {
          const l = layout(w, h, AXES);
          return points.map(([x, y], i) => <Grip key={i} x={l.X(x)} y={l.Y(y)} colour={INK.exact} name={`Point ${i + 1}`} value={`${fmt(x, 2)}, ${fmt(y, 2)}`} onMove={(px, py) => put(i, l.atX(px), l.atY(py))} onNudge={(dx, dy) => put(i, x + 0.01 * dx, y + 0.05 * dy, Math.sign(dx))} />);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the shortest function</Key>
          <Key colour={INK.aid}>one bump for each point: they add up to it</Key>
          {rival ? <Key colour={INK.two} dashed>a longer one through the same points</Key> : null}
        </Legend>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => { const xs = [0, ...points.map((p) => p[0]).sort((a, b) => a - b), 1]; const i = xs.slice(1).reduce((b, v, k) => (v - xs[k] > xs[b + 1] - xs[b] ? k : b), 0); add((xs[i] + xs[i + 1]) / 2, 0); }} disabled={points.length >= MOST}>Add a point</ActionButton>
          <ActionButton onClick={() => setPoints((p) => p.slice(0, -1))} disabled={!points.length}>Take one away</ActionButton>
          <ActionButton onClick={() => setPoints(START)}>Reset the points</ActionButton>
        </div>
        <OptionGroup aria-label="Kernel" value={kind} onValueChange={setKind} options={(Object.keys(KINDS) as KindId[]).map((k) => ({ value: k, label: KINDS[k].name }))} />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Width of a bump" value={width} min={0.03} max={0.4} step={0.01} onValueChange={setWidth} disabled={kind === 'thread'} displayValue={kind === 'thread' ? 'fixed' : fmt(width, 2)} />
          <LabeledSlider label="Slack at the points" value={slack} min={0} max={40} onValueChange={setSlack} displayValue={slack ? fmt(loose, loose < 0.01 ? 4 : 2) : 'none'} />
          <LabeledSlider label="A rival’s detour" value={bend} min={0} max={5} step={0.1} onValueChange={setBend} displayValue={fmt(bend, 1)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fit ? fmt(fit.length, 2) : '—'} label="length of the shortest function" />
          <DemoStat value={rival ? fmt(rival.length, 2) : '—'} label="length of the rival" />
          <DemoStat value={points.length} label={`bump${points.length === 1 ? '' : 's'} needed, whatever the space`} />
        </div>
        <Callout tone={strained ? 'orange' : undefined}>
          {strained
            ? <>This is as far as the arithmetic goes: such wide bumps are so nearly alike that the curve {fit ? <>misses a point by {fmt(miss, 2)}</> : 'can’t be worked out'}. In theory it runs through them all. Make the bumps narrower, or allow a little slack.</>
            : !points.length
            ? <>Without points the shortest function is 0. Click in the picture to ask for something.</>
            : <>{SAYS[kind]} {loose ? <>With some slack it no longer has to touch the points, and trades misses against length.</> : <>Out of infinitely many functions through {points.length === 1 ? 'this point' : `these ${points.length} points`}, exactly one is shortest, and {points.length === 1 ? 'one bump is' : `${points.length} bumps are`} enough to build it.</>}</>}
        </Callout>
        <DemoNote>The space is the one whose kernel you chose, and length is its own. The machine solves one linear equation for each point, no matter that the space has infinitely many dimensions. The rival adds a function that is 0 at every point, at right angles to the shortest one{loose ? '; with slack it keeps the same misses' : ''}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
