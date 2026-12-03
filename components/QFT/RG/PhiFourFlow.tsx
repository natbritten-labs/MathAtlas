'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import {
  criticalR,
  nuFirstOrder,
  phi4Flow,
  phi4Linearised,
  phi4Trajectory,
  wilsonFisherPoint,
} from '@/lib/qft/rg';
import { INK, SERIES, drawAxes, drawCurve, disc, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { fixed } from '../Vacuum/plot';

/**
 * The one-loop flow of φ⁴ theory in 4 − ε dimensions in the plane of the mass
 * parameter r and the coupling u. The reader drops points and watches them
 * flow; the critical surface, the fixed points and their eigen-directions
 * are computed from the same equations.
 */

const R_RANGE: [number, number] = [-0.5, 0.4];
const U_RANGE: [number, number] = [-0.05, 0.95];
const MARGIN = { left: 52, right: 16, top: 26, bottom: 40 };
/** Flow "time" l (the logarithm of the zoom factor) advanced per second of animation. */
const SPEED = 1.5;
const DL = 0.02;
const MAX_TRAJECTORIES = 14;
/** How far from the critical surface the preset starting points sit. */
const OFFSET = 0.002;
const PRESET_U = [0.06, 0.3, 0.85];

interface Start {
  id: number;
  r: number;
  u: number;
}

function presetStarts(eps: number): Start[] {
  const out: Start[] = [];
  PRESET_U.forEach((u, i) => {
    const rc = criticalR(u, eps);
    out.push({ id: 2 * i, r: rc + OFFSET, u });
    out.push({ id: 2 * i + 1, r: rc - OFFSET, u });
  });
  return out;
}

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, length: number, colour: string, width = 1) {
  const norm = Math.hypot(dx, dy) || 1;
  const ux = dx / norm;
  const uy = dy / norm;
  const x1 = x + ux * length;
  const y1 = y + uy * length;
  const head = Math.min(5, length * 0.45);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * head - uy * head * 0.55, y1 - uy * head + ux * head * 0.55);
  ctx.lineTo(x1 - ux * head + uy * head * 0.55, y1 - uy * head - ux * head * 0.55);
  ctx.closePath();
  ctx.fill();
}

export function PhiFourFlow() {
  const [eps, setEps] = useState(1);
  const [starts, setStarts] = useState<Start[]>(() => presetStarts(1));
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  /** How far along its trajectory each point has been drawn, in units of l. */
  const ages = useRef(new Map<number, number>());
  const nextId = useRef(100);

  const fixedPoint = useMemo(() => wilsonFisherPoint(eps), [eps]);
  const [relevant, irrelevant] = useMemo(
    () => phi4Linearised(fixedPoint.r, fixedPoint.u, eps),
    [fixedPoint, eps],
  );
  const critical = useMemo(() => {
    const pts: [number, number][] = [];
    for (let u = 0; u <= 0.9401; u += 0.04) pts.push([criticalR(u, eps), u]);
    return pts;
  }, [eps]);
  /** The two curves along which everything leaves the controlling fixed point. */
  const outflow = useMemo(
    () =>
      [1, -1].map((sign) =>
        phi4Trajectory(fixedPoint.r + sign * 1e-4 * relevant.vector[0], fixedPoint.u + sign * 1e-4 * relevant.vector[1], eps, {
          dl: DL,
        }).map(([, r, u]) => [r, u] as [number, number]),
      ),
    [fixedPoint, relevant, eps],
  );
  const paths = useMemo(
    () => starts.map((s) => ({ ...s, path: phi4Trajectory(s.r, s.u, eps, { dl: DL, maxL: 30 }) })),
    [starts, eps],
  );

  const unfinished = paths.some((p) => (ages.current.get(p.id) ?? 0) < p.path[p.path.length - 1][0]);
  useAnimationLoop((dt) => {
    for (const p of paths) {
      const end = p.path[p.path.length - 1][0];
      ages.current.set(p.id, Math.min(end, (ages.current.get(p.id) ?? 0) + dt * SPEED));
    }
    setTick((t) => t + 1);
  }, playing && unfinished);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, R_RANGE, U_RANGE, MARGIN);
      drawAxes(ctx, plot, [-0.4, -0.2, 0, 0.2, 0.4], [0, 0.2, 0.4, 0.6, 0.8], {
        xLabel: 'mass parameter r (temperature-like)',
        yLabel: 'coupling u',
      });

      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      // The vector field: direction only, on a grid.
      const columns = Math.max(8, Math.round(plot.width / 34));
      const rows = Math.max(6, Math.round(plot.height / 34));
      for (let i = 0; i < columns; i++) {
        for (let j = 0; j < rows; j++) {
          const r = R_RANGE[0] + ((i + 0.5) / columns) * (R_RANGE[1] - R_RANGE[0]);
          const u = 0 + ((j + 0.5) / rows) * U_RANGE[1];
          const [dr, du] = phi4Flow(r, u, eps);
          // Screen direction: scale by the axes so arrows follow the drawn curves.
          const sx = (dr / (R_RANGE[1] - R_RANGE[0])) * plot.width;
          const sy = (-du / (U_RANGE[1] - U_RANGE[0])) * plot.height;
          arrow(ctx, plot.x(r), plot.y(u), sx, sy, 11, 'rgba(148, 163, 184, 0.38)');
        }
      }
      ctx.restore();

      drawCurve(ctx, plot, critical, INK.exact, 2, [6, 4]);
      for (const branch of outflow) drawCurve(ctx, plot, branch, INK.vertex, 2);

      // Trajectories the reader has dropped.
      paths.forEach((p, index) => {
        const colour = SERIES[index % SERIES.length];
        const age = ages.current.get(p.id) ?? 0;
        const upto = Math.min(p.path.length - 1, Math.floor(age / DL));
        const shown = p.path.slice(0, upto + 1).map(([, r, u]) => [r, u] as [number, number]);
        drawCurve(ctx, plot, shown, colour, 1.75);
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(plot.x(p.r), plot.y(p.u), 4, 0, 2 * Math.PI);
        ctx.stroke();
        const head = p.path[upto];
        disc(ctx, plot.x(head[1]), plot.y(head[2]), 3.5, colour);
        ctx.restore();
      });

      // Eigen-directions at the fixed point that controls the critical behaviour.
      const fx = plot.x(fixedPoint.r);
      const fy = plot.y(fixedPoint.u);
      const screen = ([dr, du]: [number, number]): [number, number] => [
        (dr / (R_RANGE[1] - R_RANGE[0])) * plot.width,
        (-du / (U_RANGE[1] - U_RANGE[0])) * plot.height,
      ];
      const [rx, ry] = screen(relevant.vector);
      arrow(ctx, fx, fy, rx, ry, 44, INK.vertex, 2.5);
      arrow(ctx, fx, fy, -rx, -ry, 44, INK.vertex, 2.5);
      if (eps > 0) {
        const [ix, iy] = screen(irrelevant.vector);
        const n = Math.hypot(ix, iy) || 1;
        arrow(ctx, fx + (ix / n) * 50, fy + (iy / n) * 50, -ix, -iy, 38, INK.ir, 2.5);
        arrow(ctx, fx - (ix / n) * 50, fy - (iy / n) * 50, ix, iy, 38, INK.ir, 2.5);
      }

      // Fixed points.
      const gx = plot.x(0);
      const gy = plot.y(0);
      disc(ctx, gx, gy, 6, INK.background);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy, 6, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 'Gaussian', gx + 10, gy + 14, INK.text);
      if (eps > 0) {
        disc(ctx, fx, fy, 6, INK.accent);
        label(ctx, 'Wilson–Fisher', fx + 12, fy - 14, INK.accent);
      }

      label(ctx, 'ordered ←', plot.left + 6, plot.top + plot.height - 12, INK.dim);
      label(ctx, '→ disordered', plot.left + plot.width - 6, plot.top + plot.height - 12, INK.dim, 'right');
      label(ctx, 'critical surface', plot.left + 4, plot.top - 13, INK.exact);
      label(ctx, 'outflow', plot.left + plot.width - 4, plot.top - 13, INK.vertex, 'right');
    },
    [tick, eps, paths, critical, outflow, fixedPoint, relevant, irrelevant],
  );

  const drop = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const plot = makePlot(box.width, box.height, R_RANGE, U_RANGE, MARGIN);
    const r = plot.xInv(px);
    const u = U_RANGE[0] + ((plot.top + plot.height - py) / plot.height) * (U_RANGE[1] - U_RANGE[0]);
    if (r < R_RANGE[0] || r > R_RANGE[1] || u < 0 || u > U_RANGE[1]) return;
    const id = nextId.current++;
    setStarts((list) => [...list, { id, r, u }].slice(-MAX_TRAJECTORIES));
    setPlaying(true);
  };

  const replay = (list: Start[]) => {
    ages.current.clear();
    setStarts(list);
    setPlaying(true);
    setTick((t) => t + 1);
  };

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[380px] w-full cursor-crosshair sm:h-[460px]"
          onPointerDown={drop}
          role="img"
          aria-label={`Flow of the mass parameter r and coupling u of phi-to-the-fourth theory in ${fixed(4 - eps, 2)} dimensions. ${
            eps > 0
              ? `The Wilson–Fisher fixed point is at r = ${fixed(fixedPoint.r, 3)}, u = ${fixed(fixedPoint.u, 3)}.`
              : 'Only the Gaussian fixed point at the origin exists.'
          } ${starts.length} trajectories are drawn.`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={!unfinished}>
            {playing && unfinished ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => replay(starts.map((s) => ({ ...s })))}>Replay</ActionButton>
          <ActionButton onClick={() => replay(presetStarts(eps))}>Six starts near the critical surface</ActionButton>
          <ActionButton onClick={() => replay([])} disabled={starts.length === 0}>
            Clear
          </ActionButton>
        </div>

        <LabeledSlider
          label="ε = 4 − d (how far below four dimensions)"
          value={eps}
          displayValue={`ε = ${eps.toFixed(2)}, d = ${(4 - eps).toFixed(2)}`}
          min={0}
          max={1}
          step={0.05}
          onValueChange={(value) => {
            setEps(value);
            // Preset starts are defined relative to the critical surface, which moves with ε.
            setStarts((list) => (list.some((p) => p.id < 100) ? [...presetStarts(value), ...list.filter((p) => p.id >= 100)] : list));
          }}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={eps > 0 ? `(${fixed(fixedPoint.r, 3)}, ${fixed(fixedPoint.u, 3)})` : 'merged'}
            label="Wilson–Fisher fixed point (r*, u*) of these equations"
          />
          <DemoStat
            value={`${fixed(relevant.value, 3)}, ${fixed(irrelevant.value, 3)}`}
            label="growth rates there: relevant, then irrelevant (marginal if 0)"
            tone="rose"
          />
          <DemoStat value={fixed(nuFirstOrder(eps), 3)} label="exponent ν = ½ + ε/12, first order in ε" tone="violet" />
          <DemoStat value="0.62997" label="ν of the three-dimensional Ising class (conformal bootstrap); 1 in two dimensions, ½ in four" tone="emerald" />
        </div>

        <DemoCallout tone="violet">
          {eps === 0 ? (
            <>
              In four dimensions there is only the Gaussian fixed point. The coupling u is marginal: it still shrinks as
              you zoom out, but only logarithmically, so trajectories creep down the critical surface instead of being
              swept onto one curve. The exponent is the mean-field ν = ½, with logarithmic corrections.
            </>
          ) : (
            <>
              Below four dimensions the Gaussian point becomes unstable in u and a second fixed point splits off at u*
              proportional to ε. Start anywhere near the dashed critical surface, with a weak coupling or a strong one:
              the flow first carries the point along the surface towards the Wilson–Fisher point (the teal, irrelevant
              direction, shrinking at rate {fixed(Math.abs(irrelevant.value), 2)}), and only then throws it out along the rose
              curve (the relevant direction, growing at rate {fixed(relevant.value, 2)}). Every start leaves along the
              same curve, having forgotten its initial coupling. That forgetting is universality
              {eps < 0.4 ? '; at small ε the irrelevant rate is small and it happens slowly.' : '.'}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Tap the plane to drop a point (up to {MAX_TRAJECTORIES}). The equations are the one-loop Wilson flow for a
          one-component field, dr/dl = 2r + u/(2(1 + r)) and du/dl = εu − 3u²/(2(1 + r)²), where l is the logarithm of
          the zoom factor, r is in units of the cutoff squared and u absorbs the usual factor 1/8π². They are correct
          to first order in ε and are a rough guide, not a calculation, at ε = 1: their own relevant rate would give ν
          = {fixed(1 / relevant.value, 3)}, the first-order formula gives {fixed(nuFirstOrder(eps), 3)}, and both are
          first-order estimates. Grey arrows show the direction of flow; the dashed emerald line is the critical
          surface, found by bisection; rose is the relevant direction and the outflow curves; teal is the irrelevant
          direction; violet is the Wilson–Fisher point and the open circle the Gaussian one. The preset starts sit{' '}
          {OFFSET} either side of the critical surface.
        </DemoNote>
      </DemoControls>
    </>
  );
}
