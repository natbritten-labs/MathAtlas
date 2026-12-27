'use client';

import { Fragment, useMemo, useRef, useState } from 'react';
import { patrol, settledLoop } from '@/lib/diff-equations/flows';
import { pathFrom, type Box, type Law2 } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, arrow, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, Grip, INK, Keep, Key, LabeledSlider, layout, Legend, line, PlayButtons, restMark, fmt, Stage, Stats, ToggleButton, useRunning, useSimLoop, type Axes } from '../shared/kit';

const VIEW: Box = { x0: 0, x1: 3.4, y0: 0, y1: 4.6 };
const AXES: Axes = { x: [0, 3.4], y: [0, 4.6], xTicks: [0, 1, 2, 3], yTicks: [0, 1, 2, 3, 4], xName: 'ADP', yName: 'fructose phosphate', left: 26, bottom: 36 };
const A = 0.08;
type P = readonly [number, number];
/** A first fence that fails along two sides. */
const FIRST: P[] = [[0.04, 0.15], [2.4, 0.15], [2.4, 2.6], [1.5, 3.4], [0.04, 3.4]];
/** Sel'kov's model of glycolysis, 1968, in scaled units. */
const law = (b: number): Law2 => (x, y) => [-x + A * y + x * x * y, b - A * y - x * x * y];
/** A fence that holds for this b: up to the line y = b/a and down along slope −1. */
const works = (b: number): P[] => {
  const top = Math.min(VIEW.y1 - 0.02, b / A + 0.05);
  // Along x + y = const the inward speed is x − b, so the slanted side may start only beyond x = b.
  const from = b + 0.1;
  const right = Math.min(VIEW.x1 - 0.02, from + top - 0.03);
  return [[0.005, 0.03], [right, 0.03], [right, Math.max(0.05, from + top - right)], [from, top], [0.005, top]];
};
/** The reader puts up a fence that no path can leave; with a point inside that drives everything away, a loop is certain. */
export function FenceDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [b, setB] = useState(0.6);
  const [fence, setFence] = useState<P[]>(FIRST);
  const [show, setShow] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(1800);
  useSimLoop(() => tick((v) => (v + 1) % 1e6), running, box);
  const f = useMemo(() => law(b), [b]);
  const gates = useMemo(() => patrol(f, fence), [f, fence]);
  const rest: P = [b, b / (A + b * b)];
  const trace = -1 + 2 * rest[0] * rest[1] - (A + b * b);
  const repels = trace > 0;
  const tight = gates.filter((g) => g.inward > 0).length;
  const inside = fence.reduce((odd, p, i) => {
    const q = fence[(i + 1) % fence.length];
    return p[1] > rest[1] !== q[1] > rest[1] && rest[0] < ((q[0] - p[0]) * (rest[1] - p[1])) / (q[1] - p[1]) + p[0] ? !odd : odd;
  }, false);
  // A fence that crosses itself encloses nothing one could rely on.
  const crossed = fence.some((p, i) => fence.some((r, j) => {
    if (Math.abs(i - j) < 2 || Math.abs(i - j) === fence.length - 1) return false;
    const [q, s] = [fence[(i + 1) % fence.length], fence[(j + 1) % fence.length]];
    const side = (o: P, u: P, v: P) => Math.sign((u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]));
    return side(p, q, r) !== side(p, q, s) && side(r, s, p) !== side(r, s, q);
  }));
  const done = tight === fence.length && inside && !crossed;
  const loop = useMemo(() => settledLoop(f, rest[0] + 0.3, rest[1], 0.02, 300, rest), [f, rest[0], rest[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const drop = useMemo(() => pathFrom(f, fence[2][0] - 0.1, Math.max(0.2, fence[2][1] - 0.3), 40, { x0: -1, x1: 8, y0: -1, y1: 9 }, 5000), [f, fence]);
  const move = (i: number, x: number, y: number) => setFence(fence.map((p, k) => (k === i ? [clamp(x, 0.005, VIEW.x1 - 0.02), clamp(y, 0.02, VIEW.y1 - 0.02)] : p)));
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A flow with a fence of five posts that can be dragged"
          height={(w) => clamp(w * 0.8, 340, 520)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, AXES);
            flow.current!.show(`${b}|${w}`, f, VIEW);
            flow.current!.draw(ctx, c, f, VIEW, running);
            c.curve(drop, 'rgba(34, 211, 238, 0.8)', 1.6);
            if (show && loop) c.curve(loop.loop, INK.other, 3.4);
            c.inside(() => {
              gates.forEach((g) => {
                const good = g.inward > 0;
                line(ctx, c.X(g.a[0]), c.Y(g.a[1]), c.X(g.b[0]), c.Y(g.b[1]), good ? INK.good : INK.warn, 3.4, good ? [] : [9, 5]);
                for (let k = 1; k < 8; k++) {
                  const [x, y] = [g.a[0] + (k / 8) * (g.b[0] - g.a[0]), g.a[1] + (k / 8) * (g.b[1] - g.a[1])];
                  const [u, v] = f(x, y);
                  const [dx, dy] = [(u * (c.right - c.left)) / 3.4, (-v * (c.bottom - c.top)) / 4.6];
                  const d = Math.hypot(dx, dy) || 1;
                  arrow(ctx, c.X(x), c.Y(y), c.X(x) + (17 * dx) / d, c.Y(y) + (17 * dy) / d, INK.exact, 1.4, 6);
                }
              });
              restMark(ctx, c.X(rest[0]), c.Y(rest[1]), repels ? 'spiral source' : 'spiral sink', 7);
            });
          }}
          overlay={(w, h) => {
            const p = layout(w, h, AXES);
            return fence.map(([x, y], i) => <Grip key={i} x={p.X(x)} y={p.Y(y)} colour={INK.start} name={`Fence post ${i + 1}`} value={`${fmt(x, 2)}, ${fmt(y, 2)}`} onMove={(a, q) => move(i, p.atX(a), p.atY(q))} onNudge={(a, q) => move(i, x + 0.04 * a, y + 0.05 * q)} />);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.good}>crossed only inwards</Key>
          <Key colour={INK.warn} dashed>paths can slip out</Key>
          <Key colour={INK.path}>one path</Key>
          {show && <Key colour={INK.other}>the loop</Key>}
        </Legend>
        {fence.map(([x, y], i) => (
          <Fragment key={i}>
            <Keep name={`post ${i + 1} across`} value={x} min={0} max={VIEW.x1} onRestore={(v) => setFence((o) => o.map((p, k) => (k === i ? [v, p[1]] : p)))} />
            <Keep name={`post ${i + 1} up`} value={y} min={0} max={VIEW.y1} onRestore={(v) => setFence((o) => o.map((p, k) => (k === i ? [p[0], v] : p)))} />
          </Fragment>
        ))}
        <LabeledSlider label="Supply of sugar b" value={b} min={0.3} max={1} step={0.01} displayValue={fmt(b, 2)} onValueChange={setB} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => setFence(works(b))}>Show me a fence</ActionButton>
          <ActionButton onClick={() => setFence(FIRST)}>Start again</ActionButton>
          <ToggleButton pressed={show} onPressedChange={setShow} aria-label="Show the loop" disabled={!loop}>Show the loop</ToggleButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={`${tight} of ${fence.length}`} label="sides that let nothing out" />
          <DemoStat value={repels ? 'drives away' : 'draws in'} label="the point of rest" />
        </Stats>
        <Callout>
          {crossed
            ? 'Your fence crosses itself. Pull the posts apart so that it goes once round.'
            : !inside
              ? 'The point of rest is outside your fence. Take it in.'
              : !done
                ? `${fence.length - tight === 1 ? 'One side lets' : `${fence.length - tight} sides let`} paths slip out. Look at the white arrows on the dashed ${fence.length - tight === 1 ? 'side' : 'sides'}, and tilt the fence until they all point in.`
                : repels
                  ? 'Nothing gets out through the fence, and the only point of rest inside drives everything away. A path in here can neither leave nor come to rest. So there must be a closed loop, and you have shown it without solving anything.'
                  : 'Nothing gets out. But the point of rest draws paths in, so they may simply end there. This fence proves nothing about a loop. Change b.'}
        </Callout>
        <DemoNote>x′ = −x + ay + x²y, y′ = b − ay − x²y with a = {A}: Sel’kov’s model of 1968 for the way yeast breaks down sugar, in which the amounts can rise and fall for hours. Each side is tested at 25 points.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
