'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { gamma } from '@/lib/relativity/minkowski';
import { apparentTurn, seenOnBody, type Vec3 } from '@/lib/relativity/seeing';
import { arrow, BOLD, Callout, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

type Shape = 'cube' | 'ball' | 'train';
interface Tile {
  corners: Vec3[];
  colour: string;
}
const FACES: [string, (a: number, b: number) => Vec3][] = [
  ['#e879f9', (a, b) => [a, -0.5, b]],
  ['#7dd3fc', (a, b) => [-0.5, a, b]],
  ['#34d399', (a, b) => [0.5, a, b]],
  ['#64748b', (a, b) => [a, 0.5, b]],
  ['#f59e0b', (a, b) => [a, b, 0.5]],
  ['#94a3b8', (a, b) => [a, b, -0.5]],
];
function cube(at: number, long: number, n = 6): Tile[] {
  return FACES.flatMap(([colour, f]) =>
    Array.from({ length: n * n }, (_, k) => {
      const [i, j] = [k % n, Math.floor(k / n)];
      const p = (a: number, b: number): Vec3 => {
        const q = f(a / n - 0.5, b / n - 0.5);
        return [q[0] * long + at, q[1], q[2]];
      };
      return { colour, corners: [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)] };
    }),
  );
}
function ball(): Tile[] {
  const [N, M] = [24, 12];
  const p = (i: number, j: number): Vec3 => {
    const [a, b] = [(2 * Math.PI * i) / N, (Math.PI * j) / M];
    return [0.6 * Math.sin(b) * Math.cos(a), 0.6 * Math.sin(b) * Math.sin(a), 0.6 * Math.cos(b)];
  };
  return Array.from({ length: N * M }, (_, k) => {
    const [i, j] = [k % N, Math.floor(k / N)];
    const land = i % 12 < 6;
    return { colour: land ? ((i + j) % 2 ? '#e879f9' : '#c026d3') : (i + j) % 2 ? '#7dd3fc' : '#0284c7', corners: [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)] };
  });
}
const SHAPES: Record<Shape, Tile[]> = { cube: cube(0, 1), ball: ball(), train: [-1.7, 0, 1.7].flatMap((x) => cube(x, 1.5, 5).map((t) => ({ ...t, corners: t.corners.map(([a, b, c]) => [a, b * 0.7, c * 0.7] as Vec3) }))) };

/** A body flying past a camera: what the photograph shows beside what the rulers say. */
export function TerrellRotationDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(0.85);
  const [shape, setShape] = useState<Shape>('cube');
  const [far, setFar] = useState(8);
  const [s, setS] = useState(0);
  const [twin, setTwin] = useState(false);
  const [running, setRunning] = useRunning(false);
  useSimLoop((dt) => setS((v) => (v > 3 ? -3 : v + 0.9 * dt)), running, box);
  const phi = apparentTurn(beta, s, far);
  const g = gamma(beta);
  const tiles = SHAPES[shape];
  const cooked = useMemo(
    () =>
      tiles.map((t) => {
        const all = t.corners.map((c) => seenOnBody(c, beta, s, far));
        const turned = t.corners.map(([x, y, z]) => [s + x * Math.cos(phi) - y * Math.sin(phi), far + x * Math.sin(phi) + y * Math.cos(phi), z] as Vec3);
        return { colour: t.colour, seen: all.map((a) => a.seen), measured: all.map((a) => a.measured), turned };
      }),
    [tiles, beta, s, far, phi],
  );
  const long = shape === 'train' ? 4.9 : shape === 'cube' ? 1 : 1.2;

  /** Perspective from the origin, camera pointing at the middle of the track. */
  const photo = (key: 'seen' | 'measured' | 'turned') => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const u = Math.min(w / (shape === 'train' ? 6.2 : 3), h / 1.9) * far;
    const P = ([x, y, z]: Vec3): [number, number] => [w / 2 + (x / y) * u, h / 2 - (z / y) * u + 6];
    for (let k = -8; k <= 8; k++) line(ctx, ...P([k, far, -0.62]), ...P([k + 0.5, far, -0.62]), INK.home, 2);
    const order = cooked.map((t) => ({ t, depth: t[key].reduce((a, c) => a + Math.hypot(...c), 0) })).sort((a, b) => b.depth - a.depth);
    for (const { t } of order) {
      ctx.beginPath();
      t[key].forEach((c, i) => {
        const [X, Y] = P(c);
        if (i) ctx.lineTo(X, Y);
        else ctx.moveTo(X, Y);
      });
      ctx.closePath();
      ctx.fillStyle = t.colour;
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,10,26,0.55)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    if (beta > 0.01) arrow(ctx, w / 2 - 18, 14, w / 2 - 18 + 36, 14, INK.mover, 2);
  };

  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={twin ? 'A body at rest, simply turned' : 'What the camera records'} tone={twin ? INK.exact : INK.light}>
            <Stage label="The photograph of the passing body" height={() => 260} draw={photo(twin ? 'turned' : 'seen')} />
          </Panel>
          <Panel title="Where its parts are at one moment, as measured" tone={INK.home}>
            <Stage label="The measured, contracted body" height={() => 260} draw={photo('measured')} />
          </Panel>
        </Pair>
        <Stage
          label="From above: the measured outline, the outline that is seen, and the light on its way to the camera"
          height={() => 210}
          draw={(ctx, w, h) => {
            const u = Math.min(w / 6.4, 88);
            const y0 = 78;
            const X = (x: number) => w / 2 + x * u;
            const Y = (y: number) => y0 - (y - far) * u;
            const ring: Vec3[] =
              shape === 'ball'
                ? Array.from({ length: 49 }, (_, i) => [0.6 * Math.cos((i * Math.PI) / 24), 0.6 * Math.sin((i * Math.PI) / 24), 0])
                : ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]] as const).flatMap(([a, b], i, all) => {
                    const [c, d] = all[Math.min(i + 1, 4)];
                    const k = shape === 'train' ? 0.7 : 1;
                    return Array.from({ length: 10 }, (_, q) => [(a + ((c - a) * q) / 10) * (shape === 'train' ? 4.9 : 1), (b + ((d - b) * q) / 10) * k, 0] as Vec3);
                  });
            const pts = ring.map((c) => seenOnBody(c, beta, s, far));
            polyline(ctx, pts.map((p) => [X(p.measured[0]), Y(p.measured[1])]), INK.home, 2);
            polyline(ctx, pts.map((p) => [X(p.seen[0]), Y(p.seen[1])]), INK.light, 2.5);
            const cam: [number, number] = [w / 2, Math.min(h - 16, Y(0))];
            const ends = shape === 'ball' ? [0, 12, 24, 36] : [0, 10, 20, 30];
            for (const i of ends) {
              const p = pts[i];
              const [ax, ay] = [X(p.seen[0]), Y(p.seen[1])];
              line(ctx, ax, ay, cam[0], cam[1], 'rgba(253,224,71,0.35)', 1);
              disc(ctx, ax, ay, 3.5, INK.light);
              if (Math.abs(p.left) > 0.02 && i !== ends[1] && i !== ends[2]) label(ctx, `${p.left > 0 ? '+' : ''}${fmt(p.left, 2)}`, ax + (p.seen[0] > s ? 8 : -8), ay - 9, INK.light, p.seen[0] > s ? 'left' : 'right', SMALL);
            }
            disc(ctx, cam[0], cam[1], 6, INK.event);
            label(ctx, `camera, ${fmt(far, 0)} away`, cam[0] + 11, cam[1], INK.event, 'left', BOLD);
            label(ctx, 'from above; numbers say when the light left', 8, 12, INK.dim, 'left', SMALL);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light}>seen: light that arrives together</Key>
          <Key colour={INK.home}>measured: places at one moment</Key>
        </Legend>
        <OptionGroup aria-label="Shape" value={shape} onValueChange={setShape} options={[{ value: 'cube', label: 'Cube' }, { value: 'ball', label: 'Ball' }, { value: 'train', label: 'Train' }]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed" value={beta} min={0} max={0.98} step={0.01} displayValue={`${fmt(beta, 2)} c`} onValueChange={setBeta} />
          <LabeledSlider label="Distance of the camera, in cube sides" value={far} min={2} max={40} step={1} displayValue={fmt(far, 0)} onValueChange={setFar} />
        </div>
        <LabeledSlider label="Where along the track it is seen" value={Math.max(-3, Math.min(3, s))} min={-3} max={3} step={0.02} displayValue={fmt(s, 2)} onValueChange={(v) => { setS(v); setRunning(false); }} />
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ToggleButton aria-label="Swap the photograph for a resting body, turned" pressed={twin} onPressedChange={setTwin}>Swap in a resting body, turned</ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(long / g, 2)}`} label={`measured length, from ${fmt(long, 1)} at rest`} />
          <DemoStat value={`${fmt(Math.abs((phi * 180) / Math.PI), 0)}°`} label="turn that it seems to have made" />
          <DemoStat value={fmt(g, 2)} label="γ" />
        </div>
        <Callout>
          {beta < 0.02 ? (
            <>At rest the photograph and the measurement agree.</>
          ) : shape === 'ball' ? (
            <>
              The measured ball is an egg, {fmt(g, 2)} times thinner than it is tall. The photographed ball has a round outline all the same, at any speed and distance. Only its markings show that it seems to have turned by {fmt(Math.abs((phi * 180) / Math.PI), 0)}°.
            </>
          ) : far < 5 ? (
            <>This close, light from different parts takes such different times that straight edges bend. Move the camera back and the distortion settles into a plain turn.</>
          ) : (
            <>
              You see round the {beta > 0 ? 'back' : 'side'} of it: light from the far trailing edge left earlier, when it was not yet hidden. {twin ? 'This picture is of a body at rest, turned' : 'Swap in a resting body turned'} by {fmt(Math.abs((phi * 180) / Math.PI), 0)}°, and it is hard to tell the two apart. The contraction is there, disguised as foreshortening.
            </>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
