'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ballSlice, cubeSlices, hexagonOf, middleSlice } from '@/lib/polytopes/many';
import { orderLoop } from '@/lib/polytopes/hull';
import { norm, scale, unit } from '@/lib/polytopes/vec';
import { Callout, chart, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, sideName, Stage } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';
import { solid } from '../shared/solid';

const CUBE = {
  points: [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z) => [x - 0.5, y - 0.5, z - 0.5]))),
  faces: [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]],
};
const TOP = 20;
/** Slice a cube of volume one, and compare its largest slices with a ball's in many dimensions. */
export function SliceCubeDemo() {
  const [tilt, setTilt] = useState(45);
  const [turn, setTurn] = useState(0);
  const [level, setLevel] = useState(0);
  const [d, setD] = useState(10);
  const n = useMemo(() => unit([Math.sin((tilt * Math.PI) / 180) * Math.cos((turn * Math.PI) / 180), Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180) * Math.sin((turn * Math.PI) / 180)]), [tilt, turn]);
  const reach = n.reduce((s, v) => s + Math.abs(v), 0) / 2;
  const t = level * reach;
  const loop = useMemo(() => {
    // A hair off the exact level, so that a plane through corners or along a face still gives one clean polygon.
    const pts = hexagonOf(n, Math.max(-reach + 1e-6, Math.min(reach - 1e-6, t + 1e-7)));
    return pts.length > 2 ? orderLoop(pts, pts.map((_, i) => i), n).map((i) => pts[i]) : [];
  }, [n, t, reach]);
  const area = useMemo(() => loop.length < 3 ? 0 : loop.slice(1, -1).reduce((s, p, i) => {
    const [a, b] = [p.map((v, j) => v - loop[0][j]), loop[i + 2].map((v, j) => v - loop[0][j])];
    return s + norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]) / 2;
  }, 0), [loop]);
  const corners = loop.filter((p, i) => norm(p.map((v, j) => v - loop[(i + 1) % loop.length][j])) > 1e-4).length;
  const shape = useMemo<Shape3>(() => {
    const s = solid(CUBE, { colour: INK.shape, alpha: 0.14, edge: '#fda4af', r: 0.007 });
    if (loop.length > 2) {
      s.faces!.push({ loop, colour: INK.cut });
      loop.forEach((p, i) => s.rods!.push({ from: p, to: loop[(i + 1) % loop.length], colour: INK.answer, r: 0.013 }));
    }
    s.rods!.push({ from: scale(n, -0.98), to: scale(n, 0.98), colour: INK.mute, r: 0.005 });
    return s;
  }, [loop, n]);
  const many = useMemo(() => {
    const dims = Array.from({ length: TOP - 1 }, (_, i) => i + 2);
    return { ball: dims.map((v): [number, number] => [v, ballSlice(v)]), corner: dims.map((v): [number, number] => [v, middleSlice(new Array<number>(v).fill(1))]) };
  }, []);
  const profile = useMemo(() => {
    const { t: x, volume } = cubeSlices(n, 600);
    return x.map((v, i): [number, number] => [v, volume[i]]);
  }, [n]);
  const ball = ballSlice(d);
  const go = (a: number, b: number) => {
    setTilt(a);
    setTurn(b);
    setLevel(0);
  };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="A cube with volume 1, and a slice" tone={INK.cut}>
          <Scene3 label={`A cube cut by a plane, with a slice of area ${fmt(area)}`} height={(w) => Math.min(400, Math.max(290, w * 0.9))} reach={1.02} shape={shape} />
        </Panel>
        <Panel title="Area of the slice, as the plane moves through" tone={INK.cut}>
          <Stage
            label="Area of the slice against the place of the plane"
            height={(w) => Math.min(400, Math.max(220, w * 0.62))}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-0.9, 0.9], y: [0, 1.6], xTicks: [-0.8, -0.4, 0, 0.4, 0.8], yTicks: [0, 0.5, 1, 1.5], xText: (v) => String(v).replace('-', '−'), yName: 'area', xName: 'distance from the middle' });
              c.level(Math.SQRT2, INK.law, [6, 5]);
              c.curve(profile, INK.cut, 2.4);
              c.dot(t, area, INK.answer, 6);
            }}
          />
        </Panel>
      </Pair>
      <Stage
        label="Largest middle slices of a cube and of a ball, both of volume one, against the dimension"
        height={(w) => Math.min(330, Math.max(250, w * 0.42))}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [1.7, TOP + 0.3], y: [0.95, 1.6], xTicks: [2, 5, 10, 15, 20], yTicks: [1, 1.1, 1.2, 1.3, 1.4, 1.5], yText: (v) => v.toFixed(1), yName: 'volume of the middle slice; cube and ball both have volume 1', xName: 'dimensions' });
          c.curve([[2, Math.SQRT2], [TOP + 1, Math.SQRT2]], INK.shape, 2.6);
          c.curve(many.corner, INK.shape, 1.6, [4, 4]);
          c.curve(many.ball, INK.partner, 2.2);
          many.ball.forEach(([a, b]) => c.dot(a, b, INK.partner, 3));
          c.upright(d, INK.mute);
          c.dot(d, ball, INK.partner, 6);
          c.dot(d, Math.SQRT2, INK.shape, 6);
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => go(0, 0)}>Straight across</ActionButton>
          <ActionButton onClick={() => go(45, 0)}>Through two edges</ActionButton>
          <ActionButton onClick={() => go(54.74, 45)}>Square to the long diagonal</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Tilt the plane" value={tilt} min={0} max={90} step={1} displayValue={`${Math.round(tilt)}°`} onValueChange={setTilt} />
          <LabeledSlider label="Turn it" value={turn} min={0} max={90} step={1} displayValue={`${Math.round(turn)}°`} onValueChange={setTurn} />
          <LabeledSlider label="Move it" value={level} min={-1} max={1} step={0.02} displayValue={fmt(t)} onValueChange={setLevel} />
        </div>
        <LabeledSlider label="Dimension, for the last picture" value={d} min={2} max={TOP} onValueChange={setD} />
        <Legend>
          <Key colour={INK.shape}>cube, largest middle slice</Key>
          <Key colour={INK.shape} dashed>cube, square to the long diagonal</Key>
          <Key colour={INK.partner}>ball, every middle slice</Key>
          <Key colour={INK.law} dashed>√2</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(area, 3)} label={corners > 2 ? `area of this ${sideName(corners)}`.replace('four-sided face', 'four-sided slice') : 'area of the slice'} />
          <DemoStat value="1.414" label="√2, the most for any cube" />
          <DemoStat value={fmt(ball, 3)} label={`the ball’s middle slice in ${d} dimensions`} />
        </div>
        <Callout>
          {Math.abs(area - Math.SQRT2) < 0.004
            ? 'The largest slice there is: √2, through two opposite edges. '
            : `Try to find a slice larger than √2 ≈ 1.414. This one has ${fmt(area, 3)}. `}
          {ball > Math.SQRT2
            ? `In ${d} dimensions every middle slice of the ball is larger than every slice of the cube, and yet the two have the same volume.`
            : `In ${d} dimensions the best slice of the cube is still larger than the ball’s. Go on to ten.`}
        </Callout>
        <DemoNote>The cube and the ball have volume 1 in every dimension. Slices of the cube are worked out by smearing boxes over one another, on a grid of 2,400 steps.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
