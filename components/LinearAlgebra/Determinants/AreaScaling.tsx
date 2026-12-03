'use client';

import React, { useMemo, useState } from 'react';
import { useBoard, type Board } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { BASIS, INK, useAnimationLoop } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, clamp } from '@/components/LinearAlgebra/shared/ui';
import { MatrixInput } from '@/components/LinearAlgebra/shared/MatrixView';
import { drawGridAfter, drawGridBefore } from '@/components/LinearAlgebra/Transformations/figure';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { areaRatio, mapPolygon, shoelace, type Point2 } from '@/lib/linear-algebra/determinants';

/**
 * Area scaling. Drag where e₁ and e₂ land (the columns of A): the unit square becomes the
 * parallelogram on the columns, shaded with its signed area written in, and a second region (a
 * circle, a blob, or a polygon the reader taps out) is carried along with its area before and after.
 * Both areas are measured by the shoelace formula, and their ratio is always ad − bc. When Ae₂
 * crosses the line of Ae₁ the shading turns rose and the orientation arrow from Ae₁ to Ae₂ reverses.
 */

type Id = 'a1' | 'a2';
type Region = 'blob' | 'circle' | 'draw';

const VIEW = { xMin: -4.4, xMax: 4.4, yMin: -3.4, yMax: 3.4 };
const LIMIT = 3;
const SWEEP_SECONDS = 6;
const MAX_VERTICES = 14;

const snap = (v: number) => Math.round(clamp(v, -LIMIT, LIMIT) * 10) / 10;

/** Where the extra region sits before the map: in the third quadrant, away from the unit square. */
const CENTRE: Point2 = [-1.7, -1.3];

const CIRCLE: Point2[] = Array.from({ length: 120 }, (_, i) => {
  const t = (2 * Math.PI * i) / 120;
  return [CENTRE[0] + 0.75 * Math.cos(t), CENTRE[1] + 0.75 * Math.sin(t)] as const;
});

/** A lopsided blob with no symmetry, so turning it over shows. */
const BLOB: Point2[] = Array.from({ length: 120 }, (_, i) => {
  const t = (2 * Math.PI * i) / 120;
  const r = 0.62 + 0.2 * Math.sin(2 * t + 0.6) + 0.12 * Math.cos(3 * t) + 0.07 * Math.sin(5 * t + 1);
  return [CENTRE[0] + r * Math.cos(t), CENTRE[1] + 0.9 * r * Math.sin(t)] as const;
});

const STARTER: Point2[] = [
  [-2.6, -2],
  [-0.9, -2.2],
  [-1.3, -1.3],
  [-0.8, -0.5],
  [-2.2, -0.7],
];

interface Preset {
  id: string;
  label: string;
  a1: [number, number];
  a2: [number, number];
}

const PRESETS: Preset[] = [
  { id: 'start', label: 'A mix', a1: [1.5, 0.5], a2: [-0.5, 1] },
  { id: 'identity', label: 'Identity', a1: [1, 0], a2: [0, 1] },
  { id: 'shear', label: 'Shear (area kept)', a1: [1, 0], a2: [1.5, 1] },
  { id: 'stretch', label: 'Stretch', a1: [2, 0], a2: [0, 1.5] },
  { id: 'mirror', label: 'Mirror', a1: [-1, 0], a2: [0, 1] },
  { id: 'flat', label: 'Flatten', a1: [1, 0.5], a2: [2, 1] },
];

const matrixOf = (a1: P, a2: P): Matrix => [
  [a1.x, a2.x],
  [a1.y, a2.y],
];

const toP = ([x, y]: Point2): P => ({ x, y });

/** A curved arrow at the origin from the direction of u to the direction of v, the short way round. */
function orientationArrow(b: Board, u: P, v: P, colour: string) {
  if (Math.hypot(u.x, u.y) < 1e-9 || Math.hypot(v.x, v.y) < 1e-9) return;
  const t0 = Math.atan2(u.y, u.x);
  let sweep = Math.atan2(v.y, v.x) - t0;
  while (sweep <= -Math.PI) sweep += 2 * Math.PI;
  while (sweep > Math.PI) sweep -= 2 * Math.PI;
  if (Math.abs(sweep) < 0.05 || Math.abs(Math.abs(sweep) - Math.PI) < 0.02) return;
  const ctx = b.ctx;
  const [ox, oy] = b.toScreen({ x: 0, y: 0 });
  const r = 30;
  // Leave a little room at both ends so the arc does not sit under the column arrows.
  const pad = Math.min(0.18, Math.abs(sweep) / 4) * Math.sign(sweep);
  const a0 = t0 + pad;
  const a1 = t0 + sweep - pad;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Screen y points down, so world angles change sign.
  ctx.arc(ox, oy, r, -a0, -a1, sweep > 0);
  ctx.stroke();
  // Arrowhead at the end, pointing along the direction of travel.
  const ex = ox + r * Math.cos(a1);
  const ey = oy - r * Math.sin(a1);
  const dir = sweep > 0 ? 1 : -1;
  const tx = -Math.sin(a1) * dir;
  const ty = -Math.cos(a1) * dir;
  const nx = Math.cos(a1);
  const ny = -Math.sin(a1);
  ctx.beginPath();
  ctx.moveTo(ex + tx * 7, ey + ty * 7);
  ctx.lineTo(ex - tx * 2 + nx * 4.5, ey - ty * 2 + ny * 4.5);
  ctx.lineTo(ex - tx * 2 - nx * 4.5, ey - ty * 2 - ny * 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function AreaScaling() {
  const [region, setRegion] = useState<Region>('blob');
  const [drawn, setDrawn] = useState<Point2[]>(STARTER);
  const [preset, setPreset] = useState('start');
  const [sweep, setSweep] = useState<{ t: number; length: number; start: number } | null>(null);

  const shape = region === 'circle' ? CIRCLE : region === 'blob' ? BLOB : drawn;

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: { a1: { x: 1.5, y: 0.5 }, a2: { x: -0.5, y: 1 } },
    draggable: () => sweep === null,
    constrain: (_id, p) => {
      setPreset('');
      return { x: snap(p.x), y: snap(p.y) };
    },
    onTap: (p) => {
      if (region !== 'draw' || sweep !== null) return;
      setDrawn((old) => (old.length >= MAX_VERTICES ? old : [...old, [snap(p.x), snap(p.y)]]));
    },
    deps: [shape, region, sweep],
    draw: (b, pts) => {
      const m = matrixOf(pts.a1, pts.a2);
      const d = m[0][0] * m[1][1] - m[0][1] * m[1][0];
      const scale = Math.hypot(pts.a1.x, pts.a1.y) * Math.hypot(pts.a2.x, pts.a2.y);
      const flat = Math.abs(d) <= 1e-9 * Math.max(1, scale);
      const flipped = !flat && d < 0;
      const fill = flipped ? INK.flippedSoft : INK.areaSoft;
      const edge = flipped ? INK.flipped : INK.area;
      const o = { x: 0, y: 0 };

      drawGridBefore(b);
      drawGridAfter(b, m);

      // Before: the unit square and the region, dashed on the original grid.
      b.polygon([o, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }], { colour: 'rgba(148, 163, 184, 0.6)', width: 1, dash: [4, 4] });
      if (shape.length >= 2) {
        b.polygon(shape.map(toP), { colour: INK.vector, width: 1.25, dash: [4, 4], closed: shape.length >= 3 });
      }
      if (region === 'draw') shape.forEach((p) => b.point(toP(p), INK.vector, 3));

      // After: the image of the region…
      if (shape.length >= 2) {
        const image = mapPolygon(m, shape).map(toP);
        b.polygon(image, { colour: INK.image, fill: shape.length >= 3 ? 'rgba(163, 230, 53, 0.18)' : undefined, width: 1.75, closed: shape.length >= 3 });
      }
      // …and the parallelogram on the columns.
      const c1 = pts.a1;
      const c2 = pts.a2;
      const far = { x: c1.x + c2.x, y: c1.y + c2.y };
      if (flat) {
        // Flattened: the parallelogram is a segment (or a point), drawn as a thick line.
        const ends = [o, c1, c2, far].sort((p, q) => p.x - q.x || p.y - q.y);
        b.segment(ends[0], ends[3], { colour: INK.flipped, width: 4 });
      } else {
        b.polygon([o, c1, far, c2], { colour: edge, fill, width: 2 });
      }
      orientationArrow(b, c1, c2, flat ? INK.muted : edge);

      b.arrow(o, c1, INK.e1, 3);
      b.arrow(o, c2, INK.e2, 3);
      b.handle(c1, undefined, INK.e1);
      b.handle(c2, undefined, INK.e2);
      b.text(c1, 'Ae_1', { colour: INK.e1, dx: 10, dy: 14 });
      b.text(c2, 'Ae_2', { colour: INK.e2, dx: 10, dy: -12 });
      const centre = { x: far.x / 2, y: far.y / 2 };
      b.text(centre, flat ? 'area 0' : `area ${fmt(Math.abs(d), 2)}${flipped ? ', flipped' : ''}`, {
        colour: INK.text,
        align: 'center',
        dy: flat ? -14 : 0,
      });
      b.point(o, INK.text, 3);
    },
  });

  useAnimationLoop((dt) => {
    if (!sweep) return;
    const t = Math.min(1, sweep.t + dt / SWEEP_SECONDS);
    const angle = sweep.start + 2 * Math.PI * t;
    const next = { x: Math.round(sweep.length * Math.cos(angle) * 100) / 100, y: Math.round(sweep.length * Math.sin(angle) * 100) / 100 };
    setPoints((old) => ({ ...old, a2: t >= 1 ? { x: snap(next.x), y: snap(next.y) } : next }));
    setSweep(t >= 1 ? null : { ...sweep, t });
  }, sweep !== null);

  const A = matrixOf(points.a1, points.a2);
  const [[a, b], [c, d]] = A;
  const detValue = a * d - b * c;
  const scale = Math.hypot(points.a1.x, points.a1.y) * Math.hypot(points.a2.x, points.a2.y);
  const flat = Math.abs(detValue) <= 1e-9 * Math.max(1, scale);
  const shown = flat ? 0 : detValue;
  const before = shoelace(shape);
  const after = shoelace(mapPolygon(A, shape));
  const ratio = areaRatio(A, shape);
  const zero = a === 0 && b === 0 && c === 0 && d === 0;

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setSweep(null);
    setPreset(id);
    setPoints({ a1: { x: p.a1[0], y: p.a1[1] }, a2: { x: p.a2[0], y: p.a2[1] } });
  };

  const onMatrix = (next: number[][]) => {
    setPreset('');
    setPoints({ a1: { x: next[0][0], y: next[1][0] }, a2: { x: next[0][1], y: next[1][1] } });
  };

  const startSweep = () => {
    const length = Math.min(LIMIT, Math.hypot(points.a2.x, points.a2.y)) || 1;
    setPreset('');
    setSweep({ t: 0, length, start: Math.atan2(points.a2.y, points.a2.x) });
  };

  const paren = (x: number) => (x < 0 ? `(${fmt(x, 2)})` : fmt(x, 2));
  const formula = `${paren(a)}·${paren(d)} − ${paren(b)}·${paren(c)}`;

  const note = useMemo(() => {
    if (zero) return { tone: 'rose' as const, text: 'Every column is zero: the whole plane lands on the origin, every area becomes 0, and nothing can undo that.' };
    if (flat)
      return {
        tone: 'rose' as const,
        text: 'det A = 0: the columns lie on one line, so the square is flattened to a segment and every region to a sliver of zero area. Many points land on the same point, so A has no inverse.',
      };
    if (detValue < 0)
      return {
        tone: 'rose' as const,
        text: 'det A is negative: the plane has been turned over. The orientation arrow from Ae₁ to Ae₂ now runs clockwise, and the blob appears as its mirror image. Areas are still scaled by |det A|.',
      };
    return null;
  }, [zero, flat, detValue]);

  const regionArea = (x: number) => (shape.length >= 3 ? fmt(x, 3) : '—');

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[400px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="The plane after the transformation: drag the tips of A e one and A e two. In draw mode, tap to add corners of a polygon."
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={startSweep} disabled={sweep !== null}>
            Swing Ae₂ all the way round
          </ActionButton>
          {region === 'draw' && (
            <>
              <ActionButton onClick={() => setDrawn([])} disabled={drawn.length === 0}>
                Clear polygon
              </ActionButton>
              <ActionButton onClick={() => setDrawn((old) => old.slice(0, -1))} disabled={drawn.length === 0}>
                Remove last corner
              </ActionButton>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">Second region:</span>
          <OptionGroup<Region>
            aria-label="The second region carried by the map"
            options={[
              { value: 'blob', label: 'A blob' },
              { value: 'circle', label: 'A circle' },
              { value: 'draw', label: 'Draw your own' },
            ]}
            value={region}
            onValueChange={setRegion}
          />
        </div>
        <OptionGroup aria-label="Start from a preset matrix" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixInput
            label="A ="
            value={A}
            onChange={onMatrix}
            columnColours={BASIS}
            min={-LIMIT}
            max={LIMIT}
            step={0.1}
            ariaLabel="The matrix A: its columns are where e one and e two land"
          />
          <div className="font-mono text-sm text-slate-300">
            det A = ad − bc = {formula} = <span style={{ color: flat ? INK.flipped : detValue < 0 ? INK.flipped : INK.area }}>{fmt(shown, 3)}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="det A from ad − bc" value={fmt(shown, 3)} alarming={!flat && detValue < 0} />
          <DemoStat label="Region’s area before" value={regionArea(Math.abs(before))} />
          <DemoStat label="Region’s area after" value={regionArea(Math.abs(after))} />
          <DemoStat
            label="Measured ratio (signed)"
            value={ratio === null ? '—' : fmt(flat ? 0 : ratio, 3)}
            alarming={ratio !== null && !flat && ratio < 0}
          />
        </div>
        {ratio === null && (
          <DemoCallout>
            {region === 'draw'
              ? 'Tap at least three corners that enclose some area, and the ratio appears.'
              : 'The region encloses no area, so there is no ratio to measure.'}
          </DemoCallout>
        )}
        {note && <DemoCallout tone={note.tone}>{note.text}</DemoCallout>}
        <Legend>
          <Key colour={INK.e1}>
            Ae<sub>1</sub>, column 1
          </Key>
          <Key colour={INK.e2}>
            Ae<sub>2</sub>, column 2
          </Key>
          <Key colour={INK.area}>image of the unit square</Key>
          <Key colour={INK.flipped}>flipped or flattened</Key>
          <Key colour={INK.vector} dashed>
            region before
          </Key>
          <Key colour={INK.image}>region after</Key>
        </Legend>
        <DemoNote>
          Drag the sky and amber handles (or type the matrix); coordinates snap to tenths, and the arrow keys move the last handle you touched. Dashed outlines are
          where things started, on the faint grid; areas are measured with the shoelace formula, signed so that a flipped region counts as negative. In draw mode,
          tap empty space to add corners (up to {MAX_VERTICES}).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
