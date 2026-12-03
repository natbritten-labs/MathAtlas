'use client';

import React, { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import {
  BURRAU,
  FIGURE_EIGHT,
  FIGURE_EIGHT_PERIOD,
  GASCHEAU_RATIO,
  type Invariants,
  SPEED_UNIT_KM_S,
  advanceThreeBody,
  angleAhead,
  coOrbital,
  configurationSeparation,
  escaping,
  eulerLine,
  gascheau,
  hierarchy,
  lagrangeTriangle,
  threeBodyDerivative,
  threeBodyInvariants,
  toCentreOfMass,
} from '@/lib/mechanics/chaos';
import type { Derivative } from '@/lib/mechanics/integrators';
import { makeRng } from '@/lib/mechanics/numerics';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp, line, useRedraw } from '../Oscillations/shared';
import { DEG, decades, tenTo } from './shared';

/**
 * Three point masses under Newton's gravity, in AU, solar masses and
 * years/2π (so G = 1). Stepped with the adaptive Dormand–Prince method, whose
 * step shrinks by itself when two bodies come close. A ghost system starts
 * with its first body shifted by a tiny amount.
 */

type Masses = [number, number, number];
type PresetId = 'burrau' | 'random' | 'triangle' | 'line' | 'eight' | 'moon' | 'trojan';

interface Setup {
  masses: Masses;
  y: number[];
  /** Units of time (years/2π) per second on screen. */
  pace: number;
  /** Half-width of the view, AU. */
  reach: number;
}

const COLOURS = [INK.body, '#38bdf8', '#e879f9'];
const TRAIL = 2600;
/** The Sun's diameter, AU: closer than this, real stars would have touched. */
const SUN_DIAMETER = 0.0093;
/** Closer than this the point masses are treated as having collided. */
const CONTACT = 1e-5;
/** Integrator steps allowed per frame. */
const STEP_BUDGET = 500;

function triangle(masses: Masses): Setup {
  return { masses, y: lagrangeTriangle(masses, 2).y, pace: 2, reach: 2.2 };
}

/** Three bodies of random mass, thrown gently. */
function randomSetup(seed: number): Setup {
  const rng = makeRng(seed);
  const masses = [0, 1, 2].map(() => Math.round((0.5 + 3 * rng.uniform()) * 10) / 10) as Masses;
  const y: number[] = [];
  for (let i = 0; i < 3; i++) {
    const a = 2 * Math.PI * ((i + 0.6 * rng.uniform()) / 3);
    const r = 1.5 + 2 * rng.uniform();
    y.push(r * Math.cos(a), r * Math.sin(a));
  }
  for (let i = 0; i < 6; i++) y.push(0.45 * rng.gaussian());
  return { masses, y: toCentreOfMass(masses, y), pace: 2, reach: 4.6 };
}

const JUPITER = 1 / 1047.35;

const PRESETS: Record<PresetId, { label: string; who: string; make: (seed: number) => Setup }> = {
  burrau: {
    label: 'Masses 3, 4, 5 from rest',
    who: 'Carl Burrau posed this one in 1913: masses 3, 4 and 5 released from rest at the corners of a 3-4-5 triangle. A computer followed it to the end in 1967.',
    make: () => ({ masses: [...BURRAU.masses] as Masses, y: BURRAU.y.slice(), pace: 2, reach: 3.8 }),
  },
  random: { label: 'Three at random', who: 'An arbitrary start, which is to say a typical one.', make: randomSetup },
  triangle: {
    label: 'Lagrange’s triangle',
    who: 'Joseph-Louis Lagrange, 1772: an equilateral triangle that turns rigidly, whatever the three masses.',
    make: () => triangle([1, 1, 1]),
  },
  line: {
    label: 'Euler’s line',
    who: 'Leonhard Euler, 1767: three bodies that stay in a turning straight line. It is never stable.',
    make: () => ({ masses: [1, 1, 1], y: eulerLine([1, 1, 1], 1.3).y, pace: 1.5, reach: 2.2 }),
  },
  eight: {
    label: 'The figure-eight',
    who: 'Found on a computer by Cris Moore in 1993, and proved to exist by Alain Chenciner and Richard Montgomery in 2000.',
    make: () => ({ masses: [1, 1, 1], y: FIGURE_EIGHT.slice(), pace: 1.5, reach: 1.5 }),
  },
  moon: {
    label: 'Star, planet, moon',
    who: 'A hierarchy: each orbit is nearly a two-body one, because the moon is held far more tightly than the star can pull it apart.',
    make: () => ({ masses: [1, 0.02, 1e-4], y: hierarchy([1, 0.02, 1e-4], 1, 0.06), pace: 0.8, reach: 1.35 }),
  },
  trojan: {
    label: 'A Trojan asteroid',
    who: 'The Sun, Jupiter and an asteroid of no mass, sharing Jupiter’s orbit a little off the corner of Lagrange’s triangle.',
    make: () => ({ masses: [1, JUPITER, 0], y: coOrbital([1, JUPITER, 0], 5.2, 75 * DEG), pace: 60, reach: 6.6 }),
  },
};

const PRESET_OPTIONS = (Object.keys(PRESETS) as PresetId[]).map((value) => ({ value, label: PRESETS[value].label }));

interface Sim {
  masses: Masses;
  start: number[];
  y: number[];
  ghost: number[];
  t: number;
  ghostT: number;
  h: number;
  ghostH: number;
  derivative: Derivative;
  ghostDerivative: Derivative;
  watch: { closest: number };
  first: Invariants;
  /** x, y and the direction from body 1 to body 2, per point, per body. */
  trails: number[][];
  ghostTrail: number[];
  ts: number[];
  ds: number[];
  collided: boolean;
  lagging: boolean;
  escape: ReturnType<typeof escaping>;
  aheadLo: number;
  aheadHi: number;
}

function newSim(setup: { masses: Masses; y: number[] }, shift: number): Sim {
  const y = setup.y.slice();
  const ghost = y.slice();
  ghost[0] += shift;
  const watch = { closest: Infinity };
  const ahead = angleAhead(y);
  return {
    masses: setup.masses,
    start: y.slice(),
    y,
    ghost,
    t: 0,
    ghostT: 0,
    h: 0.01,
    ghostH: 0.01,
    derivative: threeBodyDerivative(setup.masses, watch),
    ghostDerivative: threeBodyDerivative(setup.masses),
    watch,
    first: threeBodyInvariants(setup.masses, y),
    trails: [[], [], []],
    ghostTrail: [],
    ts: [],
    ds: [],
    collided: false,
    lagging: false,
    escape: null,
    aheadLo: ahead,
    aheadHi: ahead,
  };
}

const years = (t: number) => `${fixed(t / (2 * Math.PI), 2)} years`;

/** A rounding-level figure as a power of ten, so noise is not printed as information. */
function health(x: number): string {
  if (!Number.isFinite(x)) return '—';
  if (x < 1e-12) return 'under 10⁻¹²';
  return sig(x, 2);
}

const bodyName = (i: number) => ['first (orange)', 'second (blue)', 'third (pink)'][i];

export function ThreeBodiesPanel() {
  const [preset, setPreset] = useState<PresetId>('burrau');
  const [seed, setSeed] = useState(1);
  const [masses, setMasses] = useState<Masses>([...BURRAU.masses] as Masses);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [shiftPower, setShiftPower] = useState(-6);
  const [showGhost, setShowGhost] = useState(true);
  const [showVelocity, setShowVelocity] = useState(false);
  const [showForce, setShowForce] = useState(false);
  const [turning, setTurning] = useState(false);
  const [tick, redraw] = useRedraw();

  const shift = 10 ** shiftPower;
  const setup = useRef<Setup | null>(null);
  if (!setup.current) setup.current = PRESETS.burrau.make(1);
  const sim = useRef<Sim | null>(null);
  if (!sim.current) sim.current = newSim(setup.current, shift);
  const view = useRef({ reach: setup.current.reach });
  const drag = useRef<{ body: number; what: 'place' | 'velocity' } | null>(null);

  const load = (id: PresetId, s = seed, newShift = shift) => {
    const next = PRESETS[id].make(s);
    setup.current = next;
    setPreset(id);
    setMasses([...next.masses]);
    sim.current = newSim(next, newShift);
    view.current.reach = next.reach;
    setTurning(id === 'trojan');
    setRunning(true);
    redraw();
  };

  /** Start again from a given state, in its centre-of-mass frame. */
  const begin = (m: Masses, y: readonly number[], newShift = shift) => {
    setup.current = { ...setup.current!, masses: m, y: toCentreOfMass(m, y) };
    sim.current = newSim(setup.current, newShift);
    view.current.reach = setup.current.reach;
    redraw();
  };

  const changeMass = (i: number, m: number) => {
    const next = [...masses] as Masses;
    next[i] = m;
    setMasses(next);
    // The special motions are rebuilt for the new masses; any other keeps its positions and velocities.
    if (preset === 'triangle') setup.current = triangle(next);
    else if (preset === 'line') setup.current = { ...setup.current!, masses: next, y: eulerLine(next, 1.3).y };
    else setup.current = { ...setup.current!, masses: next, y: toCentreOfMass(next, sim.current!.start) };
    sim.current = newSim(setup.current, shift);
    redraw();
  };

  const advance = (span: number) => {
    const s = sim.current!;
    if (s.collided) return;
    const pieces = 3;
    s.lagging = false;
    for (let k = 0; k < pieces; k++) {
      const target = s.t + span / pieces;
      const r = advanceThreeBody(s.derivative, s.t, s.y, target, s.h, Math.ceil(STEP_BUDGET / pieces));
      s.t = r.t;
      s.y = r.y;
      s.h = r.h;
      if (r.t < target - 1e-12) s.lagging = true;
      if (s.watch.closest < CONTACT || !s.y.every(Number.isFinite)) {
        s.collided = true;
        setRunning(false);
        break;
      }
      if (showGhost) {
        const g = advanceThreeBody(s.ghostDerivative, s.ghostT, s.ghost, s.t, s.ghostH, STEP_BUDGET);
        s.ghost = g.y;
        s.ghostT = g.t;
        s.ghostH = g.h;
      }
      const direction = Math.atan2(s.y[3] - s.y[1], s.y[2] - s.y[0]);
      for (let i = 0; i < 3; i++) {
        s.trails[i].push(s.y[2 * i], s.y[2 * i + 1], direction);
        if (s.trails[i].length > 3 * TRAIL) s.trails[i].splice(0, 300);
      }
      const ahead = angleAhead(s.y);
      s.aheadLo = Math.min(s.aheadLo, ahead);
      s.aheadHi = Math.max(s.aheadHi, ahead);
      if (r.t < target - 1e-12) break;
    }
    s.escape ??= escaping(s.masses, s.y);
    if (showGhost && Math.abs(s.ghostT - s.t) < 1e-9) {
      s.ts.push(s.t);
      s.ds.push(configurationSeparation(s.y, s.ghost));
      if (s.ts.length > 4000) {
        s.ts = s.ts.filter((_, i) => i % 2 === 0);
        s.ds = s.ds.filter((_, i) => i % 2 === 0);
      }
    }
    // Zoom out gently to follow what is nearby, but not a body that has gone for good.
    let far = setup.current!.reach;
    for (let i = 0; i < 3; i++) far = Math.max(far, 1.15 * Math.hypot(s.y[2 * i], s.y[2 * i + 1]));
    const wanted = Math.min(far, 3 * setup.current!.reach);
    view.current.reach += (wanted - view.current.reach) * 0.03;
    redraw();
  };

  useAnimationLoop((dt) => {
    if (!drag.current) advance(dt * rate * setup.current!.pace);
  }, running);

  const s = sim.current;
  const now = threeBodyInvariants(s.masses, s.y);
  const energyError = Math.abs(now.energy / s.first.energy - 1);
  const apart = configurationSeparation(s.y, s.ghost);
  const G = gascheau(s.masses);

  const geometry = (width: number, height: number) => ({
    cx: width / 2,
    cy: height / 2,
    scale: Math.min(width, height) / 2 / view.current.reach,
    // Pixels per unit of speed for the velocity arrows.
    k: Math.min(width, height) / 14 / Math.max(0.3, Math.sqrt((s.masses[0] + s.masses[1] + s.masses[2]) / setup.current!.reach)),
  });

  /** The tip of a body's velocity arrow, kept clear of the body so it can be grabbed. */
  const handle = (i: number, k: number): [number, number] => {
    const vx = s.y[6 + 2 * i];
    const vy = s.y[7 + 2 * i];
    const v = Math.hypot(vx, vy);
    const [ux, uy] = v > 1e-9 ? [vx / v, vy / v] : [1, 0];
    const d = 18 + k * v;
    return [ux * d, -uy * d];
  };

  const fresh = s.t === 0;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const { cx, cy, scale, k } = geometry(width, height);
      const direction = Math.atan2(s.y[3] - s.y[1], s.y[2] - s.y[0]);
      /** Pixels for a position recorded when the line from body 1 to body 2 pointed along `angle`. */
      const at = (x: number, y: number, angle: number): [number, number] => {
        const a = turning ? -angle : 0;
        const c = Math.cos(a);
        const sn = Math.sin(a);
        return [cx + scale * (c * x - sn * y), cy - scale * (sn * x + c * y)];
      };
      disc(ctx, cx, cy, 2, INK.muted);
      for (let i = 0; i < 3; i++) {
        const trail = s.trails[i];
        ctx.strokeStyle = COLOURS[i];
        ctx.lineWidth = 1.25;
        const n = trail.length / 3;
        const chunk = 120;
        for (let p = 0; p < n - 1; p += chunk) {
          ctx.globalAlpha = 0.15 + 0.6 * ((p + chunk) / Math.max(chunk, n)) ** 2;
          ctx.beginPath();
          for (let q = p; q <= Math.min(p + chunk, n - 1); q++) {
            const [px, py] = at(trail[3 * q], trail[3 * q + 1], trail[3 * q + 2]);
            if (q === p) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      if (preset === 'triangle') {
        const corners = [0, 1, 2].map((i) => at(s.y[2 * i], s.y[2 * i + 1], direction));
        for (let i = 0; i < 3; i++) line(ctx, ...corners[i], ...corners[(i + 1) % 3], INK.exact, 1, [5, 5]);
      }
      if (showGhost && !fresh) {
        const gd = Math.atan2(s.ghost[3] - s.ghost[1], s.ghost[2] - s.ghost[0]);
        for (let i = 0; i < 3; i++) {
          const [px, py] = at(s.ghost[2 * i], s.ghost[2 * i + 1], gd);
          ctx.strokeStyle = INK.other;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      const pulls = new Array<number>(12).fill(0);
      s.derivative(0, s.y, pulls);
      for (let i = 0; i < 3; i++) {
        const [px, py] = at(s.y[2 * i], s.y[2 * i + 1], direction);
        const radius = 3.5 + 3 * Math.cbrt(Math.max(0, s.masses[i]));
        const off = px < 6 || px > width - 6 || py < 6 || py > height - 6;
        if (off) {
          // A body out of the picture: an arrow at the edge.
          const dx = px - cx;
          const dy = py - cy;
          const f = Math.min((width / 2 - 22) / Math.max(1e-9, Math.abs(dx)), (height / 2 - 22) / Math.max(1e-9, Math.abs(dy)));
          const L = Math.hypot(dx, dy);
          arrow(ctx, cx + dx * f - (dx / L) * 14, cy + dy * f - (dy / L) * 14, (dx / L) * 18, (dy / L) * 18, COLOURS[i], 3);
          continue;
        }
        if (fresh || (showVelocity && !turning)) {
          const [dx, dy] = handle(i, k);
          arrow(ctx, px, py, dx, dy, INK.velocity, 2);
          if (fresh) disc(ctx, px + dx, py + dy, 8, 'rgba(56, 189, 248, 0.3)');
        }
        if (showForce && !turning) {
          const fx = s.masses[i] * pulls[6 + 2 * i];
          const fy = s.masses[i] * pulls[7 + 2 * i];
          const f = Math.hypot(fx, fy);
          // Lengths go as the fourth root, because the forces range over many powers of ten.
          if (f > 0) arrow(ctx, px, py, (fx / f) * 38 * f ** 0.25, -(fy / f) * 38 * f ** 0.25, INK.force, 2.5);
        }
        disc(ctx, px, py, radius, COLOURS[i]);
      }
      label(ctx, years(s.t), 12, 16, INK.text);
      label(ctx, fresh ? 'drag a body to place it, its blue arrow to throw it' : turning ? 'turning with bodies 1 and 2' : 'grab a body to start afresh from here', 12, height - 12, INK.dim);
      label(ctx, `${fixed(2 * view.current.reach, 1)} AU across`, width - 12, 16, INK.dim, 'right');
      if (s.lagging) label(ctx, 'slowed: taking tiny steps', width - 12, height - 12, INK.kinetic, 'right');
    },
    [tick, preset, showGhost, showVelocity, showForce, turning],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const tMax = Math.max(2, s.ts.length ? (s.ts[s.ts.length - 1] / (2 * Math.PI)) * 1.05 : 2);
      const k0 = Math.min(shiftPower - 1, -3);
      const plot = makePlot(width, height, [0, tMax], [k0, 2], { left: 58, right: 12, top: 16, bottom: 38 });
      const step = tMax < 5 ? 1 : tMax < 12 ? 2 : tMax < 30 ? 5 : tMax < 120 ? 20 : 10 ** Math.floor(Math.log10(tMax / 2));
      drawAxes(ctx, plot, Array.from({ length: Math.floor(tMax / step) + 1 }, (_, i) => i * step), decades(k0, 2), {
        xLabel: 'time (years)',
        yLabel: 'separation (AU)',
        fmtY: tenTo,
      });
      drawCurve(ctx, plot, s.ts.map((t, i): [number, number] => [t / (2 * Math.PI), Math.log10(Math.max(1e-16, s.ds[i]))]), INK.other, 2);
      label(ctx, 'the system and its ghost', plot.left + 8, plot.top + 12, INK.other);
    },
    [tick, shiftPower],
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { cx, cy, scale, k } = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [mx, my] = pointerPos(e);
    const cur = sim.current!;
    if (e.type === 'pointerdown') {
      if (turning) return;
      let best: { body: number; what: 'place' | 'velocity'; d: number } | null = null;
      for (let i = 0; i < 3; i++) {
        const px = cx + scale * cur.y[2 * i];
        const py = cy - scale * cur.y[2 * i + 1];
        const place = Math.hypot(mx - px, my - py);
        if (place < 26 && (!best || place < best.d)) best = { body: i, what: 'place', d: place };
        if (cur.t === 0) {
          const [dx, dy] = handle(i, k);
          const tip = Math.hypot(mx - px - dx, my - py - dy);
          if (tip < 24 && (!best || tip < best.d)) best = { body: i, what: 'velocity', d: tip };
        }
      }
      if (!best) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = best;
      setRunning(false);
      if (cur.t > 0) {
        // Carry on from here: the present state becomes the new start.
        setup.current = { ...setup.current!, y: cur.y.slice() };
        sim.current = newSim(setup.current, shift);
      }
    }
    if (!drag.current) return;
    const { body, what } = drag.current;
    const y = sim.current!.y.slice();
    if (what === 'place') {
      y[2 * body] = clamp((mx - cx) / scale, -view.current.reach, view.current.reach);
      y[2 * body + 1] = clamp((cy - my) / scale, -view.current.reach, view.current.reach);
    } else {
      const dx = mx - (cx + scale * y[2 * body]);
      const dy = my - (cy - scale * y[2 * body + 1]);
      const d = Math.hypot(dx, dy);
      const v = Math.max(0, d - 18) / k;
      y[6 + 2 * body] = d > 0 ? (v * dx) / d : 0;
      y[7 + 2 * body] = d > 0 ? (-v * dy) / d : 0;
    }
    sim.current = newSim({ masses: cur.masses, y }, shift);
    redraw();
  };
  const onRelease = () => {
    if (!drag.current) return;
    drag.current = null;
    begin(sim.current!.masses, sim.current!.y);
  };

  let story: React.ReactNode;
  if (s.collided) story = <>Two point masses came within {sig(CONTACT, 1)} AU of each other, where the run stops. A true collision of points has no future the equations can give.</>;
  else if (s.escape) {
    const lightest = s.masses[s.escape.body] <= Math.min(...s.masses) + 1e-12;
    story = (
      <>
        The {bodyName(s.escape.body)} body is leaving for good, at {fixed(s.escape.speed * SPEED_UNIT_KM_S, 1)} km/s once far away.
        The other two are bound in a pair {sig(2 * s.escape.pairAxis, 3)} AU across its long axis: their tighter embrace paid for the escape.
        {lightest && Math.max(...s.masses) > Math.min(...s.masses) ? ' It was the lightest that was thrown out, as is usual.' : ''}
      </>
    );
  } else if (preset === 'triangle')
    story =
      G < 1 / 27 ? (
        <>
          Gascheau’s number is {fixed(G, 4)}, below 1/27 = 0.0370, so this triangle is stable: nudge it and it wobbles about the same shape.
        </>
      ) : (
        <>
          Gascheau’s number is {fixed(G, 4)}, above 1/27 = 0.0370, so this triangle is unstable. It turns perfectly until some tiny
          error grows large enough to wreck it. Make the first mass more than about {fixed(GASCHEAU_RATIO, 0)} times the second, with the third very light.
        </>
      );
  else if (preset === 'trojan')
    story = (
      <>
        Seen turning with Jupiter, the asteroid circles slowly about the point 60° ahead. So far it has ranged from {fixed(s.aheadLo / DEG, 1)}° to{' '}
        {fixed(s.aheadHi / DEG, 1)}° ahead of Jupiter.
      </>
    );
  else if (preset === 'eight')
    story = (
      <>
        One lap takes {fixed(FIGURE_EIGHT_PERIOD / (2 * Math.PI), 4)} years. Give it a nudge: it wavers and drifts a little, but keeps its shape.
      </>
    );
  else if (preset === 'moon') story = <>Orderly motion, lap after lap. The moon’s distance from the planet barely changes, and the ghost keeps step.</>;
  else if (preset === 'line') story = <>Balanced on a knife edge. Wait, or press Nudge: the line breaks and the bodies go their own ways.</>;
  else story = <>An intricate dance with no formula. Close encounters trade energy between the bodies, until one gets enough to leave.</>;

  const touched = s.watch.closest < SUN_DIAMETER;
  const massless = preset === 'trojan';

  return (
    <>
      <div className="grid lg:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[420px] w-full cursor-grab touch-none lg:h-[520px]"
          role="img"
          aria-label="Three bodies under gravity: drag a body to place it and its arrow to throw it."
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerUp={onRelease}
          onPointerCancel={onRelease}
        />
        <canvas
          ref={chartRef}
          className="h-[280px] w-full border-t border-white/10 lg:h-[520px] lg:border-l lg:border-t-0"
          role="img"
          aria-label={`Separation of the system from its ghost, now ${sig(apart, 3)} astronomical units, on a logarithmic scale.`}
        />
      </div>
      <DemoControls>
        <OptionGroup options={PRESET_OPTIONS} value={preset} onValueChange={(id: PresetId) => load(id)} aria-label="Starting arrangement" />
        <p className="text-sm text-muted-foreground">{PRESETS[preset].who}</p>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary={!running} onClick={() => setRunning((r) => !r)} disabled={s.collided}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(setup.current!.pace / 20)} disabled={running || s.collided}>
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              begin(setup.current!.masses, setup.current!.y);
              setRunning(false);
            }}
          >
            Back to the start
          </ActionButton>
          {preset === 'random' && (
            <ActionButton
              onClick={() => {
                setSeed(seed + 1);
                load('random', seed + 1);
              }}
            >
              Another
            </ActionButton>
          )}
          <ActionButton
            onClick={() => {
              const y = s.y.slice();
              // Shift the first body, or the Trojan, by a visible but small amount.
              const i = massless ? 2 : 0;
              y[2 * i] += 0.004 * setup.current!.reach;
              const n = newSim({ masses: s.masses, y: toCentreOfMass(s.masses, y) }, shift);
              n.trails = s.trails;
              sim.current = n;
              setRunning(true);
              redraw();
            }}
          >
            Nudge
          </ActionButton>
          <OptionGroup
            options={[
              { value: 0.25, label: '¼×' },
              { value: 1, label: '1×' },
              { value: 4, label: '4×' },
            ]}
            value={rate}
            onValueChange={setRate}
            aria-label="Playback speed"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton
            pressed={showGhost}
            onPressedChange={(on) => {
              if (on) {
                const c = sim.current!;
                c.ghost = c.y.slice();
                c.ghost[0] += shift;
                c.ghostT = c.t;
                c.ghostH = c.h;
                c.ts = [];
                c.ds = [];
              }
              setShowGhost(on);
            }}
          >
            Ghost system
          </ToggleButton>
          <ToggleButton pressed={showVelocity} onPressedChange={setShowVelocity} tone="blue" disabled={turning}>
            Velocity arrows
          </ToggleButton>
          <ToggleButton pressed={showForce} onPressedChange={setShowForce} tone="rose" disabled={turning}>
            Force arrows
          </ToggleButton>
          <ToggleButton pressed={turning} onPressedChange={setTurning}>
            Turn with bodies 1 and 2
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {massless || preset === 'moon'
            ? null
            : [0, 1, 2].map((i) => (
                <LabeledSlider
                  key={i}
                  label={`Mass of the ${bodyName(i)} body`}
                  value={masses[i]}
                  displayValue={`${fixed(masses[i], masses[i] < 1 ? 2 : 1)} Suns`}
                  min={0.05}
                  max={i === 0 ? 40 : 8}
                  step={0.05}
                  onValueChange={(m) => changeMass(i, m)}
                />
              ))}
          <LabeledSlider
            label="Ghost shifted by"
            value={shiftPower}
            displayValue={`${tenTo(shiftPower)} AU${shiftPower === -9 ? ' (150 m)' : shiftPower === -6 ? ' (150 km)' : ''}`}
            min={-9}
            max={-2}
            step={1}
            onValueChange={(v) => {
              setShiftPower(v);
              begin(setup.current!.masses, setup.current!.y, 10 ** v);
              setRunning(true);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(now.energy, 8)} label="total energy (solar masses × AU²/(year/2π)²)" tone="emerald" />
          <DemoStat value={fresh ? '—' : health(energyError)} label="energy error so far, as a fraction: the run’s health" tone="emerald" alarming={energyError > 1e-5} />
          <DemoStat value={sig(now.L, 8) === '0' || Math.abs(now.L) < 1e-9 ? '0' : sig(now.L, 8)} label="total angular momentum (solar masses × AU²/(year/2π))" tone="emerald" />
          <DemoStat value={health(Math.hypot(now.px, now.py))} label="total momentum: zero in this frame" tone="emerald" />
          <DemoStat value={fresh ? '—' : `${sig((s.h / (2 * Math.PI)) * 365.25, 2)} days`} label="time step the integrator is using" />
          <DemoStat
            value={Number.isFinite(s.watch.closest) ? `${sig(s.watch.closest, 3)} AU` : '—'}
            label={touched ? 'closest approach: stars the size of the Sun would have touched' : 'closest approach so far'}
            alarming={touched && !massless}
          />
          <DemoStat value={showGhost && !fresh ? `${sig(apart, 3)} AU` : '—'} label="separation of the system from its ghost" />
          <DemoStat value={fixed(G, 4)} label={`Gascheau’s number (stable triangle if under ${fixed(1 / 27, 4)})`} tone="teal" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={COLOURS[0]}>first body</Key>
          <Key colour={COLOURS[1]}>second</Key>
          <Key colour={COLOURS[2]}>third</Key>
          <Key colour={INK.other}>ghost, and its separation</Key>
        </Legend>
        <DemoNote>
          Point masses in a plane with Newton’s gravity and nothing else, shown in the frame of the centre of mass (the dot). The ghost is the same system with its first body shifted. One solar
          mass, one AU and G = 1 make a year 2π units of time. Stepped with the adaptive Dormand–Prince method, local error 10⁻¹¹ per step; there is no
          softening of close encounters. Once a ghost shifted by 10⁻⁹ AU has parted, the rest of the run is typical of such a start rather than
          to be trusted as its true future. Force arrows are drawn on a compressed scale (fourth root), and velocity arrows start from a fixed length so they can be grabbed. The Trojan’s asteroid has no
          mass, and the star, planet and moon have masses 1, 0.02 and 0.0001 Suns, larger than ours so that the moon can be seen.
        </DemoNote>
      </DemoControls>
    </>
  );
}
