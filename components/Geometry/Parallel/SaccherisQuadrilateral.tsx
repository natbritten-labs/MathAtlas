'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { type Vec, angleAt, dist, lerp, vec } from '@/lib/geometry/core';
import { fromConformal, saccheri, saccheriFromCorner, tanK, toConformal } from '@/lib/geometry/models';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { type Board, type View, useBoard } from '../shared/board';
import { INK, label } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { deg, fmt } from './shared';

/**
 * Saccheri's quadrilateral (a base, two equal legs square to it, and a top)
 * drawn in three geometries at once by sliding the curvature: a sphere in the
 * gnomonic picture, the plane, and the hyperbolic plane in the Beltrami–Klein
 * picture. Lines are straight in all three drawings, so the figure looks
 * alike; the measured top angles are obtuse, right and acute. A second
 * picture (stereographic, Poincaré) draws the angles true and bends the lines.
 */

type Picture = 'straight' | 'true';

const PICTURES: { value: Picture; label: string }[] = [
  { value: 'straight', label: 'Lines drawn straight' },
  { value: 'true', label: 'Angles drawn true' },
];

const BASE = { min: 0.4, max: 2 };
const LEG = { min: 0.4, max: 1.2 };
const LEVELS = [0.8, 1, 1.25, 1.6, 2, 2.5, 3.2, 4];
/** True distance between the dots along the base and legs. */
const DOT_STEP = 0.2;

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

function geometryName(kappa: number): string {
  if (Math.abs(kappa) < 1e-9) return 'the flat plane';
  const R = 1 / Math.sqrt(Math.abs(kappa));
  return kappa > 0 ? `a sphere of radius ${fmt(R)}` : `the hyperbolic plane, curvature −${fmt(Math.abs(kappa))}`;
}

export function SaccherisQuadrilateral() {
  const [kappa, setKappa] = useState(0.6);
  const [base, setBase] = useState(1.4);
  const [leg, setLeg] = useState(1);
  const [picture, setPicture] = useState<Picture>('straight');
  const [showTriangle, setShowTriangle] = useState(false);

  const flat = Math.abs(kappa) < 1e-9;
  const k = flat ? 0 : kappa;
  const s = useMemo(() => saccheri(base, leg, k), [base, leg, k]);
  const map = useMemo(() => (p: Vec): Vec | null => (picture === 'true' ? toConformal(p, k) : p), [picture, k]);
  const unmap = (p: Vec): Vec | null => (picture === 'true' ? fromConformal(p, k) : p);

  // The view: chosen from a few fixed scales, so it does not creep while a corner is dragged.
  const view = useMemo<View>(() => {
    let wx = base / 2;
    let hy = leg;
    if (s) {
      for (const [P, Q] of [
        [s.A, s.D],
        [s.D, s.C],
        [s.C, s.B],
      ] as const)
        for (let i = 0; i <= 16; i++) {
          const q = map(lerp(P, Q, i / 16));
          if (!q) continue;
          wx = Math.max(wx, Math.abs(q.x));
          hy = Math.max(hy, q.y);
        }
    }
    const need = Math.max(wx * 1.3 + 0.25, (hy * 1.18 + 0.25) / 1.6);
    const S = LEVELS.find((l) => l >= need) ?? need;
    return { xMin: -S, xMax: S, yMin: -0.35 * S, yMax: 1.6 * S };
  }, [s, map, base, leg]);

  const corner = s ? map(s.D) : null;

  const { ref, points, setPoints, bind } = useBoard<'D'>({
    view,
    initial: { D: corner ?? vec(-0.7, 1) },
    constrain: (_id, p) => {
      const back = unmap(p);
      const found = back ? saccheriFromCorner(back, k) : null;
      if (!found) return corner ?? p;
      const nb = Math.round(clamp(found.base, BASE.min, BASE.max) * 100) / 100;
      const nl = Math.round(clamp(found.leg, LEG.min, LEG.max) * 100) / 100;
      setBase(nb);
      setLeg(nl);
      const next = saccheri(nb, nl, k);
      return (next && map(next.D)) ?? p;
    },
    deps: [s, map, view, showTriangle, kappa],
    draw: (b) => drawFigure(b, s, k, picture, map, showTriangle, base, leg),
  });

  // Keep the handle on the corner when the sliders or the picture change.
  useEffect(() => {
    if (corner && dist(points.D, corner) > 1e-9) setPoints({ D: corner });
  }, [corner, points.D, setPoints]);

  // The angle at D as it appears in the drawing, measured with a protractor on the picture.
  const drawnD = s ? drawnAngle(s.D, s.A, s.C, map) : null;
  const R = flat ? null : 1 / Math.sqrt(Math.abs(k));

  let story: string;
  if (!s) story = 'This figure does not fit in the picture.';
  else if (flat)
    story = `In the plane the top angles are right angles and the top is as long as the base: the quadrilateral is a rectangle. Saccheri’s “hypothesis of the right angle”, which is equivalent to Euclid’s postulate.`;
  else if (k > 0)
    story = `On ${geometryName(k)} the top angles are obtuse, ${deg(s.angleD, 2)}, and the top (${fmt(s.top)}) is shorter than the base (${fmt(s.base)}): the “hypothesis of the obtuse angle”. Saccheri ruled it out using the infinite length of lines, which a sphere does not have.`;
  else
    story = `In ${geometryName(k)} the top angles are acute, ${deg(s.angleD, 2)}, and the top (${fmt(s.top)}) is longer than the base (${fmt(s.base)}): the “hypothesis of the acute angle”. Saccheri tried hard to find a contradiction here. There is none.`;

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none"
        aria-label={`Saccheri’s quadrilateral in ${geometryName(k)}, drawn with ${picture === 'straight' ? 'straight lines' : 'true angles'}. Its top angles measure ${s ? deg(s.angleD, 1) : 'nothing'}. Drag the top-left corner D to change the base and the legs, or focus the picture and use the arrow keys.`}
      />
      <DemoControls>
        <LabeledSlider
          label="Curvature κ (negative: hyperbolic; zero: flat; positive: sphere)"
          aria-label="Curvature"
          value={kappa}
          min={-1}
          max={1}
          step={0.05}
          onValueChange={(v) => setKappa(Math.abs(v) < 1e-9 ? 0 : v)}
          displayValue={fmt(kappa)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Base AB" value={base} min={BASE.min} max={BASE.max} step={0.01} onValueChange={setBase} displayValue={`${fmt(base)} units`} />
          <LabeledSlider label="Legs AD and BC" value={leg} min={LEG.min} max={LEG.max} step={0.01} onValueChange={setLeg} displayValue={`${fmt(leg)} units`} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={PICTURES} value={picture} onValueChange={setPicture} aria-label="How to draw the geometry" />
          <ToggleButton pressed={showTriangle} onPressedChange={setShowTriangle}>
            Triangle ABD
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="top angle at D, measured" value={deg(s?.angleD, 2)} tone="violet" />
          <DemoStat label="top angle at C, measured" value={deg(s?.angleC, 2)} tone="violet" />
          <DemoStat label="angle at D as drawn" value={deg(drawnD, 2)} />
          <DemoStat label="base angle at A, measured" value={deg(s?.angleA, 2)} />
          <DemoStat label="top DC, measured" value={s ? `${fmt(s.top)} units` : '—'} tone="emerald" />
          <DemoStat label="base AB, measured" value={s ? `${fmt(s.base)} units` : '—'} />
          <DemoStat label="angles of triangle ABD add to" value={deg(s?.triangle.sum, 2)} tone="amber" />
          <DemoStat label="the geometry" value={flat ? 'flat' : k > 0 ? `sphere, R = ${fmt(R)}` : 'hyperbolic'} />
        </div>
        <DemoCallout tone={flat ? 'blue' : k > 0 ? 'violet' : 'teal'}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.handle}>corner D (drag it)</Key>
          <Key colour={INK.measured}>base and legs</Key>
          <Key colour={INK.result}>the top</Key>
          <Key colour={INK.other} dashed>
            the same base and legs in the flat plane
          </Key>
          <Key colour={INK.dim}>dots every {fmt(DOT_STEP, 1)} units, measured in the geometry</Key>
          {showTriangle && <Key colour={INK.area}>triangle ABD</Key>}
        </Legend>
        <DemoNote>
          Lengths and angles are computed in the geometry itself (on the sphere, or on the hyperbolic plane), not read off the
          drawing: neither picture keeps lengths, and the straight-line picture does not keep angles either, so “as drawn” and
          “measured” disagree. In the angles-true picture they agree, and the lines bend instead. The dots along the base and legs
          are equally spaced in the geometry; watch them spread or crowd in the drawing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** A point a little way from v towards w, in the picture: the drawn direction of the side vw at v. */
function towards(v: Vec, w: Vec, map: (p: Vec) => Vec | null): Vec | null {
  return map(lerp(v, w, 0.01));
}

/** The angle a–v–b as it appears in the picture (the sides leave v in these drawn directions). */
function drawnAngle(v: Vec, a: Vec, b: Vec, map: (p: Vec) => Vec | null): number | null {
  const mv = map(v);
  const ma = towards(v, a, map);
  const mb = towards(v, b, map);
  if (!mv || !ma || !mb) return null;
  return angleAt(ma, mv, mb);
}

function sidePath(P: Vec, Q: Vec, map: (p: Vec) => Vec | null, n = 48): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i <= n; i++) {
    const q = map(lerp(P, Q, i / n));
    if (q) out.push(q);
  }
  return out;
}

function drawFigure(
  b: Board,
  s: ReturnType<typeof saccheri>,
  k: number,
  picture: Picture,
  map: (p: Vec) => Vec | null,
  showTriangle: boolean,
  base: number,
  leg: number,
) {
  const ctx = b.ctx;
  b.grid(0.5);
  b.line(vec(0, 0), vec(1, 0), { colour: INK.grid, width: 1 });
  // The edge of the picture: the Klein or Poincaré disc, or the sphere's equator in the stereographic picture.
  if (k < 0) {
    const R = 1 / Math.sqrt(-k);
    b.circle(vec(0, 0), picture === 'true' ? 2 * R : R, { colour: INK.construct, width: 1.5, dash: [6, 5] });
  } else if (k > 0 && picture === 'true') {
    b.circle(vec(0, 0), 2 / Math.sqrt(k), { colour: INK.construct, width: 1.5, dash: [6, 5] });
  }
  // The flat quadrilateral with the same base and legs, for comparison.
  const fA = vec(-base / 2, 0);
  const fB = vec(base / 2, 0);
  const fC = vec(base / 2, leg);
  const fD = vec(-base / 2, leg);
  if (Math.abs(k) > 1e-9) b.polygon([fA, fB, fC, fD], { colour: INK.other, width: 1.5, dash: [5, 5] });
  if (!s) return;

  if (showTriangle) {
    const tri = [...sidePath(s.A, s.B, map), ...sidePath(s.B, s.D, map), ...sidePath(s.D, s.A, map)];
    b.polygon(tri, { colour: 'none', fill: INK.areaSoft });
    b.path(sidePath(s.B, s.D, map), { colour: INK.area, width: 1.5, dash: [6, 4] });
  }
  b.path(sidePath(s.A, s.B, map), { colour: INK.measured, width: 2.5 });
  b.path(sidePath(s.A, s.D, map), { colour: INK.measured, width: 2.5 });
  b.path(sidePath(s.B, s.C, map), { colour: INK.measured, width: 2.5 });
  b.path(sidePath(s.D, s.C, map), { colour: INK.result, width: 3 });

  // Dots at equal true distances along the base and the legs.
  for (let d = 0; d <= base / 2 + 1e-9; d += DOT_STEP) {
    const x = tanK(d, k);
    if (x === null) continue;
    for (const sx of d === 0 ? [0] : [-x, x]) {
      const q = map(vec(sx, 0));
      if (q) b.point(q, INK.dim, 2.5);
    }
  }
  for (let d = DOT_STEP; d <= leg + 1e-9; d += DOT_STEP) {
    const t = tanK(d, k);
    if (t === null) continue;
    for (const x of [s.A.x, s.B.x]) {
      const g = 1 + k * x * x;
      if (!(g > 0)) continue;
      const q = map(vec(x, t * Math.sqrt(g)));
      if (q) b.point(q, INK.dim, 2.5);
    }
  }

  // Angle marks, labelled with the measured (true) angles. The top corners always get an arc,
  // never the right-angle square, because the drawing's angle there is not the true one.
  const mark = (v: Vec, a: Vec, c: Vec, value: number, top: boolean) => {
    const mv = map(v);
    const ma = towards(v, a, map);
    const mc = towards(v, c, map);
    if (!mv || !ma || !mc) return;
    b.angle(mv, ma, mc, { colour: INK.angle, radiusPx: top ? 26 : 18, fill: top, right: top ? false : undefined, text: top ? deg(value, 2) : undefined });
  };
  mark(s.A, s.B, s.D, s.angleA, false);
  mark(s.B, s.A, s.C, s.angleB, false);
  mark(s.D, s.A, s.C, s.angleD, true);
  mark(s.C, s.B, s.D, s.angleC, true);

  for (const [p, n, dx, dy] of [
    [s.A, 'A', -14, 16],
    [s.B, 'B', 8, 16],
    [s.C, 'C', 10, -10],
  ] as const) {
    const q = map(p);
    if (q) b.text(q, n, { dx, dy });
  }
  const D = map(s.D);
  if (D) b.handle(D, 'D');
  const title = Math.abs(k) < 1e-9 ? 'the flat plane' : k > 0 ? (picture === 'straight' ? 'sphere: gnomonic picture' : 'sphere: stereographic picture') : picture === 'straight' ? 'hyperbolic plane: Klein picture' : 'hyperbolic plane: Poincaré picture';
  label(ctx, title, 10, 16, INK.muted);
}
