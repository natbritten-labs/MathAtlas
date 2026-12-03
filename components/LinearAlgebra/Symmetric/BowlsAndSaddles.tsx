'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fmt } from '@/lib/linear-algebra/dense';
import { cholesky, classify, leadingMinors, spectral2, surfaceShape, sylvester, sym2 } from '@/lib/linear-algebra/quadratic-forms';
import { INK } from '../shared/canvas';
import { MatrixView } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';
import { ContourBoard } from './ContourBoard';
import { FormSurface3D, type BallSpot } from './FormSurface3D';

/**
 * Demo 2, "Bowls and saddles". The same symmetric [[a, b], [b, c]] defines the quadratic form
 * xᵀAx = ax² + 2bxy + cy². Its graph (3D) and contour map (board) show a bowl, a saddle or a trough,
 * decided by the signs of the eigenvalues; Sylvester's leading minors and the Cholesky factorisation
 * give the same verdict on "positive definite" without computing any eigenvalue. A ball rolls on it.
 */

type Entries = { a: number; b: number; c: number };

const PRESETS: { id: string; label: string; e: Entries }[] = [
  { id: 'bowl', label: 'Bowl', e: { a: 2, b: 0.6, c: 1 } },
  { id: 'saddle', label: 'Saddle', e: { a: 1, b: 1.2, c: -0.5 } },
  { id: 'trough', label: 'Trough', e: { a: 1, b: 1, c: 1 } },
  { id: 'dome', label: 'Dome', e: { a: -1.5, b: 0.5, c: -1 } },
  { id: 'ridge', label: 'Ridge', e: { a: -1, b: -1, c: -1 } },
  { id: 'zero', label: 'Flat (zero)', e: { a: 0, b: 0, c: 0 } },
];

const snap = (x: number) => Math.round(x * 10) / 10;
const signed = (x: number) => (x > 0 ? 'positive' : x < 0 ? 'negative' : 'zero');

export function BowlsAndSaddles() {
  const [e, setE] = useState<Entries>(PRESETS[0].e);
  const [preset, setPreset] = useState('bowl');
  const ball = useRef<BallSpot>({ x: 1.1, y: 0.7 });

  const A = sym2(e.a, e.b, e.c);
  const sp = spectral2(e.a, e.b, e.c);
  const [l1, l2] = sp.values;
  const kind = classify(sp.values);
  const [m1, m2] = leadingMinors(A);
  const syl = sylvester(A);
  const L = cholesky(A);

  const set = (key: keyof Entries, value: number) => {
    setPreset('');
    setE((old) => ({ ...old, [key]: snap(value) }));
  };
  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setE(p.e);
  };

  const sylText =
    syl === 'positive definite'
      ? 'a > 0 and ac − b² > 0: positive definite'
      : syl === 'negative definite'
        ? 'a < 0 and ac − b² > 0: negative definite'
        : m2 < 0
          ? 'ac − b² < 0: indefinite (a saddle)'
          : 'not definite (a minor is 0 or the signs do not fit)';

  // Why Cholesky stops, read off the pivots a and (ac − b²)/a it would need square roots of.
  const choleskyFail = m1 <= 0 ? `stops at step 1: it needs √a, and a = ${fmt(m1, 2)} is not positive` : `stops at step 2: it needs √(c − b²/a), and c − b²/a = ${fmt(m2 / m1, 2)} is not positive`;

  let story: string;
  switch (kind) {
    case 'positive definite':
      story = `Both eigenvalues are positive, so xᵀAx > 0 for every x ≠ 0: a bowl, with contour ellipses whose axes are the eigenvectors. The bowl is steepest along q₁ (λ₁ = ${fmt(l1, 2)}) and shallowest along q₂ (λ₂ = ${fmt(l2, 2)}).`;
      break;
    case 'negative definite':
      story = 'Both eigenvalues are negative: an upside-down bowl. The origin is the highest point, and the ball rolls away from it.';
      break;
    case 'indefinite':
      story = `λ₁ = ${fmt(l1, 2)} > 0 and λ₂ = ${fmt(l2, 2)} < 0: the surface rises along q₁ and falls along q₂, a saddle. The contours are hyperbolas, and the dashed lines where the form is 0 separate the hills from the valleys.`;
      break;
    case 'positive semi-definite':
      story = 'One eigenvalue is 0: along that eigenvector the surface is perfectly flat, a trough. xᵀAx is never negative but is 0 on a whole line, so the matrix is positive semi-definite, not definite.';
      break;
    case 'negative semi-definite':
      story = 'One eigenvalue is 0 and the other negative: a ridge, flat along one eigenvector and falling away on both sides.';
      break;
    default:
      story = 'The zero matrix: xᵀAx = 0 everywhere, a flat floor.';
  }

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2">
        <FormSurface3D a={e.a} b={e.b} c={e.c} ball={ball} />
        <div className="border-t lg:border-l lg:border-t-0">
          <ContourBoard a={e.a} b={e.b} c={e.c} kind={kind} ball={ball} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Start from a preset" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixView label="A =" entries={A} digits={1} />
          <div className="font-mono text-sm text-slate-300">
            xᵀAx = {fmt(e.a, 1)}x² {e.b < 0 ? '−' : '+'} {fmt(Math.abs(2 * e.b), 1)}xy {e.c < 0 ? '−' : '+'} {fmt(Math.abs(e.c), 1)}y²
          </div>
        </div>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-3">
          <LabeledSlider label="a (top left)" value={e.a} min={-3} max={3} step={0.1} onValueChange={(v) => set('a', v)} displayValue={fmt(e.a, 1)} />
          <LabeledSlider label="b (off the diagonal)" value={e.b} min={-3} max={3} step={0.1} onValueChange={(v) => set('b', v)} displayValue={fmt(e.b, 1)} />
          <LabeledSlider label="c (bottom right)" value={e.c} min={-3} max={3} step={0.1} onValueChange={(v) => set('c', v)} displayValue={fmt(e.c, 1)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="λ₁" value={fmt(l1, 2)} />
          <DemoStat label="λ₂" value={fmt(l2, 2)} />
          <div className="col-span-2 text-sm text-slate-300">
            <div className="text-[10px] leading-tight text-muted-foreground">classification</div>
            <div className="font-semibold text-indigo-200">
              {kind[0].toUpperCase() + kind.slice(1)}: {surfaceShape(kind)}
            </div>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1 rounded-lg border border-slate-700/60 bg-slate-900/50 p-3 text-sm">
            <div className="font-semibold text-slate-200">Sylvester’s test: the leading minors</div>
            <div className="font-mono text-slate-300">
              a = {fmt(m1, 2)} <span className="text-slate-500">({signed(m1)})</span>
            </div>
            <div className="font-mono text-slate-300">
              ac − b² = {fmt(m2, 2)} <span className="text-slate-500">({signed(m2)})</span>
            </div>
            <div className="text-slate-400">{sylText}</div>
          </div>
          <div className="space-y-1 rounded-lg border border-slate-700/60 bg-slate-900/50 p-3 text-sm">
            <div className="font-semibold text-slate-200">Cholesky: A = LLᵀ</div>
            {L ? (
              <div className="flex flex-wrap items-center gap-2">
                <MatrixView label="L =" entries={L} digits={3} size="sm" />
                <span className="text-slate-400">succeeds, so A is positive definite</span>
              </div>
            ) : (
              <div className="text-slate-400">— Cholesky {choleskyFail}, so A is not positive definite.</div>
            )}
          </div>
        </div>
        <DemoCallout tone={kind === 'indefinite' ? 'amber' : kind === 'positive definite' ? undefined : 'rose'}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.positive}>contours above 0</Key>
          <Key colour={INK.negative}>contours below 0</Key>
          <Key colour="rgba(255, 255, 255, 0.8)" dashed>
            where xᵀAx = 0
          </Key>
          <Key colour={INK.eigen}>eigenvector axes q₁, q₂ and the parabolas z = λt² above them</Key>
        </Legend>
        <DemoNote>
          Drag the 3D view to turn it; z points up and heights are drawn at 0.3 times their size. The three tests (signs of λ, Sylvester’s minors, Cholesky) always agree
          on whether A is positive definite. Eigenvalues are ordered λ₁ ≥ λ₂.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
