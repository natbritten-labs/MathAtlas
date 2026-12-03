'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { latticePoints } from '@/lib/bsd/lattice';
import { INK, MONO, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { MatrixTable, SelectedPoint, type LatticeData } from './LatticeParts';
import { fixed, pointText } from './shared';

/**
 * A lattice of rank 3 or 4 (5077a1, 234446a1) in ℝʳ, built from the Cholesky vectors of the
 * height matrix and shown through an orthogonal projection onto a plane that the reader turns.
 * The matrix and its determinant are the true data; the picture is a shadow of them.
 */

const TILT = 0.45;

/** An orthonormal pair of directions in ℝʳ (r = 3 or 4) turned by θ, and a third for depth. */
function frame(r: number, theta: number): [number[], number[], number[]] {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const ct = Math.cos(TILT);
  const st = Math.sin(TILT);
  if (r === 3) {
    return [
      [c, 0, s],
      [-s * st, ct, c * st],
      [-s * ct, -st, c * ct],
    ];
  }
  // For rank 4 the second direction also turns in the plane of the second and fourth axes.
  const alpha = 0.7 * theta + 0.4;
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  return [
    [c, 0, s, 0],
    [-s * st, ca * ct, c * st, sa * ct],
    [-s * ct, -ca * st, c * ct, -sa * st],
  ];
}

const dot = (u: readonly number[], v: readonly number[]) => u.reduce((acc, x, i) => acc + x * v[i], 0);

export function ProjectedLattice({ data }: { data: LatticeData }) {
  const r = data.M.length;
  const [degrees, setDegrees] = useState(30);
  const [spinning, setSpinning] = useState(false);
  const [selected, setSelected] = useState<number[] | null>(() => data.M.map((_, i) => (i === 0 ? 1 : 0)));
  const entry = getEntry(data.label);
  const ref = entry.ref?.regulator;
  const volume = data.V === null ? NaN : data.V.reduce((p, row, i) => p * row[i], 1);

  useAnimationLoop((dt) => setDegrees((d) => (d + dt * 24) % 360), spinning);

  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ProjectionCanvas data={data} theta={(degrees * Math.PI) / 180} selected={selected} onSelect={setSelected} />
        <div className="space-y-3 text-sm">
          <MatrixTable M={data.M} names={data.names} caption={`Height matrix ⟨Gᵢ, Gⱼ⟩ of the ${r} generators of ${data.label}`} />
          <div className="space-y-0.5 text-xs" style={{ color: INK.generator }}>
            {entry.generators.map((G, i) => (
              <div key={i} className="font-mono">
                G{['₁', '₂', '₃', '₄'][i]} = {pointText(G)}
              </div>
            ))}
          </div>
          <SelectedPoint data={data} n={selected} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider
            className="min-w-[200px] flex-1"
            label="Turn the plane of projection"
            value={Math.round(degrees)}
            displayValue={`${Math.round(degrees)}°`}
            min={0}
            max={359}
            onValueChange={(v) => {
              setSpinning(false);
              setDegrees(v);
            }}
          />
          <ToggleButton pressed={spinning} onPressedChange={setSpinning}>
            {spinning ? 'Turning' : 'Turn slowly'}
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={r} label="rank: the dimension of the lattice" tone="emerald" />
          <DemoStat value={fixed(data.R, 9)} label={`R = det of the ${r} × ${r} height matrix`} tone="amber" />
          <DemoStat value={fixed(volume, 6)} label={`volume of one cell in ℝ${r === 3 ? '³' : '⁴'}, √R`} tone="amber" />
          <DemoStat value={ref === undefined ? '—' : fixed(ref, 9)} label={ref === undefined ? 'no LMFDB value stored for this curve' : 'LMFDB regulator, for comparison'} />
        </div>
        <DemoCallout tone="amber">
          {`The regulator of ${data.label} is the determinant of the ${r} × ${r} table of height pairings, ${fixed(data.R, 9)}, the squared volume of one cell of a lattice in ${r}-dimensional space. A flat picture cannot show that lattice; turning the plane of projection shows different shadows of the same cell, whose true volume stays ${fixed(volume, 6)}.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.point}>rational points (nearer ones brighter)</Key>
          <Key colour={INK.generator}>generators</Key>
          <Key colour={INK.accent}>edges of one cell</Key>
        </Legend>
        <DemoNote>
          A projection: lengths and angles in this picture are shortened shadows, not true heights. The points shown are every combination with ĥ ≤ {r === 3 ? '5' : '6'}, from
          the quadratic form; the readout recomputes ĥ from the tapped point itself.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function ProjectionCanvas({
  data,
  theta,
  selected,
  onSelect,
}: {
  data: LatticeData;
  theta: number;
  selected: number[] | null;
  onSelect: (n: number[] | null) => void;
}) {
  const r = data.M.length;
  const V = data.V;
  const points = useMemo(() => latticePoints(data.M, Math.sqrt(r === 3 ? 5 : 6)), [data.M, r]);
  const reach = Math.sqrt(r === 3 ? 5 : 6) * 1.05;

  const project = (n: readonly number[], f: [number[], number[], number[]]) => {
    if (V === null) return [0, 0, 0];
    const v = new Array<number>(r).fill(0);
    n.forEach((k, i) => V[i].forEach((x, j) => (v[j] += k * x)));
    return [dot(v, f[0]), dot(v, f[1]), dot(v, f[2])];
  };
  const layout = (width: number, height: number) => ({ scale: Math.min(width, height) / (2 * reach), cx: width / 2, cy: height / 2 });

  const ref = useCanvas(
    (ctx, width, height) => {
      if (V === null) {
        label(ctx, 'The height matrix is not positive definite: no lattice to draw.', 12, 24, INK.sha);
        return;
      }
      const f = frame(r, theta);
      const { scale, cx, cy } = layout(width, height);
      const S = (p: number[]): [number, number] => [cx + p[0] * scale, cy - p[1] * scale];
      // Edges of the cell: corners are sums of subsets of the generators.
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.8;
      for (let mask = 0; mask < 1 << r; mask++) {
        for (let i = 0; i < r; i++) {
          if (mask & (1 << i)) continue;
          const a = S(project(bits(mask, r), f));
          const b = S(project(bits(mask | (1 << i), r), f));
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      // Points, far ones first.
      const projected = points.map((p) => ({ n: p.n, q: project(p.n, f) }));
      const zMax = Math.max(1e-9, ...projected.map((p) => Math.abs(p.q[2])));
      projected.sort((a, b) => a.q[2] - b.q[2]);
      for (const p of projected) {
        const [x, y] = S(p.q);
        const near = 0.5 + 0.5 * (p.q[2] / zMax);
        ctx.globalAlpha = 0.35 + 0.65 * near;
        disc(ctx, x, y, p.n.every((k) => k === 0) ? 5 : 2.2 + 2 * near, p.n.every((k) => k === 0) ? INK.measured : INK.point);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < r; i++) {
        const [x, y] = S(project(bits(1 << i, r), f));
        arrow(ctx, cx, cy, x - cx, y - cy, INK.generator, 2.2);
        label(ctx, `G_${i + 1}`, x + 5, y - 7, INK.generator);
      }
      if (selected !== null) {
        const [x, y] = S(project(selected, f));
        ctx.strokeStyle = INK.sum;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, 2 * Math.PI);
        ctx.stroke();
      }
      label(ctx, `${data.label}, rank ${r}: a projection onto a plane`, 8, 16, INK.dim);
      label(ctx, 'lengths and angles here are not true', 8, 32, INK.dim);
      label(ctx, `true cell volume √R = ${fixed(Math.sqrt(Math.max(0, data.R)), 5)}`, 8, height - 10, INK.accent, 'left', MONO);
    },
    [data, theta, selected, points],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (V === null) return;
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const { scale, cx, cy } = layout(rect.width, rect.height);
    const f = frame(r, theta);
    let best: number[] | null = null;
    let bestD = e.pointerType === 'touch' ? 24 : 12;
    for (const p of points) {
      const q = project(p.n, f);
      const d = Math.hypot(cx + q[0] * scale - px, cy - q[1] * scale - py);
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
      aria-label={`A projection onto a plane of the rank ${r} lattice of rational points of ${data.label}, with its generators and the edges of one cell.`}
    />
  );
}

/** The 0/1 vector of a bit mask. */
function bits(mask: number, r: number): number[] {
  return Array.from({ length: r }, (_, i) => ((mask >> i) & 1 ? 1 : 0));
}
