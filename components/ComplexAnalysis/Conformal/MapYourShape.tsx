'use client';

import React, { useMemo, useState } from 'react';
import { arg, cx, div, formatReal, polar, sub, TAU, type Complex } from '@/lib/complex/arithmetic';
import { phaseCss } from '@/lib/complex/portrait';
import { crossesItself, innerPoint, insidePolygon, polarGrid, riemannMap, type RiemannMap } from '@/lib/complex/zipper';
import { circlePath, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton, useLoopPath, useSettled } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane, type Pen } from '../shared/Plane';
import { usePalette } from '../shared/usePalette';

/** Draw any region without holes; the numerical Riemann map carries a polar grid between it and the disc. */

const VIEW = { re: 0, im: 0, half: 2 };
const POINTS = 160;
const RINGS = 7;
const RAYS = 24;

const corners = (c: readonly (readonly [number, number])[]): Complex[] => {
  const lengths = c.map(([x, y], k) => Math.hypot(c[(k + 1) % c.length][0] - x, c[(k + 1) % c.length][1] - y));
  const total = lengths.reduce((s, l) => s + l, 0);
  return c.flatMap(([x, y], k) => {
    const [u, v] = c[(k + 1) % c.length];
    const n = Math.max(2, Math.round((POINTS * lengths[k]) / total));
    return Array.from({ length: n }, (_, j) => cx(x + ((u - x) * j) / n, y + ((v - y) * j) / n));
  });
};
const petals = (n: number, depth: number) => Array.from({ length: POINTS }, (_, k) => polar(1.35 * (1 + depth * Math.cos((n * TAU * k) / POINTS)), (TAU * k) / POINTS));
const SHAPES: Record<string, Complex[]> = {
  square: corners([[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]),
  L: corners([[-1.4, -1.4], [1.4, -1.4], [1.4, -0.2], [-0.2, -0.2], [-0.2, 1.4], [-1.4, 1.4]]),
  flower: petals(5, 0.32),
  dumbbell: Array.from({ length: POINTS }, (_, k) => {
    const t = (TAU * k) / POINTS;
    const x = 1.7 * Math.cos(t);
    return cx(x, Math.sin(t) * (0.3 + 0.75 * Math.sin((Math.PI * x) / 3.4) ** 2));
  }),
};

/** Angles between the circles and spokes at their crossings, measured on the region's side; the largest miss from 90°. */
function worstAngle(map: RiemannMap): number {
  let worst = 0;
  const h = 1e-5;
  for (let j = 1; j <= RINGS; j++)
    for (let k = 0; k < RAYS; k++) {
      const [r, t] = [j / (RINGS + 1), (TAU * k) / RAYS];
      const at = map.fromDisc(polar(r, t));
      const q = div(sub(map.fromDisc(polar(r, t + h)), at), sub(map.fromDisc(polar(r + h, t)), at));
      worst = Math.max(worst, Math.abs((arg(q) * 180) / Math.PI - 90));
    }
  return worst;
}

export function MapYourShape() {
  const [shape, setShape] = useState('L');
  const { loop, setLoop, drawing, setDrawing, onStroke } = useLoopPath(SHAPES.L, POINTS);
  const [base, setBase] = useState<Complex>(() => innerPoint(SHAPES.L));
  const palette = usePalette();
  const settledLoop = useSettled(loop, 60);
  const tangled = useMemo(() => crossesItself(settledLoop), [settledLoop]);
  const inside = insidePolygon(settledLoop, base);
  const map = useMemo(() => (tangled || !inside ? null : riemannMap(settledLoop, base)), [settledLoop, base, tangled, inside]);
  const found = useMemo(() => (map ? { ...polarGrid(map, RINGS, RAYS), angle: worstAngle(map) } : null), [map]);
  const disc = useMemo(() => polarGrid({ fromDisc: (w: Complex) => w } as RiemannMap, RINGS, RAYS), []);
  const draw = (pen: Pen, g: { rings: Complex[][]; rays: Complex[][] }, edge: readonly Complex[]) => {
    g.rays.forEach((c, k) => pen.line(c, phaseCss((TAU * k) / RAYS, palette), { width: 2 }));
    g.rings.forEach((c) => pen.line(c, INK.white, { width: 1 }));
    pen.line(edge, INK.path, { width: 2.5, closed: true });
  };
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane view={VIEW} axes={false} label="Your region" caption="Your region. Drag the base point" drawing={drawing} onStroke={(path) => {
          setShape('');
          onStroke(path);
          setBase(innerPoint(path));
        }} handles={[{ id: 'base', label: 'the base point', z: base, onMove: setBase, colour: INK.white }]} overlay={(pen) => draw(pen, found ?? { rings: [], rays: [] }, loop)} />
        <Plane view={{ re: 0, im: 0, half: 1.15 }} axes={false} label="The unit disc" caption="The unit disc, with the same colours" overlay={(pen) => {
          draw(pen, disc, circlePath(cx(0), 1));
          pen.dot(cx(0), INK.white, 7);
        }} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={drawing} onPressedChange={setDrawing}>Draw a region</ToggleButton>
          <OptionGroup aria-label="Ready-made regions" className="flex-wrap" options={Object.keys(SHAPES).map((k) => ({ value: k, label: k === 'L' ? 'L-shape' : k }))} value={shape} onValueChange={(k) => {
            setShape(k);
            setDrawing(false);
            setLoop(SHAPES[k]);
            setBase(innerPoint(SHAPES[k]));
          }} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={found ? `${found.angle < 0.01 ? 'under 0.01' : formatReal(found.angle, 2)}°` : '–'} label="worst miss from a right angle, over all the crossings" />
          <DemoStat value={map ? formatReal(map.conformalRadius) : '–'} label="conformal radius: the size of the region seen from the base point" />
        </div>
        <DemoCallout tone={map ? undefined : 'rose'}>
          {map
            ? 'Circles and spokes of the disc have become curves in your region that still cross at right angles. Drag the base point into a corner: the map makes room for whatever is near it.'
            : tangled
              ? 'This curve crosses itself, so it does not bound one region. Draw it again.'
              : !inside
                ? 'The base point is outside the region. Drag it back in.'
                : 'A map exists, but part of this region lies so far down a thin channel that its share of the circle is too small for the computer’s arithmetic. Draw a wider one.'}
        </DemoCallout>
        <DemoNote>
          Computed in your browser by the geodesic algorithm analysed by Marshall and Rohde (2007). It is a composition of Möbius maps and square roots, so the map is exactly conformal, on to a region whose edge passes through {settledLoop.length} points of yours and curves slightly between them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
