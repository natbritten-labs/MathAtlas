'use client';

import React, { useMemo, useState } from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt, matVec, transpose, type Matrix } from '@/lib/linear-algebra/dense';
import { eigen2 } from '@/lib/linear-algebra/eigen-explore';
import { ease } from '@/lib/linear-algebra/maps';
import { imageEllipse, spectral2, spectralStage, sym2 } from '@/lib/linear-algebra/quadratic-forms';
import { drawGridAfter, drawGridBefore } from '../Transformations/figure';
import { INK } from '../shared/canvas';
import { MatrixView } from '../shared/MatrixView';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useSpectralPlayer } from './player';

/**
 * Demo 1, "Circles to ellipses". A symmetric 2×2 matrix [[a, b], [b, c]] (three sliders, so it cannot
 * stop being symmetric) acts on the unit circle and the grid. The image is an ellipse (lime) whose axes
 * are the eigenvectors (yellow), perpendicular, with semi-axes |λ₁| and |λ₂|. Play runs A = QΛQᵀ as
 * three moves: turn by Qᵀ, stretch by Λ, turn back by Q. The contrast mode frees the lower-left entry:
 * the image is still an ellipse, but its axes (dashed) are no longer the eigenvectors.
 */

type Mode = 'sym' | 'free';
type Entries = { a: number; b: number; c: number; d: number };

const SYM_PRESETS: { id: string; label: string; e: Entries }[] = [
  { id: 'tilt', label: 'Tilted stretch', e: { a: 2, b: 0.8, c: 1, d: 0.8 } },
  { id: 'neg', label: 'One negative λ', e: { a: 0.5, b: 1.5, c: 0.5, d: 1.5 } },
  { id: 'flat', label: 'Singular (λ₂ = 0)', e: { a: 1, b: 1.5, c: 2.25, d: 1.5 } },
  { id: 'equal', label: 'Equal eigenvalues', e: { a: 1.5, b: 0, c: 1.5, d: 0 } },
  { id: 'zero', label: 'Zero matrix', e: { a: 0, b: 0, c: 0, d: 0 } },
];

const FREE_PRESETS: { id: string; label: string; e: Entries }[] = [
  { id: 'lean', label: 'Leaning eigenvectors', e: { a: 2, b: 1, c: 1, d: 0 } },
  { id: 'shear', label: 'Shear (one eigen-line)', e: { a: 1, b: 1, c: 1, d: 0 } },
  { id: 'turn', label: 'Turn and stretch (complex λ)', e: { a: 1, b: -1.2, c: 1, d: 1 } },
  { id: 'near', label: 'Almost symmetric', e: { a: 2, b: 0.8, c: 1, d: 0.6 } },
];

const snap = (x: number) => Math.round(x * 10) / 10;
const deg = (r: number) => (r * 180) / Math.PI;
const pt = (v: readonly number[]): P => ({ x: v[0], y: v[1] });

const STAGE_TEXT = [
  'Before anything happens: the unit circle, the grid, and the two eigenvectors q₁ and q₂ (yellow), at right angles.',
  'Stage 1 of 3, Qᵀ: the plane turns rigidly until q₁ lies along the x-axis and q₂ along the y-axis. The circle stays a circle.',
  'Stage 2 of 3, Λ: the plane is stretched along the axes, by λ₁ across and λ₂ up. A negative λ also flips that direction.',
  'Stage 3 of 3, Q: the plane turns back by the same angle. The stretched axes swing onto q₁ and q₂, and the result is A.',
];

export function CirclesToEllipses() {
  const [mode, setMode] = useState<Mode>('sym');
  const [e, setE] = useState<Entries>(SYM_PRESETS[0].e);
  const [preset, setPreset] = useState('tilt');
  const player = useSpectralPlayer();

  const A: Matrix = mode === 'sym' ? sym2(e.a, e.b, e.c) : [[e.a, e.b], [e.d, e.c]];
  const symmetric = mode === 'sym';
  const sp = useMemo(() => spectral2(e.a, e.b, e.c), [e.a, e.b, e.c]);
  const eig = eigen2(A);
  const ell = imageEllipse(A);

  const progress = symmetric ? player.progress : 3;
  const M: Matrix = symmetric ? spectralStage(sp, progress, ease) : A;
  const half = Math.max(2.3, 1.18 * Math.max(1, ell.axes[0].length));
  const view = { xMin: -half * 1.25, xMax: half * 1.25, yMin: -half, yMax: half };

  const { ref, points, bind } = useBoard<'x'>({
    view,
    initial: { x: { x: Math.cos(0.9), y: Math.sin(0.9) } },
    constrain: (_id, p) => {
      const r = Math.hypot(p.x, p.y);
      return r < 1e-9 ? { x: 1, y: 0 } : { x: p.x / r, y: p.y / r };
    },
    draw: (b, pts) => {
      const o = { x: 0, y: 0 };
      drawGridBefore(b);
      drawGridAfter(b, M);
      // The unit circle (faint) and its image (lime, filled).
      const circle: P[] = [];
      const image: P[] = [];
      for (let k = 0; k <= 160; k++) {
        const t = (2 * Math.PI * k) / 160;
        circle.push({ x: Math.cos(t), y: Math.sin(t) });
        image.push(pt(matVec(M, [Math.cos(t), Math.sin(t)])!));
      }
      b.path(circle, { colour: 'rgba(226, 232, 240, 0.35)', width: 1.2, dash: [4, 4] });
      b.polygon(image, { colour: INK.image, width: 2.2, fill: 'rgba(163, 230, 53, 0.12)' });

      // The axes of the current ellipse, dashed (they are the singular directions of M).
      const now = imageEllipse(M);
      now.axes.forEach((ax) => {
        if (ax.length < 1e-9) return;
        const tip = { x: ax.dir[0] * ax.length, y: ax.dir[1] * ax.length };
        b.segment({ x: -tip.x, y: -tip.y }, tip, { colour: 'rgba(226, 232, 240, 0.7)', width: 1.2, dash: [7, 5] });
      });

      if (symmetric) {
        // Where q₁ and q₂ are carried by the map so far: perpendicular at every stage.
        const m1 = matVec(M, sp.q1)!;
        const m2 = matVec(M, sp.q2)!;
        const u1 = axisDirection(sp, progress, 0);
        const u2 = axisDirection(sp, progress, 1);
        b.line(o, u1, { colour: 'rgba(250, 204, 21, 0.35)', width: 1, dash: [3, 5] });
        b.line(o, u2, { colour: 'rgba(250, 204, 21, 0.35)', width: 1, dash: [3, 5] });
        b.angle(o, u1, u2, { colour: INK.eigen, radiusPx: 14 });
        b.arrow(o, pt(m1), INK.eigen, 3.5);
        b.arrow(o, pt(m2), INK.eigen, 3.5);
        const done = progress >= 3 - 1e-9;
        const start = progress <= 1e-9;
        if (done || start) {
          const name = (k: 1 | 2) => (done ? `λ_${k}q_${k}` : `q_${k}`);
          b.text(pt(m1), name(1), { colour: INK.eigen, dx: 10, dy: -10 });
          b.text(pt(m2), name(2), { colour: INK.eigen, dx: 10, dy: -10 });
        }
      } else {
        // The real eigen-directions, if any, with the vectors λv; their angle is shown, rarely 90°.
        const lines = eig.kind === 'complex' ? [] : eig.vectors;
        lines.forEach((v, k) => {
          const u = { x: v[0], y: v[1] };
          b.line(o, u, { colour: 'rgba(250, 204, 21, 0.45)', width: 1.2, dash: [3, 5] });
          const lam = eig.kind === 'repeated-full' ? eig.values[0].re : eig.values[Math.min(k, 1)].re;
          b.arrow(o, { x: lam * u.x, y: lam * u.y }, INK.eigen, 3.5);
          b.text({ x: lam * u.x, y: lam * u.y }, lines.length === 1 ? 'λv' : `λ_${k + 1}v_${k + 1}`, { colour: INK.eigen, dx: 10, dy: -10 });
        });
        if (eig.kind === 'distinct') {
          const u1 = { x: eig.vectors[0][0], y: eig.vectors[0][1] };
          const u2 = { x: eig.vectors[1][0], y: eig.vectors[1][1] };
          b.angle(o, u1, u2, { colour: INK.eigen, radiusPx: 22, text: `${fmt(deg(eigenAngle(eig.vectors)), 0)}°` });
        }
      }

      // The reader’s unit vector x on the circle and where the map sends it.
      const x = pts.x;
      const mx = pt(matVec(M, [x.x, x.y])!);
      b.arrow(o, x, INK.vector, 2.2);
      b.arrow(o, mx, INK.image, 2.6);
      b.text(mx, progress >= 3 - 1e-9 ? 'Ax' : 'image of x', { colour: INK.image, dx: 10, dy: 14 });
      b.handle(x, 'x', INK.handle);
      b.point(o, INK.text, 3);
    },
    deps: [M, symmetric, sp, eig, progress],
  });

  const choose = (id: string) => {
    const list = mode === 'sym' ? SYM_PRESETS : FREE_PRESETS;
    const p = list.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setE(p.e);
  };
  const changeMode = (next: Mode) => {
    setMode(next);
    if (next === 'free') {
      player.finish();
      setPreset('lean');
      setE(FREE_PRESETS[0].e);
    } else {
      setPreset('tilt');
      setE(SYM_PRESETS[0].e);
    }
  };
  const setEntry = (key: keyof Entries, value: number) => {
    setPreset('');
    setE((old) => ({ ...old, [key]: snap(value), ...(mode === 'sym' && key === 'b' ? { d: snap(value) } : {}) }));
  };

  // Readouts.
  const x = [points.x.x, points.x.y];
  const ax = matVec(A, x)!;
  const axLen = Math.hypot(ax[0], ax[1]);
  const cross = x[0] * ax[1] - x[1] * ax[0];
  const xAngle = axLen < 1e-9 ? null : deg(Math.atan2(Math.abs(cross), x[0] * ax[0] + x[1] * ax[1]));
  const lined = xAngle !== null && (xAngle < 1.5 || xAngle > 178.5);

  const [l1, l2] = sp.values;
  const Lambda: Matrix = [
    [l1, 0],
    [0, l2],
  ];
  const stage = Math.min(3, Math.floor(progress + 1e-9));
  const active = symmetric ? (progress <= 1e-9 ? -1 : progress <= 1 ? 2 : progress <= 2 ? 1 : 0) : -1;
  const ring = (k: number) => `rounded-lg border p-1.5 ${active === k ? 'border-indigo-400 bg-indigo-500/15' : 'border-transparent'}`;

  let story: string;
  if (symmetric) {
    if (l1 === 0 && l2 === 0) story = 'The zero matrix sends the whole circle to the origin: both eigenvalues are 0, and every direction is an eigenvector.';
    else if (Math.abs(l1 - l2) < 1e-9)
      story = `Both eigenvalues are ${fmt(l1, 2)}: A is a multiple of the identity, every direction is an eigenvector, and the circle goes to a circle of radius ${fmt(Math.abs(l1), 2)}.`;
    else if (l1 === 0 || l2 === 0)
      story = 'One eigenvalue is 0, so the ellipse is flattened onto a segment: everything along that eigenvector is crushed to the origin. The other axis is still the other eigenvector.';
    else if (l1 * l2 < 0)
      story = `λ₂ = ${fmt(l2, 2)} is negative: along q₂ the plane is stretched by ${fmt(-l2, 2)} and flipped, so the ellipse’s axis there has length |λ₂|. The axes are still the two perpendicular eigenvectors.`;
    else {
      // Axis lengths are |λ|, so the long axis is the eigenvalue of larger size, whatever its sign.
      const [long, short] = Math.abs(l1) >= Math.abs(l2) ? ['q₁', 'q₂'] : ['q₂', 'q₁'];
      const big = Math.max(Math.abs(l1), Math.abs(l2));
      const small = Math.min(Math.abs(l1), Math.abs(l2));
      const flip = l1 < 0 ? ' Both eigenvalues are negative, so every direction is also flipped through the origin.' : '';
      story = `The ellipse’s long axis is ${long} with length ${fmt(big, 2)} and its short axis is ${short} with length ${fmt(small, 2)}.${flip} Drag x round the circle: Ax lines up with x exactly when x is on one of the yellow lines.`;
    }
  } else if (Math.abs(e.b - e.d) < 1e-9 && eig.kind !== 'repeated-full')
    story = 'With b = d this matrix is symmetric after all: its eigenvectors are perpendicular again and lie exactly along the ellipse’s dashed axes. Move d away from b to break that.';
  else if (eig.kind === 'complex')
    story = `This matrix turns every direction: its eigenvalues are complex, so there is no real eigenvector at all. The circle still goes to an ellipse, whose dashed axes have lengths σ₁ = ${fmt(ell.axes[0].length, 2)} and σ₂ = ${fmt(ell.axes[1].length, 2)}.`;
  else if (eig.kind === 'repeated-defective')
    story = 'Only one eigen-direction survives (a shear does this). The image is still an ellipse, but its dashed axes point elsewhere: they are not eigenvectors.';
  else if (eig.kind === 'repeated-full') story = 'This is a multiple of the identity, which is symmetric after all: every direction is an eigenvector and the circle stays a circle.';
  else
    story = `The eigenvectors meet at ${fmt(deg(eigenAngle(eig.vectors)), 1)}°, not 90°, and neither lies along the ellipse’s dashed axes. The axes of the image ellipse are always perpendicular: they are the singular vectors, the subject of the next lesson.`;

  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose the kind of matrix"
          options={[
            { value: 'sym', label: 'Symmetric' },
            { value: 'free', label: 'Not symmetric (contrast)' },
          ]}
          value={mode}
          onValueChange={changeMode}
        />
      </div>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="The unit circle and its image under the matrix, an ellipse, with the eigenvectors and the ellipse's axes. Drag the point x around the circle."
      />
      <DemoControls>
        <OptionGroup
          aria-label="Start from a preset matrix"
          options={(mode === 'sym' ? SYM_PRESETS : FREE_PRESETS).map((p) => ({ value: p.id, label: p.label }))}
          value={preset}
          onValueChange={choose}
        />
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          <LabeledSlider label="a (top left)" value={e.a} min={-3} max={3} step={0.1} onValueChange={(v) => setEntry('a', v)} displayValue={fmt(e.a, 1)} />
          <LabeledSlider label="c (bottom right)" value={e.c} min={-3} max={3} step={0.1} onValueChange={(v) => setEntry('c', v)} displayValue={fmt(e.c, 1)} />
          <LabeledSlider
            label={symmetric ? 'b (both off-diagonal entries)' : 'b (top right)'}
            value={e.b}
            min={-3}
            max={3}
            step={0.1}
            onValueChange={(v) => setEntry('b', v)}
            displayValue={fmt(e.b, 1)}
          />
          {!symmetric && (
            <LabeledSlider label="d (bottom left)" value={e.d} min={-3} max={3} step={0.1} onValueChange={(v) => setEntry('d', v)} displayValue={fmt(e.d, 1)} />
          )}
        </div>

        {symmetric ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
              <MatrixView label="A =" entries={A} digits={2} />
              <span className="text-slate-300">=</span>
              <div className={ring(0)}>
                <MatrixView label="Q" entries={sp.Q} digits={2} ariaLabel="Q, the rotation whose columns are the eigenvectors" />
              </div>
              <div className={ring(1)}>
                <MatrixView label="Λ" entries={Lambda} digits={2} ariaLabel="Lambda, the diagonal matrix of eigenvalues" />
              </div>
              <div className={ring(2)}>
                <MatrixView label="Qᵀ" entries={transpose(sp.Q)} digits={2} ariaLabel="Q transpose" />
              </div>
            </div>
            <SimButtons running={player.running} onToggle={player.toggle} onStep={player.step} onReset={player.reset} resetLabel="Back to the start" />
            <DemoCallout tone="indigo">{STAGE_TEXT[stage]}</DemoCallout>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <MatrixView label="A =" entries={A} digits={2} />
            <span className="text-sm text-slate-400">The step-through needs a symmetric matrix: without perpendicular eigenvectors there is no rotation that lines them up with the axes.</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {symmetric ? (
            <>
              <DemoStat label="λ₁ (long axis q₁)" value={fmt(l1, 2)} />
              <DemoStat label="λ₂ (axis q₂)" value={fmt(l2, 2)} />
              <DemoStat label="turn angle θ of Q" value={`${fmt(deg(sp.angle), 1)}°`} />
              <DemoStat label="angle between q₁ and q₂" value="90°" />
            </>
          ) : (
            <>
              <DemoStat label="eigenvalues" value={describeEigen(eig)} />
              <DemoStat label="angle between eigenvectors" value={eig.kind === 'distinct' ? `${fmt(deg(eigenAngle(eig.vectors)), 1)}°` : '—'} />
              <DemoStat label="ellipse semi-axes σ₁, σ₂" value={`${fmt(ell.axes[0].length, 2)}, ${fmt(ell.axes[1].length, 2)}`} />
              <DemoStat label="det A (area factor)" value={fmt(e.a * e.c - e.b * e.d, 2)} />
            </>
          )}
        </div>
        <DemoStat
          label={`angle between x and Ax (x at ${fmt(deg(Math.atan2(x[1], x[0])), 0)}°)`}
          value={xAngle === null ? '— (Ax = 0)' : lined ? `${fmt(xAngle, 1)}°: x is an eigenvector` : `${fmt(xAngle, 1)}°`}
        />
        <DemoCallout tone={symmetric ? undefined : 'amber'}>{story}</DemoCallout>
        <Legend>
          <Key colour="rgba(226, 232, 240, 0.5)" dashed>
            unit circle
          </Key>
          <Key colour={INK.image}>its image, an ellipse; Ax</Key>
          <Key colour={INK.eigen}>eigenvectors</Key>
          <Key colour="rgba(226, 232, 240, 0.8)" dashed>
            the ellipse’s axes
          </Key>
          <Key colour={INK.gridAfter}>transformed grid</Key>
          <Key colour={INK.vector}>x</Key>
        </Legend>
        <DemoNote>
          A symmetric matrix has b in both off-diagonal places, so the three sliders cannot break the symmetry. Eigenvalues are ordered λ₁ ≥ λ₂. Drag the point x
          round the unit circle (or focus the picture and use the arrow keys) to compare x with its image.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** The angle between two eigen-lines, in radians, between 0 and π/2. */
function eigenAngle(vectors: readonly number[][]): number {
  const [u, v] = vectors;
  const c = Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
  return Math.acos(Math.min(1, c));
}

function describeEigen(eig: ReturnType<typeof eigen2>): string {
  const [p, q] = eig.values;
  if (eig.kind === 'complex') return `${fmt(p.re, 2)} ± ${fmt(Math.abs(p.im), 2)}i`;
  if (eig.kind === 'distinct') return `${fmt(p.re, 2)}, ${fmt(q.re, 2)}`;
  return `${fmt(p.re, 2)} (twice)`;
}

/**
 * Where the eigen-direction q₍ₖ₊₁₎ points after `progress` of the animation (a unit vector; the stretch
 * may shrink or flip the vector itself, but not its line): turned by −θ in stage 1, along the axis in
 * stage 2, turned back with the plane in stage 3.
 */
function axisDirection(sp: ReturnType<typeof spectral2>, progress: number, k: 0 | 1): P {
  const q = k === 0 ? sp.q1 : sp.q2;
  const e = k === 0 ? [1, 0] : [0, 1];
  const turn = (v: number[], theta: number): P => ({ x: Math.cos(theta) * v[0] - Math.sin(theta) * v[1], y: Math.sin(theta) * v[0] + Math.cos(theta) * v[1] });
  if (progress <= 1) return turn(q, -sp.angle * ease(progress));
  if (progress <= 2) return turn(e, 0);
  return turn(e, sp.angle * ease(progress - 2));
}
