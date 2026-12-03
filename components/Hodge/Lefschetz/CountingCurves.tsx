'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import { cx, mobius, nearestRelation, relationMatrix, relationsNear, type Complex, type IntMatrix, type Relation } from '@/lib/hodge/lattice';
import { canonicalTau, determinant, LATTICE_PRESETS, presetRank, type LatticePreset } from '@/lib/hodge/special-points';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmtComplex, fmtMatrix, fmtRelation, sci } from './format';

/**
 * Two elliptic curves E₁ = ℂ/(ℤ + ℤτ₁) and E₂ = ℂ/(ℤ + ℤτ₂), each drawn as its lattice with τ dragged by
 * the reader. The integer relations n₀₀ + n₀₁τ₂ + n₁₀τ₁ + n₁₁τ₁τ₂ = 0 with small coefficients are found
 * by search (`relationsNear`); each is an extra curve class on E₁ × E₂ (the graph of an isogeny), and the
 * Néron–Severi rank is 2 + their number. Presets set exact values, and for those the exact rank is shown
 * beside the numerical one. Off a preset the nearest near-miss and its residual are shown.
 */

type Id = 'T';
const VIEW: View = { xMin: -1.35, xMax: 2.35, yMin: -0.25, yMax: 2.75 };
const RE_MAX = 1;
const IM_MIN = 0.3;
const IM_MAX = 2.5;

const constrainTau = (_id: Id, p: Vec): Vec => vec(Math.max(-RE_MAX, Math.min(RE_MAX, p.x)), Math.max(IM_MIN, Math.min(IM_MAX, p.y)));
const toVec = (z: Complex) => vec(z.re, z.im);
const toC = (v: Vec) => cx(v.x, v.y);
const BOUNDS = [2, 3, 4, 5, 6] as const;
const DEFAULT_PRESET = LATTICE_PRESETS.find((p) => p.id === 'double') ?? LATTICE_PRESETS[0];

function drawDomain(b: Board) {
  const top = VIEW.yMax + 0.5;
  const h = Math.sqrt(3) / 2;
  const arc: Vec[] = [];
  for (let k = 0; k <= 40; k++) {
    const a = Math.PI / 3 + (k / 40) * (Math.PI / 3);
    arc.push(vec(Math.cos(a), Math.sin(a)));
  }
  b.polygon([vec(0.5, top), ...arc, vec(-0.5, top)], { colour: 'rgba(34, 211, 238, 0.35)', width: 1, dash: [4, 4], fill: 'rgba(34, 211, 238, 0.05)' });
  b.text(vec(-0.5, h), 'fundamental domain', { colour: 'rgba(34, 211, 238, 0.6)', dx: -4, dy: 14, align: 'right', font: '10px ui-sans-serif, system-ui' });
}

function drawLattice(b: Board, tau: Vec, name: string, colour: string, marks: { target: Vec | null; found: number }) {
  b.grid(0.5, 'rgba(148, 163, 184, 0.06)');
  drawDomain(b);
  b.axes(undefined, 'rgba(148, 163, 184, 0.35)');
  // The lattice ℤ + ℤτ: every point m + nτ inside the view.
  for (let n = -6; n <= 6; n++)
    for (let m = -6; m <= 6; m++) {
      const p = vec(m + n * tau.x, n * tau.y);
      if (p.x < VIEW.xMin - 0.2 || p.x > VIEW.xMax + 0.2 || p.y < VIEW.yMin - 0.2 || p.y > VIEW.yMax + 0.2) continue;
      b.point(p, 'rgba(148, 163, 184, 0.55)', 2.2);
    }
  const one = vec(1, 0);
  b.polygon([vec(0, 0), one, vec(1 + tau.x, tau.y), tau], { colour: 'rgba(148, 163, 184, 0.6)', fill: 'rgba(148, 163, 184, 0.06)', width: 1 });
  b.segment(vec(0, 0), one, { colour: INK.loopA, width: 2.5 });
  b.segment(vec(0, 0), tau, { colour: INK.loopB, width: 2.5 });
  b.text(one, '1', { colour: INK.muted, dx: 6, dy: 12 });
  b.text(vec(0, 0), '0', { colour: INK.muted, dx: -6, dy: 12, align: 'right' });

  // Its reduction to the fundamental domain: the same curve.
  const reduced = canonicalTau(toC(tau)).tau;
  if (Math.hypot(reduced.re - tau.x, reduced.im - tau.y) > 1e-6) {
    const g = toVec(reduced);
    b.segment(tau, g, { colour: 'rgba(34, 211, 238, 0.35)', width: 1, dash: [3, 3] });
    b.circle(g, 0.05, { colour: 'rgba(34, 211, 238, 0.7)', width: 1.5, dash: [2, 2] });
  }

  // The nearest class's target (where τ₂ would have to be), or a ring for each class found.
  if (marks.target && marks.found === 0) {
    b.circle(marks.target, 0.06, { colour: INK.algebraic, width: 1.5, dash: [3, 3] });
    b.text(marks.target, 'nearest class', { colour: INK.algebraic, dx: 8, dy: -8, font: '10px ui-sans-serif, system-ui' });
  }
  for (let k = 0; k < marks.found; k++) b.circle(tau, 0.09 + 0.05 * k, { colour: INK.algebraic, width: 2 });
  b.handle(tau, name, colour);
}

const same = (a: Vec, z: Complex) => a.x === z.re && a.y === z.im;

export function CountingCurves() {
  const [presetId, setPresetId] = useState<string>(DEFAULT_PRESET.id);
  const [bound, setBound] = useState<number>(4);

  // The second board marks the classes found and the nearest near-miss; they are computed below from
  // both points, after the boards' hooks, and read by its draw callback (which runs after render).
  const marksRef = useRef<{ target: Vec | null; found: number }>({ target: null, found: 0 });

  const board1 = useBoard<Id>({
    view: VIEW,
    initial: { T: toVec(DEFAULT_PRESET.tau1) },
    constrain: constrainTau,
    draw: (b, pts) => drawLattice(b, pts.T, 'τ₁', INK.handle, { target: null, found: 0 }),
  });
  const board2 = useBoard<Id>({
    view: VIEW,
    initial: { T: toVec(DEFAULT_PRESET.tau2) },
    constrain: constrainTau,
    draw: (b, pts) => drawLattice(b, pts.T, 'τ₂', INK.handle, marksRef.current),
    deps: [board1.points.T, bound],
  });

  const T1 = board1.points.T;
  const T2 = board2.points.T;
  const tau1 = useMemo(() => toC(T1), [T1]);
  const tau2 = useMemo(() => toC(T2), [T2]);

  const preset: LatticePreset | null = useMemo(() => {
    const p = LATTICE_PRESETS.find((x) => x.id === presetId);
    return p && same(T1, p.tau1) && same(T2, p.tau2) ? p : null;
  }, [presetId, T1, T2]);

  const relations: Relation[] = useMemo(() => relationsNear(tau1, tau2, bound), [tau1, tau2, bound]);
  const nearest = useMemo(() => nearestRelation(tau1, tau2, bound), [tau1, tau2, bound]);
  const numericRank = 2 + relations.length;
  const exactRank = preset ? presetRank(preset) : null;

  // Where the nearest near-miss says τ₂ would have to be for the class to exist.
  const target = useMemo(() => {
    if (relations.length > 0) return null;
    const M = relationMatrix(nearest.coefficients);
    if (determinant(M) === 0) return null;
    const t = mobius(M, tau1);
    return t && Number.isFinite(t.re) && Number.isFinite(t.im) && t.im > 0 ? toVec(t) : null;
  }, [relations, nearest, tau1]);
  marksRef.current = { target, found: relations.length };

  const choose = (p: LatticePreset) => {
    setPresetId(p.id);
    board1.setPoints({ T: toVec(p.tau1) });
    board2.setPoints({ T: toVec(p.tau2) });
  };

  const matrices: { rel: Relation; M: IntMatrix; degree: number }[] = relations.map((rel) => {
    const M = relationMatrix(rel.coefficients);
    return { rel, M, degree: Math.abs(determinant(M)) };
  });

  const exactNote = (() => {
    if (!preset) return 'Off every preset: τ₁ and τ₂ are whatever 16-digit numbers the drag left, and no exact count is available.';
    if (preset.exact.kind === 'quadratic') return 'Exact: both τ lie in imaginary quadratic fields, and the count comes from exact arithmetic in those fields.';
    if (preset.exact.kind === 'isogenous')
      return 'The exact count 3 holds for the true τ₁ = 0.3 + (π/3)i, which lies in no quadratic field because π is transcendental. The computer holds only a 16-digit approximation; the search finding no second relation supports, but cannot prove, that there is none.';
    return 'Exact: τ₁ = 0.3 + (π/3)i is not algebraic and τ₂ = (−2 + 11i)/10 lies in ℚ(i), so a relation would force τ₁ into ℚ(i). There is none, and the count is 2.';
  })();

  return (
    <DemoFrame>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <canvas
            ref={board1.ref}
            {...board1.bind}
            className="h-[280px] w-full touch-none rounded-md"
            aria-label="The lattice of the first elliptic curve: the points m + nτ₁, with the parallelogram 0, 1, 1 + τ₁, τ₁. Drag τ₁, or focus the picture and use the arrow keys. A dashed ring marks τ₁ moved into the fundamental domain."
          />
          <p className="mt-1 text-center text-xs text-muted-foreground">E₁, the lattice ℤ + ℤτ₁</p>
        </div>
        <div>
          <canvas
            ref={board2.ref}
            {...board2.bind}
            className="h-[280px] w-full touch-none rounded-md"
            aria-label="The lattice of the second elliptic curve: the points m + nτ₂. Drag τ₂, or focus the picture and use the arrow keys. Fuchsia rings round τ₂ count the extra curve classes found; a dashed fuchsia ring marks where τ₂ would have to be for the nearest one."
          />
          <p className="mt-1 text-center text-xs text-muted-foreground">E₂, the lattice ℤ + ℤτ₂</p>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {LATTICE_PRESETS.map((p) => (
            <ActionButton key={p.id} onClick={() => choose(p)} primary={preset?.id === p.id}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Search coefficients up to N =</span>
          <OptionGroup options={BOUNDS.map((n) => ({ value: n, label: `${n}` }))} value={bound} onValueChange={setBound} aria-label="Largest coefficient in the search" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmtComplex(tau1, 3)} label="τ₁" />
          <DemoStat value={fmtComplex(tau2, 3)} label="τ₂" />
          <DemoStat value={numericRank} label={`curve classes found (search, |n| ≤ ${bound})`} tone="fuchsia" />
          <DemoStat value={exactRank ?? '—'} label={preset ? 'curve classes, exact' : 'exact count (presets only)'} tone="fuchsia" />
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">curve class</th>
                <th className="py-1 pr-3 font-normal">integer relation</th>
                <th className="py-1 pr-3 font-normal">isogeny τ₂ = M·τ₁</th>
                <th className="py-1 pr-3 font-normal">degree</th>
                <th className="py-1 font-normal">residual</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              <tr className="border-t border-border/50">
                <td className="py-1 pr-3 font-sans" style={{ color: INK.algebraic }}>
                  E₁ × point
                </td>
                <td className="py-1 pr-3 font-sans text-muted-foreground" colSpan={4}>
                  always there: a fibre of the second projection
                </td>
              </tr>
              <tr className="border-t border-border/50">
                <td className="py-1 pr-3 font-sans" style={{ color: INK.algebraic }}>
                  point × E₂
                </td>
                <td className="py-1 pr-3 font-sans text-muted-foreground" colSpan={4}>
                  always there: a fibre of the first projection
                </td>
              </tr>
              {matrices.map(({ rel, M, degree }, k) => (
                <tr key={k} className="border-t border-border/50">
                  <td className="py-1 pr-3 font-sans" style={{ color: INK.algebraic }}>
                    graph of an isogeny
                  </td>
                  <td className="py-1 pr-3">{fmtRelation(rel.coefficients)}</td>
                  <td className="py-1 pr-3">{degree === 0 ? '—' : fmtMatrix(M)}</td>
                  <td className="py-1 pr-3">{degree === 0 ? '—' : degree}</td>
                  <td className="py-1">{sci(rel.residual)}</td>
                </tr>
              ))}
              {relations.length === 0 && (
                <tr className="border-t border-border/50 text-muted-foreground">
                  <td className="py-1 pr-3 font-sans">nearest near-miss</td>
                  <td className="py-1 pr-3">{fmtRelation(nearest.coefficients)}</td>
                  <td className="py-1 pr-3">{target ? fmtMatrix(relationMatrix(nearest.coefficients)) : '—'}</td>
                  <td className="py-1 pr-3">{target ? Math.abs(determinant(relationMatrix(nearest.coefficients))) : '—'}</td>
                  <td className="py-1" style={{ color: INK.measured }}>
                    {sci(nearest.residual)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <DemoCallout tone="fuchsia">
          {relations.length === 0
            ? `No integer relation with coefficients up to ${bound}: the closest misses by ${sci(nearest.residual)}. Exact relations live on a thin set, and a drag almost never lands on one.`
            : relations.length === 1
              ? `One relation, so one extra curve class: E₁ and E₂ are isogenous, and the graph of the isogeny is a curve in E₁ × E₂. Curve classes (all Hodge classes in degree 2 are algebraic, by Lefschetz): ${numericRank}.`
              : `Two independent relations: the curves are isogenous and have complex multiplication, so E₁ × E₂ carries the most curve classes it can. Curve classes (all Hodge classes in degree 2 are algebraic, by Lefschetz): ${numericRank}.`}
        </DemoCallout>
        <DemoNote>{exactNote}</DemoNote>
        <Legend>
          <Key colour={INK.algebraic}>curve classes (rings round τ₂)</Key>
          <Key colour={INK.algebraic} dashed>
            where τ₂ would need to be for the nearest class
          </Key>
          <Key colour={INK.accent} dashed>
            τ moved into the fundamental domain (the same curve)
          </Key>
          <Key colour={INK.loopA}>loop a (0 to 1)</Key>
          <Key colour={INK.loopB}>loop b (0 to τ)</Key>
        </Legend>
        <DemoNote>
          The search tries every integer vector with entries up to N and keeps those whose value n₀₀ + n₀₁τ₂ + n₁₀τ₁ + n₁₁τ₁τ₂ is below 10⁻⁹ of
          their length; the residual is that size. It finds relations with small coefficients and cannot show that none exist, which is why
          the exact count is shown only for the presets.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
