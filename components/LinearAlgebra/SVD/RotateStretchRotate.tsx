'use client';

import React, { useMemo, useState } from 'react';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { BASIS, INK, useAnimationLoop } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, SimButtons, clamp } from '@/components/LinearAlgebra/shared/ui';
import { MatrixInput, MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { svd2, svd2Factors, svdStage, type Svd2 } from '@/lib/linear-algebra/svd-apps';
import { drawGridAfter, drawGridBefore } from '../Transformations/figure';

/**
 * Rotate, stretch, rotate: the reader's 2 × 2 matrix A is taken apart as U Σ Vᵀ and the three
 * pieces are played one after another on the unit circle. Vᵀ turns the circle so the right
 * singular vectors v₁, v₂ (sky, amber) lie along the axes; Σ stretches it into an axis-aligned
 * ellipse with semi-axes σ₁, σ₂; U turns (and if det A < 0, flips) the ellipse into place. The
 * dashed lime outline is A applied to the circle directly, so the end of the animation must land on it.
 */

type Id = 'a1' | 'a2';

const VIEW = { xMin: -4, xMax: 4, yMin: -3.2, yMax: 3.2 };
const LIMIT = 3;
const STAGE_SECONDS = 1.5;
const CIRCLE = Array.from({ length: 121 }, (_, i) => (2 * Math.PI * i) / 120);
const DEG = 180 / Math.PI;

const snap = (v: number) => Math.round(clamp(v, -LIMIT, LIMIT) * 10) / 10;
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** Ease inside each stage so every stage starts and stops gently. */
const eased = (t: number) => {
  const whole = Math.min(2, Math.floor(t));
  return whole + smooth(t - whole);
};
const applyM = (m: Matrix, p: P): P => ({ x: m[0][0] * p.x + m[0][1] * p.y, y: m[1][0] * p.x + m[1][1] * p.y });

interface Preset {
  id: string;
  label: string;
  a: Matrix;
}

const PRESETS: Preset[] = [
  {
    id: 'mix',
    label: 'A mix',
    a: [
      [1.8, -0.4],
      [1, 1.1],
    ],
  },
  {
    id: 'shear',
    label: 'Shear',
    a: [
      [1, 1],
      [0, 1],
    ],
  },
  {
    id: 'symmetric',
    label: 'Symmetric',
    a: [
      [2, 0.8],
      [0.8, 1],
    ],
  },
  {
    id: 'rotation',
    label: 'Rotation',
    a: [
      [0.8, -0.6],
      [0.6, 0.8],
    ],
  },
  {
    id: 'mirror',
    label: 'With a flip',
    a: [
      [1.4, 0.6],
      [0.8, -1],
    ],
  },
  {
    id: 'singular',
    label: 'Singular',
    a: [
      [1, 2],
      [0.5, 1],
    ],
  },
];

const toPoints = (a: Matrix): Record<Id, P> => ({ a1: { x: a[0][0], y: a[1][0] }, a2: { x: a[0][1], y: a[1][1] } });
const matrixOf = (pts: Record<Id, P>): Matrix => [
  [pts.a1.x, pts.a2.x],
  [pts.a1.y, pts.a2.y],
];

const STAGES = ['Start: the unit circle', 'After Vᵀ: v₁ and v₂ turned onto the axes', 'After ΣVᵀ: stretched by σ₁ and σ₂', 'After UΣVᵀ = A: turned into place'];

/** Degrees with one decimal, the house minus sign, and 0 for dust. */
const deg = (radians: number) => `${fmt(radians * DEG, 1)}°`;

function drawScene(b: Board, a: Matrix, s: Svd2, t: number, showGrid: boolean) {
  const m = svdStage(s, eased(t));
  drawGridBefore(b);
  if (showGrid) drawGridAfter(b, m);
  const o = { x: 0, y: 0 };
  // the unit circle where it started, faint
  b.circle(o, 1, { colour: 'rgba(148, 163, 184, 0.45)', width: 1, dash: [3, 4] });
  // A applied to the circle directly: where the animation must end
  const target = CIRCLE.map((th) => applyM(a, { x: Math.cos(th), y: Math.sin(th) }));
  b.polygon(target, { colour: INK.image, width: 1.5, dash: [6, 5] });
  // the circle carried along by the stages so far
  const shape = CIRCLE.map((th) => applyM(m, { x: Math.cos(th), y: Math.sin(th) }));
  const flipped = m[0][0] * m[1][1] - m[0][1] * m[1][0] < -1e-9;
  b.polygon(shape, { colour: flipped ? INK.flipped : INK.area, fill: flipped ? INK.flippedSoft : INK.areaSoft, width: 2 });
  // a marked point on the circle (where e₁ started) shows the turning
  const mark = applyM(m, { x: 1, y: 0 });
  b.point(mark, INK.text, 3);
  // the right singular vectors, carried along: v₁ → e₁ → σ₁e₁ → σ₁u₁
  const p1 = applyM(m, { x: s.v1[0], y: s.v1[1] });
  const p2 = applyM(m, { x: s.v2[0], y: s.v2[1] });
  const stage = Math.min(3, Math.floor(t + 1e-9));
  const names1 = ['v_1', 'e_1', 'σ_{1}e_{1}', 'σ_{1}u_{1}'];
  const names2 = ['v_2', 'e_2', 'σ_{2}e_{2}', 'σ_{2}u_{2}'];
  b.segment({ x: -p1.x, y: -p1.y }, p1, { colour: 'rgba(56, 189, 248, 0.35)', width: 1 });
  b.segment({ x: -p2.x, y: -p2.y }, p2, { colour: 'rgba(251, 191, 36, 0.35)', width: 1 });
  b.arrow(o, p1, INK.e1, 3);
  b.arrow(o, p2, INK.e2, 3);
  const settled = Math.abs(t - Math.round(t)) < 1e-6;
  if (settled) {
    b.text(p1, names1[stage], { colour: INK.e1, dx: 10, dy: -10 });
    if (Math.hypot(p2.x, p2.y) > 0.05) b.text(p2, names2[stage], { colour: INK.e2, dx: 10, dy: -10 });
  }
  // the columns of A, which the reader drags
  b.handle({ x: a[0][0], y: a[1][0] }, undefined, INK.handle);
  b.handle({ x: a[0][1], y: a[1][1] }, undefined, INK.handle);
  b.text({ x: a[0][0], y: a[1][0] }, 'Ae_1', { colour: INK.accent, dx: 10, dy: 14 });
  b.text({ x: a[0][1], y: a[1][1] }, 'Ae_2', { colour: INK.accent, dx: 10, dy: 14 });
  b.point(o, INK.text, 3);
}

export function RotateStretchRotate() {
  const [t, setT] = useState(3);
  const [target, setTarget] = useState<number | null>(null);
  const [preset, setPreset] = useState('mix');
  const [showGrid, setShowGrid] = useState(true);
  const [a, setA] = useState<Matrix>(PRESETS[0].a);
  const s = useMemo(() => svd2(a), [a]);

  useAnimationLoop(
    (dt) => {
      if (target === null) return;
      const next = t + dt / STAGE_SECONDS;
      if (next >= target) {
        setT(target);
        setTarget(null);
      } else setT(next);
    },
    target !== null,
  );

  const { ref, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: toPoints(PRESETS[0].a),
    constrain: (id, p, all) => {
      const q = { x: snap(p.x), y: snap(p.y) };
      setA(matrixOf({ ...all, [id]: q }));
      setPreset('');
      setTarget(null);
      setT(3);
      return q;
    },
    deps: [s, t, showGrid],
    draw: (b, pts) => {
      const live = matrixOf(pts);
      drawScene(b, live, svd2(live), t, showGrid);
    },
  });

  const load = (next: Matrix, id = '') => {
    setA(next);
    setPreset(id);
    setPoints(toPoints(next));
    setTarget(null);
    setT(3);
  };

  const running = target !== null;
  const stage = Math.min(3, Math.floor(t + 1e-9));
  const { U, Sigma, Vt } = svd2Factors(s);
  const zero = s.sigma1 === 0;
  const singular = !zero && s.sigma2 === 0;
  const symmetric = Math.abs(a[0][1] - a[1][0]) < 1e-9;
  const posDef = symmetric && a[0][0] > 0 && a[0][0] * a[1][1] - a[0][1] * a[1][0] > 1e-9;

  const note = zero
    ? 'The zero matrix sends the whole circle to the origin: both singular values are 0, and any perpendicular pair could serve as v₁ and v₂.'
    : singular
      ? `σ₂ = 0: the second stretch squashes the circle flat, so the ellipse is a segment of half-length σ₁ = ${fmt(s.sigma1, 3)}. The direction v₂ is crushed to the origin (it spans the null space), A has no inverse and the condition number is unbounded.`
      : posDef
        ? 'A is symmetric with positive eigenvalues, and U = V: the second turn exactly undoes the first. The SVD is then the eigendecomposition of the Symmetric Matrices lesson, with σ₁, σ₂ the eigenvalues.'
        : s.reflect
          ? 'det A < 0, so no pair of rotations can do it: U is a rotation combined with a flip, which you see as the ellipse turning over (shaded rose) in the last stage.'
          : Math.abs(s.sigma1 - s.sigma2) < 1e-9
            ? 'σ₁ = σ₂: A stretches every direction equally, so the circle stays a circle and any perpendicular pair could be v₁, v₂. A is a rotation (or reflection) times a number.'
            : null;

  const stageCell = (k: number) => (stage === k ? 'rounded-md bg-indigo-500/20 ring-1 ring-indigo-400/60' : '');

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="The unit circle being turned, stretched and turned into the ellipse A maps it to; drag the indigo handles, the columns of A"
      />
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (running) setTarget(null);
            else {
              if (t >= 3) setT(0);
              setTarget(3);
            }
          }}
          onStep={() => {
            const from = t >= 3 ? 0 : t;
            setT(from);
            setTarget(Math.min(3, Math.floor(from + 1e-9) + 1));
          }}
          onReset={() => {
            setTarget(null);
            setT(0);
          }}
        >
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {STAGES[stage]}
          </span>
        </SimButtons>
        <OptionGroup aria-label="Start from a preset matrix" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={(id) => {
          const p = PRESETS.find((q) => q.id === id);
          if (p) load(p.a, id);
        }} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixInput label="A =" value={a} onChange={(next) => load(next.map((r) => r.map(snap)))} min={-LIMIT} max={LIMIT} step={0.1} columnColours={[INK.accent, INK.accent]} ariaLabel="The matrix A" />
          <ToggleButton pressed={showGrid} onPressedChange={setShowGrid}>
            Show the moving grid
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300" aria-label="A as U times Sigma times V transpose">
          <span className="font-mono">A =</span>
          <div className={`p-1 ${stageCell(3)}`}>
            <MatrixView entries={U} columnColours={BASIS} size="sm" label="U" />
          </div>
          <div className={`p-1 ${stageCell(2)}`}>
            <MatrixView entries={Sigma} size="sm" label="Σ" />
          </div>
          <div className={`p-1 ${stageCell(1)}`}>
            <MatrixView entries={Vt} rowColours={BASIS} size="sm" label="Vᵀ" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat label="σ₁, the longest stretch" value={fmt(s.sigma1, 3)} />
          <DemoStat label="σ₂, the shortest stretch" value={fmt(s.sigma2, 3)} />
          <DemoStat label="angle of v₁ (Vᵀ turns by minus this)" value={deg(s.thetaV)} />
          <DemoStat label={s.reflect ? 'angle of u₁ (U turns by this, after a flip)' : 'angle of u₁ (U turns by this)'} value={deg(s.thetaU)} />
          <DemoStat label={s.reflect ? 'det A = −σ₁σ₂' : 'det A = σ₁σ₂'} value={fmt(s.det, 3)} />
          <DemoStat label="condition number σ₁/σ₂" value={s.condition === null ? '—' : fmt(s.condition, 3)} alarming={s.condition === null || s.condition > 50} />
        </div>
        {note && <DemoCallout tone={s.reflect && !singular && !zero ? 'rose' : undefined}>{note}</DemoCallout>}
        <Legend>
          <Key colour={INK.e1}>v₁, carried along</Key>
          <Key colour={INK.e2}>v₂, carried along</Key>
          <Key colour={INK.area}>the circle so far</Key>
          <Key colour={INK.image} dashed>
            A applied to the circle directly
          </Key>
          <Key colour={INK.handle}>the columns of A (drag)</Key>
        </Legend>
        <DemoNote>
          Drag the indigo handles (the columns Ae₁ and Ae₂) or type A, then press Play or Step. Sky and amber follow v₁ and v₂ through the three stages, and the white dot
          is the point that started at (1, 0). The highlighted factor is the last one applied. Signs are chosen so that V is a rotation with v₁ pointing rightwards.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
