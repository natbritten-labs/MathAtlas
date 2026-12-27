'use client';

import { useMemo, useRef, useState } from 'react';
import { farRests, onDisc } from '@/lib/diff-equations/flows';
import { pathFrom, polyDegree, readPlanar, restPoints, type Box, type Law2 } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, KeepPair, Key, Legend, PlayButtons, polyline, restMark, RestKeys, Row, Stage, Stats, TextField, useRunning, useSimLoop } from '../shared/kit';

const VIEW: Box = { x0: -1, x1: 1, y0: -1, y1: 1 };
const PRESETS: { name: string; f: string; g: string; at: [number, number] }[] = [
  { name: 'Uphill at infinity', f: 'x', g: 'x^2 + y^2 - 1', at: [-0.5, -0.6] },
  { name: 'A saddle', f: 'x', g: '-y', at: [0.15, 0.8] },
  { name: 'Rabbits and foxes', f: 'x*(2 - y)', g: 'y*(x - 2)', at: [0.5, 0.3] },
  { name: 'Van der Pol', f: 'y', g: '(1 - x^2)*y - x', at: [0.05, 0.05] },
  { name: 'Four corners', f: 'x*(1 - x^2)', g: 'y*(1 - y^2)', at: [0.1, 0.05] },
];
const [MARGIN, BIG] = [16, 0.995];
/** The whole infinite plane on a disc, infinity included. */
export function WholePlaneDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [pair, setPair] = useState<[string, string]>([PRESETS[0].f, PRESETS[0].g]);
  const [at, setAt] = useState<[number, number]>(PRESETS[0].at);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flow = useRef<Flow | null>(null);
  flow.current ??= new Flow(2000);
  useSimLoop(() => tick((v) => (v + 1) % 1e6), running, box);
  const read = useMemo(() => readPlanar(...pair), [pair]);
  const degree = useMemo(() => (read.value ? polyDegree(read.value.law) : null), [read]);
  const good = useRef({ planar: read.value!, degree: degree ?? 1, n: 0 });
  if (read.value && degree !== null && good.current.planar !== read.value) good.current = { planar: read.value, degree, n: good.current.n + 1 };
  const { planar, degree: d } = good.current;
  const disc: Law2 = useMemo(() => {
    const f = onDisc(planar.law, d);
    return (u, v) => (u * u + v * v < 0.9999 ? f(u, v) : [NaN, NaN]);
  }, [planar, d]);
  const near = useMemo(() => restPoints(planar, { x0: -8, x1: 8, y0: -8, y1: 8 }, 26), [planar]);
  const far = useMemo(() => farRests(planar.law, d), [planar, d]);
  const [u, v] = at;
  const run = useMemo(() => {
    const f = onDisc(planar.law, d);
    const back: Law2 = (a, b) => { const [p, q] = f(a, b); return [-p, -q]; };
    const wide = { x0: -1.05, x1: 1.05, y0: -1.05, y1: 1.05 };
    return { on: pathFrom(f, u, v, 150, wide, 7000), back: pathFrom(back, u, v, 150, wide, 7000) };
  }, [planar, d, u, v]);
  const side = (w: number) => Math.min(w, 560);
  const frame = (w: number, h: number) => {
    const r = h / 2 - MARGIN;
    return { r, X: (a: number) => w / 2 + a * r, Y: (b: number) => h / 2 - b * r, left: w / 2 - r, right: w / 2 + r, top: h / 2 - r, bottom: h / 2 + r };
  };
  const set = (a: number, b: number) => {
    const s = Math.max(1, Math.hypot(a, b) / BIG);
    setAt([a / s, b / s]);
  };
  const end = run.on.at(-1)!;
  const size = Math.hypot(end[0], end[1]);
  const [w0, w1] = [Math.sqrt(1 - u * u - v * v), Math.sqrt(Math.max(0, 1 - size * size))];
  const goal = near.points.find((p) => { const s = Math.sqrt(1 + p.x * p.x + p.y * p.y); return Math.hypot(p.x / s - end[0], p.y / s - end[1]) < 0.02; });
  const angle = ((Math.atan2(end[1], end[0]) * 180) / Math.PI + 360) % 360;
  const odd = read.value && degree === null;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="The whole plane drawn on a disc, with the rim standing for infinity"
          height={side}
          pointer={{ start: (px, py, w, h) => { const c = frame(w, h); set((px - w / 2) / c.r, (h / 2 - py) / c.r); return {}; }, move: (px, py, _s, w, h) => { const c = frame(w, h); set((px - w / 2) / c.r, (h / 2 - py) / c.r); } }}
          draw={(ctx, w, h) => {
            const c = frame(w, h);
            ctx.fillStyle = '#0d1224';
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, c.r, 0, 2 * Math.PI);
            ctx.fill();
            // Lines x = const and y = const, which all run to the same points at the rim.
            for (const k of [-4, -2, -1, 0, 1, 2, 4]) for (const flip of [false, true]) {
              const pts = Array.from({ length: 81 }, (_, i): [number, number] => {
                const s = Math.tan(((i - 40) / 40) * 1.55);
                const [x, y] = flip ? [s, k] : [k, s];
                const m = Math.sqrt(1 + x * x + y * y);
                return [c.X(x / m), c.Y(y / m)];
              });
              polyline(ctx, pts, k ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.45)', 1);
            }
            flow.current!.show(`${good.current.n}|${w}`, disc, VIEW);
            flow.current!.draw(ctx, c, disc, VIEW, running);
            ctx.strokeStyle = far === null ? INK.start : INK.exact;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, c.r, 0, 2 * Math.PI);
            ctx.stroke();
            const map = (p: readonly (readonly [number, number])[]) => p.map(([a, b]) => [c.X(a), c.Y(b)] as [number, number]);
            polyline(ctx, map(run.back), INK.other, 2, [6, 4]);
            polyline(ctx, map(run.on), INK.path, 3);
            for (const p of near.points) {
              const s = Math.sqrt(1 + p.x * p.x + p.y * p.y);
              restMark(ctx, c.X(p.x / s), c.Y(p.y / s), p.kind, 6);
            }
            for (const p of far ?? []) restMark(ctx, c.X(Math.cos(p.angle)), c.Y(Math.sin(p.angle)), p.pulls && p.gathers ? 'sink' : !p.pulls && !p.gathers ? 'source' : 'saddle', 7);
          }}
          overlay={(w, h) => {
            const c = frame(w, h);
            return <Grip x={c.X(u)} y={c.Y(v)} colour={INK.start} name="Start" value={`x = ${fmt(u / w0, 2)}, y = ${fmt(v / w0, 2)}`} onMove={(a, b) => set((a - w / 2) / c.r, (h / 2 - b) / c.r)} onNudge={(a, b) => set(u + 0.02 * a, v + 0.02 * b)} />;
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>future</Key>
          <Key colour={INK.other} dashed>past</Key>
          <RestKeys />
        </Legend>
        <Row>{PRESETS.map((p) => <ActionButton key={p.name} onClick={() => { setPair([p.f, p.g]); setAt(p.at); }}>{p.name}</ActionButton>)}</Row>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="x′ =" value={pair[0]} onChange={(f) => setPair([f, pair[1]])} problem={read.error !== null && read.which !== 1 ? read.error : odd ? 'Only sums of powers here, up to degree 5.' : null} mono />
          <TextField label="y′ =" value={pair[1]} onChange={(g) => setPair([pair[0], g])} problem={read.error !== null && read.which === 1 ? read.error : null} mono />
        </div>
        <KeepPair name="start" x={[-BIG, BIG]} y={[-BIG, BIG]} value={at} onRestore={setAt} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Stats>
          <DemoStat value={near.crowded ? 'a whole curve' : String(near.points.length)} label="points of rest found with |x|, |y| up to 8" />
          <DemoStat value={far === null ? 'the whole rim' : String(far.length)} label="points of rest on the rim" />
        </Stats>
        <Callout>
          {goal
            ? `The path ends at rest at (${fmt(goal.x, 2)}, ${fmt(goal.y, 2)}), well inside the plane.`
            : w1 < 0.03
              ? `The path runs off to infinity, in the direction of ${fmt(angle, 0)}° from the x axis. On an ordinary map it just leaves the page. Here you can see where it goes, and who goes with it.`
              : far !== null && far.length === 0
                ? 'There is no point of rest on the rim: far out, everything goes round. Try starts near the middle and near the rim.'
                : 'The path neither rests nor has run off to infinity yet. Drag the start close to the rim and see what comes in from far away.'}
        </Callout>
        <DemoNote>A point (x, y) is drawn at (x, y)/√(1 + x² + y²), Henri Poincaré’s idea of the 1880s. This works for polynomials, whose flow can be slowed down so that it stays finite on the rim. Marks on the rim show straight directions along which paths come and go.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
