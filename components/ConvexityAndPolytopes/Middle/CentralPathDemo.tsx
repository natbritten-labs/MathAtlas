'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { balance, centralPath, kleeMinty, type Program } from '@/lib/polytopes/climb';
import { area, centroid, hull2, regular, type P2 } from '@/lib/polytopes/flat';
import { dot, norm } from '@/lib/polytopes/vec';
import { arrow, Callout, chart, clamp, disc, fmt, frame2, Grip, INK, Key, LabeledSlider, Legend, Pair, Panel, polygon, polyline, Stage, tiny } from '../shared/kit';

const START: P2[] = [[-1.15, -0.55], [-0.35, -1.05], [0.85, -0.8], [1.2, 0.1], [0.55, 0.95], [-0.7, 0.85]];
const programOf = (p: readonly P2[], goal: P2): Program => {
  const walls = p.map((a, i) => {
    const b = p[(i + 1) % p.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
    return { n, d: n[0] * a[0] + n[1] * a[1] };
  });
  return { rows: walls.map((w) => w.n), limits: walls.map((w) => w.d), goal };
};
/** The bent cube with its walls written at one scale. That changes nothing for the middle path. */
const evened = (n: number): Program => {
  const p = kleeMinty(n);
  return { ...p, rows: p.rows.map((r) => r.map((v) => v / norm(r))), limits: p.limits.map((b, i) => b / norm(p.rows[i])) };
};
const [LOW, HIGH] = [-0.6, 3];
/** The path through the inside: every wall pushes, the goal pulls, and the point rests where they balance. */
export function CentralPathDemo() {
  const [pts, setPts] = useState<P2[]>(START);
  const [turn, setTurn] = useState(35);
  const [pull, setPull] = useState(0.55);
  const [bold, setBold] = useState(3);
  const K = useMemo(() => hull2(pts), [pts]);
  const goal = useMemo<P2>(() => [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)], [turn]);
  const p = useMemo(() => programOf(K, goal), [K, goal]);
  const middle = useMemo(() => centroid(K), [K]);
  const weight = pull <= LOW ? 0 : 10 ** pull;
  const line = useMemo(() => {
    const out = [balance(p, 0, middle)!.at];
    for (let e = LOW; e <= HIGH + 1e-9; e += 0.05) {
      const next = balance(p, 10 ** e, out[out.length - 1]);
      if (next) out.push(next.at);
    }
    return out;
  }, [p, middle]);
  const at = useMemo(() => {
    let x = balance(p, 0, middle)!.at;
    for (let e = LOW; e < pull; e += 0.3) x = balance(p, 10 ** e, x)?.at ?? x;
    return balance(p, weight, x)?.at ?? x;
  }, [p, middle, pull, weight]);
  const walk = useMemo(() => centralPath(p, middle, bold, 1e-4), [p, middle, bold]);
  const cubes = useMemo(() => Array.from({ length: 10 }, (_, i): [number, number] => [i + 2, centralPath(evened(i + 2), new Array<number>(i + 2).fill(0.5), bold, 1e-3)!.steps]), [bold]);
  const slack = p.rows.map((r, i) => p.limits[i] - dot(r, at));
  const best = K.reduce((b, v) => (dot(v, goal) > dot(b, goal) ? v : b));
  const missing = dot(best, goal) - dot(at, goal);
  const move = (i: number, to: P2) => {
    const next = pts.map((q, j): P2 => (j === i ? [clamp(to[0], -1.4, 1.4), clamp(to[1], -1.25, 1.25)] : q));
    if (area(hull2(next)) > 0.3) setPts(next);
  };
  const size = Math.max(weight, ...slack.map((s) => 1 / s));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Walls push, the goal pulls" tone={INK.answer}>
          <Stage
            label="A polygon with a path from its middle to its best corner"
            height={(w) => Math.min(440, Math.max(310, w * 0.95))}
            draw={(ctx, w, h) => {
              const f = frame2(w, h, 1.42);
              polygon(ctx, f, K, INK.shapeSoft, INK.shape, 2.4);
              polyline(ctx, line.map(([x, y]): [number, number] => [f.X(x), f.Y(y)]), INK.answer, 2.6);
              walk?.path.forEach(([x, y]) => disc(ctx, f.X(x), f.Y(y), 2.8, INK.answer));
              const reach = 0.62 / size;
              p.rows.forEach((n, i) => {
                const l = reach / slack[i];
                if (l * f.k > 4) arrow(ctx, f.X(at[0]), f.Y(at[1]), f.X(at[0] - l * n[0]), f.Y(at[1] - l * n[1]), INK.shape, 2);
              });
              if (weight * reach * f.k > 4) arrow(ctx, f.X(at[0]), f.Y(at[1]), f.X(at[0] + weight * reach * goal[0]), f.Y(at[1] + weight * reach * goal[1]), INK.cut, 3);
              arrow(ctx, 26, h - 26, 26 + 18 * goal[0], h - 26 - 18 * goal[1], INK.cut, 2);
              disc(ctx, f.X(at[0]), f.Y(at[1]), 6, INK.law);
              disc(ctx, f.X(best[0]), f.Y(best[1]), 4, INK.answer);
            }}
            overlay={(w, h) => {
              const f = frame2(w, h, 1.42);
              return pts.map(([x, y], i) => <Grip key={i} x={f.X(x)} y={f.Y(y)} size={18} colour={INK.shape} name={`Corner ${i + 1}`} value={`${fmt(x)}, ${fmt(y)}`} onMove={(a, b) => move(i, f.at(a, b))} onNudge={(dx, dy) => move(i, [x + 0.03 * dx, y + 0.03 * dy])} />);
            }}
          />
        </Panel>
        <Panel title="The bent cubes, by the edges and through the middle" tone={INK.law}>
          <Stage
            label="Steps along the edges and through the middle for the bent cubes of each dimension"
            height={(w) => Math.min(440, Math.max(260, w * 0.78))}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [1.8, 11.2], y: [0, 3.6], xTicks: [2, 4, 6, 8, 10], yTicks: [0, 1, 2, 3], yText: (v) => (10 ** v).toLocaleString('en-US'), yName: 'steps (each line is ten times the last)', xName: 'dimension' });
              const edges = cubes.map(([n]): [number, number] => [n, Math.log10(2 ** n - 1)]);
              const inner = cubes.map(([n, s]): [number, number] => [n, Math.log10(s)]);
              c.curve(edges, INK.wrong, 2.2);
              edges.forEach(([a, b]) => c.dot(a, b, INK.wrong));
              c.curve(inner, INK.answer, 2.2);
              inner.forEach(([a, b]) => c.dot(a, b, INK.answer));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <LabeledSlider label="Pull of the goal" value={pull} min={LOW} max={HIGH} step={0.05} displayValue={weight ? fmt(weight, weight < 10 ? 2 : 0) : 'none'} onValueChange={setPull} />
        <LabeledSlider label="Direction of the goal" value={turn} min={0} max={359} displayValue={`${turn}°`} onValueChange={setTurn} />
        <LabeledSlider label="How much stronger the pull gets each round" value={bold} min={1.5} max={20} step={0.5} displayValue={`× ${bold}`} onValueChange={setBold} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPts(START)}>Six corners</ActionButton>
          <ActionButton onClick={() => setPts(regular(4, 1.2, Math.PI / 4))}>Square</ActionButton>
          <ActionButton onClick={() => setPts([[-1.3, -0.9], [1.3, -0.7], [1.3, -0.5], [-1.2, 0.9]])}>Lopsided</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.shape}>push of each wall: twice as near, twice as hard</Key>
          <Key colour={INK.cut}>pull of the goal</Key>
          <Key colour={INK.answer}>the path; dots are the rounds</Key>
          <Key colour={INK.wrong}>by the edges, Dantzig’s rule</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={missing < 0.01 ? tiny(Math.max(0, missing)) : fmt(missing, 3)} label="height still missing" />
          <DemoStat value={weight ? (K.length / weight < 0.1 ? tiny(K.length / weight) : fmt(K.length / weight, 2)) : '—'} label="never more than walls ÷ pull" />
          <DemoStat value={walk?.steps ?? '—'} label="steps to the top in this polygon" />
        </div>
        <Callout>
          {weight === 0
            ? 'With no pull at all the point rests where the walls’ pushes cancel. Now pull.'
            : pull < 1.2
              ? 'All the arrows together cancel. Pull harder and the point drifts towards the best corner, bending away from walls that come too near.'
              : 'The point is close to the best corner now, but still inside: the nearer a wall, the harder it pushes, and no pull gets through.'}
        </Callout>
        <DemoNote>A step is one of Newton’s: solve a set of linear equations for the next place. It costs more than a step along an edge. The cubes are solved to a thousandth.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
