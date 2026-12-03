'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import type { Vec2 } from '@/lib/mechanics/vec';
import {
  EARTH_MASS,
  EARTH_RADIUS,
  allowedRegions,
  equilibria,
  escapeEnergy,
  escapeSpeed,
  gravityWell,
  kineticEnergy,
  makeParticle,
  pendulumPotential,
  periodInWell,
  smallOscillationPeriod,
  splineCurve,
  stepParticle,
  travelTime,
  type Curve,
  type ParticleState,
} from '@/lib/mechanics/energy';
import {
  INK,
  arrow,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { Key, Legend, clamp, dashedLine, useStepBudget } from './shared';

/**
 * The energy diagram: a potential-energy curve U(x), a horizontal line for the
 * total energy E, and a particle whose whole motion can be read off the two.
 * The motion is `stepParticle` (velocity Verlet), the period is `periodInWell`
 * or `travelTime` (quadrature), and the regions, equilibria and barrier tops
 * are `allowedRegions`, `equilibria` and `escapeEnergy` in lib/mechanics/energy.ts.
 * Nothing is renormalised: the measured energy is K + U from the running state.
 */

type PresetId = 'double' | 'well' | 'barrier' | 'hill' | 'pendulum' | 'earth';
type Kind = 'spline' | 'pendulum' | 'earth';

const PRESETS: { value: PresetId; label: string }[] = [
  { value: 'double', label: 'Double well' },
  { value: 'well', label: 'Single well' },
  { value: 'barrier', label: 'Well with a barrier' },
  { value: 'hill', label: 'A hill' },
  { value: 'pendulum', label: 'A pendulum' },
  { value: 'earth', label: 'Earth’s gravity' },
];

/** Control points for the curves the reader can reshape: x in metres, U in joules. */
const SHAPES: Record<'double' | 'well' | 'barrier' | 'hill', { points: Vec2[]; start: number; energy: number }> = {
  double: {
    points: [
      { x: 0, y: 28 },
      { x: 2.5, y: 3 },
      { x: 5, y: 12 },
      { x: 7.5, y: 5 },
      { x: 10, y: 28 },
    ],
    start: 2.6,
    energy: 9,
  },
  well: {
    points: [
      { x: 0, y: 28 },
      { x: 2.5, y: 10 },
      { x: 5, y: 2 },
      { x: 7.5, y: 10 },
      { x: 10, y: 28 },
    ],
    start: 5,
    energy: 14,
  },
  barrier: {
    points: [
      { x: 0, y: 28 },
      { x: 3, y: 3 },
      { x: 6.5, y: 16 },
      { x: 10, y: 7 },
    ],
    start: 3.2,
    energy: 10,
  },
  hill: {
    points: [
      { x: 0, y: 4 },
      { x: 5, y: 18 },
      { x: 10, y: 4 },
    ],
    start: 1,
    energy: 12,
  },
};

const PENDULUM_MASS = 1; // kg
const PENDULUM_LENGTH = 2; // m
const EARTH_SPAN = 6; // the picture runs out to this many Earth radii
const ESCAPE_SPEED = escapeSpeed(EARTH_MASS, EARTH_RADIUS);

interface System {
  kind: Kind;
  curve: Curve;
  /** The m in ½mv²: kg, or kg·m² when x is an angle. */
  inertia: number;
  wrap: boolean;
  /** Physics steps per second of real time, and the size of each, s. */
  rate: number;
  h: number;
  /** Energy axis, J. */
  eLo: number;
  eHi: number;
  /** Display units: multiply x and E by these. */
  xScale: number;
  eScale: number;
  eUnit: string;
  eDecimals: number;
  xTicks: number[];
  eTicks: number[];
  xLabel: string;
  showX: (x: number) => string;
  forceUnit: string;
  start: number;
  startEnergy: number;
  /** Lowest energy the line can be set to, just above the bottom of the curve. */
  minEnergy: number;
  /** Curve samples in display units, and the steepest slope, for drawing. */
  samples: [number, number][];
  steepest: number;
}

function buildSystem(id: PresetId, points: Vec2[]): System {
  let base: Omit<System, 'minEnergy' | 'samples' | 'steepest'>;
  if (id === 'pendulum') {
    base = {
      kind: 'pendulum',
      curve: pendulumPotential(PENDULUM_MASS, PENDULUM_LENGTH),
      inertia: PENDULUM_MASS * PENDULUM_LENGTH * PENDULUM_LENGTH,
      wrap: true,
      rate: 1000,
      h: 1e-3,
      eLo: 0,
      eHi: 60,
      xScale: 180 / Math.PI,
      eScale: 1,
      eUnit: 'J',
      eDecimals: 2,
      xTicks: [-180, -90, 0, 90, 180],
      eTicks: [0, 20, 40, 60],
      xLabel: 'angle from hanging straight down, degrees',
      showX: (x) => `${fixed((x * 180) / Math.PI, 0)}°`,
      forceUnit: 'N·m',
      start: 0,
      startEnergy: 20,
    };
  } else if (id === 'earth') {
    base = {
      kind: 'earth',
      curve: gravityWell(EARTH_MASS, EARTH_RADIUS, 1, EARTH_SPAN * EARTH_RADIUS),
      inertia: 1,
      wrap: false,
      rate: 600,
      h: 1,
      eLo: -70e6,
      eHi: 20e6,
      xScale: 1 / EARTH_RADIUS,
      eScale: 1e-6,
      eUnit: 'MJ',
      eDecimals: 2,
      xTicks: [1, 2, 3, 4, 5, 6],
      eTicks: [-60, -40, -20, 0, 20],
      xLabel: 'distance from the centre of the Earth, in Earth radii R',
      showX: (x) => `${fixed(x / EARTH_RADIUS, 2)} R`,
      forceUnit: 'N',
      start: EARTH_RADIUS,
      startEnergy: -25e6,
    };
  } else {
    base = {
      kind: 'spline',
      curve: splineCurve(points),
      inertia: 1,
      wrap: false,
      rate: 1000,
      h: 1e-3,
      eLo: 0,
      eHi: 30,
      xScale: 1,
      eScale: 1,
      eUnit: 'J',
      eDecimals: 2,
      xTicks: [0, 2, 4, 6, 8, 10],
      eTicks: [0, 10, 20, 30],
      xLabel: 'position x, m',
      showX: (x) => `${fixed(x, 2)} m`,
      forceUnit: 'N',
      start: SHAPES[id].start,
      startEnergy: SHAPES[id].energy,
    };
  }
  const { curve } = base;
  const samples: [number, number][] = [];
  let lowest = Infinity;
  let steepest = 0;
  const count = 300;
  for (let i = 0; i <= count; i++) {
    const x = i === count ? curve.xMax : curve.xMin + ((curve.xMax - curve.xMin) * i) / count;
    const u = curve.y(x);
    samples.push([x * base.xScale, u * base.eScale]);
    lowest = Math.min(lowest, u);
    steepest = Math.max(steepest, Math.abs(curve.dy(x)));
  }
  return { ...base, minEnergy: lowest + 0.002 * (base.eHi - base.eLo), samples, steepest };
}

/**
 * Where to put the particle for a given energy: where it is if U ≤ E there
 * (moving in the direction given), otherwise at rest on the nearest turning point.
 */
function settle(sys: System, energy: number, x: number, direction: number): { x: number; v: number } {
  const gap = energy - sys.curve.y(x);
  if (gap >= 0) return { x, v: direction * Math.sqrt((2 * gap) / sys.inertia) };
  let best = x;
  let distance = Infinity;
  for (const region of allowedRegions(sys.curve, energy)) {
    for (const edge of [region.from, region.to]) {
      if (Math.abs(edge - x) < distance) {
        distance = Math.abs(edge - x);
        best = edge;
      }
    }
  }
  return { x: best, v: 0 };
}

const MARGIN = { left: 50, right: 14, top: 104, bottom: 40 };
const BAND = 92; // height of the strip above the graph that shows the hill

type Drag = { kind: 'point'; index: number } | { kind: 'particle' } | { kind: 'energy' };

export function ReadingTheHill() {
  const [preset, setPreset] = useState<PresetId>('double');
  const [points, setPoints] = useState<Vec2[]>(SHAPES.double.points);
  const [energy, setEnergy] = useState(SHAPES.double.energy);
  /** Where the particle was last placed: it names the well the readouts describe. */
  const [anchor, setAnchor] = useState(SHAPES.double.start);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [showForce, setShowForce] = useState(true);
  const [showVelocity, setShowVelocity] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [frame, setFrame] = useState(0);

  const sys = useMemo(() => buildSystem(preset, points), [preset, points]);
  const particle = useRef<ParticleState | null>(null);
  if (particle.current === null) {
    const first = settle(sys, energy, anchor, 1);
    particle.current = makeParticle(first.x, first.v);
  }
  const reach = useRef(anchor);
  const gone = useRef<{ side: 'left' | 'right'; wait: number } | null>(null);
  const drag = useRef<Drag | null>(null);
  const budget = useStepBudget(1);

  /** Put the particle at x with total energy e in system s, and start the clocks again. */
  const put = (s: System, x: number, e: number, direction: number) => {
    const placed = settle(s, e, clamp(x, s.curve.xMin, s.curve.xMax), direction);
    particle.current = makeParticle(placed.x, placed.v);
    reach.current = placed.x;
    gone.current = null;
    setAnchor(placed.x);
    setFrame((f) => f + 1);
  };

  const advance = (steps: number) => {
    const p = particle.current as ParticleState;
    const { curve } = sys;
    for (let i = 0; i < steps; i++) {
      stepParticle(curve, p, sys.inertia, sys.h, sys.wrap);
      if (p.x > reach.current) reach.current = p.x;
      if (!sys.wrap && (p.x <= curve.xMin || p.x >= curve.xMax)) {
        gone.current = { side: p.x <= curve.xMin ? 'left' : 'right', wait: 0 };
        p.x = clamp(p.x, curve.xMin, curve.xMax);
        break;
      }
    }
    setFrame((f) => f + 1);
  };

  useAnimationLoop((dt) => {
    if (gone.current) {
      // Off the edge of the picture: pause for a moment, then send it in again.
      gone.current.wait += dt;
      if (gone.current.wait > 2) put(sys, sys.start, energy, 1);
      return;
    }
    advance(Math.min(4000, budget(dt * sys.rate * (slow ? 0.25 : 1))));
  }, running && !dragging);

  const p = particle.current;
  const { curve } = sys;
  const span = curve.xMax - curve.xMin;
  const potential = curve.y(p.x);
  const kinetic = kineticEnergy(sys.inertia, p.v);
  const slope = curve.dy(p.x);
  const left = gone.current;

  // --- What the diagram says, before anything moves --------------------------------------

  const reading = useMemo(() => {
    const regions = allowedRegions(curve, energy);
    const tolerance = 1e-6 * span;
    const region = regions.find((r) => anchor >= r.from - tolerance && anchor <= r.to + tolerance) ?? null;
    const rest = equilibria(curve);
    const inside = (x: number) => region !== null && x > region.from && x < region.to;
    const home =
      rest.filter((e) => e.stable && inside(e.x)).sort((a, b) => a.energy - b.energy)[0] ?? null;
    const crossed = rest.filter((e) => !e.stable && inside(e.x) && e.energy < energy);
    const barrier = sys.kind === 'earth' ? null : escapeEnergy(curve, home ? home.x : anchor);
    const bound = region !== null && !region.openLeft && !region.openRight && region.to > region.from;
    const turning = sys.wrap && region !== null && region.openLeft && region.openRight;
    const period = turning
      ? travelTime(curve, energy, curve.xMin, curve.xMax, sys.inertia)
      : bound && region
        ? periodInWell(curve, energy, (region.from + region.to) / 2, sys.inertia)
        : NaN;
    const small = home ? smallOscillationPeriod(curve, home.x, sys.inertia) : NaN;
    return { regions, region, rest, home, crossed, barrier, bound, turning, period, small };
  }, [curve, energy, anchor, span, sys.kind, sys.wrap, sys.inertia]);
  const { regions, region, home, crossed, barrier, bound, turning, period, small } = reading;

  // --- Drawing ---------------------------------------------------------------------------

  const plotFor = (width: number, height: number) =>
    makePlot(
      width,
      height,
      [curve.xMin * sys.xScale, curve.xMax * sys.xScale],
      [sys.eLo * sys.eScale, sys.eHi * sys.eScale],
      MARGIN,
    );

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      const px = (x: number) => plot.x(x * sys.xScale);
      const py = (e: number) => plot.y(e * sys.eScale);
      const xLeft = plot.left;
      const xRight = plot.left + plot.width;

      // --- The strip on top: the same shape as a real hill, or the pendulum itself ---------
      if (sys.kind === 'pendulum') {
        const cx = (xLeft + xRight) / 2;
        const cy = 48;
        const rod = 34;
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rod, 0, 2 * Math.PI);
        ctx.stroke();
        const bx = cx + rod * Math.sin(p.x);
        const by = cy + rod * Math.cos(p.x);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(bx, by);
        ctx.stroke();
        disc(ctx, cx, cy, 2.5, INK.text);
        disc(ctx, bx, by, 6.5, INK.body);
        label(ctx, 'the pendulum itself: a 1 kg bob on a 2 m rod', xLeft, 12, INK.dim);
      } else {
        const hy = (e: number) => BAND - 8 - ((e - sys.eLo) / (sys.eHi - sys.eLo)) * (BAND - 30);
        ctx.beginPath();
        sys.samples.forEach(([xd, ed], i) => {
          const x = plot.x(xd);
          const y = hy(ed / sys.eScale);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.lineTo(xRight, BAND);
        ctx.lineTo(xLeft, BAND);
        ctx.closePath();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
        ctx.fill();
        if (!left) disc(ctx, px(p.x), hy(potential) - 6, 6, INK.body);
        label(
          ctx,
          sys.kind === 'earth' ? 'the same curve drawn as a hill to climb' : 'a hill of the same shape, height U/mg',
          xLeft,
          12,
          INK.dim,
        );
      }
      label(
        ctx,
        sys.kind === 'earth' ? `t = ${fixed(p.t / 60, 1)} min` : `t = ${fixed(p.t, 1)} s`,
        xRight,
        12,
        INK.dim,
        'right',
      );

      // --- The energy diagram --------------------------------------------------------------
      drawAxes(ctx, plot, sys.xTicks, sys.eTicks, {
        xLabel: sys.xLabel,
        yLabel: `energy, ${sys.eUnit}`,
        fmtX: (v) => (v < 0 ? `−${-v}` : String(v)),
        fmtY: (v) => (v < 0 ? `−${-v}` : String(v)),
      });

      // Forbidden stretches, where the curve is above the line.
      let cursor = curve.xMin;
      let widest: [number, number] = [0, 0];
      const grey = (from: number, to: number) => {
        if (to - from <= 0) return;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.13)';
        ctx.fillRect(px(from), plot.top, px(to) - px(from), plot.height);
        if (to - from > widest[1] - widest[0]) widest = [from, to];
      };
      for (const r of regions) {
        grey(cursor, r.from);
        cursor = r.to;
      }
      grey(cursor, curve.xMax);
      if (px(widest[1]) - px(widest[0]) > 124) {
        label(ctx, 'forbidden: U > E', (px(widest[0]) + px(widest[1])) / 2, plot.top + 12, INK.dim, 'center');
      }

      // Allowed stretches: the gap between the line and the curve is room for kinetic energy.
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      for (const r of regions) {
        if (r.to <= r.from) continue;
        ctx.beginPath();
        ctx.moveTo(px(r.from), py(energy));
        const n = 48;
        for (let i = 0; i <= n; i++) {
          const x = r.from + ((r.to - r.from) * i) / n;
          ctx.lineTo(px(x), py(curve.y(x)));
        }
        ctx.lineTo(px(r.to), py(energy));
        ctx.closePath();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.10)';
        ctx.fill();
      }
      ctx.restore();

      drawCurve(ctx, plot, sys.samples, INK.potential, 2.5);
      label(ctx, 'U', xLeft + 8, clamp(py(curve.y(curve.xMin)) + 14, plot.top + 26, plot.top + plot.height - 10), INK.potential);

      // Equilibria: valley bottoms filled, hilltops open with their energy.
      for (const e of reading.rest) {
        const ex = px(e.x);
        const ey = py(e.energy);
        if (ey < plot.top || ey > plot.top + plot.height) continue;
        if (e.stable) {
          disc(ctx, ex, ey, 4, INK.potential);
          label(ctx, 'stable', ex, ey + 13, INK.dim, 'center');
        } else {
          dashedLine(ctx, Math.max(xLeft, ex - 34), ey, Math.min(xRight, ex + 34), ey, INK.exact, 1.5, [4, 3]);
          disc(ctx, ex, ey, 4.5, INK.background);
          ctx.strokeStyle = INK.potential;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ex, ey, 4.5, 0, 2 * Math.PI);
          ctx.stroke();
          label(
            ctx,
            `unstable, ${fixed(e.energy * sys.eScale, sys.eDecimals)} ${sys.eUnit}`,
            clamp(ex, xLeft + 62, xRight - 62),
            ey - 13,
            INK.exact,
            'center',
          );
        }
      }
      if (sys.kind === 'earth') {
        dashedLine(ctx, xLeft, py(0), xRight, py(0), INK.exact, 1.5);
        label(ctx, 'escape energy: U rises to 0 far away', xRight - 6, py(0) - 10, INK.exact, 'right');
      }

      // The total energy: a level line, heavy where the particle is allowed to be.
      const ye = py(energy);
      ctx.strokeStyle = INK.conservedSoft;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xLeft, ye);
      ctx.lineTo(xRight, ye);
      ctx.stroke();
      for (const r of regions) {
        ctx.strokeStyle = INK.conserved;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px(r.from), ye);
        ctx.lineTo(px(r.to), ye);
        ctx.stroke();
        if (!r.openLeft) disc(ctx, px(r.from), ye, 4, INK.conserved);
        if (!r.openRight) disc(ctx, px(r.to), ye, 4, INK.conserved);
      }
      label(
        ctx,
        `E = ${fixed(energy * sys.eScale, sys.eDecimals)} ${sys.eUnit}  (drag up or down)`,
        xRight - 6,
        ye - 11 < plot.top + 22 ? ye + 12 : ye - 11,
        INK.conserved,
        'right',
      );

      if (sys.kind === 'spline') {
        points.forEach((point) => {
          disc(ctx, px(point.x), py(point.y), 5.5, INK.background);
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px(point.x), py(point.y), 5.5, 0, 2 * Math.PI);
          ctx.stroke();
        });
      }

      // The particle: on the curve, with its kinetic energy as the bar up to the line.
      if (left) {
        label(
          ctx,
          sys.kind === 'earth' && left.side === 'left' ? 'back on the ground' : 'off the picture',
          left.side === 'left' ? xLeft + 8 : xRight - 8,
          ye + 14,
          INK.body,
          left.side === 'left' ? 'left' : 'right',
        );
        return;
      }
      const x = px(p.x);
      const yu = py(potential);
      const yk = py(potential + kinetic);
      ctx.fillStyle = INK.kinetic;
      ctx.fillRect(x - 3, Math.min(yu, yk), 6, Math.abs(yu - yk));
      if (Math.abs(yu - yk) > 26) label(ctx, 'K', x + 8, (yu + yk) / 2, INK.kinetic);
      if (showForce && sys.steepest > 0) {
        arrow(ctx, x, yu, (-slope / sys.steepest) * 64, 0, INK.force, 3);
      }
      if (showVelocity) {
        const fastest = Math.sqrt((2 * (sys.eHi - sys.minEnergy)) / sys.inertia);
        arrow(ctx, x, yk, (p.v / fastest) * 70, 0, INK.velocity, 2.5);
      }
      disc(ctx, x, yu, 6.5, INK.body);
      disc(ctx, x, yk, 4, INK.background);
      ctx.strokeStyle = INK.body;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, yk, 4, 0, 2 * Math.PI);
      ctx.stroke();
    },
    [frame, sys, energy, reading, showForce, showVelocity, points],
  );

  // --- Pointer ---------------------------------------------------------------------------

  const locate = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [mx, my] = pointerPos(e);
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const x = plot.xInv(mx) / sys.xScale;
    const eLevel = sys.eHi - ((my - plot.top) / plot.height) * (sys.eHi - sys.eLo);
    const near = (wx: number, we: number, r: number) =>
      Math.hypot(plot.x(wx * sys.xScale) - mx, plot.y(we * sys.eScale) - my) < r;
    return { x, eLevel, near, inGraph: my > plot.top - 6 };
  };

  const changeEnergy = (next: number, s: System = sys) => {
    const e = clamp(next, s.minEnergy, s.eHi);
    const q = particle.current as ParticleState;
    setEnergy(e);
    put(s, gone.current ? s.start : q.x, e, q.v < 0 ? -1 : 1);
  };

  const moveParticle = (x: number) => {
    const inset = 1e-3 * span;
    const target = clamp(x, curve.xMin + inset, curve.xMax - inset);
    if (curve.y(target) > energy) return; // forbidden ground: the particle cannot be put there with this energy
    put(sys, target, energy, (particle.current as ParticleState).v < 0 ? -1 : 1);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, eLevel, near, inGraph } = locate(e);
    if (!inGraph) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const index = sys.kind === 'spline' ? points.findIndex((point) => near(point.x, point.y, 16)) : -1;
    if (index >= 0) drag.current = { kind: 'point', index };
    else if (!gone.current && (near(p.x, potential, 20) || near(p.x, potential + kinetic, 14))) {
      drag.current = { kind: 'particle' };
    } else {
      drag.current = { kind: 'energy' };
      changeEnergy(eLevel);
    }
    setDragging(true);
    if (drag.current.kind === 'particle') moveParticle(x);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const { x, eLevel } = locate(e);
    if (d.kind === 'energy') changeEnergy(eLevel);
    else if (d.kind === 'particle') moveParticle(x);
    else {
      const i = d.index;
      const last = points.length - 1;
      const nx = i === 0 ? points[0].x : i === last ? points[last].x : clamp(x, points[i - 1].x + 0.8, points[i + 1].x - 0.8);
      const next = points.map((point, j) => (j === i ? { x: nx, y: clamp(eLevel, 1, 29) } : point));
      setPoints(next);
      changeEnergy(energy, buildSystem(preset, next));
    }
  };

  const onPointerUp = () => {
    if (drag.current) setRunning(true);
    drag.current = null;
    setDragging(false);
  };

  const choosePreset = (id: PresetId) => {
    const shape = id === 'pendulum' || id === 'earth' ? null : SHAPES[id];
    const nextPoints = shape ? shape.points : points;
    const next = buildSystem(id, nextPoints);
    setPreset(id);
    setPoints(nextPoints);
    setEnergy(next.startEnergy);
    put(next, next.start, next.startEnergy, 1);
    setRunning(true);
  };

  const tops = reading.rest.filter((e) => !e.stable);
  const valleys = reading.rest.filter((e) => e.stable);
  const nearest = (list: typeof tops) =>
    list.reduce<(typeof tops)[number] | null>(
      (best, e) => (best === null || Math.abs(e.x - p.x) < Math.abs(best.x - p.x) ? e : best),
      null,
    );

  const nudgeInValley = () => {
    const valley = home ?? nearest(valleys);
    if (!valley) return;
    const e = clamp(valley.energy + 0.02 * (sys.eHi - sys.eLo), sys.minEnergy, sys.eHi);
    setEnergy(e);
    put(sys, valley.x, e, 1);
    setRunning(true);
  };

  const balanceOnTop = () => {
    const top = nearest(tops);
    if (!top) return;
    // Not quite balanced: one part in ten thousand of the energy scale too much.
    const e = top.energy + 1e-4 * (sys.eHi - sys.eLo);
    setEnergy(e);
    put(sys, top.x, e, 1);
    setRunning(true);
  };

  // --- Readouts --------------------------------------------------------------------------

  const showE = (value: number, decimals = sys.eDecimals) => `${fixed(value * sys.eScale, decimals)} ${sys.eUnit}`;
  const groundEnergy = curve.y(curve.xMin);
  const launchSpeed = Math.sqrt((2 * Math.max(0, energy - groundEnergy)) / sys.inertia);
  const turnsAt = region && !region.openRight ? region.to : null;

  let message: React.ReactNode;
  if (sys.kind === 'earth') {
    message =
      energy >= 0 ? (
        <>
          The line is above zero, so it never meets the curve again: thrown straight up at{' '}
          {fixed(launchSpeed / 1000, 2)} km/s, faster than the escape speed of {fixed(ESCAPE_SPEED / 1000, 2)} km/s, the
          kilogram keeps going for ever. The gap E − U never closes, so it never stops.
        </>
      ) : turnsAt !== null ? (
        <>
          Thrown straight up at {fixed(launchSpeed / 1000, 2)} km/s, the kilogram climbs until the line meets the
          curve at {sys.showX(turnsAt)} from the centre, then falls back. Highest point reached so far:{' '}
          {sys.showX(reach.current)}. Escape needs E = 0, which is {fixed(ESCAPE_SPEED / 1000, 2)} km/s at the ground.
        </>
      ) : (
        <>
          At {fixed(launchSpeed / 1000, 2)} km/s the kilogram leaves the picture, but E is still below zero: somewhere
          beyond six Earth radii the line meets the curve and it falls back. Escape needs{' '}
          {fixed(ESCAPE_SPEED / 1000, 2)} km/s.
        </>
      );
  } else if (sys.kind === 'pendulum') {
    message = turning ? (
      <>
        Above {barrier ? showE(barrier.energy) : 'the top'}, which is 2mgl, the pendulum goes over the top and keeps
        turning the same way, once every {fixed(period, 3)} s. It is slowest at the top, where E − U is smallest.
      </>
    ) : (
      <>
        The pendulum swings out to {region ? sys.showX(region.to) : '—'} each side and back in {fixed(period, 3)} s.
        Very small swings take {fixed(small, 3)} s whatever their size; larger ones take longer, and just below{' '}
        {barrier ? showE(barrier.energy) : 'the top'} the bob almost balances upside down.
      </>
    );
  } else if (bound && crossed.length > 0) {
    message = (
      <>
        The line is above the barrier top at {showE(crossed[0].energy)}, so the particle visits both sides. Watch it
        slow to a crawl going over, where E − U is smallest; one round trip takes {fixed(period, 3)} s.
      </>
    );
  } else if (bound && region) {
    message = (
      <>
        Trapped between the turning points at {sys.showX(region.from)} and {sys.showX(region.to)}, where the line
        meets the curve and the kinetic energy runs out. One oscillation takes {fixed(period, 3)} s
        {Number.isFinite(small) ? `; very small ones in this well take ${fixed(small, 3)} s` : ''}.{' '}
        {barrier
          ? `To get over the barrier on the ${barrier.side} it needs ${showE(barrier.energy)}.`
          : 'The walls go on rising past the edge of the picture, so nothing shown here frees it.'}
      </>
    );
  } else if (region && region.openLeft && region.openRight) {
    message = (
      <>
        The line clears the whole curve, so the particle is never turned round: it slows over the high ground, speeds
        up over the low, and leaves the picture.
      </>
    );
  } else {
    message = (
      <>
        Nothing turns the particle round on the {region && region.openLeft ? 'left' : 'right'}, so the motion is
        unbound: it goes as far as the line allows, turns where the line meets the curve, and leaves the picture.
        {barrier ? ` Getting over the top takes ${showE(barrier.energy)}.` : ''}
      </>
    );
  }

  const energyStats = (
    <>
      <DemoStat
        value={showE(kinetic + potential, 4)}
        label="total energy measured from the motion, K + U"
        tone="emerald"
      />
      <DemoStat value={showE(kinetic)} label="kinetic energy now: the gap E − U" tone="amber" />
      <DemoStat
        value={`${fixed(-slope, 2)} ${sys.forceUnit}`}
        label={
          sys.kind === 'pendulum'
            ? 'turning force (torque) now: minus the slope of the curve'
            : 'force now: minus the slope of the curve'
        }
        tone="rose"
      />
    </>
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="h-[390px] w-full cursor-pointer touch-none sm:h-[430px]"
        role="img"
        aria-label={`Energy diagram: a potential energy curve with a total energy line at ${showE(energy)}. The particle is at ${sys.showX(p.x)} with ${showE(kinetic)} of kinetic energy.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <DemoControls>
        <OptionGroup options={PRESETS} value={preset} onValueChange={choosePreset} aria-label="Shape of the potential energy" />

        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              if (!gone.current) advance(Math.round(0.05 * sys.rate));
            }}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              put(sys, sys.start, energy, 1);
              setRunning(true);
            }}
          >
            Start again
          </ActionButton>
          <ActionButton onClick={nudgeInValley} disabled={valleys.length === 0}>
            A small push in the valley
          </ActionButton>
          <ActionButton onClick={balanceOnTop} disabled={tops.length === 0}>
            Balance on the hilltop
          </ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow}>
            Slow motion ×¼
          </ToggleButton>
          <ToggleButton pressed={showForce} onPressedChange={setShowForce} tone="rose">
            Force
          </ToggleButton>
          <ToggleButton pressed={showVelocity} onPressedChange={setShowVelocity} tone="blue">
            Velocity
          </ToggleButton>
        </div>

        <LabeledSlider
          label="Total energy E"
          value={energy * sys.eScale}
          displayValue={showE(energy)}
          min={Math.ceil(sys.minEnergy * sys.eScale * 10) / 10}
          max={sys.eHi * sys.eScale}
          step={0.1}
          onValueChange={(v) => changeEnergy(v / sys.eScale)}
          tone="emerald"
        />

        {sys.kind === 'earth' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {energyStats}
            <DemoStat value={`${fixed(launchSpeed / 1000, 2)} km/s`} label="speed at the ground for this energy" tone="orange" />
            <DemoStat
              value={`${fixed(ESCAPE_SPEED / 1000, 2)} km/s`}
              label="escape speed from G, M and R: √(2GM/R)"
              tone="teal"
            />
            <DemoStat
              value={turnsAt !== null ? sys.showX(turnsAt) : energy >= 0 ? 'never' : 'beyond 6 R'}
              label={`where it turns round, read off the diagram; reached so far ${sys.showX(reach.current)}`}
              tone="teal"
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {energyStats}
            <DemoStat
              value={Number.isFinite(period) ? `${fixed(period, 4)} s` : '—'}
              label={turning ? 'time for one full turn, computed from the curve' : 'period at this energy, computed from the curve'}
              tone="teal"
            />
            <DemoStat
              value={p.period === null ? '—' : `${fixed(p.period, 4)} s`}
              label={turning ? 'time for one full turn, timed from the motion' : 'period timed from the motion'}
              tone="orange"
            />
            <DemoStat
              value={Number.isFinite(small) ? `${fixed(small, 4)} s` : '—'}
              label="period of very small swings in this well"
              tone="cyan"
            />
          </div>
        )}

        <DemoCallout tone={left ? 'rose' : undefined}>
          {left && sys.kind !== 'earth' ? (
            <>
              The particle has left the picture on the {left.side} and nothing there turns it round: at this
              energy the motion is unbound. It will be sent in again in a moment.
            </>
          ) : (
            message
          )}
        </DemoCallout>

        <Legend>
          <Key colour={INK.potential}>potential energy U; filled dot stable, open dot unstable</Key>
          <Key colour={INK.conserved}>total energy E, heavy where motion is allowed</Key>
          <Key colour={INK.kinetic}>kinetic energy, E − U</Key>
          <Key colour={INK.body}>the particle</Key>
          <Key colour={INK.force}>force</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.exact} dashed>
            barrier top or escape energy
          </Key>
        </Legend>
        <DemoNote>
          Drag anywhere on the graph to move the energy line, drag the particle sideways to put it somewhere else, and
          drag the open circles to reshape the curve. The particle moves along x only, with no friction, so E stays
          put; the motion is stepped by velocity Verlet (1 ms steps, or 1 s steps played 600 times faster for the
          Earth) and the energy is never corrected. The hill in the strip above has the same turning points and
          equilibria, but a bead on a real hill also moves up and down, so its timing differs a little. The first four
          curves are for a 1 kg particle. The pendulum is a 1 kg point bob on a rigid, massless 2 m rod with no air.
          The Earth curve is for 1 kg moving straight up or down with no air and no rotation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
