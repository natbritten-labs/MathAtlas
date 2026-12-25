'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { affine, conicThrough, HEXAGONS, lineThrough, pascal } from '@/lib/algebraic-geometry/conics';
import { DemoCallout, INK, Key, Legend, polyline } from '../shared/kit';
import { mark, Plane } from '../shared/Plane';
import { inkConic, inkLine } from '../shared/conicInk';

type Pt = [number, number];
/** Points of each conic, by a number between 0 and 1. The two lines take turns: points 1, 3, 5 on one and 2, 4, 6 on the other. */
const SHAPES = {
  ellipse: { name: 'Ellipse', at: (u: number): Pt => [2.1 * Math.cos(2 * Math.PI * u), 1.35 * Math.sin(2 * Math.PI * u)], start: [0.04, 0.17, 0.3, 0.46, 0.62, 0.83] },
  hyperbola: { name: 'Hyperbola', at: (u: number): Pt => [0.9 / Math.cos(2 * Math.PI * u), 0.8 * Math.tan(2 * Math.PI * u)], start: [0.14, 0.05, 0.9, 0.63, 0.48, 0.38] },
  parabola: { name: 'Parabola', at: (u: number): Pt => [6 * u - 3, (6 * u - 3) ** 2 / 2.2 - 1.8], start: [0.1, 0.24, 0.42, 0.55, 0.71, 0.88] },
  lines: { name: 'Two lines', at: (u: number, i: number): Pt => { const x = 5 * u - 2.5; return i % 2 ? [x, -1.1 - 0.12 * x] : [x, 1 + 0.25 * x]; }, start: [0.12, 0.2, 0.45, 0.52, 0.85, 0.9] },
};
type Shape = keyof typeof SHAPES;
const place = (s: Shape): Pt[] => SHAPES[s].start.map((u, i) => (SHAPES[s].at as (u: number, i: number) => Pt)(u, i));
function nearest(s: Shape, i: number, x: number, y: number): Pt {
  const at = SHAPES[s].at as (u: number, i: number) => Pt;
  const far = (u: number) => {
    const p = at(u, i);
    return Number.isFinite(p[0]) ? Math.hypot(p[0] - x, p[1] - y) : Infinity;
  };
  let best = 0;
  for (let k = 0; k <= 720; k++) if (far(k / 720) < far(best)) best = k / 720;
  for (let h = 1 / 720; h > 1e-8; h /= 2) for (const u of [best - h, best + h]) if (far(u) < far(best)) best = u;
  return at(best, i);
}
const SIDES = ['#a78bfa', '#38bdf8', '#fb923c'];
const START = HEXAGONS.findIndex((h) => h.join() === '0,3,1,5,2,4');

export function PascalHexagon() {
  const [shape, setShape] = useState<Shape>('ellipse');
  const [pts, setPts] = useState<Pt[]>(() => place('ellipse'));
  const [hex, setHex] = useState(Math.max(0, START));
  const [free, setFree] = useState(false);
  const [all, setAll] = useState(false);
  const order = HEXAGONS[hex];
  const P = useMemo(() => pascal(pts, order), [pts, order]);
  const meets = P.meets.map(affine);
  const conic = useMemo(() => (free ? conicThrough(pts.slice(0, 5)) : shape === 'lines' ? null : conicThrough(pts.slice(0, 5))), [pts, free, shape]);
  const many = useMemo(() => (all ? HEXAGONS.map((h) => pascal(pts, h)) : []), [all, pts]);
  const straight = P.bend < 1e-6;
  /** Opposite sides lying along the same line, which happens on two lines when the hexagon runs along one of them twice. */
  const same = shape === 'lines' && !free && [0, 1, 2].some((i) => [i, i + 1, i + 3, i + 4].every((k) => order[k % 6] % 2 === order[i] % 2));
  const collided = pts.some((p, i) => pts.some((r, j) => j > i && Math.hypot(p[0] - r[0], p[1] - r[1]) < 1e-3));
  return (
    <DemoFrame>
      <Plane
        window={{ cx: 0, cy: 0, span: 2.75 }}
        label={`A hexagon with its corners on ${free ? 'six free points' : `the ${SHAPES[shape].name.toLowerCase()}`}. The three places where opposite sides meet ${straight ? 'lie on one line' : 'do not lie on one line'}.`}
        grid={false}
        deps={[P, conic, many, shape, free]}
        draw={(ctx, f) => {
          if (all) for (const m of many) if (m.bend < 1e-6) inkLine(ctx, f, m.line, 'rgba(251, 191, 36, 0.3)', 1);
          if (!free && shape === 'lines') for (const i of [0, 1]) inkLine(ctx, f, lineThrough(pts[i], pts[i + 2]), INK.guide, 1.6);
          inkConic(ctx, f, conic, 'rgba(226, 232, 240, 0.7)', 1.8, free ? [6, 6] : []);
          for (let i = 0; i < 3; i++) for (const s of [i, i + 3]) {
            const [a, b] = [pts[order[s]], pts[order[(s + 1) % 6]]];
            inkLine(ctx, f, lineThrough(a, b), `${SIDES[i]}55`, 1.2, [5, 5]);
            polyline(ctx, [a, b].map(([x, y]) => [f.x(x), f.y(y)] as [number, number]), SIDES[i], 3);
          }
          if (straight) inkLine(ctx, f, P.line, INK.other, 3);
          else polyline(ctx, meets.filter((m): m is Pt => !!m).map(([x, y]) => [f.x(x), f.y(y)] as [number, number]), INK.other, 2, [4, 4]);
          meets.forEach((m, i) => {
            if (!m) return;
            mark(ctx, f.x(m[0]), f.y(m[1]), 'disc', INK.found, 7);
            mark(ctx, f.x(m[0]), f.y(m[1]), 'ring', SIDES[i], 10);
          });
        }}
        handles={pts.map(([x, y], i) => ({ id: String(i), x, y, label: `Corner ${i + 1}`, tag: String(i + 1), colour: '#e2e8f0' }))}
        onMove={(id, x, y) => setPts((p) => p.map((v, i) => (i === Number(id) ? (free ? [x, y] : nearest(shape, i, x, y)) : v)))}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Conic"
          options={(Object.keys(SHAPES) as Shape[]).map((k) => ({ value: k, label: SHAPES[k].name }))}
          value={shape}
          onValueChange={(k) => {
            setShape(k);
            setPts(place(k));
          }}
        />
        <LabeledSlider label="Which of the hexagons on these six points" value={hex + 1} min={1} max={60} displayValue={`${hex + 1} of 60: ${order.map((i) => i + 1).join('–')}`} onValueChange={(v) => setHex(v - 1)} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={all} onPressedChange={setAll}>All sixty lines</ToggleButton>
          <ToggleButton
            pressed={free}
            onPressedChange={(v) => {
              setFree(v);
              if (!v) setPts((p) => p.map(([x, y], i) => nearest(shape, i, x, y)));
            }}
          >
            Let corners leave the conic
          </ToggleButton>
          <ActionButton onClick={() => setPts(place(shape))}>Reset corners</ActionButton>
        </div>
        <Legend>
          {SIDES.map((c, i) => <Key key={c} colour={c}>opposite sides, pair {i + 1}</Key>)}
          <Key colour={INK.found} dot>where a pair meets</Key>
          <Key colour={INK.other}>Pascal’s line</Key>
        </Legend>
        <DemoStat value={straight ? 'exactly straight' : P.bend.toFixed(4)} label={straight ? 'the three meeting points, up to rounding' : 'how far the three meeting points are from a line'} />
        <DemoCallout>
          {collided ? (
            <p>Two corners are in the same place. The side between them becomes the tangent there, which this picture leaves out. Move one of them away.</p>
          ) : straight && free ? (
            <p><strong>All six are on one conic</strong>, so the line is straight. Drag a corner off the dashed conic.</p>
          ) : same ? (
            <p>Two opposite sides lie along the same line here, so they meet all along it and there is no third point to test. Choose another order for the corners.</p>
          ) : straight ? (
            <p>
              <strong>The line will not bend.</strong> Drag any corner along the {shape === 'lines' ? 'two lines' : SHAPES[shape].name.toLowerCase()} and the three meeting points stay in a row.{' '}
              {shape === 'lines' ? 'On two lines this is the theorem of Pappus of Alexandria, from the fourth century.' : ''}
              {all ? ' The sixty lines are not a jumble either: Jakob Steiner noticed that they pass in threes through twenty points.' : meets.some((m) => !m) ? ' One pair of sides is parallel here, so its meeting point is at infinity.' : ''}
            </p>
          ) : (
            <p><strong>Now it bends.</strong> The six corners are no longer on one conic: the dashed conic goes through the first five and misses the sixth. The test works both ways, so a straight line proves that all six are on a conic.</p>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
