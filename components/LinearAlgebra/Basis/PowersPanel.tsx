'use client';

import React, { useMemo, useRef, useState } from 'react';
import { makeBoard } from '@/components/Geometry/shared/board';
import type { Vec as Pt } from '@/lib/geometry/core';
import { BASIS, INK, label, useAnimationLoop, useCanvas } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { MatrixInput, MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { matSub, maxAbs, type Matrix } from '@/lib/linear-algebra/dense';
import { svd } from '@/lib/linear-algebra/decompositions';
import {
  diagonalise,
  formatEigenvalues,
  formatEntry,
  formatScientific,
  powerByDiagonalisation,
  powerByRepeatedMultiplication,
} from '@/lib/linear-algebra/basis';
import { ORIGIN, apply } from './grid';

/**
 * Powers made easy, part A. The unit circle’s image under Aᵏ, scaled down by its longest radius
 * (the largest singular value σ₁ of Aᵏ) so it stays on screen: as k grows it thins towards the
 * dominant eigen-direction. Aᵏ is computed twice, by k − 1 matrix products and as PDᵏP⁻¹.
 */

const MAX_K = 30;
const BEAT = 0.45;
const VIEW = { xMin: -1.7, xMax: 1.7, yMin: -1.35, yMax: 1.35 };
const CIRCLE: Pt[] = Array.from({ length: 121 }, (_, i) => ({ x: Math.cos((i / 120) * 2 * Math.PI), y: Math.sin((i / 120) * 2 * Math.PI) }));

interface Preset {
  id: string;
  label: string;
  a: Matrix;
}

const PRESETS: Preset[] = [
  { id: 'symmetric', label: 'Symmetric', a: [[1.5, 0.5], [0.5, 1]] },
  { id: 'fibonacci', label: 'Fibonacci', a: [[1, 1], [1, 0]] },
  { id: 'shrinking', label: 'Shrinking', a: [[0.9, 0.3], [0.1, 0.6]] },
  { id: 'flipping', label: 'Flipping', a: [[-1.2, 0.2], [0.4, 0.6]] },
  { id: 'rotation', label: 'Rotation', a: [[0.8, -0.6], [0.6, 0.8]] },
];

/** The largest singular value of a matrix (its longest stretch), 0 for the zero matrix. */
const sigmaMax = (m: Matrix) => {
  const s = svd(m).S[0] ?? 0;
  return Number.isFinite(s) ? s : 0;
};

export function PowersPanel() {
  const [a, setA] = useState<Matrix>(PRESETS[0].a);
  const [preset, setPreset] = useState('symmetric');
  const [k, setK] = useState(6);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < BEAT) return;
    clock.current = 0;
    if (k + 1 >= MAX_K) setRunning(false);
    setK(Math.min(MAX_K, k + 1));
  }, running);

  const diag = useMemo(() => diagonalise(a), [a]);
  const slow = useMemo(() => powerByRepeatedMultiplication(a, k), [a, k]);
  const fast = useMemo(() => (diag.ok ? powerByDiagonalisation(diag, k) : null), [diag, k]);
  // The last few powers, each scaled by its own σ₁, for the trail of ellipses.
  const trail = useMemo(() => {
    const out: { m: Matrix; s: number }[] = [];
    for (let j = Math.max(0, k - 4); j <= k; j++) {
      const m = powerByRepeatedMultiplication(a, j).result;
      out.push({ m, s: sigmaMax(m) });
    }
    return out;
  }, [a, k]);

  const current = trail[trail.length - 1];
  const collapsed = !(current.s > 1e-300);
  const sv = useMemo(() => svd(slow.result).S, [slow]);
  const thinness = collapsed ? NaN : (sv[1] ?? 0) / sv[0];
  const difference = fast ? maxAbs(matSub(slow.result, fast.result)) : NaN;
  const size = Math.max(1, maxAbs(slow.result));
  const sizes = diag.ok ? diag.values.map(Math.abs) : [];
  const ratio = diag.ok && Math.max(...sizes) > 0 ? Math.min(...sizes) / Math.max(...sizes) : NaN;
  const dominant = diag.ok ? (Math.abs(diag.values[0]) >= Math.abs(diag.values[1]) ? 0 : 1) : -1;
  const tie = diag.ok && Math.abs(Math.abs(diag.values[0]) - Math.abs(diag.values[1])) <= 1e-9 * Math.max(1, Math.abs(diag.values[0]));

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      b.grid(0.5, INK.gridBefore);
      b.axes(undefined, INK.axis);
      if (diag.ok && !tie) {
        for (let j = 0; j < 2; j++) {
          const u = { x: diag.P[0][j], y: diag.P[1][j] };
          if (j === dominant) b.line(ORIGIN, u, { colour: INK.eigenSoft, width: 6 });
          b.line(ORIGIN, u, { colour: INK.eigen, width: j === dominant ? 1.5 : 1, dash: j === dominant ? [] : [5, 5] });
        }
      }
      b.path(CIRCLE, { colour: 'rgba(226, 232, 240, 0.5)', width: 1.25, dash: [4, 4] });
      trail.forEach(({ m, s }, i) => {
        if (!(s > 1e-300)) return;
        const pts = CIRCLE.map((p) => {
          const q = apply(m, p);
          return { x: q.x / s, y: q.y / s };
        });
        const last = i === trail.length - 1;
        if (last) b.polygon(pts, { colour: INK.image, width: 2.5, fill: 'rgba(163, 230, 53, 0.18)' });
        else b.path(pts, { colour: `rgba(163, 230, 53, ${0.15 + 0.12 * (i + 4 - trail.length + 1)})`, width: 1 });
        if (last) {
          const c1 = apply(m, { x: 1, y: 0 });
          const c2 = apply(m, { x: 0, y: 1 });
          b.arrow(ORIGIN, { x: c1.x / s, y: c1.y / s }, INK.e1, 2.5);
          b.arrow(ORIGIN, { x: c2.x / s, y: c2.y / s }, INK.e2, 2.5);
        }
      });
      if (collapsed) b.point(ORIGIN, INK.image, 6);
      label(ctx, `A^${k}, scaled by 1/σ_1`, 10, 18, INK.muted);
    },
    [trail, diag, dominant, tie, collapsed, k],
  );

  const matrixEntries = (m: Matrix) => m.map((r) => r.map((v) => formatEntry(v)));

  let note: React.ReactNode = null;
  if (!diag.ok && diag.reason === 'complex')
    note = (
      <DemoCallout tone="amber">
        This matrix turns the plane (eigenvalues {formatEigenvalues(diag.eigenvalues)}), so no direction is kept and there is no PDᵏP⁻¹ with real numbers: the circle just
        spins. Repeated multiplication still works.
      </DemoCallout>
    );
  else if (!diag.ok)
    note = (
      <DemoCallout tone="amber">
        This matrix has only one eigen-direction (it is defective), so it cannot be diagonalised and only repeated multiplication is shown.
      </DemoCallout>
    );
  else if (collapsed) note = <DemoCallout>Aᵏ is the zero matrix: every vector has been sent to the origin.</DemoCallout>;
  else if (tie)
    note = (
      <DemoCallout>
        Both eigenvalues have the same size, so neither direction wins: the shape does not thin out as k grows.
      </DemoCallout>
    );

  return (
    <>
      <canvas
        ref={ref}
        className="h-[340px] w-full bg-[#0a0a1a]"
        aria-label={`The image of the unit circle under A to the power ${k}, scaled to fit; the yellow line is the dominant eigen-direction`}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Choose the matrix A"
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={preset}
          onValueChange={(id) => {
            const p = PRESETS.find((q) => q.id === id);
            if (!p) return;
            setPreset(id);
            setA(p.a);
          }}
        />
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <MatrixInput
            label="A ="
            value={a}
            onChange={(next) => {
              setPreset('');
              setA(next);
            }}
            columnColours={BASIS}
            min={-3}
            max={3}
            step={0.1}
            ariaLabel="The matrix A"
          />
          <LabeledSlider className="min-w-[200px] flex-1" label="the power k" value={k} min={0} max={MAX_K} onValueChange={(v) => setK(Math.round(v))} />
          <div className="flex gap-2">
            <ActionButton
              primary={!running}
              onClick={() => {
                if (!running && k >= MAX_K) setK(0);
                clock.current = 0;
                setRunning(!running);
              }}
            >
              {running ? 'Pause' : 'Play'}
            </ActionButton>
            <ActionButton
              onClick={() => {
                setRunning(false);
                setK(0);
              }}
            >
              Reset
            </ActionButton>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-lg border border-border/60 p-3">
            <p className="text-xs text-muted-foreground">
              Repeated multiplication: A·A·…·A ({Math.max(0, k - 1)} {k - 1 === 1 ? 'product' : 'products'})
            </p>
            <MatrixView label={<span>A<sup>{k}</sup> =</span>} entries={matrixEntries(slow.result)} columnColours={BASIS} />
          </div>
          <div className="space-y-2 rounded-lg border border-border/60 p-3">
            <p className="text-xs text-muted-foreground">
              Through the eigenbasis: PD<sup>k</sup>P<sup>−1</sup>, where D<sup>k</sup> just raises each eigenvalue to the power k
            </p>
            {diag.ok && fast ? (
              <div className="flex flex-wrap items-center gap-2 font-mono text-sm text-slate-300">
                <MatrixView entries={matrixEntries(diag.P)} size="sm" />
                <MatrixView
                  entries={[
                    [formatEntry(diag.values[0] ** k), '0'],
                    ['0', formatEntry(diag.values[1] ** k)],
                  ]}
                  size="sm"
                  rowColours={[INK.eigen, INK.eigen]}
                />
                <MatrixView entries={matrixEntries(diag.Pinv)} size="sm" />
                <span>=</span>
                <MatrixView entries={matrixEntries(fast.result)} columnColours={BASIS} />
              </div>
            ) : (
              <p className="font-mono text-sm text-slate-400">— (not diagonalisable)</p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="multiplications, repeated" value={slow.multiplications.toLocaleString('en-GB')} />
          <DemoStat label="multiplications, PDᵏP⁻¹ (after finding P, D)" value={fast ? fast.multiplications.toLocaleString('en-GB') : '—'} />
          <DemoStat label="largest difference between the two" value={fast ? formatScientific(difference / size) + ' (relative)' : '—'} />
          <DemoStat label="thinness: shortest ÷ longest radius" value={collapsed ? '—' : formatEntry(thinness, 3)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="eigenvalues λ₁, λ₂" value={formatEigenvalues(diag.ok ? diag.values.map((re) => ({ re, im: 0 })) : diag.eigenvalues, 3)} />
          <DemoStat label="(weaker ÷ stronger |λ|)ᵏ: how far the weaker direction has faded" value={Number.isFinite(ratio) ? formatScientific(ratio ** k, 2) : '—'} />
        </div>
        {note}
        <Legend>
          <Key colour={INK.image}>
            image of the unit circle under A<sup>k</sup> (fainter: earlier powers)
          </Key>
          <Key colour={INK.e1}>
            A<sup>k</sup>e<sub>1</sub>
          </Key>
          <Key colour={INK.e2}>
            A<sup>k</sup>e<sub>2</sub>
          </Key>
          <Key colour={INK.eigen}>dominant eigen-direction (dashed: the other)</Key>
        </Legend>
        <DemoNote>
          Each picture is shrunk by the longest radius of the shape, so only its shape and direction show. Multiplications count scalar products: a 2 × 2 matrix
          product takes 8, so k − 1 products take 8(k − 1), while PDᵏP⁻¹ takes 2(k − 1) for the two powers plus 12. Finding P and D is a one-off cost not counted.
        </DemoNote>
      </DemoControls>
    </>
  );
}
