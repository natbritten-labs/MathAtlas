'use client';

import React, { useMemo, useRef, useState } from 'react';
import { add, cx, formatReal, scale, type Complex } from '@/lib/complex/arithmetic';
import { harmonicMeasure, makeRegion, nearestSegment, seededRandom, SEGMENTS, temperature, walkOut } from '@/lib/complex/harmonic';
import { insidePolygon } from '@/lib/complex/zipper';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, OptionGroup } from '../shared/kit';
import { heatCss, heatImage } from '../shared/heat';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Steady heat in a region whose edge the reader paints: a formula and a crowd of random walkers. */

type Shape = 'disc' | 'square' | 'ell';
const VIEW = { re: 0, im: 0, half: 1.2 };
const DEGREES = 100;
const CELLS = 48;
const START: Record<Shape, Complex> = { disc: cx(0.3, -0.2), square: cx(0.3, -0.2), ell: cx(-0.45, 0.4) };

/** Weights of every edge piece at a grid of points, worked out once per shape. */
const grids = new Map<Shape, { region: ReturnType<typeof makeRegion>; weights: (Float64Array | null)[] }>();
function gridFor(shape: Shape) {
  let g = grids.get(shape);
  if (!g) {
    const region = makeRegion(shape);
    const weights = Array.from({ length: CELLS * CELLS }, (_, k) => {
      const z = cx(VIEW.half * ((2 * ((k % CELLS) + 0.5)) / CELLS - 1), VIEW.half * ((2 * (Math.floor(k / CELLS) + 0.5)) / CELLS - 1));
      return insidePolygon(region.edge, z) ? harmonicMeasure(region, z) : null;
    });
    g = { region, weights };
    grids.set(shape, g);
  }
  return g;
}
const middle = (edge: readonly Complex[], k: number) => scale(add(edge[k], edge[(k + 1) % SEGMENTS]), 0.5);
const PATTERNS: { label: string; at: (z: Complex, k: number) => number }[] = [
  { label: 'hot top', at: (z) => (z.im > 0.3 ? 100 : 0) },
  { label: 'hot one side, cold the other', at: (z) => (z.re > 0 ? 100 : -100) },
  { label: 'one hot spot', at: (_, k) => (k < 6 ? 100 : 0) },
  { label: 'x² − y²', at: (z) => 100 * (z.re * z.re - z.im * z.im) },
];

export function PaintTheEdge() {
  const [shape, setShape] = useState<Shape>('disc');
  const { region, weights } = gridFor(shape);
  const [edge, setEdge] = useState<number[]>(() => gridFor('disc').region.edge.map((_, k, e) => PATTERNS[0].at(middle(e, k), k)));
  const [heat, setHeat] = useState(100);
  const [brush, setBrush] = useState(60);
  const [z, setZ] = useState(START.disc);
  const [crowd, setCrowd] = useState({ n: 0, sum: 0, squares: 0, trails: [] as Complex[][] });
  const random = useRef(seededRandom(20));
  const clearCrowd = () => setCrowd({ n: 0, sum: 0, squares: 0, trails: [] });

  const paint = (values: (z: Complex, k: number) => number, on = region) => {
    setEdge(on.edge.map((_, k) => values(middle(on.edge, k), k)));
    clearCrowd();
  };
  const moveBrush = (to: Complex) => {
    const next = nearestSegment(region, to);
    // fill in whatever the pointer skipped, the short way round
    const gap = ((next - brush + SEGMENTS + SEGMENTS / 2) % SEGMENTS) - SEGMENTS / 2;
    const touched = new Set(Math.abs(gap) > 16 ? [next] : Array.from({ length: Math.abs(gap) + 1 }, (_, j) => (brush + Math.sign(gap) * j + SEGMENTS) % SEGMENTS));
    setEdge((e) => e.map((v, k) => (touched.has(k) ? heat : v)));
    setBrush(next);
    clearCrowd();
  };
  const exact = temperature(harmonicMeasure(region, z), edge);
  const backdrop = useMemo(() => {
    const at = (x: number, y: number) => {
      const i = Math.floor(((x / VIEW.half + 1) / 2) * CELLS);
      const j = Math.floor(((y / VIEW.half + 1) / 2) * CELLS);
      // just outside the edge, borrow from the nearest cell inside
      for (const [di, dj] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const w = i + di >= 0 && i + di < CELLS && j + dj >= 0 && j + dj < CELLS ? weights[(j + dj) * CELLS + i + di] : null;
        if (w) return temperature(w, edge) / DEGREES;
      }
      return 0;
    };
    return heatImage(at, VIEW, CELLS);
  }, [weights, edge]);

  const release = (count: number) => {
    let { sum, squares } = crowd;
    const trails: Complex[][] = [];
    for (let k = 0; k < count; k++) {
      const trail: Complex[] = [];
      const out = walkOut(region, z, random.current, k < 5 ? trail : undefined);
      if (k < 5) trails.push([...trail, middle(region.edge, out)]);
      sum += edge[out];
      squares += edge[out] ** 2;
    }
    setCrowd({ n: crowd.n + count, sum, squares, trails });
  };
  const mean = crowd.n ? crowd.sum / crowd.n : 0;
  const error = crowd.n > 1 ? Math.sqrt(Math.max(0, crowd.squares / crowd.n - mean * mean) / crowd.n) : 0;

  return (
    <DemoFrame>
      <div className="mx-auto max-w-xl p-3 sm:p-4">
        <Plane
          view={VIEW}
          axes={false}
          backdrop={backdrop}
          label="A plate whose edge is held at painted temperatures"
          handles={[
            { id: 'brush', label: 'The brush on the edge', z: middle(region.edge, brush), onMove: moveBrush, colour: heatCss(heat / DEGREES), keyStep: 0.09 },
            { id: 'z', label: 'The point z inside the plate', z, tag: 'z', colour: INK.exact, onMove: (to) => {
              if (insidePolygon(region.edge, scale(to, 1.01))) {
                setZ(to);
                clearCrowd();
              }
            } },
          ]}
          overlay={(pen) => {
            const { ctx } = pen;
            // hide the coloured squares outside the plate
            ctx.save();
            ctx.fillStyle = INK.background;
            ctx.beginPath();
            ctx.rect(0, 0, pen.width, pen.height);
            region.edge.forEach((p, k) => (k ? ctx.lineTo(pen.x(p.re), pen.y(p.im)) : ctx.moveTo(pen.x(p.re), pen.y(p.im))));
            ctx.closePath();
            ctx.fill('evenodd');
            ctx.restore();
            region.edge.forEach((p, k) => pen.line([p, region.edge[(k + 1) % SEGMENTS]], heatCss(edge[k] / DEGREES), { width: 9 }));
            for (const t of crowd.trails) {
              pen.line(t, 'rgba(255,255,255,0.75)', { width: 1 });
              pen.dot(t[t.length - 1], INK.white, 3);
            }
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Shape of the plate" options={[{ value: 'disc', label: 'Disc' }, { value: 'square', label: 'Square' }, { value: 'ell', label: 'L' }]} value={shape} onValueChange={(s) => {
          setShape(s);
          setZ(START[s]);
          paint(PATTERNS[0].at, gridFor(s).region);
        }} />
        <LabeledSlider label="temperature of the brush" value={heat} min={-100} max={100} step={10} displayValue={`${formatReal(heat, 0)}°`} onValueChange={setHeat} />
        <div className="flex flex-wrap gap-2">
          {PATTERNS.map((p) => <ActionButton key={p.label} onClick={() => paint(p.at)}>{p.label}</ActionButton>)}
        </div>
        <Legend items={[[heatCss(1), '100°'], [heatCss(0), '0°'], [heatCss(-1), '−100°'], [INK.white, 'five of the walkers']]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => release(100)}>Release 100 walkers from z</ActionButton>
          <ActionButton onClick={() => release(2000)}>2000 more</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${formatReal(exact, 2)}°`} label="temperature at z, by the formula" />
          <DemoStat value={crowd.n ? `${formatReal(mean, 1)}° ± ${formatReal(error, 1)}` : '–'} label={crowd.n ? `average where ${crowd.n.toLocaleString('en-GB')} walkers left` : 'average where the walkers left'} />
        </div>
        <DemoCallout>
          {crowd.n === 0
            ? 'Slide the brush along the edge to paint it. The inside responds at once, and no point inside is ever hotter than the hottest part of the edge.'
            : Math.abs(mean - exact) <= 2.5 * error + 1e-9
              ? `The walkers know nothing about the formula. They wander at random and report the temperature of the place where they first touch the edge. Their average is ${error > 0 ? `within ${formatReal(Math.max(0.1, Math.abs(mean - exact) / error), 1)} standard errors of it` : 'the same'}.`
              : 'The walkers’ average is off by more than usual this time. Release more of them.'}
        </DemoCallout>
        <DemoNote>In the disc the formula is Poisson’s integral. For the other shapes the plate is first mapped to the disc by a numerical Riemann map, which keeps harmonic functions harmonic.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
