'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { nearestOnLine, plus, pNormOf, polygonNorm, shortestRegion, type PlaneNorm, type Vec } from '@/lib/functional-analysis/planes';
import { BOLD, Callout, disc, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, line, mapped, Pair, Panel, planeAxes, planeOf, polyline, region, Stage } from '../shared/kit';

type Task = 'ways' | 'nearest';
const CORNERS: Vec[] = [[1, 0.25], [0.45, 0.95], [-0.7, 0.8]];
const HALF = 2.3;
const P_MOST = 41;
/** The slider runs evenly in the logarithm of p and ends at infinity. */
const toP = (s: number) => (s >= P_MOST - 1 ? Infinity : 0.5 * 2 ** (s / 8));
export function ShapeBallDemo() {
  const [kind, setKind] = useState<'corners' | 'p'>('corners');
  const [corners, setCorners] = useState<Vec[]>(CORNERS);
  const [s, setS] = useState(16);
  const [task, setTask] = useState<Task>('ways');
  const [a, setA] = useState<Vec>([-1.3, -0.9]);
  const [b, setB] = useState<Vec>([1.2, 1.05]);
  const p = toP(s);
  const norm = useMemo<PlaneNorm>(() => (kind === 'p' ? pNormOf(p) : polygonNorm(corners) ?? pNormOf(1)), [kind, corners, p]);
  const flat = kind === 'corners' && !polygonNorm(corners);
  const gap = plus(b, a, -1);
  const length = norm.size(gap);
  const ways = useMemo(() => (norm.convex ? shortestRegion(norm, a, b) : [a, b]), [norm, a, b]);
  // The road runs through the middle, at an angle in degrees.
  const [turn, setTurn] = useState(12);
  const road = useMemo<Vec>(() => [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)], [turn]);
  const near = useMemo(() => (norm.convex ? nearestOnLine(norm, a, [0, 0], road) : null), [norm, a, road]);
  // Only a flat side can touch along a stretch.
  const wide = near && norm.corners ? (near.to - near.from) * norm.size(road) : 0;
  const along = () => {
    if (!norm.corners) return;
    const c = norm.corners;
    const sides = c.map((q, i) => plus(c[(i + 1) % c.length], q, -1)).map(([x, y]) => (((Math.atan2(y, x) * 180) / Math.PI) + 360) % 180);
    // The next side round from the way the road lies now.
    setTurn(sides.map((t) => ({ t, ahead: (t - turn + 540) % 180 })).filter((q) => q.ahead > 0.01 && q.ahead < 179.99).sort((x, y) => x.ahead - y.ahead)[0]?.t ?? sides[0]);
  };
  const moved = (i: number, v: Vec) => setCorners((c) => c.map((q, k) => (k === i ? v : q)));
  return (
    <DemoFrame>
      <Pair>
        <Panel title={kind === 'corners' ? 'The unit ball: drag its corners' : `The unit ball of the ${p === Infinity ? 'max' : 'p'}-norm`} tone={INK.crowd}>
          <Stage
            label="A unit ball in the plane, with its dual ball in the background"
            height={(w) => Math.min(w, 380)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, 1.9);
              planeAxes(ctx, w, h, v);
              region(ctx, mapped(v, norm.dualEdge), INK.aidSoft, INK.aid, 1.4, [5, 4]);
              region(ctx, mapped(v, norm.edge), INK.crowdSoft, INK.crowd, 2.6);
              disc(ctx, v.X(0), v.Y(0), 3, INK.text);
              // Outside the ball, clear of the handle at its corner.
              const [ex, ey] = norm.edge[0];
              const far = Math.hypot(ex, ey) || 1;
              label(ctx, 'length 1', Math.min(w - 30, v.X(ex) + (44 * ex) / far), v.Y(ey) - (24 * ey) / far - 6, INK.crowd, 'center');
            }}
            overlay={(w, h) => {
              if (kind === 'p') return null;
              const v = planeOf(w, h, 1.9);
              return corners.map(([x, y], i) => (
                <Grip key={i} x={v.X(x)} y={v.Y(y)} colour={INK.crowd} name={`Corner ${i + 1} of the ball`} value={`${fmt(x, 2)}, ${fmt(y, 2)}`} onMove={(px, py) => moved(i, v.keep(...v.at(px, py)))} onNudge={(dx, dy) => moved(i, v.keep(x + 0.04 * dx, y + 0.04 * dy))} />
              ));
            }}
          />
        </Panel>
        <Panel title={task === 'ways' ? 'Every shortest way from A to B' : 'The nearest points of a road'} tone={INK.out}>
          <Stage
            label="The plane measured with this unit ball"
            height={(w) => Math.min(w, 380)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, HALF);
              planeAxes(ctx, w, h, v);
              const [A, B] = mapped(v, [a, b]);
              if (task === 'ways') {
                if (ways.length === 4) {
                  region(ctx, mapped(v, ways), INK.outSoft, INK.out, 1.6);
                  // One staircase inside it, as short as the edges.
                  const [, c] = ways;
                  const [u1, u2] = [plus(c, a, -1), plus(b, c, -1)];
                  const steps: Vec[] = [a];
                  for (let k = 0; k < 5; k++) for (const u of [u1, u2]) steps.push(plus(steps[steps.length - 1], u, 0.2));
                  polyline(ctx, mapped(v, steps), INK.out, 1.4, [4, 3]);
                }
                polyline(ctx, [A, B], norm.convex ? INK.out : INK.gap, 2.4);
                label(ctx, 'A', A[0] - 14, A[1] + 12, INK.one, 'center', BOLD);
                label(ctx, 'B', B[0] + 14, B[1] - 12, INK.two, 'center', BOLD);
              } else {
                line(ctx, v.X(-9 * road[0]), v.Y(-9 * road[1]), v.X(9 * road[0]), v.Y(9 * road[1]), INK.two, 2);
                if (near) {
                  region(ctx, mapped(v, norm.edge.map((q) => plus(a, q, near.value))), INK.crowdSoft, INK.crowd, 1.8);
                  const ends = mapped(v, [near.from, near.to].map((t): Vec => [t * road[0], t * road[1]]));
                  if (wide > 0.02) polyline(ctx, ends, INK.out, 7);
                  ends.forEach(([x, y]) => disc(ctx, x, y, 4.5, INK.out));
                }
                label(ctx, 'A', A[0] - 14, A[1] + 12, INK.one, 'center', BOLD);
              }
            }}
            overlay={(w, h) => {
              const v = planeOf(w, h, HALF);
              const grip = (q: Vec, set: (n: Vec) => void, name: string, colour: string) => (
                <Grip key={name} x={v.X(q[0])} y={v.Y(q[1])} colour={colour} name={name} value={`${fmt(q[0], 2)}, ${fmt(q[1], 2)}`} onMove={(px, py) => set(v.keep(...v.at(px, py)))} onNudge={(dx, dy) => set(v.keep(q[0] + 0.05 * dx, q[1] + 0.05 * dy))} />
              );
              return [grip(a, setA, 'Point A', INK.one), task === 'ways' ? grip(b, setB, 'Point B', INK.two) : null];
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>points at distance 1</Key>
          <Key colour={INK.aid} dashed>its dual ball</Key>
          <Key colour={INK.out}>{task === 'ways' ? 'shortest ways' : 'nearest points'}</Key>
        </Legend>
        <div className="flex flex-wrap gap-3">
          <OptionGroup aria-label="Kind of ball" value={kind} onValueChange={setKind} options={[{ value: 'corners', label: 'Your own corners' }, { value: 'p', label: 'A p-norm' }]} />
          <OptionGroup aria-label="Question" value={task} onValueChange={setTask} options={[{ value: 'ways', label: 'Shortest ways' }, { value: 'nearest', label: 'Nearest points' }]} />
          {kind === 'corners' ? <ActionButton onClick={() => setCorners(CORNERS)}>Reset the ball</ActionButton> : null}
        </div>
        {kind === 'p' ? <LabeledSlider label="p" value={s} min={0} max={P_MOST - 1} onValueChange={setS} displayValue={p === Infinity ? '∞' : fmt(p, 2)} /> : null}
        {task === 'nearest' ? (
          <div className="flex flex-wrap items-end gap-3">
            <LabeledSlider className="min-w-48 flex-1" label="Direction of the road" value={turn} min={0} max={180} onValueChange={setTurn} displayValue={`${fmt(turn, 0)}°`} />
            {norm.corners ? <ActionButton onClick={along}>Lay it along a flat side</ActionButton> : null}
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {task === 'ways' ? <DemoStat value={fmt(length, 2)} label="length from A to B with this ball" /> : <DemoStat value={near ? fmt(near.value, 2) : '—'} label="distance from A to the road" />}
          <DemoStat value={fmt(Math.hypot(...(task === 'ways' ? gap : a)), 2)} label={task === 'ways' ? 'the same with a ruler' : 'from A to the middle, with a ruler'} />
          <DemoStat value={task === 'ways' ? (ways.length === 4 ? 'many' : norm.convex ? 'one' : '—') : near ? (wide > 0.02 ? 'a whole stretch' : 'one') : '—'} label={task === 'ways' ? 'shortest ways' : 'nearest points'} />
        </div>
        <Callout tone={norm.convex ? undefined : 'orange'}>
          {!norm.convex
            ? <>For p below 1 the shape is no longer convex, and it isn’t a unit ball at all: one step along each axis would be shorter than the straight line they add up to. The triangle inequality fails.</>
            : flat
              ? <>These corners lie on one line, so they enclose nothing. The pictures use the diamond until the shape opens up again.</>
              : task === 'ways'
                ? ways.length === 4
                  ? <>Between A and B lies a whole patch of shortest ways. Any path that only ever moves in the directions of the two corners on either side of B is as short as the straight one, {fmt(length, 2)}. That happens because the ball has a flat side there.</>
                  : <>Only the straight way has length {fmt(length, 2)}. {length < 1e-9 ? 'A and B are the same point.' : norm.corners ? 'Seen from A, B lies exactly in the direction of a corner of the ball.' : 'This ball has no flat sides, so every detour costs something.'}</>
                : wide > 0.02
                  ? <>The ball about A swells until it touches the road, and it touches along a whole flat side. Every point of the thick stretch is equally near. “The” nearest point doesn’t exist.</>
                  : <>The ball about A swells until it touches the road, at one point only. {norm.corners ? 'Turn the road until it runs along a flat side and that changes.' : 'A ball without flat sides never does anything else.'}</>}
        </Callout>
        <DemoNote>The three corners you drag and their mirror images give the smallest symmetric convex shape around them. The dashed dual ball holds every functional (<em>u</em><sub>1</sub>, <em>u</em><sub>2</sub>) whose value <em>u</em><sub>1</sub><em>x</em> + <em>u</em><sub>2</sub><em>y</em> never exceeds 1 on the ball: a corner of one is a side of the other.</DemoNote>
        <KeepPoint name="A" x={a[0]} y={a[1]} max={4} onRestore={(x, y) => setA([x, y])} />
        <KeepPoint name="B" x={b[0]} y={b[1]} max={4} onRestore={(x, y) => setB([x, y])} />
        {corners.map((c, i) => <KeepPoint key={i} name={`Corner ${i + 1}`} x={c[0]} y={c[1]} max={4} onRestore={(x, y) => moved(i, [x, y])} />)}
      </DemoControls>
    </DemoFrame>
  );
}
