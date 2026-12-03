'use client';

import React from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  type WorkedSystem,
  cartSystem,
  hoopCriticalRate,
  hoopEffectivePotential,
  hoopRestAngle,
  hoopSmallFrequency,
  hoopSystem,
  orbitSystem,
  pendulumSystem,
  springPendulumSystem,
  twoToOneStiffness,
} from '@/lib/mechanics/action';
import { G_EARTH } from '@/lib/mechanics/integrators';
import type { Vec2 } from '@/lib/mechanics/vec';
import { INK, disc, drawAxes, label, makePlot } from '../shared/canvas';
import { DEG, clamp, line, plotCurve, polyline, ring } from './shared';

/**
 * The five systems of "Any Coordinates You Like": how each is set up, drawn,
 * dragged and described. The physics is in lib/mechanics/action.ts.
 */

type Params = Record<string, number>;
export type SystemId = 'pendulum' | 'hoop' | 'cart' | 'spring' | 'planet';

export interface View {
  cx: number;
  cy: number;
  scale: number;
}

interface Readout {
  value: string;
  label: string;
  tone?: 'orange' | 'teal' | 'emerald' | 'rose' | 'cyan' | 'amber' | 'purple';
}

interface Moment {
  t: number;
  y: ArrayLike<number>;
  bodies: Vec2[];
  params: Params;
}

interface SystemSpec {
  name: string;
  coordinates: React.ReactNode;
  kinetic: React.ReactNode;
  potential: React.ReactNode;
  equation: React.ReactNode;
  moral: React.ReactNode;
  defaults: Params;
  sliders: { key: string; name: string; min: number; max: number; step: number; unit: string; decimals: number; restart?: boolean }[];
  switches?: { key: string; name: string }[];
  actions?: { name: string; apply: (params: Params) => Params }[];
  build: (params: Params) => WorkedSystem;
  start: (params: Params) => { q: number[]; v: number[] };
  view: (width: number, height: number, params: Params) => View;
  /** Seconds (or years) of motion per second on screen. */
  rate: number;
  unit: { length: string; time: string; energy: string };
  /** What the chart below the picture shows. */
  series: { name: string; unit: string; value: (y: ArrayLike<number>) => number }[];
  forceName: string;
  forceScale: number;
  velocityScale: number;
  /** Lowest potential energy, so the bar starts at zero; null to use the lowest seen. */
  floor: (params: Params) => number | null;
  scene: (ctx: CanvasRenderingContext2D, view: View, moment: Moment) => void;
  /** Where a point of the system's plane appears, if not at itself. */
  project?: (p: Vec2, t: number, params: Params) => Vec2;
  /** The coordinates for a body dragged to p; body is its index. */
  drag: (p: Vec2, body: number, q: number[], params: Params) => { q: number[]; v: number[] };
  readouts: (moment: Moment, momenta: number[]) => Readout[];
  /** Replaces the chart of coordinates against time. */
  chart?: (ctx: CanvasRenderingContext2D, width: number, height: number, moment: Moment) => void;
  chartLabel?: string;
}

const g = G_EARTH;
const px = (view: View, p: Vec2): [number, number] => [view.cx + p.x * view.scale, view.cy - p.y * view.scale];

/** A coil spring between two screen points. */
function coil(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  const length = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / length;
  const uy = (y1 - y0) / length;
  const points: [number, number][] = [[x0, y0]];
  for (let i = 0; i < 20; i++) {
    const along = length * (0.06 + (0.88 * (i + 0.5)) / 20);
    const side = i % 2 ? 7 : -7;
    points.push([x0 + ux * along - uy * side, y0 + uy * along + ux * side]);
  }
  points.push([x1, y1]);
  polyline(ctx, points, INK.text, 1.5);
}

const pendulum: SystemSpec = {
  name: 'Pendulum',
  coordinates: <>One: the angle θ from straight down. The rod’s length is built in, so there is nothing else to say.</>,
  kinetic: (
    <>
      T = ½ m l<sup>2</sup> θ̇<sup>2</sup>
    </>
  ),
  potential: <>V = −m g l cos θ</>,
  equation: <>θ̈ = −(g/l) sin θ</>,
  moral: (
    <>
      Newton needs the tension in the rod (the rose arrow), an unknown force that changes at every instant. In Lagrange’s
      method it never appears.
    </>
  ),
  defaults: { l: 1.5, m: 1 },
  sliders: [
    { key: 'l', name: 'Length', min: 0.5, max: 2, step: 0.05, unit: 'm', decimals: 2 },
    { key: 'm', name: 'Mass of the bob', min: 0.2, max: 4, step: 0.2, unit: 'kg', decimals: 1 },
  ],
  build: ({ l, m }) => pendulumSystem({ m, l, g }),
  start: () => ({ q: [75 * DEG], v: [0] }),
  view: (w, h) => ({ cx: w / 2, cy: h / 2, scale: 76 }),
  rate: 1,
  unit: { length: 'm', time: 's', energy: 'J' },
  series: [{ name: 'angle θ', unit: '°', value: (y) => y[0] / DEG }],
  forceName: 'Tension in the rod',
  forceScale: 3,
  velocityScale: 14,
  floor: ({ m, l }) => -m * g * l,
  scene: (ctx, view, { bodies, params }) => {
    const [x, y] = px(view, bodies[0]);
    ring(ctx, view.cx, view.cy, params.l * view.scale, INK.grid, 1);
    line(ctx, view.cx, view.cy, view.cx, view.cy + params.l * view.scale + 10, INK.muted, 1, [3, 4]);
    line(ctx, view.cx, view.cy, x, y, INK.text, 2);
    disc(ctx, view.cx, view.cy, 3, INK.text);
  },
  drag: (p) => ({ q: [Math.atan2(p.x, -p.y)], v: [0] }),
  readouts: ({ y }) => [{ value: `${fixed(y[0] / DEG, 1)}°`, label: 'the one coordinate, θ', tone: 'orange' }],
};

const hoop: SystemSpec = {
  name: 'Bead on a spinning hoop',
  coordinates: <>One: the angle θ of the bead from the bottom of the hoop. A motor turns the hoop steadily at ω about its vertical diameter.</>,
  kinetic: (
    <>
      T = ½ m R<sup>2</sup> (θ̇<sup>2</sup> + ω<sup>2</sup> sin<sup>2</sup>θ)
    </>
  ),
  potential: <>V = −m g R cos θ</>,
  equation: (
    <>
      θ̈ = ω<sup>2</sup> sin θ cos θ − (g/R) sin θ
    </>
  ),
  moral: (
    <>
      Slow spin: the bottom is the only place to rest. Past ω<sub>c</sub> = √(g/R) the bottom becomes a hilltop and the bead
      leaves it for cos θ = g/(Rω<sup>2</sup>), on one side or the other. T + V is not conserved, because the motor does work;
      the conserved quantity is θ̇ ∂L/∂θ̇ − L.
    </>
  ),
  defaults: { omega: 4.4, R: 1, m: 1, friction: 0, room: 0 },
  sliders: [
    { key: 'omega', name: 'Spin rate ω', min: 0, max: 8, step: 0.05, unit: 'rad/s', decimals: 2 },
    { key: 'R', name: 'Radius of the hoop', min: 0.5, max: 1.3, step: 0.05, unit: 'm', decimals: 2 },
  ],
  switches: [
    { key: 'room', name: 'Watch from the room' },
    { key: 'friction', name: 'Let friction settle the bead' },
  ],
  build: ({ m, R, omega }) => hoopSystem({ m, R, g, omega }),
  start: () => ({ q: [8 * DEG], v: [0] }),
  view: (w, h) => ({ cx: w / 2, cy: h / 2 - 6, scale: 98 }),
  rate: 1,
  unit: { length: 'm', time: 's', energy: 'J' },
  series: [{ name: 'angle θ', unit: '°', value: (y) => y[0] / DEG }],
  forceName: 'Push of the hoop',
  forceScale: 2,
  velocityScale: 12,
  floor: ({ m, R }) => -m * g * R,
  scene: (ctx, view, { t, params }) => {
    const r = params.R * view.scale;
    const turn = params.room ? Math.cos(params.omega * t) : 1;
    line(ctx, view.cx, view.cy - r - 20, view.cx, view.cy + r + 20, INK.muted, 1, [4, 4]);
    ctx.save();
    ctx.strokeStyle = INK.text;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(view.cx, view.cy, Math.max(0.5, Math.abs(r * turn)), r, 0, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
    const rest = hoopRestAngle({ m: 1, R: params.R, g, omega: params.omega });
    for (const side of rest > 0 ? [-1, 1] : [1]) {
      ring(ctx, view.cx + side * r * Math.sin(rest) * turn, view.cy + r * Math.cos(rest), 12, INK.exact, 2, [3, 3]);
    }
    if (rest > 0) ring(ctx, view.cx, view.cy + r, 5, INK.heat, 1.5);
    label(ctx, 'predicted rest', 10, 16, INK.exact);
    if (rest > 0) label(ctx, 'bottom: unstable', 10, 32, INK.heat);
  },
  project: (p, t, { room, omega }) => ({ x: room ? p.x * Math.cos(omega * t) : p.x, y: p.y }),
  drag: (p) => ({ q: [Math.atan2(p.x, -p.y)], v: [0] }),
  readouts: ({ y, params }) => {
    const h = { m: params.m, R: params.R, g, omega: params.omega };
    const rest = hoopRestAngle(h);
    return [
      { value: `${fixed(hoopCriticalRate(h), 3)} rad/s`, label: 'critical spin rate √(g/R)', tone: 'teal' },
      { value: `${fixed(rest / DEG, 2)}°`, label: rest > 0 ? 'predicted rest: arccos(g/Rω²)' : 'predicted rest: the bottom', tone: 'teal' },
      { value: `${fixed(y[0] / DEG, 1)}°`, label: 'the bead now, θ', tone: 'orange' },
      { value: hoopSmallFrequency(h) < 0.05 ? 'very slow' : `${fixed((2 * Math.PI) / hoopSmallFrequency(h), 2)} s`, label: 'period of small swings about rest', tone: 'teal' },
    ];
  },
  chartLabel: 'Left: the effective potential against angle, with one well or two. Right: the resting angle against spin rate, forking at the critical rate.',
  chart: (ctx, width, height, { y, params }) => {
    const h = { m: params.m, R: params.R, g, omega: params.omega };
    const half = width / 2;
    const pts: [number, number][] = [];
    for (let d = -180; d <= 180; d += 3) pts.push([d, hoopEffectivePotential(h, d * DEG)]);
    const lowest = Math.min(...pts.map((p) => p[1]));
    const highest = Math.max(...pts.map((p) => p[1]));
    const plot = makePlot(half, height, [-180, 180], [lowest - 2, highest + 2], { left: 34, right: 10, top: 24, bottom: 40 });
    drawAxes(ctx, plot, [-180, -90, 0, 90, 180], [0], { xLabel: 'angle θ (degrees)', fmtX: (v) => fixed(v, 0) });
    label(ctx, 'effective potential (J)', 8, 12, INK.potential);
    plotCurve(ctx, plot, pts, INK.potential, 2);
    const wrapped = (((y[0] / DEG + 180) % 360) + 360) % 360 - 180;
    disc(ctx, plot.x(wrapped), plot.y(hoopEffectivePotential(h, y[0])), 6, INK.body);
    ctx.save();
    ctx.translate(half, 0);
    const fork = makePlot(half, height, [0, 8], [-95, 95], { left: 36, right: 10, top: 24, bottom: 40 });
    drawAxes(ctx, fork, [0, 2, 4, 6, 8], [-90, 0, 90], { xLabel: 'spin rate (rad/s)', fmtY: (v) => fixed(v, 0) });
    label(ctx, 'resting angle (°)', 8, 12, INK.exact);
    const critical = hoopCriticalRate(h);
    plotCurve(ctx, fork, [[0, 0], [critical, 0]], INK.exact, 2.5);
    plotCurve(ctx, fork, [[critical, 0], [8, 0]], INK.heat, 1.5, [4, 4]);
    for (const side of [-1, 1]) {
      const branch: [number, number][] = [];
      for (let i = 0; i <= 80; i++) {
        const omega = critical + ((8 - critical) * i * i) / 6400;
        branch.push([omega, (side * hoopRestAngle({ ...h, omega })) / DEG]);
      }
      plotCurve(ctx, fork, branch, INK.exact, 2.5);
    }
    line(ctx, fork.x(params.omega), fork.top, fork.x(params.omega), fork.top + fork.height, INK.muted, 1, [3, 3]);
    disc(ctx, fork.x(params.omega), fork.y(clamp(wrapped, -95, 95)), 6, INK.body);
    ctx.restore();
  },
};

const cartCentre = ({ bodies, params }: Moment) => (params.M * bodies[0].x + params.m * bodies[1].x) / (params.M + params.m);

const cart: SystemSpec = {
  name: 'Pendulum on a cart',
  coordinates: <>Two: the cart’s position x along the rail and the angle θ of the pendulum.</>,
  kinetic: (
    <>
      T = ½ (M + m) ẋ<sup>2</sup> + m l ẋ θ̇ cos θ + ½ m l<sup>2</sup> θ̇<sup>2</sup>
    </>
  ),
  potential: <>V = −m g l cos θ</>,
  equation: (
    <>
      (M + m) ẋ + m l θ̇ cos θ = constant
      <br />
      l θ̈ + ẍ cos θ = −g sin θ
    </>
  ),
  moral: (
    <>
      L contains ẋ but not x, so the first equation says at once that something stays constant: the total horizontal momentum.
      Here it is zero, and the centre of mass (green) never moves sideways while the cart recoils.
    </>
  ),
  defaults: { M: 2, m: 1, l: 1.4 },
  sliders: [
    { key: 'M', name: 'Mass of the cart', min: 0.5, max: 8, step: 0.5, unit: 'kg', decimals: 1 },
    { key: 'm', name: 'Mass of the bob', min: 0.5, max: 4, step: 0.5, unit: 'kg', decimals: 1 },
    { key: 'l', name: 'Length', min: 0.6, max: 1.7, step: 0.1, unit: 'm', decimals: 1 },
  ],
  build: ({ M, m, l }) => cartSystem({ M, m, l, g }),
  start: ({ M, m, l }) => ({ q: [-(m * l * Math.sin(80 * DEG)) / (M + m), 80 * DEG], v: [0, 0] }),
  view: (w, h) => ({ cx: w / 2, cy: h * 0.42, scale: Math.min(84, w / 4.6) }),
  rate: 1,
  unit: { length: 'm', time: 's', energy: 'J' },
  series: [
    { name: 'cart x', unit: 'm', value: (y) => y[0] },
    { name: 'angle θ', unit: '°', value: (y) => y[1] / DEG },
  ],
  forceName: 'Tension in the rod',
  forceScale: 3,
  velocityScale: 14,
  floor: ({ m, l }) => -m * g * l,
  scene: (ctx, view, moment) => {
    const { bodies } = moment;
    const [cx, cy] = px(view, bodies[0]);
    const [bx, by] = px(view, bodies[1]);
    line(ctx, 0, cy + 13, view.cx * 2, cy + 13, INK.axis, 2);
    ctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
    ctx.strokeStyle = INK.body;
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 26, cy - 12, 52, 20);
    ctx.strokeRect(cx - 26, cy - 12, 52, 20);
    disc(ctx, cx - 15, cy + 9, 4, INK.text);
    disc(ctx, cx + 15, cy + 9, 4, INK.text);
    line(ctx, cx, cy, bx, by, INK.text, 2);
    const c = view.cx + cartCentre(moment) * view.scale;
    line(ctx, c, 14, c, view.cy * 2.3, INK.conserved, 1.5, [5, 4]);
    label(ctx, 'centre of mass', c + 6, 14, INK.conserved);
  },
  drag: (p, body, q) =>
    body === 0
      ? { q: [clamp(p.x, -1.2, 1.2), q[1]], v: [0, 0] }
      : { q: [q[0], Math.atan2(p.x - q[0], -p.y)], v: [0, 0] },
  readouts: (moment, momenta) => [
    { value: `${fixed(moment.y[0], 3)} m`, label: 'cart position x', tone: 'orange' },
    { value: `${fixed(cartCentre(moment), 6)} m`, label: 'centre of mass, sideways', tone: 'emerald' },
    { value: `${fixed(Math.abs(momenta[0]) < 5e-9 ? 0 : momenta[0], 6)} kg·m/s`, label: 'total horizontal momentum ∂L/∂ẋ', tone: 'emerald' },
  ],
};

const springRest = ({ m, k, l0 }: Params) => l0 + (m * g) / k;

const spring: SystemSpec = {
  name: 'Spring pendulum',
  coordinates: <>Two: the length r of the spring and its angle θ from straight down.</>,
  kinetic: (
    <>
      T = ½ m (ṙ<sup>2</sup> + r<sup>2</sup> θ̇<sup>2</sup>)
    </>
  ),
  potential: (
    <>
      V = ½ k (r − l<sub>0</sub>)<sup>2</sup> − m g r cos θ
    </>
  ),
  equation: (
    <>
      r̈ = r θ̇<sup>2</sup> − (k/m)(r − l<sub>0</sub>) + g cos θ
      <br />r θ̈ + 2 ṙ θ̇ = −g sin θ
    </>
  ),
  moral: (
    <>
      The terms r θ̇<sup>2</sup> and 2 ṙ θ̇ (the centrifugal and Coriolis effects) came out by themselves. When the bounce is
      exactly twice as quick as the swing, bouncing turns into swinging and back again.
    </>
  ),
  defaults: { k: twoToOneStiffness({ m: 1, l0: 1, g }), m: 1, l0: 1 },
  sliders: [
    { key: 'k', name: 'Stiffness k', min: 18, max: 80, step: 0.02, unit: 'N/m', decimals: 2 },
    { key: 'm', name: 'Mass of the bob', min: 0.5, max: 1.5, step: 0.1, unit: 'kg', decimals: 1 },
  ],
  actions: [{ name: 'Tune to 2 : 1', apply: (p) => ({ ...p, k: twoToOneStiffness({ m: p.m, l0: p.l0, g }) }) }],
  build: ({ m, k, l0 }) => springPendulumSystem({ m, k, l0, g }),
  start: (p) => ({ q: [springRest(p) + 0.35, 5 * DEG], v: [0, 0] }),
  view: (w, h) => ({ cx: w / 2, cy: h * 0.16, scale: Math.min(120, w / 2.8) }),
  rate: 1,
  unit: { length: 'm', time: 's', energy: 'J' },
  series: [
    { name: 'length r', unit: 'm', value: (y) => y[0] },
    { name: 'angle θ', unit: '°', value: (y) => y[1] / DEG },
  ],
  forceName: 'Pull of the spring',
  forceScale: 2.5,
  velocityScale: 18,
  floor: (p) => 0.5 * p.k * (springRest(p) - p.l0) ** 2 - p.m * g * springRest(p),
  scene: (ctx, view, { bodies }) => {
    const [x, y] = px(view, bodies[0]);
    line(ctx, view.cx - 40, view.cy, view.cx + 40, view.cy, INK.axis, 2);
    coil(ctx, view.cx, view.cy, x, y);
  },
  drag: (p) => ({ q: [clamp(Math.hypot(p.x, p.y), 0.75, 2), clamp(Math.atan2(p.x, -p.y), -1.4, 1.4)], v: [0, 0] }),
  readouts: ({ params }) => {
    const bounce = Math.sqrt(params.k / params.m);
    const swing = Math.sqrt(g / springRest(params));
    return [
      { value: `${fixed(bounce / (2 * Math.PI), 3)} Hz`, label: 'bounce: √(k/m) ÷ 2π', tone: 'teal' },
      { value: `${fixed(swing / (2 * Math.PI), 3)} Hz`, label: 'small swing: √(g/r_0) ÷ 2π, at rest length r_0', tone: 'teal' },
      { value: fixed(bounce / swing, 3), label: 'bounce ÷ swing', tone: 'orange' },
    ];
  },
};

const GM_SUN = 4 * Math.PI ** 2;

const planet: SystemSpec = {
  name: 'Planet in polar coordinates',
  coordinates: <>Two: the distance r from the Sun and the angle θ around it.</>,
  kinetic: (
    <>
      T = ½ m (ṙ<sup>2</sup> + r<sup>2</sup> θ̇<sup>2</sup>)
    </>
  ),
  potential: <>V = −G M m / r</>,
  equation: (
    <>
      r̈ = r θ̇<sup>2</sup> − G M / r<sup>2</sup>
      <br />
      d/dt (m r<sup>2</sup> θ̇) = 0
    </>
  ),
  moral: (
    <>
      L contains θ̇ but not θ: turning the whole picture changes nothing. So ∂L/∂θ̇ = m r<sup>2</sup> θ̇, the angular momentum,
      is constant, and that is Kepler’s law of equal areas. See also: Symmetry and Conservation.
    </>
  ),
  defaults: { speed: 5.1, m: 1 },
  sliders: [{ key: 'speed', name: 'Sideways speed at 1 AU', min: 3.6, max: 7.4, step: 0.1, unit: 'AU/yr', decimals: 1, restart: true }],
  build: ({ m }) => orbitSystem({ gm: GM_SUN, m }),
  start: ({ speed }) => ({ q: [1, 0], v: [0, speed] }),
  view: (w, h) => ({ cx: w * 0.5, cy: h / 2, scale: Math.min(w, h * 1.4) / 5 }),
  rate: 0.3,
  unit: { length: 'AU', time: 'yr', energy: 'AU²/yr²' },
  series: [
    { name: 'distance r', unit: 'AU', value: (y) => y[0] },
    { name: 'turning rate θ̇', unit: 'rad/yr', value: (y) => y[3] },
  ],
  forceName: 'Pull of the Sun',
  forceScale: 1,
  velocityScale: 9,
  floor: () => null,
  scene: (ctx, view, { bodies }) => {
    const [x, y] = px(view, bodies[0]);
    ring(ctx, view.cx, view.cy, view.scale, INK.grid, 1);
    line(ctx, view.cx, view.cy, x, y, INK.muted, 1, [3, 4]);
    disc(ctx, view.cx, view.cy, 8, '#fde047');
  },
  drag: (p, _, __, { speed }) => {
    const r = clamp(Math.hypot(p.x, p.y), 0.4, 1.1);
    return { q: [r, Math.atan2(p.y, p.x)], v: [0, speed / r / Math.sqrt(r)] };
  },
  readouts: ({ y }) => [
    { value: `${fixed(y[0], 3)} AU`, label: 'distance r', tone: 'orange' },
    { value: `${fixed(y[3], 3)} rad/yr`, label: 'turning rate θ̇, which changes' },
    { value: `${fixed(y[0] * y[0] * y[3], 6)} AU²/yr`, label: 'r²θ̇, which does not', tone: 'emerald' },
  ],
};

export const SYSTEMS: Record<SystemId, SystemSpec> = { pendulum, hoop, cart, spring, planet };
