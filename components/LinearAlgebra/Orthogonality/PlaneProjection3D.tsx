'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { column, dot, norm, normalize, vSub, type Matrix } from '@/lib/linear-algebra/dense';
import { formatSci, projectOntoSpan, projectWithMatrix } from '@/lib/linear-algebra/orthogonality';
import { addArrow, addLabel, addRightAngle, addSubspace, show, showVec, useSubspaceScene } from '../Rank/space3d';
import { BASIS, INK } from '../shared/canvas';
import { MatrixInput, MatrixView } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';

/**
 * Projection onto a plane in 3D. The columns a₁, a₂ of A span a plane (teal: it is the column space of
 * A); v (white) drops to its closest point p in the plane (emerald), and the error e = v − p (red)
 * meets the plane at a right angle. The projection is computed two ways, with P = A(AᵀA)⁻¹Aᵀ and with
 * an orthonormal basis of the plane, and the readouts show they agree; when a₁ and a₂ are parallel the
 * first way breaks down and the second still works, onto a line.
 */

const HEIGHT = 400;

const PRESETS: { id: string; label: string; a: Matrix; v: [number, number, number] }[] = [
  { id: 'tilted', label: 'A tilted plane', a: [[2, 0], [0.5, 1.5], [0.5, 1]], v: [0.5, 1, 2.5] },
  { id: 'floor', label: 'The floor', a: [[1, 0], [0, 1], [0, 0]], v: [1.5, 1, 2] },
  { id: 'inside', label: 'v already in the plane', a: [[2, 0], [0.5, 1.5], [0.5, 1]], v: [2, 2, 1.5] },
  { id: 'normal', label: 'v perpendicular to it', a: [[1, 0], [0, 1], [0, 0]], v: [0, 0, 2] },
  { id: 'parallel', label: 'Parallel a₁, a₂', a: [[1, 2], [1, 2], [0, 0]], v: [0.5, 2, 1.5] },
];

export function PlaneProjection3D() {
  const [a, setA] = useState<Matrix>(PRESETS[0].a);
  const [v, setV] = useState<[number, number, number]>(PRESETS[0].v);
  const [preset, setPreset] = useState('tilted');

  const cols = useMemo(() => [column(a, 0), column(a, 1)], [a]);
  const viaBasis = useMemo(() => projectOntoSpan(v, cols), [v, cols]);
  const viaMatrix = useMemo(() => projectWithMatrix(v, cols), [v, cols]);
  const dim = viaBasis.basis.length;
  const p = viaBasis.projection;
  const e = viaBasis.error;
  const eLen = norm(e);

  const containerRef = useSubspaceScene(
    { height: HEIGHT, axes: 3.5, cameraPosition: [6, -7, 4.5] },
    (group) => {
      addSubspace(group, viaBasis.basis, INK.column, { half: 3.2, opacity: 0.18 });
      cols.forEach((c, j) => {
        if (norm(c) < 1e-9) return;
        addArrow(group, [0, 0, 0], c, BASIS[j], 0.04);
        addLabel(group, `a${'₁₂'[j]}`, c.map((x) => x * 1.12), BASIS[j], 0.3);
      });
      addArrow(group, [0, 0, 0], v, INK.vector, 0.045);
      addLabel(group, 'v', v.map((x) => x * 1.1 + 0.1), INK.vector, 0.32);
      if (norm(p) > 1e-9) {
        addArrow(group, [0, 0, 0], p, INK.projection, 0.045);
        addLabel(group, 'p', [p[0] * 1.1, p[1] * 1.1, p[2] * 1.1 - 0.25], INK.projection, 0.32);
      }
      if (eLen > 1e-9) {
        addArrow(group, p, v, INK.error, 0.03);
        // A right-angle mark at p, between the error and a direction in the plane.
        const up = normalize(e);
        const inPlane = norm(p) > 1e-6 ? normalize(vSub([0, 0, 0], p)) : viaBasis.basis[0] ?? null;
        if (up && inPlane) addRightAngle(group, up, inPlane, INK.error, 0.3, p);
      }
    },
    [viaBasis, cols, v],
  );

  const choose = (id: string) => {
    const q = PRESETS.find((x) => x.id === id);
    if (!q) return;
    setPreset(id);
    setA(q.a.map((r) => r.slice()));
    setV([...q.v]);
  };
  const setVi = (i: number, x: number) => {
    setPreset('');
    setV((old) => old.map((t, k) => (k === i ? x : t)) as [number, number, number]);
  };

  const agree = viaMatrix ? norm(vSub(viaMatrix.projection, p)) : null;

  let story: string;
  if (dim === 0) story = 'Both columns are zero, so they span only the origin: the closest point to v is the origin itself.';
  else if (dim === 1)
    story =
      'a₁ and a₂ are parallel, so they span only a line, not a plane. AᵀA has no inverse, so the formula P = A(AᵀA)⁻¹Aᵀ fails; an orthonormal basis of the line (one unit vector q₁) still gives the projection (q₁·v)q₁.';
  else if (eLen < 1e-9) story = 'v already lies in the plane, so it is its own closest point: p = v and the error is zero.';
  else if (norm(p) < 1e-9) story = 'v is perpendicular to the whole plane: its shadow is the origin, and all of v is error.';
  else if (agree !== null && agree > 1e-9)
    story = `a₁ and a₂ are nearly parallel, and the two methods disagree by ${formatSci(agree)}. Forming AᵀA squares the condition number, so the formula P = A(AᵀA)⁻¹Aᵀ loses digits; the orthonormal basis does not.`;
  else story = 'The error e = v − p meets the plane at a right angle: e·a₁ = e·a₂ = 0. Any other point of the plane is further from v.';

  return (
    <>
      <div
        ref={containerRef}
        className="w-full"
        style={{ height: HEIGHT }}
        aria-label="A plane through the origin spanned by a one and a two, a vector v, its projection p onto the plane and the perpendicular error. Drag to turn the view."
      />
      <DemoControls>
        <OptionGroup aria-label="Start from a preset" options={PRESETS.map((q) => ({ value: q.id, label: q.label }))} value={preset} onValueChange={choose} />
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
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
            step={0.5}
            ariaLabel="The matrix A: its columns a one and a two span the plane"
          />
          <div className="min-w-[200px] flex-1 space-y-1">
            {(['v₁', 'v₂', 'v₃'] as const).map((name, i) => (
              <LabeledSlider key={name} label={name} value={v[i]} min={-3} max={3} step={0.1} onValueChange={(x) => setVi(i, x)} displayValue={show(v[i])} />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {viaMatrix ? (
            <MatrixView label={<span>P = A(AᵀA)⁻¹Aᵀ =</span>} entries={viaMatrix.P} digits={2} size="sm" />
          ) : (
            <span className="text-sm text-slate-400">P = A(AᵀA)⁻¹Aᵀ: — (AᵀA has no inverse, or is too close to having none: the columns are parallel or nearly so)</span>
          )}
          <div className="font-mono text-sm text-slate-300">
            <div>
              p = <span style={{ color: INK.projection }}>{showVec(p)}</span>
            </div>
            <div>
              e = v − p = <span style={{ color: INK.error }}>{showVec(e)}</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="|e|, distance from v to the plane" value={show(eLen)} />
          <DemoStat label="e·a₁" value={show(dot(e, cols[0]))} />
          <DemoStat label="e·a₂" value={show(dot(e, cols[1]))} />
          <DemoStat label="Pv vs orthonormal basis: gap" value={agree === null ? '—' : agree < 5e-13 ? '0' : formatSci(agree)} />
        </div>
        <DemoCallout tone={dim < 2 ? 'amber' : undefined}>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.e1}>a₁</Key>
          <Key colour={INK.e2}>a₂</Key>
          <Key colour={INK.column}>their span (the column space of A)</Key>
          <Key colour={INK.vector}>v</Key>
          <Key colour={INK.projection}>p, the closest point</Key>
          <Key colour={INK.error}>e = v − p</Key>
        </Legend>
        <DemoNote>
          Drag to turn the view; z points up. Type the columns of A, which span the teal plane, and slide v. The emerald arrow is the closest point p, and the red arrow is the error e = v − p, at a right angle to the plane.
        </DemoNote>
      </DemoControls>
    </>
  );
}
