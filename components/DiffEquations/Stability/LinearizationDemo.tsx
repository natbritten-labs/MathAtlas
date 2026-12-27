'use client';

import { useMemo, useRef, useState } from 'react';
import { pathFrom, readPlanar, restPoints, type Box, type Law2, type Rest } from '@/lib/diff-equations/plane';
import { Flow } from '../shared/flow';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, HOLDS, INK, Keep, KeepPair, Key, LabeledSlider, layout, Legend, line, Pair, Panel, PlayButtons, restMark, RestKeys, Row, Stage, Stats, TextField, useRunning, useSimLoop, type Axes } from '../shared/kit';

const LAWS = [
  { name: 'Pendulum with friction', f: 'y', g: '-sin(x) - y/3', near: [0, 0] },
  { name: 'A mountain pass', f: 'x + y^2/2', g: '-y + x^2/2', near: [0, 0] },
  { name: 'Secretly pulled in', f: '-y - x*(x^2 + y^2)/2', g: 'x - y*(x^2 + y^2)/2', near: [0, 0] },
  { name: 'Secretly pushed out', f: '-y + x*(x^2 + y^2)/8', g: 'x + y*(x^2 + y^2)/8', near: [0, 0] },
  { name: 'Truly round', f: 'y', g: '-sin(x)', near: [0, 0] },
] as const;
const HALF = 3;
const VIEW: Box = { x0: -HALF, x1: HALF, y0: -HALF, y1: HALF };
const AXES: Axes = { x: [-HALF, HALF], y: [-HALF, HALF], xTicks: [-2, 0, 2], yTicks: [-2, 0, 2], xName: 'x', yName: 'y', left: 28, right: 10, top: 22, bottom: 34 };
const LENS: Axes = { x: [-1, 1], y: [-1, 1], left: 10, right: 10, top: 10, bottom: 26 };
const UNIT: Box = { x0: -1, x1: 1, y0: -1, y1: 1 };
const height = (w: number) => clamp(w - 28, 280, 420);
const sizeText = (v: number) => (v >= 0.1 ? fmt(v, 2) : v >= 0.01 ? fmt(v, 3) : fmt(v, 4));
/** A point of rest under a microscope: the curved law straightens out, and only a borderline case keeps a secret. */
export function LinearizationDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [pair, setPair] = useState<[string, string]>([LAWS[0].f, LAWS[0].g]);
  const [near, setNear] = useState<[number, number]>([0, 0]);
  const [zoom, setZoom] = useState(0.3);
  const [at, setAt] = useState<[number, number]>([0.85, 0.2]);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const flows = useRef<[Flow, Flow] | null>(null);
  flows.current ??= [new Flow(1000), new Flow(800)];
  useSimLoop(() => tick((v) => (v + 1) % 1e6), running, box);
  const read = useMemo(() => readPlanar(...pair), [pair]);
  const last = useRef({ planar: readPlanar(LAWS[0].f, LAWS[0].g).value!, n: 0 });
  if (read.value && read.value !== last.current.planar) last.current = { planar: read.value, n: last.current.n + 1 };
  const { planar, n } = last.current;
  const rests = useMemo(() => restPoints(planar, VIEW).points, [planar]);
  const rest: Rest | null = rests.reduce<Rest | null>((b, p) => (!b || Math.hypot(p.x - near[0], p.y - near[1]) < Math.hypot(b.x - near[0], b.y - near[1]) ? p : b), null);
  /** Half the width of what the lens shows. */
  const L = 2 / 10 ** zoom;
  const [rx, ry] = [rest?.x ?? 0, rest?.y ?? 0];
  const A = useMemo(() => planar.slopes(rx, ry), [planar, rx, ry]);
  // Everything in the lens is measured in units of its half-width, so the straight part looks the same at every zoom.
  const curved: Law2 = useMemo(() => (u, v) => { const [f, g] = planar.law(rx + L * u, ry + L * v); return [f / L, g / L]; }, [planar, rx, ry, L]);
  const straight: Law2 = useMemo(() => (u, v) => [A[0] * u + A[1] * v, A[2] * u + A[3] * v], [A]);
  const off = useMemo(() => {
    let [gap, size] = [0, 0];
    for (let i = 0; i < 72; i++) {
      const [c, s] = [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)];
      const [f, g] = curved(c, s);
      const [p, q] = straight(c, s);
      gap = Math.max(gap, Math.hypot(f - p, g - q));
      size = Math.max(size, Math.hypot(p, q));
    }
    return size > 0 ? gap / size : Infinity;
  }, [curved, straight]);
  const [u, v] = at;
  const paths = useMemo(() => {
    const far: Box = { x0: -1.6, x1: 1.6, y0: -1.6, y1: 1.6 };
    return { curved: pathFrom(curved, u, v, 40, far, 5000), straight: pathFrom(straight, u, v, 40, far, 5000) };
  }, [curved, straight, u, v]);
  const move = (a: number, b: number) => setAt([clamp(a, -0.98, 0.98), clamp(b, -0.98, 0.98)]);
  const root = rest?.roots;
  const say = !rest
    ? 'There is no point of rest in this picture, so there is nothing to put under the microscope.'
    : rest.sure
      ? `${HOLDS(rest.kind) ? 'Both eigenvalues have a negative real part, so the straight law draws everything in, and close by the curved law does the same.' : rest.kind === 'saddle' ? 'One eigenvalue is positive and one negative: in along one line, out along another. The curved law has the same two ways in and two ways out, only bent.' : 'An eigenvalue has a positive real part, so the straight law pushes away, and the curved one does the same.'} ${off < 0.02 ? 'At this zoom you can hardly tell the two paths apart.' : 'Zoom in and the two paths fall together.'}`
      : rest.kind === 'centre'
        ? 'At every zoom the straight law goes round in closed loops. That is a borderline case, and here the microscope is blind: the bent part that it hides decides whether paths creep in, creep out or close up. Look at the full path in the first picture.'
        : 'One eigenvalue is zero, so along one line the straight law says nothing at all. What happens there is up to the curved part.';
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The whole law. Tap a point of rest">
            <Stage
              label="Flow of the curved law with its points of rest and the place under the lens"
              height={height}
              pointer={{ start: (px, py, w, h) => { const l = layout(w, h, AXES); setNear([l.atX(px), l.atY(py)]); return {}; }, move: (px, py, _s, w, h) => { const l = layout(w, h, AXES); setNear([l.atX(px), l.atY(py)]); } }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, AXES);
                flows.current![0].show(`${n}|${w}`, planar.law, VIEW);
                flows.current![0].draw(ctx, c, planar.law, VIEW, running);
                c.curve(paths.curved.map(([a, b]) => [rx + L * a, ry + L * b] as const), INK.path, 2.4);
                c.inside(() => {
                  rests.forEach((p) => restMark(ctx, c.X(p.x), c.Y(p.y), p.kind));
                  const r = Math.max(9, c.X(L) - c.X(0));
                  ctx.strokeStyle = INK.start;
                  ctx.lineWidth = 2;
                  if (rest) ctx.strokeRect(c.X(rx) - r, c.Y(ry) - r, 2 * r, 2 * r);
                });
              }}
            />
          </Panel>
          <Panel title={`Under the lens: ${sizeText(2 * L)} across`}>
            <Stage
              label="The same law close to the point of rest, with the straight law for comparison"
              height={height}
              pointer={{ start: (px, py, w, h) => { const l = layout(w, h, LENS); move(l.atX(px), l.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const l = layout(w, h, LENS); move(l.atX(px), l.atY(py)); } }}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, LENS);
                line(ctx, c.left, c.Y(0), c.right, c.Y(0), INK.grid);
                line(ctx, c.X(0), c.top, c.X(0), c.bottom, INK.grid);
                flows.current![1].show(`${n}|${rx}|${ry}|${L.toPrecision(3)}|${w}`, curved, UNIT);
                flows.current![1].draw(ctx, c, curved, UNIT, running);
                c.curve(paths.curved, INK.path, 3);
                c.curve(paths.straight, INK.exact, 1.8, [6, 5]);
                if (rest) c.inside(() => restMark(ctx, c.X(0), c.Y(0), rest.kind));
                ctx.strokeStyle = INK.start;
                ctx.lineWidth = 1.5;
                ctx.strokeRect(c.left, c.top, c.right - c.left, c.bottom - c.top);
              }}
              overlay={(w, h) => {
                const l = layout(w, h, LENS);
                return <Grip x={l.X(u)} y={l.Y(v)} colour={INK.start} name="Start in the lens" value={`${fmt(u, 2)}, ${fmt(v, 2)} of the half-width`} onMove={(a, b) => move(l.atX(a), l.atY(b))} onNudge={(a, b) => move(u + 0.04 * a, v + 0.04 * b)} />;
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.path}>path of the curved law</Key>
          <Key colour={INK.exact} dashed>path of the straight one</Key>
          <RestKeys />
        </Legend>
        <LabeledSlider label="Zoom" value={zoom} min={0} max={3} step={0.02} displayValue={`${fmt(10 ** zoom, zoom < 1 ? 1 : 0)}×`} onValueChange={setZoom} />
        <Row>
          {LAWS.map((l) => <ActionButton key={l.name} onClick={() => { setPair([l.f, l.g]); setNear([l.near[0], l.near[1]]); }}>{l.name}</ActionButton>)}
        </Row>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="x′ = (use x and y)" value={pair[0]} onChange={(s) => setPair([s, pair[1]])} problem={read.which === 0 ? read.error : null} max={60} mono />
          <TextField label="y′ = (use x and y)" value={pair[1]} onChange={(s) => setPair([pair[0], s])} problem={read.which === 1 ? read.error : null} max={60} mono />
        </div>
        <Keep name="lens across" value={near[0]} min={-HALF} max={HALF} onRestore={(a) => setNear([a, near[1]])} />
        <Keep name="lens up" value={near[1]} min={-HALF} max={HALF} onRestore={(b) => setNear([near[0], b])} />
        <KeepPair name="start in the lens" x={[-1, 1]} y={[-1, 1]} value={at} onRestore={setAt} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Stats>
          <DemoStat value={rest && Number.isFinite(off) ? `${fmt(100 * off, off < 0.01 ? 3 : off < 0.1 ? 2 : 1)}%` : '—'} label="most the straight law is off at the rim of the lens" />
          <DemoStat value={root ? (root[0][1] ? `${fmt(root[0][0], 2)} ± ${fmt(Math.abs(root[0][1]), 2)}i` : `${fmt(root[0][0], 2)}, ${fmt(root[1][0], 2)}`) : '—'} label="eigenvalues" />
        </Stats>
        <Callout>{say}</Callout>
        <DemoNote>The straight law is the matrix of the four slopes at the point of rest, times the distance from it. You can use + − * / ^, sin, cos, exp, log, sqrt, abs and pi.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
