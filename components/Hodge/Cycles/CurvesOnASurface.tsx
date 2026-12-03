'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useBoard, type Board, type View } from '@/components/Geometry/shared/board';
import { vec, type Vec } from '@/lib/geometry/core';
import {
  curveClass,
  integerRank,
  intersectionMatrix,
  intersectionNumber,
  intersectionPoints,
  signatureOf,
  symmetricEigenvalues,
  type MeetingPoint,
} from '@/lib/hodge/cycles';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CURVES, CURVE_BY_KEY, type CurveKey } from './curves';
import { SquareSchematic } from './SquareSchematic';
import { fmt } from './format';

/**
 * Curves on E × E and where they meet. A schematic square shows the curves; beside it, the lattice
 * parallelogram of E (τ draggable) marks the z-coordinates of the points where two chosen curves meet,
 * found by solving on the lattice. The count of marked points is set beside the formula |p₁q₂ − p₂q₁|²,
 * and the intersection matrix of up to four curves shows its rank and its eigenvalue signs: exactly one
 * positive, the Hodge index theorem.
 */

const VIEW: View = { xMin: -0.75, xMax: 2.15, yMin: -0.3, yMax: 1.85 };
const SQUARE = vec(0, 1);
const SNAP = 0.05;
const isSquare = (t: Vec) => t.x === SQUARE.x && t.y === SQUARE.y;

const constrainTau = (_id: 'T', p: Vec): Vec => {
  const q = vec(Math.max(-0.8, Math.min(0.8, p.x)), Math.max(0.5, Math.min(1.6, p.y)));
  return Math.hypot(q.x - SQUARE.x, q.y - SQUARE.y) < SNAP ? SQUARE : q;
};

const signed = (n: number) => (n < 0 ? `(−${-n})` : `${n}`);

/** The formula for the intersection number of two of the lesson's curves, written out. */
function formulaText(a: CurveKey, b: CurveKey, value: number): string {
  if (a === b) return `0, the self-intersection`;
  const A = CURVE_BY_KEY[a];
  const B = CURVE_BY_KEY[b];
  if (A.n !== null && B.n !== null) return `(${signed(A.n)} − ${signed(B.n)})² = ${value}`;
  const pairHas = (k: CurveKey) => a === k || b === k;
  const other = (k: CurveKey) => (a === k ? B : A);
  if (pairHas('F1') && pairHas('F2')) return '1: z = 0 and w = 0';
  if (pairHas('F2')) return '1: only z = 0';
  if (pairHas('F1') && pairHas('Gi')) return '|i|² = 1';
  if (pairHas('F1')) {
    const n = other('F1').n ?? 0;
    return `n² = ${signed(n)}² = ${value}`;
  }
  if (pairHas('Gi')) {
    const n = other('Gi').n ?? 0;
    return `|i − ${signed(n)}|² = ${signed(n)}² + 1 = ${value}`;
  }
  return `${value}`;
}

function drawE(b: Board, tau: Vec, points: MeetingPoint[] | null, colour: string, same: boolean) {
  b.grid(0.5);
  const at = (x: number, y: number) => vec(x + y * tau.x, y * tau.y);
  for (let m = -1; m <= 1; m++)
    for (let n = -2; n <= 2; n++) {
      if (m === 0 && n === 0) continue;
      const o = at(n, m);
      b.polygon([o, vec(o.x + 1, o.y), vec(o.x + 1 + tau.x, o.y + tau.y), vec(o.x + tau.x, o.y + tau.y)], { colour: 'rgba(148, 163, 184, 0.16)', width: 1 });
    }
  const corners = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)];
  b.polygon(corners, { colour: same ? colour : 'rgba(148, 163, 184, 0.6)', fill: same ? 'rgba(232, 121, 249, 0.12)' : 'rgba(34, 211, 238, 0.05)', width: same ? 3 : 1.2 });
  // Lattice points: all of them are the point 0 of E.
  for (let m = -1; m <= 2; m++) for (let n = -2; n <= 3; n++) b.point(at(n, m), 'rgba(148, 163, 184, 0.55)', 2.5);
  b.text(at(0, 0), '0', { colour: INK.muted, dx: -6, dy: 12, align: 'right' });
  b.text(at(1, 0), '1', { colour: INK.muted, dx: 6, dy: 12 });
  if (points) {
    for (const p of points) {
      const pos = at(p.z[0], p.z[1]);
      b.circle(pos, 0.035, { colour: '#ffffff', width: 1.5, fill: INK.algebraic });
      // Copies on the far edges, so a point at 0 shows at every corner.
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [1, 1],
      ])
        if ((dx === 0 || p.z[0] === 0) && (dy === 0 || p.z[1] === 0)) b.circle(at(p.z[0] + dx, p.z[1] + dy), 0.025, { colour: 'rgba(255,255,255,0.5)', width: 1, fill: 'rgba(232, 121, 249, 0.45)' });
    }
  }
  b.handle(tau, 'τ', INK.handle);
}

export function CurvesOnASurface() {
  const [first, setFirst] = useState<CurveKey>('G2');
  const [second, setSecond] = useState<CurveKey>('Gm1');
  const [chosen, setChosen] = useState<CurveKey[]>(['F1', 'F2', 'G1', 'G2']);

  // τ lives in the board; Γᵢ exists only at τ = i exactly. The board draws from its own copy of τ.
  const pick = (k: CurveKey, sq: boolean): CurveKey => (sq || !CURVE_BY_KEY[k].square ? k : 'G1');

  const { ref, bind, points: handles, setPoints } = useBoard<'T'>({
    view: VIEW,
    initial: { T: SQUARE },
    constrain: constrainTau,
    draw: (board, pts) => {
      const sq = isSquare(pts.T);
      const [ka, kb] = [pick(first, sq), pick(second, sq)];
      drawE(board, pts.T, intersectionPoints(CURVE_BY_KEY[ka].curve, CURVE_BY_KEY[kb].curve), CURVE_BY_KEY[ka].colour, ka === kb);
    },
    deps: [first, second],
  });
  const T = handles.T;
  const square = isSquare(T);
  const usable = (k: CurveKey) => square || !CURVE_BY_KEY[k].square;
  const a = pick(first, square);
  const b = pick(second, square);
  const matrixKeys = chosen.filter(usable);

  const points = useMemo(() => intersectionPoints(CURVE_BY_KEY[a].curve, CURVE_BY_KEY[b].curve), [a, b]);
  const formula = intersectionNumber(CURVE_BY_KEY[a].curve, CURVE_BY_KEY[b].curve);

  const matrix = useMemo(() => intersectionMatrix(matrixKeys.map((k) => CURVE_BY_KEY[k].curve)), [matrixKeys.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const classes = useMemo(() => matrixKeys.map((k) => curveClass(CURVE_BY_KEY[k].curve)), [matrixKeys.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const rank = matrix.length ? integerRank(matrix) : 0;
  const classRank = classes.length ? integerRank(classes) : 0;
  const eigen = matrix.length ? symmetricEigenvalues(matrix) : [];
  const sig = matrix.length ? signatureOf(matrix) : { positive: 0, negative: 0, zero: 0 };
  const signs = eigen.map((e) => (e > 1e-9 ? '+' : e < -1e-9 ? '−' : '0')).join(' ');

  const toggle = (k: CurveKey) =>
    setChosen((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : cur.filter(usable).length >= 4 ? cur : [...cur, k]));

  const options = CURVES.map((c) => ({ value: c.key, label: c.curve.name, disabled: !usable(c.key) }));
  const count = points ? points.length : null;

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <div className="bg-card">
          <SquareSchematic shown={matrixKeys} pair={[a, b]} points={points} />
        </div>
        <div className="bg-card">
          <canvas
            ref={ref}
            {...bind}
            className="h-[320px] w-full touch-none"
            aria-label="The lattice parallelogram of the elliptic curve E, with corners 0, 1, τ and 1 + τ. The points where the two chosen curves meet are marked by their first coordinate z. Drag τ, or focus the picture and use the arrow keys."
          />
        </div>
      </div>
      <DemoControls>
        <Legend>
          {CURVES.filter((c) => matrixKeys.includes(c.key) || c.key === a || c.key === b).map((c) => (
            <Key key={c.key} colour={c.colour} dashed={c.key === 'Gi'}>
              {c.curve.name}: {c.description.replace(' (only when τ = i)', '')}
            </Key>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full border border-white" style={{ background: INK.algebraic }} />
            meeting points
          </span>
        </Legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">First curve</div>
            <OptionGroup options={options} value={a} onValueChange={setFirst} aria-label="First curve" />
          </div>
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground">Second curve</div>
            <OptionGroup options={options} value={b} onValueChange={setSecond} aria-label="Second curve" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setPoints({ T: SQUARE })} disabled={square}>
            Snap to τ = i
          </ActionButton>
          <ActionButton onClick={() => setPoints({ T: vec(0.3, 1.2) })}>τ = 0.3 + 1.2i</ActionButton>
          <span className="text-xs text-muted-foreground">
            τ = {fmt(T.x, 2)} {T.y >= 0 ? '+' : '−'} {fmt(Math.abs(T.y), 2)}i{square ? ' (exactly i: Γᵢ is available)' : ' (Γᵢ needs τ = i exactly)'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count === null ? '—' : String(count)} label="meeting points, counted on the lattice" tone="fuchsia" />
          <DemoStat value={String(formula)} label="intersection number from the formula" tone="fuchsia" />
          <DemoStat value={formulaText(a, b, formula)} label="the formula" />
          <DemoStat value={count === null ? 'same curve' : count === formula ? 'agree' : 'differ'} label="two routes" />
        </div>
        {count === null ? (
          <DemoCallout tone="fuchsia">
            A curve meets itself along all of itself, so there are no points to count. Its self-intersection is still a number: move
            the curve to a translate, which misses it entirely, and the count is 0. The formula gives 0 too.
          </DemoCallout>
        ) : (
          <DemoCallout tone="fuchsia">
            {CURVE_BY_KEY[a].curve.name} and {CURVE_BY_KEY[b].curve.name} meet in {count} {count === 1 ? 'point' : 'points'}, found by
            solving their equations on the lattice. Drag τ: the points move, but their number does not, because it depends only on the
            classes of the curves.
          </DemoCallout>
        )}

        <div className="space-y-2 border-t border-border/60 pt-4">
          <div className="text-sm font-medium">Intersection matrix (choose up to four curves)</div>
          <div className="flex flex-wrap gap-2">
            {CURVES.map((c) => (
              <ToggleButton
                key={c.key}
                size="sm"
                pressed={matrixKeys.includes(c.key)}
                onPressedChange={() => toggle(c.key)}
                disabled={!usable(c.key) || (!matrixKeys.includes(c.key) && matrixKeys.length >= 4)}
                title={c.description}
              >
                {c.curve.name}
              </ToggleButton>
            ))}
          </div>
          {matrixKeys.length === 0 ? (
            <p className="text-xs text-muted-foreground">Choose at least one curve.</p>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="relative overflow-x-auto">
                <table className="text-center font-mono text-sm tabular-nums">
                  <thead>
                    <tr>
                      <th className="px-2 py-1" />
                      {matrixKeys.map((k) => (
                        <th key={k} className="px-3 py-1 font-sans font-medium" style={{ color: CURVE_BY_KEY[k].colour }}>
                          {CURVE_BY_KEY[k].curve.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixKeys.map((k, i) => (
                      <tr key={k} className="border-t border-border/50">
                        <th className="px-2 py-1 text-left font-sans font-medium" style={{ color: CURVE_BY_KEY[k].colour }}>
                          {CURVE_BY_KEY[k].curve.name}
                        </th>
                        {matrix[i].map((v, j) => (
                          <td key={j} className="px-3 py-1" style={{ color: i === j ? INK.muted : INK.text }}>
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="relative overflow-x-auto">
                <table className="text-center font-mono text-xs tabular-nums">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="px-2 py-1 text-left font-sans font-normal">class</th>
                      {['e₁₂', 'e₁₃', 'e₁₄', 'e₂₃', 'e₂₄', 'e₃₄'].map((e) => (
                        <th key={e} className="px-1.5 py-1 font-sans font-normal">
                          {e}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixKeys.map((k, i) => (
                      <tr key={k} className="border-t border-border/50">
                        <th className="px-2 py-1 text-left font-sans font-medium" style={{ color: CURVE_BY_KEY[k].colour }}>
                          {CURVE_BY_KEY[k].curve.name}
                        </th>
                        {classes[i].map((v, j) => (
                          <td key={j} className="px-1.5 py-1">
                            {v < 0 ? `−${-v}` : v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {matrixKeys.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <DemoStat value={String(rank)} label="rank of the matrix" />
                <DemoStat value={String(classRank)} label="independent classes in H₂" />
                <DemoStat value={signs} label="eigenvalue signs" tone="amber" />
                <DemoStat value={eigen.map((e) => fmt(e, 2)).join(', ')} label="eigenvalues" />
              </div>
              <DemoCallout tone={sig.positive === 1 ? 'amber' : undefined}>
                {matrixKeys.length === 1
                  ? 'A single curve on E × E has square 0, so its 1 × 1 matrix is (0) and has rank 0, though its class is not 0. Add a second curve: any two of these meet, and a positive direction appears.'
                  : `Exactly ${sig.positive} positive eigenvalue${sig.positive === 1 ? '' : 's'} and ${sig.negative} negative${sig.zero ? `, and ${sig.zero} zero` : ''}. ${
                      sig.positive === 1 ? 'However the curves are chosen, there is one positive direction: the Hodge index theorem. ' : ''
                    }${
                      rank < matrixKeys.length
                        ? `The rank is ${rank}, less than ${matrixKeys.length}: these classes are dependent (for example [Γ₂] = −[F₁] + 2[F₂] + 2[Δ]).`
                        : `The rank is ${rank}: these ${rank} classes are independent.`
                    }`}
              </DemoCallout>
            </>
          )}
        </div>
        <DemoNote>
          The square is a schematic: E × E has four real dimensions, and the square shows only the real lattice coordinate of each
          factor (z = x + yτ). In it, Γₙ is the line from corner to corner wrapped n times, and one crossing can stand for several
          meeting points whose imaginary parts differ; Γᵢ cannot be drawn as a line there, so it is dashed. The picture of E marks the
          true meeting points by their first coordinate z. Classes are written in the basis e<sub>ij</sub> = e<sub>i</sub> ∧
          e<sub>j</sub> of H₂, with coordinates (x₁, y₁, x₂, y₂); the matrix entries come from the formula and agree with the wedge of
          the classes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
