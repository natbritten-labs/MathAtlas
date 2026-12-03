'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import { nearestRelation, relationsNear } from '@/lib/hodge/lattice';
import {
  cmPointInSlice,
  nearestSliceCurve,
  nearLocusFraction,
  ratHeight,
  ratValue,
  SLICE,
  sliceCurves,
  slicePoint,
  snappedRelations,
  snapToLocus,
  type SliceCurve,
  type SnappedPoint,
} from '@/lib/hodge/hodge-loci';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, fmtRational, fmtRelation, sci } from './format';

/**
 * The real slice τ₁ = i·y₁, τ₂ = i·y₂ of pairs of elliptic curves. The Hodge locus there is the rays
 * y₂ = q·y₁ and the hyperbolas y₁y₂ = r for positive rationals, drawn up to a height H, meeting at CM
 * points. The reader drags a point and reads the curve-class count, exactly when it is snapped onto
 * the locus and by an integer-relation search always; a grid estimate shows how little of the square
 * lies near the curves.
 */

type Id = 'P';
const { min: LO, max: HI } = SLICE;
const VIEW: View = { xMin: LO - 0.32, xMax: HI + 0.08, yMin: LO - 0.3, yMax: HI + 0.1 };
const START = vec(1.3, 2.05);
const EPSILONS = [0.02, 0.005, 0.001];
const CM_HEIGHT = 6;

const clampToSquare = (_id: Id, p: Vec): Vec => vec(Math.max(LO, Math.min(HI, p.x)), Math.max(LO, Math.min(HI, p.y)));

const fade = (height: number, strong: boolean) => (strong ? 1 : Math.max(0.12, 0.85 / (1 + 0.45 * (height - 1))));
const fuchsia = (alpha: number) => `rgba(232, 121, 249, ${alpha.toFixed(3)})`;

function rayEnds(q: number): [Vec, Vec] | null {
  const a = Math.max(LO, LO / q);
  const b = Math.min(HI, HI / q);
  return a < b ? [vec(a, q * a), vec(b, q * b)] : null;
}

function hyperbolaPoints(r: number): Vec[] {
  const a = Math.max(LO, r / HI);
  const b = Math.min(HI, r / LO);
  if (!(a < b)) return [];
  const pts: Vec[] = [];
  for (let k = 0; k <= 64; k++) {
    const x = a * Math.pow(b / a, k / 64);
    pts.push(vec(x, r / x));
  }
  return pts;
}

const sameCurve = (c: SliceCurve | null, kind: 'ray' | 'hyperbola', p: number, q: number) => !!c && c.kind === kind && c.value.p === p && c.value.q === q;

function curveName(c: SliceCurve): string {
  return c.kind === 'ray' ? `y₂ = ${fmtRational(c.value)}·y₁` : `y₁y₂ = ${fmtRational(c.value)}`;
}

export function TheHodgeLocusInASlice() {
  const [H, setH] = useState(4);
  const [snap, setSnap] = useState(false);
  const [snapped, setSnapped] = useState<{ point: Vec; at: SnappedPoint } | null>(null);
  const [fractions, setFractions] = useState<{ H: number; values: number[] } | null>(null);

  const curves = useMemo(() => sliceCurves(H), [H]);
  const cmPoints = useMemo(() => {
    const pts: { at: [number, number]; height: number }[] = [];
    for (const q of curves.rays)
      for (const r of curves.hyperbolas) {
        const height = Math.max(ratHeight(q), ratHeight(r));
        if (height > CM_HEIGHT) continue;
        const at = cmPointInSlice(q, r);
        if (at[0] >= LO && at[0] <= HI && at[1] >= LO && at[1] <= HI) pts.push({ at, height });
      }
    return pts;
  }, [curves]);

  const nearestRef = useRef<SliceCurve | null>(null);

  const doSnap = (p: Vec, height: number) => {
    const at = snapToLocus(p.x, p.y, height);
    if (!at) return;
    const point = vec(at.y1, at.y2);
    setSnapped({ point, at });
    board.setPoints({ P: point });
  };

  const board = useBoard<Id>({
    view: VIEW,
    initial: { P: START },
    constrain: clampToSquare,
    onDragEnd: (_id, pts) => {
      if (snap) doSnap(pts.P, H);
    },
    deps: [curves, cmPoints],
    draw: (b, pts) => drawSlice(b, pts.P, curves, cmPoints, nearestRef.current),
  });
  const P = board.points.P;
  const exact = snapped && snapped.point === P ? snapped.at : null;

  const nearest = useMemo(() => nearestSliceCurve(P.x, P.y, curves), [P, curves]);
  nearestRef.current = nearest?.curve ?? null;

  const [t1, t2] = useMemo(() => slicePoint(P.x, P.y), [P]);
  // Search as far as the curves drawn: a curve of height H has a relation with entries up to H.
  const bound = Math.max(4, H);
  const search = useMemo(() => ({ found: relationsNear(t1, t2, bound, 1e-9), nearest: nearestRelation(t1, t2, bound) }), [t1, t2, bound]);
  const numericRank = 2 + search.found.length;
  const exactInfo = exact ? snappedRelations(exact) : null;

  // The near-locus share takes up to ~0.1 s at H = 12, so it is computed after paint.
  useEffect(() => {
    const id = window.setTimeout(() => setFractions({ H, values: nearLocusFraction(H, EPSILONS, 140) }), 30);
    return () => window.clearTimeout(id);
  }, [H]);
  const shares = fractions && fractions.H === H ? fractions.values : null;

  const changeH = (v: number) => {
    setH(v);
    if (snap) doSnap(P, v);
  };
  const toggleSnap = (on: boolean) => {
    setSnap(on);
    if (on) doSnap(P, H);
  };

  return (
    <DemoFrame>
      <div className="grid gap-2 p-2 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={board.ref}
          {...board.bind}
          className="h-[400px] w-full touch-none rounded-md"
          aria-label="The square of pairs (y₁, y₂) from 0.5 to 3, where τ₁ = i·y₁ and τ₂ = i·y₂. Fuchsia rays through the origin and hyperbolas y₁y₂ = constant are the places where the product of the two curves gains a curve class, fainter for larger height; gold dots mark CM points where a ray meets a hyperbola. Drag the cyan point; arrow keys move it when the picture has focus."
        />
        <div className="space-y-2 rounded-lg border border-border/60 p-3 text-xs">
          <div className="text-muted-foreground">at the point</div>
          <div className="font-mono tabular-nums">
            τ₁ = {fmt(P.x, 4)}i, τ₂ = {fmt(P.y, 4)}i
          </div>
          <div className="text-muted-foreground">nearest curve of height ≤ {H}</div>
          <div className="font-mono" style={{ color: INK.algebraic }}>
            {nearest ? curveName(nearest.curve) : '—'}
          </div>
          <div>
            distance <span className="font-mono tabular-nums">{exact ? 'on it' : sci(nearest?.foot.distance)}</span>
            {nearest && <span className="text-muted-foreground">, height {ratHeight(nearest.curve.value)}</span>}
          </div>
          {exactInfo && (
            <>
              <div className="text-muted-foreground">exact relations at the snapped point</div>
              {exactInfo.relations.map((n) => (
                <div key={n.join()} className="font-mono" style={{ color: INK.hodge }}>
                  {fmtRelation(n)}
                </div>
              ))}
            </>
          )}
          <div className="text-muted-foreground">search over classes with entries ≤ {bound}</div>
          <div className="font-mono">
            {search.found.length === 0 ? 'no relation below 10⁻⁹' : search.found.map((r) => fmtRelation(r.coefficients)).join(';  ')}
          </div>
          <div>
            smallest residual <span className="font-mono tabular-nums">{sci(search.nearest.residual)}</span>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[200px] flex-1" label="Largest height H of the rationals q and r" value={H} min={1} max={12} step={1} onValueChange={changeH} tone="fuchsia" />
          <ToggleButton pressed={snap} onPressedChange={toggleSnap} tone="amber">
            Snap to the locus
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={exactInfo ? (exactInfo.exact ? exactInfo.rank : `≥ ${exactInfo.rank}`) : '—'}
            label={exactInfo ? (exactInfo.exact ? 'curve classes, exact (snapped CM point)' : 'curve classes, exact lower bound (snapped)') : 'exact count: snap onto the locus'}
            tone="amber"
          />
          <DemoStat value={numericRank} label={`curve classes by search (entries ≤ ${bound})`} tone="fuchsia" />
          <DemoStat value={`${curves.rays.length} + ${curves.hyperbolas.length}`} label="rays + hyperbolas drawn" />
          <DemoStat value={cmPoints.length} label={`CM points drawn (height ≤ ${Math.min(H, CM_HEIGHT)})`} tone="amber" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {EPSILONS.map((e, k) => (
            <DemoStat key={e} value={shares ? `${fmt(100 * shares[k], shares[k] < 0.01 ? 2 : 1)}%` : 'computing…'} label={`of the square within ${e} of a curve of height ≤ ${H}`} />
          ))}
        </div>
        <DemoCallout tone={exactInfo && exactInfo.rank === 4 ? 'amber' : 'fuchsia'}>
          {exactInfo
            ? exactInfo.rank === 4
              ? 'A CM point: both equations hold, so both relations are exact and the count is 4, which the search confirms. Two curves of the locus cross here.'
              : `On one curve of the locus: one exact relation, so the count is at least 3. The search ${numericRank === 3 ? 'agrees' : `finds ${numericRank}`}. Drag a little and the relation breaks.`
            : numericRank > 2
              ? 'The search finds a relation here, so the point lies on (or extremely near) a curve of the locus. Turn on Snap to make it exact.'
              : 'Here the two curves share no isogeny the search can find: only the two fibre classes, a count of 2. Raise H and the curves crowd in, yet the share of the square near them falls as the distance shrinks.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.algebraic}>a curve of the locus: one extra class (fainter: larger height)</Key>
          <Key colour={INK.hodge}>CM point: two extra classes</Key>
          <Key colour={INK.handle}>the point you drag</Key>
        </Legend>
        <DemoNote>
          In this slice the class (n₀₀, n₀₁, n₁₀, n₁₁) is a Hodge class exactly when n₀₀ = n₁₁·y₁y₂ and n₀₁·y₂ = −n₁₀·y₁, so the locus is the
          rays y₂ = q·y₁ and hyperbolas y₁y₂ = r with q, r rational; the height of p/q in lowest terms is the larger of p and q. Snapped points
          carry exact rational data, so their relations are exact; a dragged point is a 16-digit number, and the search can only fail to find
          small relations, not rule them out. The shares are counted on a 140 × 140 grid. CM points are drawn up to height {CM_HEIGHT}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawSlice(b: Board, P: Vec, curves: ReturnType<typeof sliceCurves>, cmPoints: { at: [number, number]; height: number }[], nearest: SliceCurve | null) {
  const font = '10px ui-sans-serif, system-ui';
  b.polygon([vec(LO, LO), vec(HI, LO), vec(HI, HI), vec(LO, HI)], { colour: INK.axis, width: 1, fill: 'rgba(148, 163, 184, 0.03)' });
  for (const v of [0.5, 1, 1.5, 2, 2.5, 3]) {
    b.segment(vec(v, LO), vec(v, HI), { colour: 'rgba(148, 163, 184, 0.07)', width: 1 });
    b.segment(vec(LO, v), vec(HI, v), { colour: 'rgba(148, 163, 184, 0.07)', width: 1 });
    b.text(vec(v, LO), `${v}`, { colour: INK.dim, dy: 12, align: 'center', font });
    b.text(vec(LO, v), `${v}`, { colour: INK.dim, dx: -6, align: 'right', font });
  }
  b.text(vec((LO + HI) / 2, LO), 'y_1 = Im τ_1', { colour: INK.text, dy: 26, align: 'center', font });
  b.text(vec(LO, HI), 'y_2', { colour: INK.text, dx: -6, dy: -12, align: 'right', font });
  // Draw larger heights first so the simple curves sit on top.
  const rays = [...curves.rays].sort((u, v) => ratHeight(v) - ratHeight(u));
  for (const q of rays) {
    const ends = rayEnds(ratValue(q));
    if (!ends) continue;
    const strong = sameCurve(nearest, 'ray', q.p, q.q);
    b.segment(ends[0], ends[1], { colour: fuchsia(fade(ratHeight(q), strong)), width: strong ? 2.5 : ratHeight(q) <= 2 ? 1.6 : 1 });
  }
  const hyps = [...curves.hyperbolas].sort((u, v) => ratHeight(v) - ratHeight(u));
  for (const r of hyps) {
    const pts = hyperbolaPoints(ratValue(r));
    if (pts.length < 2) continue;
    const strong = sameCurve(nearest, 'hyperbola', r.p, r.q);
    b.path(pts, { colour: fuchsia(fade(ratHeight(r), strong)), width: strong ? 2.5 : ratHeight(r) <= 2 ? 1.6 : 1 });
  }
  for (const c of cmPoints) b.point(vec(c.at[0], c.at[1]), c.height <= 2 ? INK.hodge : 'rgba(250, 204, 21, 0.7)', c.height <= 2 ? 3.5 : 2);
  b.handle(P, '', INK.handle);
}
