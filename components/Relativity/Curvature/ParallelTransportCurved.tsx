'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { gaussian, makeMetric } from '@/lib/relativity/geometry';
import { angleBetween, carry, enclosed, refine, type Point } from '@/lib/relativity/holonomy';
import { arrow, Callout, clamp, disc, fmt, Grip, INK, Keep, Key, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polyline, Stage, useRunning, useSimLoop } from '../shared/kit';

const surface = (name: string, z: (x: number, y: number) => number, g: [string, string, string], about: string) => ({
  name,
  z,
  slope: (x: number, y: number) => [(z(x + 1e-4, y) - z(x - 1e-4, y)) / 2e-4, (z(x, y + 1e-4) - z(x, y - 1e-4)) / 2e-4],
  metric: makeMetric(['x', 'y'], { 'x,x': g[0], 'x,y': g[1], 'y,y': g[2] }),
  about,
});
const SURFACES = {
  ball: surface('Ball', (x, y) => Math.sqrt(9 - x * x - y * y) - 2.2, ['1 + x^2/(9-x^2-y^2)', 'x*y/(9-x^2-y^2)', '1 + y^2/(9-x^2-y^2)'], 'curved the same everywhere'),
  hill: surface('Hill', (x, y) => 1.3 * Math.exp(-x * x - y * y), ['1 + 6.76*x^2*exp(-2*(x^2+y^2))', '6.76*x*y*exp(-2*(x^2+y^2))', '1 + 6.76*y^2*exp(-2*(x^2+y^2))'], 'curved one way at the top and the other way round its foot'),
  saddle: surface('Saddle', (x, y) => 0.3 * (x * x - y * y), ['1 + 0.36*x^2', '-0.36*x*y', '1 + 0.36*y^2'], 'curved the opposite way to a ball'),
  paper: surface('Bent paper', (x) => 0.45 * Math.sin(2 * x), ['1 + 0.81*cos(2*x)^2', '0', '1'], 'bent, but flat as far as anyone living in it can tell'),
};
type Id = keyof typeof SURFACES;
const R = 1.9;
const circle: Point[] = Array.from({ length: 48 }, (_, i) => [Math.cos((2 * Math.PI * i) / 48), Math.sin((2 * Math.PI * i) / 48)]);
const N = 30;
const DEG = 180 / Math.PI;
const heat = (K: number, light = 1) => {
  const s = Math.tanh(1.1 * Math.abs(K));
  const [r, g, b] = K > 0 ? [251, 146, 60] : [56, 132, 248];
  const mix = (a: number, base: number) => Math.round((base + (a - base) * s) * light);
  return `rgb(${mix(r, 52)}, ${mix(g, 60)}, ${mix(b, 88)})`;
};

/** Draw a loop, carry an arrow round it without turning it, and see it come back turned. */
export function ParallelTransportCurved() {
  const box = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<Id>('hill');
  const [shape, setShape] = useState<Point[]>(circle);
  const [centre, setCentre] = useState<Point>([0.1, 0]);
  const [size, setSize] = useState(0.75);
  const [q, setQ] = useState(1);
  const [running, setRunning] = useRunning();
  const drawing = useRef<Point[]>([]);
  useSimLoop((dt) => setQ((v) => (v > 1.35 ? 0 : v + 0.16 * dt)), running, box);
  const s = SURFACES[id];

  const loop = useMemo<Point[]>(() => shape.map(([x, y]) => [clamp(centre[0] + size * x, -R, R), clamp(centre[1] + size * y, -R, R)]), [shape, centre, size]);
  const walk = useMemo(() => refine(loop, 0.03), [loop]);
  const arrows = useMemo(() => carry(s.metric, walk, [0.6, 0]), [s, walk]);
  const sum = useMemo(() => enclosed(s.metric, loop), [s, loop]);
  const cells = useMemo(
    () => Array.from({ length: N * N }, (_, k) => {
      const x = -R + ((k % N) + 0.5) * ((2 * R) / N);
      const y = -R + (Math.floor(k / N) + 0.5) * ((2 * R) / N);
      return { x, y, K: gaussian(s.metric, [x, y]) };
    }),
    [s],
  );
  const at = Math.min(walk.length - 1, Math.floor(q * walk.length));
  const total = sum.curvature * DEG;
  // The arrow's angle is only known up to whole turns; the enclosed curvature says which.
  const raw = angleBetween(s.metric, walk[0], arrows[0], arrows[arrows.length - 1]) * DEG;
  const turn = raw + 360 * Math.round((total - raw) / 360);
  const done = q >= 1;
  const zero = Math.abs(total) < 0.5;

  const map = (w: number, h: number) => {
    const u = (Math.min(w, h) - 16) / (2 * R);
    return { u, X: (x: number) => w / 2 + x * u, Y: (y: number) => h / 2 - y * u, inv: (px: number, py: number): Point => [clamp((px - w / 2) / u, -R, R), clamp((h / 2 - py) / u, -R, R)] };
  };
  const finish = () => {
    const d = drawing.current;
    drawing.current = [];
    if (d.length < 8) return;
    const cx = d.reduce((a, p) => a + p[0], 0) / d.length;
    const cy = d.reduce((a, p) => a + p[1], 0) / d.length;
    const reach = Math.max(...d.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
    if (reach < 0.15) return;
    setShape(d.map((p) => [(p[0] - cx) / reach, (p[1] - cy) / reach]));
    setCentre([cx, cy]);
    setSize(reach);
    setQ(0);
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The surface">
            <Stage
              label={`${s.name} in three dimensions, with the loop and the carried arrow`}
              height={(w) => clamp(w * 0.8, 280, 360)}
              draw={(ctx, w, h) => {
                const u = Math.min(w / 5.6, h / 4.4);
                const [c, d] = [Math.cos(0.55), Math.sin(0.55)];
                const tilt = 0.62;
                const P = (x: number, y: number, z: number): [number, number] => [w / 2 + u * (c * x - d * y), h / 2 + 0.25 * u - u * (tilt * (d * x + c * y) + 0.8 * z)];
                const on = (x: number, y: number) => P(x, y, s.z(x, y));
                const step = (2 * R) / N;
                [...cells].sort((a, b) => d * b.x + c * b.y - (d * a.x + c * a.y)).forEach(({ x, y, K }) => {
                  const [sx, sy] = s.slope(x, y);
                  const light = clamp((1 + 0.55 * sx - 0.35 * sy) / Math.hypot(1, sx, sy), 0.45, 1.25);
                  ctx.fillStyle = heat(K, light);
                  ctx.strokeStyle = 'rgba(10,10,26,0.25)';
                  ctx.beginPath();
                  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ctx.lineTo(...on(x + (i * step) / 2, y + (j * step) / 2));
                  ctx.closePath();
                  ctx.fill();
                  ctx.stroke();
                });
                polyline(ctx, walk.map((p) => on(...p)), INK.event, 1.8);
                const draw = (i: number, colour: string, width: number) => {
                  const [x, y] = walk[i];
                  const [vx, vy] = arrows[i];
                  const [sx, sy] = s.slope(x, y);
                  const z = s.z(x, y);
                  arrow(ctx, ...P(x, y, z), ...P(x + vx, y + vy, z + sx * vx + sy * vy), colour, width, 9);
                };
                for (let k = 1; k < 9; k++) {
                  const i = Math.floor((k / 9) * walk.length);
                  if (i < at) draw(i, 'rgba(240,171,252,0.55)', 1.5);
                }
                draw(0, INK.event, 3);
                draw(at, INK.mover, 3.4);
                disc(ctx, ...on(...walk[at]), 4.5, INK.mover);
              }}
            />
          </Panel>
          <Panel title="Seen from straight above: draw a loop here" tone={INK.event}>
            <Stage<true>
              label="Map of the surface. Draw a closed loop."
              height={(w) => clamp(w * 0.8, 280, 360)}
              draw={(ctx, w, h) => {
                const { u, X, Y } = map(w, h);
                const step = (2 * R * u) / N;
                for (const c of cells) {
                  ctx.fillStyle = heat(c.K);
                  ctx.fillRect(X(c.x) - step / 2, Y(c.y) - step / 2, step + 0.7, step + 0.7);
                }
                polyline(ctx, walk.map(([x, y]) => [X(x), Y(y)]), INK.event, 2.2);
                if (drawing.current.length > 1) polyline(ctx, drawing.current.map(([x, y]) => [X(x), Y(y)]), INK.light, 2.5);
                const v = (i: number, colour: string, width: number) => arrow(ctx, X(walk[i][0]), Y(walk[i][1]), X(walk[i][0] + arrows[i][0]), Y(walk[i][1] + arrows[i][1]), colour, width, 9);
                v(0, INK.event, 2.6);
                v(at, INK.mover, 3);
                line(ctx, X(-R), Y(-R), X(R), Y(-R), INK.axis);
              }}
              pointer={{
                start: (x, y, w, h) => {
                  drawing.current = [map(w, h).inv(x, y)];
                  return true;
                },
                move: (x, y, _, w, h) => {
                  const p = map(w, h).inv(x, y);
                  const last = drawing.current[drawing.current.length - 1];
                  if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.05) return;
                  drawing.current.push(p);
                  // A new frame, so that the line being drawn shows.
                  setQ((v) => (v === 0 ? 1e-6 : 0));
                },
                end: finish,
              }}
              overlay={(w, h) => {
                const { u, X, Y } = map(w, h);
                const go = (x: number, y: number) => setCentre([clamp(x, -1.6, 1.6), clamp(y, -1.6, 1.6)]);
                return <Grip x={X(centre[0])} y={Y(centre[1])} colour={INK.event} name="Middle of the loop" value={`${fmt(centre[0], 2)}, ${fmt(centre[1], 2)}`} onMove={(x, y) => go((x - w / 2) / u, (h / 2 - y) / u)} onNudge={(d, e) => go(centre[0] + 0.05 * d, centre[1] + 0.05 * e)} />;
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.event}>arrow at the start</Key>
          <Key colour={INK.mover}>arrow being carried</Key>
          <Key colour="#fb923c" dot>curved like a ball</Key>
          <Key colour="#3884f8" dot>curved like a saddle</Key>
        </Legend>
        <OptionGroup aria-label="Surface" value={id} onValueChange={(v) => { setId(v); setQ(0); }} options={(Object.keys(SURFACES) as Id[]).map((k) => ({ value: k, label: SURFACES[k].name }))} />
        <LabeledSlider label="Size of the loop" value={size} min={0.15} max={1.9} step={0.01} displayValue={fmt(size, 2)} onValueChange={setSize} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { setShape(circle); setCentre([0.1, 0]); setSize(0.75); setQ(0); }} resetLabel="Circle again" />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(turn, 1)}°`} label="the arrow comes back turned by" />
          <DemoStat value={`${fmt(total, 1)}°`} label="curvature inside the loop, added up" />
        </div>
        <Callout>
          {!done ? (
            <>The arrow is carried along the surface and never turned on purpose. Compare it with the white one when it gets back.</>
          ) : id === 'paper' ? (
            <>The paper is bent, and still the arrow comes home unturned, whatever loop you draw. Bending without stretching is not curvature: unroll the sheet and nothing in it has changed.</>
          ) : zero ? (
            <>The arrow comes home as it left. The curvatures inside this loop cancel{id === 'hill' ? ', orange against blue' : ' or are very small'}.</>
          ) : (
            <>Back home, and turned by {fmt(turn, 1)}°, though nobody turned it. That is the curvature the loop encloses. This surface is {s.about}.</>
          )}
        </Callout>
      </DemoControls>
      <Keep name="across" value={centre[0]} min={-1.6} max={1.6} onRestore={(x) => setCentre(([, y]) => [x, y])} />
      <Keep name="up" value={centre[1]} min={-1.6} max={1.6} onRestore={(y) => setCentre(([x]) => [x, y])} />
    </DemoFrame>
  );
}
