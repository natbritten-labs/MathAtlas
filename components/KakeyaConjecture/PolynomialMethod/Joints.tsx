'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type Line3, type V3, clipLine, countJoints, gridLines, latticeLines, reguliLines } from '@/lib/kakeya/polynomial';
import { INK, disc, pointerPos, useCanvas } from '../shared/canvas';
import { grouped, num } from '../shared/format';

/**
 * Families of lines in ℝ³ with their joints counted exactly: points where three lines with
 * non-coplanar directions meet. Drag to turn the picture.
 */

type Family = 'grid' | 'saddle' | 'lattice';

export function Joints() {
  const [family, setFamily] = useState<Family>('grid');
  const [k, setK] = useState(4);
  const [m, setM] = useState(2);
  const [verticals, setVerticals] = useState(false);
  const [count, setCount] = useState(40);
  const [seed, setSeed] = useState(1);
  const [angles, setAngles] = useState<[number, number]>([0.7, 0.45]);
  const drag = useRef<{ x: number; y: number; a: [number, number] } | null>(null);

  const lines: Line3[] = useMemo(() => {
    if (family === 'grid') return gridLines(k);
    if (family === 'saddle') return reguliLines(m, verticals);
    return latticeLines(count, 3, seed);
  }, [family, k, m, verticals, count, seed]);
  const result = useMemo(() => countJoints(lines), [lines]);
  const N = result.lines;
  const bound = N ** 1.5;

  // A box around the family for clipping and scaling.
  const box = useMemo((): [V3, V3] => {
    if (family === 'grid') return [[-0.5, -0.5, -0.5], [k - 0.5, k - 0.5, k - 0.5]];
    if (family === 'saddle') return [[-m - 0.5, -m - 0.5, -m * m - 0.5], [m + 0.5, m + 0.5, m * m + 0.5]];
    return [[-0.5, -0.5, -0.5], [2.5, 2.5, 2.5]];
  }, [family, k, m]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const [lo, hi] = box;
      const c = lo.map((v, i) => (v + hi[i]) / 2);
      const half = lo.map((v, i) => Math.max(1e-9, (hi[i] - v) / 2));
      const [yaw, pitch] = angles;
      const scale = Math.min(width, height) * 0.36;
      // Normalise each axis to [−1, 1], rotate, project orthographically.
      const project = (p: V3): [number, number, number] => {
        const x = (p[0] - c[0]) / half[0];
        const y = (p[1] - c[1]) / half[1];
        const z = (p[2] - c[2]) / half[2];
        const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
        const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
        const y2 = y1 * Math.cos(pitch) - z * Math.sin(pitch);
        const z2 = y1 * Math.sin(pitch) + z * Math.cos(pitch);
        return [width / 2 + scale * x1, height / 2 - scale * z2, y2];
      };
      // Box edges.
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      const corners: V3[] = [];
      for (const a of [lo[0], hi[0]]) for (const b of [lo[1], hi[1]]) for (const d of [lo[2], hi[2]]) corners.push([a, b, d]);
      for (let i = 0; i < 8; i++)
        for (let j = i + 1; j < 8; j++) {
          const diff = [0, 1, 2].filter((t) => corners[i][t] !== corners[j][t]).length;
          if (diff !== 1) continue;
          const [ax, ay] = project(corners[i]);
          const [bx, by] = project(corners[j]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      ctx.strokeStyle = INK.needle;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.2;
      for (const l of lines) {
        const seg = clipLine(l, lo, hi);
        if (!seg) continue;
        const [ax, ay] = project(seg[0]);
        const [bx, by] = project(seg[1]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const p of result.flatPoints) {
        const [x, y] = project(p);
        disc(ctx, x, y, 2.5, INK.gap);
      }
      const pts = result.jointPoints.map(project).sort((a, b) => a[2] - b[2]);
      for (const [x, y] of pts) disc(ctx, x, y, 3.5, INK.proved);
    },
    [lines, result, angles, box]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[340px] w-full cursor-grab touch-none rounded"
          role="img"
          aria-label={`${N} lines in space with ${result.joints} joints marked; drag to rotate`}
          onPointerDown={(e) => {
            const [x, y] = pointerPos(e);
            drag.current = { x, y, a: angles };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const [x, y] = pointerPos(e);
            const { a } = drag.current;
            setAngles([a[0] + (x - drag.current.x) * 0.01, Math.max(-1.5, Math.min(1.5, a[1] + (y - drag.current.y) * 0.01))]);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={N} label="lines N" />
          <DemoStat value={grouped(result.joints)} label="joints J" tone="emerald" />
          <DemoStat value={grouped(result.intersections - result.joints)} label="crossings that are not joints" tone="rose" />
          <DemoStat value={N ? num(result.joints / bound, 3) : '–'} label="J / N^{3/2}" />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Family of lines"
          options={[
            { value: 'grid', label: 'Axis-parallel grid' },
            { value: 'saddle', label: 'Saddle z = xy' },
            { value: 'lattice', label: 'Random lattice lines' },
          ]}
          value={family}
          onValueChange={(v) => setFamily(v as Family)}
        />
        {family === 'grid' && <LabeledSlider label="Grid size k (3k² lines)" min={1} max={7} value={k} onValueChange={(v) => setK(Math.round(v))} />}
        {family === 'saddle' && (
          <div className="flex flex-wrap items-end gap-3">
            <LabeledSlider className="min-w-[200px] flex-1" label="Lines per ruling" min={1} max={5} value={m} displayValue={2 * m + 1} onValueChange={(v) => setM(Math.round(v))} />
            <ToggleButton pressed={verticals} onPressedChange={setVerticals}>
              Add vertical lines through the crossings
            </ToggleButton>
          </div>
        )}
        {family === 'lattice' && (
          <div className="flex flex-wrap items-end gap-3">
            <LabeledSlider className="min-w-[200px] flex-1" label="Lines" min={6} max={120} step={2} value={count} onValueChange={(v) => setCount(Math.round(v))} />
            <ActionButton onClick={() => setSeed((s) => s + 1)}>New lines</ActionButton>
          </div>
        )}
        <Legend>
          <Key colour={INK.needle}>lines</Key>
          <Key colour={INK.proved}>joints: three non-coplanar directions</Key>
          <Key colour={INK.gap}>crossings with all directions in one plane</Key>
        </Legend>
        <JointsCallout family={family} N={N} J={result.joints} crossings={result.intersections} verticals={verticals} />
        <DemoNote>
          Lines have integer points and directions, so every crossing is found exactly: two lines p + su and q + tv meet when (q − p)·(u × v) = 0, at a rational point
          with denominator |u × v|². A crossing is a joint when the directions of the lines through it span space. Lattice lines join random pairs of points of the
          3 × 3 × 3 grid, without repeats. Each axis is scaled to fit the picture.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function JointsCallout({ family, N, J, crossings, verticals }: { family: Family; N: number; J: number; crossings: number; verticals: boolean }) {
  if (family === 'grid')
    return (
      <DemoCallout tone="emerald">
        {N} lines, {J} joints: every grid point is a joint, so J = k³ = (N/3)<sup>3/2</sup>, about {num(J / N ** 1.5, 2)}·N<sup>3/2</sup>. Guth and Katz proved that no
        arrangement of N lines does better than a constant times N<sup>3/2</sup>, so up to the constant this grid is the best possible. Their proof finds a
        low-degree polynomial vanishing on the joints and argues as in Dvir’s proof.
      </DemoCallout>
    );
  if (family === 'saddle' && !verticals)
    return (
      <DemoCallout tone="rose">
        Every line of one ruling meets every line of the other: {crossings} crossings from {N} lines. Yet there are no joints, because only two lines pass through each
        crossing, and they lie in the saddle’s tangent plane there. Lines on a low-degree surface are exactly the case the polynomial method has to handle.
      </DemoCallout>
    );
  if (family === 'saddle')
    return (
      <DemoCallout tone="emerald">
        With a vertical line through each crossing, all {J} crossings become joints, from {N} lines. The ratio J/N<sup>3/2</sup> is {num(J / N ** 1.5, 2)}, below
        the grid’s {num(1 / Math.sqrt(27), 2)}: the verticals cost more lines than the joints they create.
      </DemoCallout>
    );
  return (
    <DemoCallout>
      {N} lines through points of a small lattice meet at {crossings} points, {J} of them joints. However the lines are chosen, J stays below a constant times N
      <sup>3/2</sup>; try more lines and watch the ratio.
    </DemoCallout>
  );
}
