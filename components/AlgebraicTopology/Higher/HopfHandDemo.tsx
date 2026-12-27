'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { flatten, linking, over } from '@/lib/algebraic-topology/hopf';
import { unit } from '@/lib/polytopes/vec';
import { Callout, INK, Keep, Key, LabeledSlider, Legend, Pair, Panel, plural, Scene3, signed, type Shape3 } from '../shared/kit';
import { tube, type Face3 } from '../shared/draw';

const pointOf = (h: number, a: number): number[] => [Math.sqrt(1 - h * h) * Math.cos(a), h, -Math.sqrt(1 - h * h) * Math.sin(a)];
const heightAngle = (p: readonly number[]): [number, number] => [Math.max(-0.96, Math.min(0.96, p[1])), Math.atan2(-p[2], p[0])];
const BALL: Face3[] = Array.from({ length: 16 * 32 }, (_, k) => {
  const [i, j] = [Math.floor(k / 32), k % 32];
  const p = (a: number, b: number) => [Math.sin((Math.PI * a) / 16) * Math.cos((Math.PI * b) / 16), Math.cos((Math.PI * a) / 16), -Math.sin((Math.PI * a) / 16) * Math.sin((Math.PI * b) / 16)];
  const loop = i === 0 ? [p(1, j), p(1, j + 1), p(0, j)] : [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
  return { loop: loop.map((v) => v.map((x) => 0.98 * x)), normals: loop, colour: '#1e3a5f', id: k };
});
const hue = (t: number): string => {
  const f = (k: number) => {
    const x = (k + t * 12) % 12;
    return Math.round(255 * (0.62 - 0.34 * Math.max(-1, Math.min(x - 3, 9 - x, 1)))).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};
/** The view from the far pole, squeezed into a ball so that nothing runs off to infinity. */
const squeeze = (z: readonly number[]): number[] => {
  const [x, y, w] = flatten(z);
  const r = Math.hypot(x, y, w);
  const k = Math.tanh(r / 2.4) / (r || 1);
  return [x * k * 1.6, w * k * 1.6, -y * k * 1.6];
};
const START = { path: Array.from({ length: 40 }, (_, i) => pointOf(0.1 + 0.42 * Math.sin((4 * Math.PI * i) / 40), (2 * Math.PI * i) / 40)), closed: true };
/** Draw on the ball below and see what lies over it in the three-dimensional sphere. */
export function HopfHandDemo() {
  const [map, setMap] = useState('1,1');
  const [p, q] = map.split(',').map(Number);
  const [draw, setDraw] = useState(START);
  const [mode, setMode] = useState<'draw' | 'turn'>('draw');
  const [solid, setSolid] = useState(true);
  const [two, setTwo] = useState({ h1: 0.55, a1: 0.6, h2: -0.35, a2: 3.2 });
  const live = useRef(draw);
  live.current = draw;
  const curves = useMemo(() => [over(p, q, two.h1, two.a1, 200), over(p, q, two.h2, two.a2, 200)], [p, q, two]);
  const link = useMemo(() => {
    const [A, B] = curves.map((c) => c.map((x) => x.map((z) => flatten(z))));
    return A.reduce((s, a) => s + B.reduce((t, b) => t + linking(a, b), 0), 0);
  }, [curves]);
  const upstairs = useMemo((): Shape3 => {
    const n = draw.path.length;
    const steps = 72;
    const faces: Face3[] = [];
    if (solid && n > 1) {
      // Follow the angle without jumps, so that each strand goes on into the same strand.
      const ha = draw.path.map(heightAngle);
      for (let i = 1; i < n; i++) ha[i][1] += 2 * Math.PI * Math.round((ha[i - 1][1] - ha[i][1]) / (2 * Math.PI));
      const last = draw.closed ? [[ha[0][0], ha[0][1] + 2 * Math.PI * Math.round((ha[n - 1][1] - ha[0][1]) / (2 * Math.PI))] as [number, number]] : [];
      const rows = [...ha, ...last].map(([h, a]) => over(p, q, h, a, steps).map((c) => c.map(squeeze)));
      for (let i = 0; i + 1 < rows.length; i++) rows[i].forEach((c, k) => {
        const d = rows[i + 1][k];
        const colour = hue(i / rows.length);
        for (let j = 0; j < steps; j++) {
          const m = (j + 1) % steps;
          faces.push({ loop: [c[j], c[m], d[m], d[j]], colour, alpha: 0.62 });
        }
      });
    }
    return {
      faces,
      rods: curves.flatMap((c, k) => c.flatMap((x) => tube(x.map(squeeze), k ? INK.twist : INK.loop, 0.024, true))),
    };
  }, [draw, solid, p, q, curves]);
  const below = useMemo((): Shape3 => ({
    faces: BALL,
    rods: draw.path.flatMap((v, i) => {
      const next = draw.path[i + 1] ?? (draw.closed ? draw.path[0] : null);
      return next ? tube([v, next].map((u) => u.map((x) => 1.005 * x)), hue(i / draw.path.length), 0.028) : [];
    }),
    balls: [{ at: pointOf(two.h1, two.a1), colour: INK.loop, r: 0.075, id: 1000 }, { at: pointOf(two.h2, two.a2), colour: INK.twist, r: 0.075, id: 1001 }],
  }), [draw, two]);
  const onBall = (eye: { ray: (x: number, y: number) => { from: number[]; along: number[] } }, x: number, y: number): number[] | null => {
    const { from, along } = eye.ray(x, y);
    const b = from.reduce((s, v, i) => s + v * along[i], 0);
    const d = b * b - from.reduce((s, v) => s + v * v, 0) + 1;
    return d < 0 ? null : unit(from.map((v, i) => v + (-b - Math.sqrt(d)) * along[i]));
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title={mode === 'draw' ? 'Below: draw on this ball, or move a dot' : 'Below: the ball'}>
          <Scene3 shape={below} reach={1.2} label="The ball to draw on" height={(w) => Math.min(430, Math.max(290, w * 0.92))}
            grab={(hit, eye) => {
              if (hit.kind === 'ball') return {
                move: (x, y) => {
                  const at = onBall(eye, x, y);
                  if (!at) return;
                  const [h, a] = heightAngle(at);
                  setTwo((t) => (hit.id === 1000 ? { ...t, h1: h, a1: a } : { ...t, h2: h, a2: a }));
                },
              };
              if (mode === 'turn') return null;
              const first = onBall(eye, ...(eye.project(hit.at).slice(0, 2) as [number, number]));
              let path = first ? [first] : [];
              return {
                move: (x, y) => {
                  const at = onBall(eye, x, y);
                  if (!at || path.length > 90) return;
                  const last = path[path.length - 1];
                  if (last && Math.hypot(...at.map((v, i) => v - last[i])) < 0.07) return;
                  path = [...path, at];
                  if (path.length > 1) setDraw({ path, closed: false });
                },
                end: () => {
                  if (path.length > 8 && Math.hypot(...path[0].map((v, i) => v - path[path.length - 1][i])) < 0.3) setDraw({ path, closed: true });
                },
              };
            }} />
        </Panel>
        <Panel title="Above: everything that is sent to your drawing">
          <Scene3 shape={upstairs} reach={1.72} label="What lies over the drawing" height={(w) => Math.min(430, Math.max(290, w * 0.92))} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Map" value={map} onValueChange={setMap} options={[{ value: '1,1', label: 'Hopf’s map' }, { value: '2,1', label: 'z₁² : z₂' }, { value: '2,3', label: 'z₁² : z₂³' }, { value: '2,2', label: 'z₁² : z₂²' }]} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Dragging on the ball" value={mode} onValueChange={setMode} options={[{ value: 'draw', label: 'Drag to draw' }, { value: 'turn', label: 'Drag to turn' }]} />
          <ActionButton onClick={() => setDraw(START)}>A wavy ring</ActionButton>
          <ActionButton onClick={() => setDraw({ path: Array.from({ length: 36 }, (_, i) => pointOf(-0.88 + (1.76 * i) / 35, 0.5 + 1.8 * (i / 35))), closed: false })}>A path from pole to pole</ActionButton>
          <ToggleButton pressed={solid} onPressedChange={setSolid}>Show what lies over the drawing</ToggleButton>
        </div>
        <LabeledSlider label="Yellow dot: height on the ball" value={two.h1} min={-0.96} max={0.96} step={0.02} onValueChange={(h1) => setTwo({ ...two, h1 })} displayValue={signed(+two.h1.toFixed(2))} />
        <LabeledSlider label="Violet dot: height on the ball" value={two.h2} min={-0.96} max={0.96} step={0.02} onValueChange={(h2) => setTwo({ ...two, h2 })} displayValue={signed(+two.h2.toFixed(2))} />
        <Keep name="yellow angle" value={two.a1} min={-7} max={7} onRestore={(a1) => setTwo((t) => ({ ...t, a1 }))} />
        <Keep name="violet angle" value={two.a2} min={-7} max={7} onRestore={(a2) => setTwo((t) => ({ ...t, a2 }))} />
        <Legend>
          <Key colour={INK.loop}>what lies over the yellow dot</Key>
          <Key colour={INK.twist}>what lies over the violet dot</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={signed(link)} label="how often the two are linked, counted from the crossings" tone="amber" />
          <DemoStat value={plural(curves[0].length, 'curve')} label="over each dot" />
        </div>
        <Callout>
          {Math.hypot(...pointOf(two.h1, two.a1).map((v, i) => v - pointOf(two.h2, two.a2)[i])) < 0.02 ? 'The two dots sit on the same place, so there is only one set of curves. Move one of them away.'
            : <>Move the dots anywhere: the curves over them change shape, and the number {link} does not. It is the Hopf invariant of this map{p * q === 1 ? '. If the map could be shrunk to a constant one, the number would have to be 0' : `. It is ${p} × ${q}`}. {p === 2 && q === 3 ? 'Each curve here is a trefoil knot.' : curves[0].length === 2 ? 'Over each dot there are two circles, and all four pairs of a yellow and a violet one are counted.' : ''}</>}
        </Callout>
        <DemoNote>A point above is a pair of complex numbers with |z₁|² + |z₂|² = 1, which makes a sphere of dimension three. The second picture shows it flattened into ordinary space by lines from one point, and then squeezed so that all of it fits. Over a closed drawing lies a closed surface, over a path an open band.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
