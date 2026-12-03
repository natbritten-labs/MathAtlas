'use client';

import React, { useMemo, useState } from 'react';
import { makeBoard, useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec as Pt } from '@/lib/geometry/core';
import { BASIS, INK, label, useAnimationLoop, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { MatrixInput, MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import type { Matrix } from '@/lib/linear-algebra/dense';
import { eigenvectorsFor } from '@/lib/linear-algebra/decompositions';
import { diagonalise, formatEigenvalues, formatEntry, inBasis, invariants, isScalarMatrix, type Diagonalisation } from '@/lib/linear-algebra/basis';
import { ORIGIN, TINT, apply, combo, drawBasisGrid, fitPoints, snapTenth } from './grid';

/**
 * The matrix in a better basis. A fixed map A acts on the plane; the reader drags a basis b₁, b₂
 * and sees P⁻¹AP, the matrix of the same map written in that basis. On the eigen-directions (the
 * yellow lines, where handles snap) the off-diagonal entries vanish and the map is just two
 * stretches. The second picture redraws everything in b-coordinates, where the b-grid is square.
 */

type Id = 'b1' | 'b2';

const VIEW = { xMin: -4, xMax: 4, yMin: -3.2, yMax: 3.2 };
const LIMIT = 3;
const SNAP_SINE = Math.sin((6 * Math.PI) / 180);
const JUMP_SECONDS = 0.8;
const EIGEN_LENGTH = 1.6;

interface Preset {
  id: string;
  label: string;
  a: Matrix;
}

const PRESETS: Preset[] = [
  { id: 'symmetric', label: 'Symmetric stretch', a: [[2, 1], [1, 2]] },
  { id: 'shearlike', label: 'Shear-like', a: [[2, 1], [0, 1]] },
  { id: 'flip', label: 'Stretch and flip', a: [[0.5, 1.5], [1.5, 0.5]] },
  { id: 'rotation', label: 'Quarter turn', a: [[0, -1], [1, 0]] },
  { id: 'shear', label: 'Shear (defective)', a: [[1, 1], [0, 1]] },
];

const INITIAL: Record<Id, Pt> = { b1: { x: 1.5, y: 0.3 }, b2: { x: 0.2, y: 1.4 } };

const basisMatrix = (b1: Pt, b2: Pt): Matrix => [
  [b1.x, b2.x],
  [b1.y, b2.y],
];

interface EigenPicture {
  diag: Diagonalisation;
  /** Unit eigen-directions to draw and snap to (none for a multiple of the identity). */
  directions: Pt[];
  scalar: boolean;
}

function eigenPicture(a: Matrix): EigenPicture {
  const diag = diagonalise(a);
  const scalar = isScalarMatrix(a);
  if (scalar) return { diag, directions: [], scalar };
  if (diag.ok) return { diag, directions: [0, 1].map((j) => ({ x: diag.P[0][j], y: diag.P[1][j] })), scalar };
  if (diag.reason === 'defective') {
    const v = eigenvectorsFor(a, diag.eigenvalues[0].re)[0];
    const l = v ? Math.hypot(v[0], v[1]) : 0;
    return { diag, directions: v && l > 0 ? [{ x: v[0] / l, y: v[1] / l }] : [], scalar };
  }
  return { diag, directions: [], scalar };
}

/** The eigen-direction p lies along (to within the snapping angle), or null. */
function alignedWith(p: Pt, directions: readonly Pt[], sine = 1e-9): Pt | null {
  const l = Math.hypot(p.x, p.y);
  if (l < 0.25) return null;
  for (const u of directions) if (Math.abs(p.x * u.y - p.y * u.x) / l <= sine) return u;
  return null;
}

const onto = (p: Pt, u: Pt): Pt => {
  const t = p.x * u.x + p.y * u.y;
  return { x: t * u.x, y: t * u.y };
};

/** Shared pieces of both pictures: the unit cell of the basis and its image, and the arrows. */
function drawCells(b: Board, b1: Pt, b2: Pt, a1: Pt, a2: Pt) {
  b.polygon([ORIGIN, b1, combo(1, b1, 1, b2), b2], { colour: 'none', fill: 'rgba(129, 140, 248, 0.16)' });
  b.polygon([ORIGIN, a1, combo(1, a1, 1, a2), a2], { colour: 'rgba(163, 230, 53, 0.6)', width: 1, fill: TINT.image });
}

export function BetterBasis() {
  const [a, setA] = useState<Matrix>(PRESETS[0].a);
  const [preset, setPreset] = useState('symmetric');
  const [showImage, setShowImage] = useState(true);
  const [jump, setJump] = useState<{ from: Record<Id, Pt>; to: Record<Id, Pt>; t: number } | null>(null);
  const picture = useMemo(() => eigenPicture(a), [a]);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: INITIAL,
    draggable: () => jump === null,
    constrain: (_id, p) => {
      const q = { x: snapTenth(p.x, LIMIT), y: snapTenth(p.y, LIMIT) };
      const u = alignedWith(q, picture.directions, SNAP_SINE);
      return u ? onto(q, u) : q;
    },
    deps: [a, showImage, picture],
    draw: (b, pts) => {
      const { b1, b2 } = pts;
      const P = basisMatrix(b1, b2);
      const M = inBasis(a, P);
      const a1 = apply(a, b1);
      const a2 = apply(a, b2);
      b.grid(1, INK.gridBefore);
      b.axes(undefined, INK.axis);
      for (const u of picture.directions) b.line(ORIGIN, u, { colour: INK.eigenSoft, width: 5 });
      for (const u of picture.directions) b.line(ORIGIN, u, { colour: INK.eigen, width: 1.25, dash: [6, 5] });
      if (M) {
        drawBasisGrid(b, b1, b2, { c1: TINT.e1Soft, c2: TINT.e2Soft });
        if (showImage) drawBasisGrid(b, b1, b2, { m: a, c1: INK.gridAfter, c2: INK.gridAfter });
        drawCells(b, b1, b2, a1, a2);
      }
      for (const [v, colour] of [
        [b1, INK.e1],
        [b2, INK.e2],
      ] as const) {
        if (alignedWith(v, picture.directions)) b.circle(v, 0.2, { colour: INK.eigen, width: 2.5 });
        b.arrow(ORIGIN, v, colour, 3.5);
      }
      b.arrow(ORIGIN, a1, INK.image, 2.5);
      b.arrow(ORIGIN, a2, INK.image, 2.5);
      b.text(a1, 'Ab_1', { colour: INK.image, dx: 8, dy: 14 });
      b.text(a2, 'Ab_2', { colour: INK.image, dx: 8, dy: -10 });
      b.handle(b1, undefined, INK.e1);
      b.handle(b2, undefined, INK.e2);
      b.text(b1, 'b_1', { colour: INK.e1, dx: 10, dy: -10 });
      b.text(b2, 'b_2', { colour: INK.e2, dx: -26, dy: -8 });
      b.point(ORIGIN, INK.text, 3);
      label(b.ctx, 'standard picture', 10, 18, INK.muted);
    },
  });

  useAnimationLoop(
    (dt) => {
      if (!jump) return;
      const t = Math.min(1, jump.t + dt / JUMP_SECONDS);
      const s = t * t * (3 - 2 * t);
      const mix = (p: Pt, q: Pt): Pt => ({ x: p.x + (q.x - p.x) * s, y: p.y + (q.y - p.y) * s });
      setPoints({ b1: t >= 1 ? jump.to.b1 : mix(jump.from.b1, jump.to.b1), b2: t >= 1 ? jump.to.b2 : mix(jump.from.b2, jump.to.b2) });
      setJump(t >= 1 ? null : { ...jump, t });
    },
    jump !== null,
  );

  const { b1, b2 } = points;
  const P = basisMatrix(b1, b2);
  const M = inBasis(a, P);
  const invA = invariants(a);
  const invM = M ? invariants(M) : null;
  const scale = Math.max(1, ...a.flat().map(Math.abs));
  const offDiagonal = M ? Math.max(Math.abs(M[0][1]), Math.abs(M[1][0])) : NaN;
  const diagonalNow = M !== null && offDiagonal <= 5e-3 * scale;
  const lowerZero = M !== null && Math.abs(M[1][0]) <= 5e-3 * scale;

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setA(p.a);
  };

  const jumpToEigenbasis = () => {
    const d = picture.diag;
    if (!d.ok || picture.scalar) return;
    const to = {
      b1: { x: EIGEN_LENGTH * d.P[0][0], y: EIGEN_LENGTH * d.P[1][0] },
      b2: { x: EIGEN_LENGTH * d.P[0][1], y: EIGEN_LENGTH * d.P[1][1] },
    };
    setJump({ from: points, to, t: 0 });
  };

  let explanation: React.ReactNode = null;
  if (!M) {
    explanation = (
      <DemoCallout tone="rose">b₁ and b₂ lie on one line, so they are not a basis and the map has no matrix in them: P⁻¹ does not exist. Pull them apart.</DemoCallout>
    );
  } else if (picture.scalar) {
    explanation = (
      <DemoCallout>
        This A multiplies every vector by {formatEntry(a[0][0])}, so every direction is an eigen-direction and every basis is an eigenbasis: P⁻¹AP = A however you drag.
      </DemoCallout>
    );
  } else if (!picture.diag.ok && picture.diag.reason === 'complex') {
    explanation = (
      <DemoCallout tone="amber">
        This map turns every arrow off its own line, so no direction is kept: the eigenvalues are complex ({formatEigenvalues(invA.eigenvalues)}), and no basis of real
        vectors makes the matrix diagonal. Its trace and determinant still never change as you drag.
      </DemoCallout>
    );
  } else if (!picture.diag.ok) {
    explanation = (
      <DemoCallout tone="amber">
        {lowerZero
          ? 'b₁ is on the only eigen-direction, so the lower-left entry is 0: the matrix is triangular. But there is no second direction to put b₂ on, so the top-right entry never vanishes.'
          : 'This shear keeps just one direction (the yellow line), with eigenvalue 1 repeated. A diagonal matrix needs two independent kept directions, so no basis diagonalises it. Put b₁ on the yellow line to make it triangular.'}
      </DemoCallout>
    );
  } else if (diagonalNow) {
    explanation = (
      <DemoCallout tone="emerald">
        Diagonal: in this basis A just multiplies b₁ by {formatEntry(M[0][0])} and b₂ by {formatEntry(M[1][1])}, the eigenvalues. Every vector’s new coordinates are
        simply scaled, one by one.
      </DemoCallout>
    );
  }

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border sm:grid-cols-2">
        <canvas
          ref={ref}
          {...bind}
          className="h-[320px] w-full touch-none bg-[#0a0a1a] outline-none"
          aria-label="The standard picture: drag the basis vectors b one and b two; the yellow lines are the eigen-directions of A"
        />
        <CoordinatePicture M={M} P={P} directions={picture.directions} showImage={showImage} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Choose the matrix A" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={jumpToEigenbasis} disabled={!picture.diag.ok || picture.scalar || jump !== null}>
            Jump to the eigenbasis
          </ActionButton>
          <ToggleButton pressed={showImage} onPressedChange={setShowImage}>
            Show A acting on the b-grid
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixInput
            label="A ="
            value={a}
            onChange={(next) => {
              setPreset('');
              setA(next);
            }}
            min={-3}
            max={3}
            step={0.5}
            ariaLabel="The matrix A in the standard basis"
          />
          <MatrixView label="P =" entries={P.map((r) => r.map((v) => formatEntry(v)))} columnColours={BASIS} size="sm" />
          <MatrixView
            label="P⁻¹AP ="
            entries={M ? M.map((r) => r.map((v) => formatEntry(v))) : [['—', '—'], ['—', '—']]}
            size="lg"
            ariaLabel={M ? `The matrix of A in the basis b one, b two: ${M.map((r) => r.map((v) => formatEntry(v)).join(', ')).join('; ')}` : 'No matrix: b one and b two are not a basis'}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="trace A → trace P⁻¹AP" value={`${formatEntry(invA.trace)} → ${invM ? formatEntry(invM.trace) : '—'}`} />
          <DemoStat label="det A → det P⁻¹AP" value={`${formatEntry(invA.det)} → ${invM ? formatEntry(invM.det) : '—'}`} />
          <DemoStat label="eigenvalues (the same in every basis)" value={formatEigenvalues(invA.eigenvalues)} />
          <DemoStat label="largest off-diagonal entry" value={M ? formatEntry(offDiagonal) : '—'} tone={diagonalNow ? 'emerald' : undefined} />
        </div>
        {explanation}
        <Legend>
          <Key colour={INK.e1}>
            b<sub>1</sub>
          </Key>
          <Key colour={INK.e2}>
            b<sub>2</sub>
          </Key>
          <Key colour={INK.image}>
            Ab<sub>1</sub>, Ab<sub>2</sub> and the image of the cell
          </Key>
          <Key colour={INK.eigen}>eigen-directions</Key>
          <Key colour={INK.gridAfter}>the b-grid after A</Key>
        </Legend>
        <DemoNote>
          Drag the sky and amber handles in the first picture; near a yellow eigen-direction they snap onto it and get a yellow ring. The second picture is the same
          map drawn in b-coordinates, where b₁ and b₂ are the unit arrows and the green arrows are the columns of P⁻¹AP. Entries are rounded to two decimals.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** The same map in b-coordinates: the b-grid becomes the square grid and A becomes M = P⁻¹AP. */
function CoordinatePicture({ M, P, directions, showImage }: { M: Matrix | null; P: Matrix; directions: readonly Pt[]; showImage: boolean }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      if (!M) {
        label(ctx, 'in b-coordinates', 10, 18, INK.muted);
        label(ctx, 'no b-coordinates: b_1 and b_2 are parallel', width / 2, height / 2, INK.error, 'center');
        return;
      }
      const e1 = { x: 1, y: 0 };
      const e2 = { x: 0, y: 1 };
      const m1 = apply(M, e1);
      const m2 = apply(M, e2);
      const view = fitPoints([m1, m2, combo(1, m1, 1, m2), { x: 1.4, y: 1.4 }], 2.4, 8);
      const b = makeBoard(ctx, width, height, view);
      drawBasisGrid(b, e1, e2, { c1: TINT.e1Soft, c2: TINT.e2Soft });
      b.axes(undefined, INK.axis);
      // eigen-directions in b-coordinates: P⁻¹u
      const det = P[0][0] * P[1][1] - P[0][1] * P[1][0];
      for (const u of directions) {
        const w = { x: (P[1][1] * u.x - P[0][1] * u.y) / det, y: (-P[1][0] * u.x + P[0][0] * u.y) / det };
        b.line(ORIGIN, w, { colour: INK.eigenSoft, width: 5 });
        b.line(ORIGIN, w, { colour: INK.eigen, width: 1.25, dash: [6, 5] });
      }
      if (showImage) drawBasisGrid(b, e1, e2, { m: M, c1: INK.gridAfter, c2: INK.gridAfter });
      drawCells(b, e1, e2, m1, m2);
      b.arrow(ORIGIN, e1, INK.e1, 3.5);
      b.arrow(ORIGIN, e2, INK.e2, 3.5);
      b.arrow(ORIGIN, m1, INK.image, 2.5);
      b.arrow(ORIGIN, m2, INK.image, 2.5);
      b.text(e1, 'b_1', { colour: INK.e1, dx: 6, dy: 16 });
      b.text(e2, 'b_2', { colour: INK.e2, dx: -26, dy: -6 });
      b.text(m1, 'Ab_1', { colour: INK.image, dx: 8, dy: 14 });
      b.text(m2, 'Ab_2', { colour: INK.image, dx: 8, dy: -10 });
      b.point(ORIGIN, INK.text, 3);
      label(ctx, 'in b-coordinates', 10, 18, INK.muted);
    },
    [M, P, directions, showImage],
  );
  return (
    <canvas
      ref={ref}
      className="h-[320px] w-full bg-[#0a0a1a]"
      aria-label="The same map in b-coordinates: b one and b two are the unit arrows and the green arrows are the columns of P inverse A P"
    />
  );
}
