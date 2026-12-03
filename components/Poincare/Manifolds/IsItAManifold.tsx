'use client';

import React, { useMemo, useState } from 'react';
import type { V2 } from '@/lib/poincare/charts';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { CONE, GALLERY, GENERIC_SURFACE_POINT, SHAPES, TORUS, TOUCHING, VIEW, pickAt, wholeVerdict, type Local, type Pick, type Shape, type ShapeId } from './gallery';

/**
 * Is it a manifold? A gallery of curves and surfaces. Tap a point and the magnifier shows a tiny
 * neighbourhood of it; the verdict comes from the degree of the point (curves) or its link
 * (surfaces), computed in lib/poincare/charts.
 */

function fit(width: number, height: number) {
  const s = Math.min(width / (VIEW.xMax - VIEW.xMin), height / (VIEW.yMax - VIEW.yMin));
  const cx = width / 2;
  const cy = height / 2;
  const to = (p: V2): [number, number] => [cx + p[0] * s, cy - p[1] * s];
  const from = (x: number, y: number): V2 => [(x - cx) / s, (cy - y) / s];
  return { s, to, from };
}

function shade(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, 'rgba(125, 211, 252, 0.85)');
  g.addColorStop(1, 'rgba(14, 116, 144, 0.55)');
  return g;
}

function drawShape(ctx: CanvasRenderingContext2D, id: ShapeId, shape: Shape, to: (p: V2) => [number, number], s: number) {
  ctx.save();
  if (shape.dim === 1) {
    ctx.strokeStyle = INK.surface;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const path of shape.paths) {
      ctx.beginPath();
      path.forEach((p, k) => {
        const [x, y] = to(p);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.6)';
  ctx.lineWidth = 1.2;
  if (id === 'sphere') {
    const [x, y] = to([0, 0]);
    ctx.fillStyle = shade(ctx, x, y, 0.95 * s);
    ctx.beginPath();
    ctx.arc(x, y, 0.95 * s, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.ellipse(x, y, 0.95 * s, 0.28 * s, 0, 0, Math.PI);
    ctx.stroke();
  } else if (id === 'touching') {
    for (const sign of [-1, 1]) {
      const [x, y] = to([sign * TOUCHING.r, 0]);
      ctx.fillStyle = shade(ctx, x, y, TOUCHING.r * s);
      ctx.beginPath();
      ctx.arc(x, y, TOUCHING.r * s, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  } else if (id === 'torus') {
    const [x, y] = to(TORUS.c);
    ctx.fillStyle = shade(ctx, x, y, TORUS.a * s);
    ctx.beginPath();
    ctx.ellipse(x, y, TORUS.a * s, TORUS.b * s, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    const [hx, hy] = to([0, 0.05]);
    ctx.fillStyle = INK.background;
    ctx.beginPath();
    ctx.ellipse(hx, hy, TORUS.holeA * s, TORUS.holeB * s, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hx, hy - 0.04 * s, TORUS.holeA * 1.25 * s, TORUS.holeB * 1.6 * s, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (id === 'cone') {
    const [ax, ay] = to(CONE.apex);
    const [bx, by] = to(CONE.base);
    ctx.fillStyle = shade(ctx, bx, (ay + by) / 2, (by - ay) * 0.7);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx - CONE.a * s, by);
    ctx.ellipse(bx, by, CONE.a * s, CONE.b * s, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.ellipse(bx, by, CONE.a * s, CONE.b * s, 0, Math.PI, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

/** The magnifier: a lens showing a tiny neighbourhood of the point. */
function drawLens(ctx: CanvasRenderingContext2D, width: number, height: number, local: Local) {
  const cx = width / 2;
  const cy = height / 2 - 8;
  const R = Math.max(30, Math.min(width, height - 30) / 2 - 12);
  const ok = local.verdict.kind !== 'singular';
  const body = ok ? INK.good : INK.bad;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, 2 * Math.PI);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
  ctx.fill();
  ctx.clip();
  const ring = R * 0.55;
  if (local.branches) {
    ctx.strokeStyle = body;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const t of local.branches) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(t) * R * 1.1, cy - Math.sin(t) * R * 1.1);
      ctx.stroke();
    }
    ctx.strokeStyle = INK.loop;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, ring, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = INK.loop;
    for (const t of local.branches) {
      ctx.beginPath();
      ctx.arc(cx + Math.cos(t) * ring, cy - Math.sin(t) * ring, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (local.verdict.kind === 'boundary') {
      ctx.fillStyle = INK.background;
      ctx.strokeStyle = body;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  } else if (local.model === 'disc') {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.18)';
    ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 1;
    for (let k = -4; k <= 4; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + (k * R) / 4, cy - R);
      ctx.lineTo(cx + (k * R) / 4, cy + R);
      ctx.moveTo(cx - R, cy + (k * R) / 4);
      ctx.lineTo(cx + R, cy + (k * R) / 4);
      ctx.stroke();
    }
    ctx.strokeStyle = INK.loop;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, ring, 0, 2 * Math.PI);
    ctx.stroke();
  } else if (local.model === 'cone' || local.model === 'twoDiscs') {
    const h = R * 0.75;
    const w = R * 0.7;
    const cones = local.model === 'cone' ? [1] : [1, -1];
    for (const dir of cones) {
      ctx.fillStyle = ok ? 'rgba(52, 211, 153, 0.25)' : 'rgba(248, 113, 113, 0.25)';
      ctx.strokeStyle = body;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - w, cy + dir * h);
      ctx.ellipse(cx, cy + dir * h, w, w * 0.28, 0, Math.PI, 0, dir === 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = INK.loop;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + dir * h * 0.55, w * 0.55, w * 0.55 * 0.28, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
    ctx.fill();
  } else if (local.model === 'fold') {
    // two sheets meeting along a crease through the point
    const sheets: [number, number][][] = [
      [
        [-R, 0],
        [R, 0],
        [R * 0.75, -R * 0.75],
        [-R * 1.25, -R * 0.75],
      ],
      [
        [-R, 0],
        [R, 0],
        [R * 1.05, R * 0.8],
        [-R * 0.95, R * 0.8],
      ],
    ];
    for (const sh of sheets) {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
      ctx.strokeStyle = body;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      sh.forEach(([x, y], k) => (k === 0 ? ctx.moveTo(cx + x, cy + y) : ctx.lineTo(cx + x, cy + y)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = INK.loop;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx - ring * 0.12, cy - ring * 0.45, ring, ring * 0.45, 0, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + ring * 0.03, cy + ring * 0.48, ring, ring * 0.48, 0, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, 2 * Math.PI);
  ctx.stroke();
  label(ctx, looksLike(local), cx, cy + R + 14, ok ? INK.good : INK.bad, 'center');
}

function looksLike(local: Local): string {
  if (local.branches) {
    const n = local.branches.length;
    if (n === 2) return 'a line';
    if (n === 1) return 'a half-line, ending here';
    return `${n} branches meeting`;
  }
  switch (local.model) {
    case 'disc':
      return 'a flat disc';
    case 'cone':
      return 'a cone: a disc, bent';
    case 'fold':
      return 'a fold: a disc, creased';
    case 'twoDiscs':
      return 'two discs meeting at a point';
    default:
      return '';
  }
}

function verdictText(local: Local): string {
  const v = local.verdict;
  if (v.kind === 'interior') return `manifold, dimension ${v.dimension}`;
  if (v.kind === 'boundary') return 'boundary point';
  if (v.kind === 'isolated') return 'an isolated point';
  return 'not a manifold here';
}

/** Interesting points to jump to, for each shape. */
function presets(shape: Shape): { name: string; pick: Pick }[] {
  if (shape.dim === 1) {
    const out: { name: string; pick: Pick }[] = [];
    const path = shape.paths[0];
    const mid = path[Math.floor(path.length / 2)];
    const ordinary = pickAt(shape, mid, 1e-6);
    if (ordinary) out.push({ name: 'An ordinary point', pick: ordinary });
    shape.at.forEach((a) => {
      const pick = pickAt(shape, a, 1e-6);
      if (pick && pick.local.branches && pick.local.branches.length !== 2) out.push({ name: pick.local.where.replace(/^an? /, '').replace(/^./, (c) => c.toUpperCase()), pick });
    });
    return out.filter((o, k) => out.findIndex((x) => x.name === o.name) === k);
  }
  const generic = shape.start.local === GENERIC_SURFACE_POINT ? shape.start.at : null;
  const out: { name: string; pick: Pick }[] = [];
  if (generic) out.push({ name: 'An ordinary point', pick: shape.start });
  else {
    // an ordinary point: the middle of the shape's first special point's surroundings
    const p: V2 = shape.specials[0]?.name === 'touch' ? [-0.75, 0.2] : [0.15, 0.1];
    out.push({ name: 'An ordinary point', pick: { at: p, local: GENERIC_SURFACE_POINT } });
  }
  for (const s of shape.specials) out.push({ name: s.local().where.replace(/^the /, 'The '), pick: { at: s.at, local: s.local() } });
  return out;
}

export function IsItAManifold() {
  const [id, setId] = useState<ShapeId>('figureEight');
  const [pick, setPick] = useState<Pick>(GALLERY.figureEight.start);
  const [missed, setMissed] = useState(false);
  const shape = GALLERY[id];
  const whole = useMemo(() => wholeVerdict(shape), [shape]);
  const jumps = useMemo(() => presets(shape), [shape]);

  const choose = (next: ShapeId) => {
    setId(next);
    setPick(GALLERY[next].start);
    setMissed(false);
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const { s, to } = fit(width, height);
      drawShape(ctx, id, shape, to, s);
      const [x, y] = to(pick.at);
      const ok = pick.local.verdict.kind !== 'singular';
      ctx.strokeStyle = INK.loop;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = ok ? INK.handle : INK.bad;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      if (missed) label(ctx, 'Tap on the shape itself', width / 2, height - 14, INK.dim, 'center');
    },
    [id, pick, missed],
  );

  const lensRef = useCanvas((ctx, width, height) => drawLens(ctx, width, height, pick.local), [pick]);

  const dim = shape.dim;
  const local = pick.local;
  const wholeText = whole.manifold ? (whole.boundary ? `a ${dim}-manifold with boundary` : `a closed ${dim}-manifold`) : 'not a manifold';

  let message: string;
  if (local.verdict.kind === 'singular')
    message = `Not a manifold here: a small ${dim === 1 ? 'circle' : 'sphere'} round this point meets the shape in ${local.link}, but round a point of ordinary ${dim === 1 ? 'line' : 'plane'} it would meet ${dim === 1 ? '2 points' : 'one circle'}. No amount of stretching turns this neighbourhood into a ${dim === 1 ? 'line' : 'disc'}.`;
  else if (local.verdict.kind === 'boundary')
    message = 'An edge point: nearby the shape looks like a half-line, not a whole line. Shapes with such points are manifolds with boundary; a closed manifold has none.';
  else if (local.model === 'cone' || local.model === 'fold')
    message = `A manifold point, even though it is not smooth here: topology allows bending and creasing, and this neighbourhood ${local.model === 'cone' ? 'flattens out' : 'unfolds'} into a disc. A small sphere round it meets the cone in ${local.link}.`;
  else message = `An ordinary point: nearby the shape looks like ${dim === 1 ? 'a line, ℝ¹' : 'a flat disc in ℝ²'}, so it is a manifold of dimension ${local.verdict.dimension} here.`;

  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[3fr_2fr]">
        <canvas
          ref={ref}
          className="h-[300px] w-full cursor-crosshair"
          aria-label="The shape. Tap a point on it to look at a tiny neighbourhood."
          onPointerDown={(e) => {
            const [x, y] = pointerPos(e);
            const r = e.currentTarget.getBoundingClientRect();
            const { s, from } = fit(r.width, r.height);
            const next = pickAt(shape, from(x, y), (e.pointerType === 'touch' ? 26 : 16) / s);
            if (next) {
              setPick(next);
              setMissed(false);
            } else setMissed(true);
          }}
        />
        <figure className="m-0 border-t sm:border-l sm:border-t-0">
          <figcaption className="px-3 pt-2 text-xs text-muted-foreground">Magnifier: a tiny neighbourhood of the point</figcaption>
          <canvas ref={lensRef} className="h-[270px] w-full" aria-label={`Magnified neighbourhood: ${looksLike(local)}`} />
        </figure>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Shape" options={SHAPES} value={id} onValueChange={choose} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Jump to:</span>
          {jumps.map((j) => (
            <ActionButton
              key={j.name}
              onClick={() => {
                setPick(j.pick);
                setMissed(false);
              }}
            >
              {j.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={local.link} label={`a small ${dim === 1 ? 'circle' : 'sphere'} round the point meets the shape in`} />
          <DemoStat value={verdictText(local)} label="verdict here" tone={local.verdict.kind === 'singular' ? 'rose' : local.verdict.kind === 'interior' ? 'emerald' : undefined} />
          <DemoStat value={local.verdict.dimension ?? '—'} label="dimension here" />
          <DemoStat value={wholeText} label="the whole shape" tone={whole.manifold ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={local.verdict.kind === 'singular' ? 'rose' : local.verdict.kind === 'interior' ? 'emerald' : undefined}>{message}</DemoCallout>
        <Legend>
          <Key colour={INK.surface}>the shape</Key>
          <Key colour={INK.loop} dashed>
            a small circle or sphere round the point
          </Key>
          <Key colour={INK.good}>looks like ordinary space</Key>
          <Key colour={INK.bad}>does not</Key>
        </Legend>
        <DemoNote>
          The test: a point is a manifold point of dimension n when a small sphere round it meets the shape in an ordinary sphere one dimension down, which is 2 points
          for a curve and a circle for a surface. The curves are graphs and the surfaces are cut into triangles; the verdict counts the branches at a vertex or traces
          the link round it. The whole-shape verdict checks every vertex.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
