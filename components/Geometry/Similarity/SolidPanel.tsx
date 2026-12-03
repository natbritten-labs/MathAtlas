'use client';

import React, { useState } from 'react';
import { cubeOfCubes, exposedFaces } from '@/lib/geometry/congruence';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/** A cube built from unit cubes, side k: its surface grows as k², its volume as k³. */

const COS30 = Math.sqrt(3) / 2;
const FACE = {
  top: { fill: 'rgba(163, 230, 53, 0.32)', line: 'rgba(163, 230, 53, 0.75)' },
  left: { fill: 'rgba(163, 230, 53, 0.18)', line: 'rgba(163, 230, 53, 0.6)' },
  right: { fill: 'rgba(163, 230, 53, 0.1)', line: 'rgba(163, 230, 53, 0.5)' },
};

/** Isometric drawing: x runs down to the right, y down to the left, z up; u pixels per unit. */
function iso(ox: number, oy: number, u: number) {
  return (x: number, y: number, z: number): [number, number] => [ox + (x - y) * COS30 * u, oy + (x + y) * 0.5 * u - z * u];
}

type Project = ReturnType<typeof iso>;

/** A parallelogram face from corner p along edges e1 and e2 (in 3D), ruled into n × m unit squares. */
function face(ctx: CanvasRenderingContext2D, P: Project, p: number[], e1: number[], e2: number[], n: number, m: number, style: { fill: string; line: string }) {
  const at = (s: number, t: number) => P(p[0] + e1[0] * s + e2[0] * t, p[1] + e1[1] * s + e2[1] * t, p[2] + e1[2] * s + e2[2] * t);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...at(0, 0));
  ctx.lineTo(...at(n, 0));
  ctx.lineTo(...at(n, m));
  ctx.lineTo(...at(0, m));
  ctx.closePath();
  ctx.fillStyle = INK.background;
  ctx.fill();
  ctx.fillStyle = style.fill;
  ctx.fill();
  ctx.strokeStyle = style.line;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 1; i < n; i++) {
    ctx.moveTo(...at(i, 0));
    ctx.lineTo(...at(i, m));
  }
  for (let j = 1; j < m; j++) {
    ctx.moveTo(...at(0, j));
    ctx.lineTo(...at(n, j));
  }
  ctx.stroke();
  ctx.restore();
}

/** A box n × n × h with its lowest back corner at (0, 0, z0): the three faces you can see. */
function box(ctx: CanvasRenderingContext2D, P: Project, n: number, z0: number, h: number) {
  face(ctx, P, [n, 0, z0], [0, 1, 0], [0, 0, 1], n, h, FACE.right);
  face(ctx, P, [0, n, z0], [1, 0, 0], [0, 0, 1], n, h, FACE.left);
  face(ctx, P, [0, 0, z0 + h], [1, 0, 0], [0, 1, 0], n, n, FACE.top);
}

export function SolidPanel() {
  const [k, setK] = useState(3);
  const [layers, setLayers] = useState(false);
  const cells = cubeOfCubes(k);
  const volume = cells.length;
  const surface = exposedFaces(cells);

  const ref = useCanvas(
    (ctx, width, height) => {
      const gap = layers ? 10 : 0;
      const u = Math.min(24, (height - 40 - gap * 5) / 12, (width - 90) / (12 * COS30));
      // The big cube, centred, standing on the same floor as the unit cube beside it.
      const floor = height - 22;
      const cx = width / 2 + 20;
      const P = iso(cx, floor - k * u, u);
      for (let layer = 0; layer < k; layer++) {
        const lift = layers ? layer * gap : 0;
        const Q: Project = (x, y, z) => {
          const [sx, sy] = P(x, y, z);
          return [sx, sy - lift];
        };
        if (layers) box(ctx, Q, k, layer, 1);
        else if (layer === 0) box(ctx, Q, k, 0, k);
      }
      // One unit cube for comparison.
      const U = iso(Math.max(30, cx - k * COS30 * u - 46), floor - u, u);
      face(ctx, U, [1, 0, 0], [0, 1, 0], [0, 0, 1], 1, 1, { fill: 'rgba(203, 213, 225, 0.12)', line: INK.measured });
      face(ctx, U, [0, 1, 0], [1, 0, 0], [0, 0, 1], 1, 1, { fill: 'rgba(203, 213, 225, 0.2)', line: INK.measured });
      face(ctx, U, [0, 0, 1], [1, 0, 0], [0, 1, 0], 1, 1, { fill: 'rgba(203, 213, 225, 0.3)', line: INK.measured });
      const [ux, uy] = U(1, 1, 0);
      label(ctx, '1', ux, uy + 14, INK.text, 'center');
      label(ctx, `side ${k}: ${volume} unit cubes`, 12, 18, INK.text);
    },
    [k, layers],
  );

  return (
    <>
      <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={`A cube of side ${k} built from ${volume} unit cubes, beside a single unit cube.`} />
      <DemoControls>
        <div className="flex flex-wrap items-end gap-4">
          <LabeledSlider className="min-w-[220px] flex-1" label="Side of the cube, k" value={k} displayValue={`${k} units`} min={1} max={6} step={1} onValueChange={setK} />
          <ToggleButton pressed={layers} onPressedChange={setLayers}>
            Split into layers
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`× ${k}`} label="every edge" />
          <DemoStat value={surface} label="unit squares of surface (counted)" tone="amber" />
          <DemoStat value={volume} label="unit cubes inside (counted)" tone="emerald" />
          <DemoStat value={`6k^2 = ${6 * k * k}, k^3 = ${k ** 3}`} label="predicted" tone="teal" />
        </div>
        <DemoCallout>
          Make every edge {k} times as long and each face holds {k} × {k} = {k * k} unit squares, so the surface is {k * k} times as big; the solid is {k} layers of {k * k} cubes, {k ** 3} in all.
          {k > 1 && ` For each unit square of outside there are k³ ÷ 6k² = k/6 = ${(k / 6).toFixed(2)} unit cubes inside, and that grows with k: volume outgrows surface.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>one unit cube</Key>
          <Key colour={INK.other}>the enlarged cube</Key>
        </Legend>
        <DemoNote>The counts come from listing the unit cubes and counting the faces that are not shared with a neighbour. The teal line is the prediction, 6k² and k³.</DemoNote>
      </DemoControls>
    </>
  );
}
