'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { combination } from '@/lib/bsd/curve';
import { getEntry } from '@/lib/bsd/catalogue';
import { latticePoints, lllReduce2, multiplyInt, transformGram, type GaussStep } from '@/lib/bsd/lattice';
import { INK, MONO, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { MatrixTable, SelectedPoint, type LatticeData } from './LatticeParts';
import { comboName, fixed, pointText } from './shared';

/**
 * The rank-2 lattice of 389a1, drawn true to the height pairing: the generators P and Q become
 * plane vectors with dot products ⟨·, ·⟩ (a Cholesky factor of the height matrix), so a dot's
 * distance from O is √ĥ. The reader changes basis by unimodular moves and watches the cell change
 * shape with its area fixed at √R; "Reduce" runs Lagrange–Gauss to the shortest basis.
 */

const NAMES = ['P', 'Q'];
const IDENTITY = [
  [1, 0],
  [0, 1],
];
/** Largest coefficient allowed in a basis, so the points stay a few hundred digits long. */
const CAP = 12;
const STEP_SECONDS = 0.8;

const MOVES: { name: string; U: number[][] }[] = [
  { name: 'B₁ → B₁ + B₂', U: [[1, 1], [0, 1]] },
  { name: 'B₁ → B₁ − B₂', U: [[1, -1], [0, 1]] },
  { name: 'B₂ → B₂ + B₁', U: [[1, 0], [1, 1]] },
  { name: 'B₂ → B₂ − B₁', U: [[1, 0], [-1, 1]] },
  { name: '(B₁, B₂) → (B₂, −B₁)', U: [[0, 1], [-1, 0]] },
];

interface Animation {
  from: number[][];
  steps: GaussStep[];
  index: number;
  clock: number;
}

export function PlaneLattice({ data }: { data: LatticeData }) {
  const [U, setU] = useState<number[][]>(IDENTITY);
  const [anim, setAnim] = useState<Animation | null>(null);
  const [selected, setSelected] = useState<number[] | null>([1, 1]);
  const entry = getEntry(data.label);
  const ref = entry.ref?.regulator;

  useAnimationLoop((dt) => {
    if (anim === null) return;
    const clock = anim.clock + dt;
    if (clock < STEP_SECONDS) {
      setAnim({ ...anim, clock });
      return;
    }
    const index = anim.index + 1;
    if (index >= anim.steps.length) {
      setAnim(null);
      return;
    }
    setU(multiplyInt(anim.steps[index].U, anim.from));
    setAnim({ ...anim, index, clock: 0 });
  }, anim !== null);

  const G = useMemo(() => transformGram(data.M, U), [data.M, U]);
  const R = G[0][0] * G[1][1] - G[0][1] * G[1][0];
  const lengths = [Math.sqrt(G[0][0]), Math.sqrt(G[1][1])];
  const cos = G[0][1] / (lengths[0] * lengths[1]);
  const angle = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  const basisPoints = useMemo(() => U.map((row) => combination(entry.curve, row, entry.generators)), [U, entry]);
  const reduced = G[0][0] <= G[1][1] + 1e-12 && Math.abs(2 * G[0][1]) <= G[0][0] + 1e-12;

  const apply = (move: number[][]) => {
    const next = multiplyInt(move, U);
    if (next.flat().some((v) => Math.abs(v) > CAP)) return;
    setU(next);
  };
  const tooBig = (move: number[][]) => multiplyInt(move, U).flat().some((v) => Math.abs(v) > CAP);
  const reduce = () => {
    const red = lllReduce2(G);
    if (red === null || red.steps.length <= 1) return;
    setAnim({ from: U, steps: red.steps, index: 0, clock: 0 });
  };
  const current = anim === null ? null : anim.steps[anim.index];

  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <PlaneCanvas data={data} U={U} selected={selected} onSelect={setSelected} />
        <div className="space-y-3 text-sm">
          <MatrixTable M={G} names={['B_1', 'B_2']} caption="Height matrix of the current basis (B₁, B₂)" />
          <div className="space-y-1 text-xs">
            {[0, 1].map((i) => (
              <div key={i} className="break-all">
                <span className="font-semibold" style={{ color: INK.generator }}>
                  B{i === 0 ? '₁' : '₂'} = {comboName(U[i], NAMES)}
                </span>{' '}
                <span className="font-mono" style={{ color: INK.point }}>
                  = {pointText(basisPoints[i], 16)}
                </span>
              </div>
            ))}
          </div>
          <SelectedPoint
            data={data}
            n={selected}
            extra={
              selected === null ? null : (
                <div className="text-muted-foreground">
                  in the current basis: {comboName(inBasis(selected, U), ['B₁', 'B₂'])}
                </div>
              )
            }
          />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {MOVES.map((m) => (
            <ActionButton key={m.name} onClick={() => apply(m.U)} disabled={anim !== null || tooBig(m.U)} size="sm">
              {m.name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={reduce} primary={!reduced} disabled={anim !== null || reduced}>
            {anim !== null ? 'Reducing…' : reduced ? 'Already reduced' : 'Reduce (Lagrange–Gauss)'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setAnim(null);
              setU(IDENTITY);
            }}
          >
            Back to (P, Q)
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(lengths[0], 4)}, ${fixed(lengths[1], 4)}`} label="lengths √ĥ(B₁), √ĥ(B₂)" tone="emerald" />
          <DemoStat value={`${fixed(angle, 1)}°`} label="angle between B₁ and B₂" tone="emerald" />
          <DemoStat value={fixed(Math.sqrt(Math.max(0, R)), 6)} label="area of the shaded cell, √R" tone="amber" />
          <DemoStat value={fixed(R, 9)} label={ref === undefined ? 'R = det of the height matrix' : `R = det, LMFDB ${fixed(ref, 9)}`} tone="amber" />
        </div>
        <DemoCallout tone="amber">
          {current !== null
            ? current.move === 'start'
              ? 'Lagrange–Gauss: start from the current basis.'
              : current.move === 'swap'
                ? 'B₂ is now the shorter vector, so swap: (B₁, B₂) → (B₂, −B₁).'
                : `Subtract the nearest multiple of B₁ from B₂: B₂ → B₂ ${(current.mu ?? 0) > 0 ? '−' : '+'} ${Math.abs(current.mu ?? 0) === 1 ? '' : Math.abs(current.mu ?? 0)}B₁.`
            : reduced
              ? `This basis is reduced: |B₁| ≤ |B₂| ≤ |B₂ ± B₁|, so B₁ is a shortest point of infinite order and B₂ the shortest independent of it. The cell is as close to square as this lattice allows; its area is still ${fixed(Math.sqrt(Math.max(0, R)), 6)}.`
              : `A skewed basis: B₁ and B₂ still generate every point, but the cell is a long thin parallelogram. Its area has not changed, ${fixed(Math.sqrt(Math.max(0, R)), 6)}, because each move has determinant 1. Press Reduce.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.point}>rational points, at distance √ĥ from O</Key>
          <Key colour={INK.generator}>the basis B₁, B₂</Key>
          <Key colour={INK.accentSoft}>the cell they span</Key>
        </Legend>
        <DemoNote>
          Every dot is a rational point aP + bQ of {entry.equation} (torsion is trivial here). Positions come from a Cholesky factor of the height matrix, so distances from O and
          angles are exact: the squared distance is ĥ. Basis coefficients are capped at {CAP} so the points stay a few hundred digits long.
        </DemoNote>
      </DemoControls>
    </>
  );
}

/** Coefficients of the point n·(P, Q) in the basis whose rows are U (det U = ±1): c = nU⁻¹. */
function inBasis(n: readonly number[], U: readonly (readonly number[])[]): number[] {
  const det = U[0][0] * U[1][1] - U[0][1] * U[1][0];
  const inv = [
    [U[1][1] / det, -U[0][1] / det],
    [-U[1][0] / det, U[0][0] / det],
  ];
  return [n[0] * inv[0][0] + n[1] * inv[1][0], n[0] * inv[0][1] + n[1] * inv[1][1]].map((v) => Math.round(v) + 0);
}

function PlaneCanvas({
  data,
  U,
  selected,
  onSelect,
}: {
  data: LatticeData;
  U: number[][];
  selected: number[] | null;
  onSelect: (n: number[] | null) => void;
}) {
  const V = data.V!;
  const vec = (n: readonly number[]): [number, number] => [n[0] * V[0][0] + n[1] * V[1][0], n[0] * V[0][1] + n[1] * V[1][1]];
  const B = U.map((row) => vec(row));
  const corners = [[0, 0], B[0], [B[0][0] + B[1][0], B[0][1] + B[1][1]], B[1]];
  const reach = Math.max(1.5, ...corners.map(([x, y]) => Math.hypot(x, y) * 1.15));

  // Every lattice point within the visible disc (a little beyond, for the corners of the canvas).
  const points = useMemo(() => latticePoints(data.M, reach * 1.6), [data.M, reach]);

  const frame = (width: number, height: number) => {
    const scale = Math.min(width, height) / (2 * reach);
    return { scale, cx: width / 2, cy: height / 2 };
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const { scale, cx, cy } = frame(width, height);
      const S = (p: readonly number[]): [number, number] => [cx + p[0] * scale, cy - p[1] * scale];
      // Faint circles of constant height: ĥ = 1, 4, 9, ...
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let r = 1; r * scale < Math.hypot(width, height); r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * scale, 0, 2 * Math.PI);
        ctx.stroke();
      }
      // The cell.
      ctx.fillStyle = INK.accentSoft;
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      corners.forEach((c, i) => {
        const [x, y] = S(c);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // The lattice.
      const dotR = Math.max(1.6, Math.min(4, scale * 0.06));
      for (const p of points) {
        const [x, y] = S(vec(p.n));
        if (x < -5 || x > width + 5 || y < -5 || y > height + 5) continue;
        disc(ctx, x, y, p.height === 0 ? dotR + 1.5 : dotR, p.height === 0 ? INK.measured : INK.point);
      }
      // The generators P and Q, named faintly.
      [
        [1, 0],
        [0, 1],
      ].forEach((n, i) => {
        const [x, y] = S(vec(n));
        label(ctx, NAMES[i], x + 6, y + 14, INK.dim, 'left', MONO);
      });
      // The basis.
      B.forEach((b, i) => {
        const [x, y] = S(b);
        arrow(ctx, cx, cy, x - cx, y - cy, INK.generator, 2.5);
        label(ctx, `B_${i + 1}`, x + 6, y - 8, INK.generator);
      });
      label(ctx, 'O', cx - 12, cy + 14, INK.measured, 'left', MONO);
      if (selected !== null) {
        const [x, y] = S(vec(selected));
        ctx.strokeStyle = INK.sum;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, dotR + 5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, '389a1 as a lattice: distance² from O = ĥ', 8, 16, INK.dim);
      label(ctx, `cell area √R = ${fixed(Math.sqrt(Math.max(0, data.R)), 5)}`, 8, height - 10, INK.accent, 'left', MONO);
    },
    [data, U, selected, points, reach],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const { scale, cx, cy } = frame(r.width, r.height);
    let best: number[] | null = null;
    let bestD = e.pointerType === 'touch' ? 26 : 16;
    for (const p of points) {
      const [x, y] = vec(p.n);
      const d = Math.hypot(cx + x * scale - px, cy - y * scale - py);
      if (d < bestD) {
        bestD = d;
        best = p.n;
      }
    }
    if (best !== null) onSelect(best);
  };

  return (
    <canvas
      ref={ref}
      onPointerDown={pick}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') pick(e);
      }}
      className="h-[400px] w-full cursor-crosshair rounded-lg"
      aria-label="The rational points of 389a1 drawn as a plane lattice whose squared distances from the origin are canonical heights, with the current basis and its cell shaded."
    />
  );
}
