'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  CART,
  HELIX,
  SYSTEMS,
  SYSTEM_IDS,
  TRANSFORM_IDS,
  boundaryRate,
  chargeAlong,
  chargeParts,
  classify,
  lagrangianChange,
  pulsingStiffness,
  runSystem,
  stateAt,
  transformationOf,
  type SymmetryKind,
  type SystemId,
  type TransformId,
} from '@/lib/mechanics/noether';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, clamp, line, ring, useRedraw } from './shared';

/**
 * Noether's theorem as a procedure. The reader picks a Lagrangian and a
 * transformation; the machine (1) measures how much L changes for smaller and
 * smaller ε, (2) builds Q = Σ p δq − K, and (3) runs the motion (RK4, computed
 * in advance) and plots Q against time. The verdict is `classify`, which tries
 * the transformation on arbitrary states, on and off the true motion.
 */

interface SystemView {
  name: string;
  lagrangian: string;
  /** Half the height of the view, m. */
  reach: number;
  /** Where the middle of the view is. */
  centre: [number, number, number];
  azimuth: number;
  elevation: number;
  /** Playback speed. */
  rate: number;
}

const VIEWS: Record<SystemId, SystemView> = {
  free: { name: 'Free particle', lagrangian: '½mv²', reach: 2.4, centre: [0, 0, 0], azimuth: 25, elevation: 18, rate: 1 },
  gravity: { name: 'Ball in uniform gravity', lagrangian: '½mv² − mgy', reach: 7.5, centre: [0, -0.5, 0], azimuth: 20, elevation: 12, rate: 0.5 },
  orbit: { name: 'Orbit round a fixed centre', lagrangian: '½mv² + k/r', reach: 2.4, centre: [0, 0, 0], azimuth: 25, elevation: 22, rate: 1.4 },
  pair: { name: 'Two masses on a spring', lagrangian: '½m_A v_A² + ½m_B v_B² − ½k(d − d_0)²', reach: 2.6, centre: [0.3, 0, 0], azimuth: 20, elevation: 18, rate: 1 },
  cart: {
    name: 'Pendulum on a cart',
    lagrangian: '½(m_c + m)Ẋ² + mℓẊθ̇ cos θ + ½mℓ²θ̇² + mgℓ cos θ',
    reach: 2.7,
    centre: [0.4, -0.5, 0],
    azimuth: 0,
    elevation: 6,
    rate: 1,
  },
  helix: { name: 'Corkscrew wire', lagrangian: '½mv² − ½k(distance to the wire)²', reach: 2.1, centre: [0, 0, 0], azimuth: 68, elevation: 18, rate: 1 },
  pulsing: { name: 'Pulsing spring', lagrangian: '½mv² − ½k(t)r²', reach: 2.2, centre: [0, 0, 0], azimuth: 25, elevation: 22, rate: 1 },
};

const TRANSFORMS: Record<TransformId, { name: string; delta: string; eps: string; unit: string; quantity: string; chargeUnit: string }> = {
  x: { name: 'Shift along x', delta: 'δx = 1', eps: 'm', unit: 'J/m', quantity: 'p_x', chargeUnit: 'kg m/s' },
  y: { name: 'Shift along y', delta: 'δy = 1', eps: 'm', unit: 'J/m', quantity: 'p_y', chargeUnit: 'kg m/s' },
  z: { name: 'Shift along z', delta: 'δz = 1', eps: 'm', unit: 'J/m', quantity: 'p_z', chargeUnit: 'kg m/s' },
  rotate: { name: 'Turn about z', delta: 'δx = −y, δy = x', eps: 'rad', unit: 'J/rad', quantity: 'L_z = x p_y − y p_x', chargeUnit: 'kg m²/s' },
  screw: { name: 'Screw: turn and rise', delta: 'δx = −y, δy = x, δz = h', eps: 'rad', unit: 'J/rad', quantity: 'L_z + h p_z', chargeUnit: 'kg m²/s' },
  boost: { name: 'Boost to a moving frame', delta: 'δx = t', eps: 'm/s', unit: 'kg m/s', quantity: 'P_x t − M x_{cm}', chargeUnit: 'kg m' },
  time: { name: 'Shift in time', delta: 'the same path, later', eps: 's', unit: 'J/s', quantity: 'Σ p q̇ − L = kinetic + potential', chargeUnit: 'J' },
};

function chargeFormula(system: SystemId, id: TransformId, kind: SymmetryKind): string {
  if (system === 'cart') {
    if (id === 'x') return '(m_c + m)Ẋ + mℓθ̇ cos θ = P_x, the total';
    if (id === 'rotate') return 'p_θ = mℓ²θ̇ + mℓẊ cos θ';
  }
  if (system === 'gravity' && id === 'y') return 'p_y + mgt';
  if (system === 'pair' && kind !== 'none') {
    if (id === 'x' || id === 'y' || id === 'z') return `p_${id} of A + p_${id} of B`;
    if (id === 'rotate') return 'L_z of A + L_z of B';
    if (id === 'screw') return 'L_z + h p_z, summed over A and B';
  }
  return TRANSFORMS[id].quantity;
}

/** The function K whose rate of change is δL, where there is one. */
function boundaryName(system: SystemId, id: TransformId): string {
  return system === 'gravity' && id === 'y' ? 'K = −mgt' : 'K = M x_{cm}';
}

function surprise(system: SystemId, id: TransformId, kind: SymmetryKind): string {
  if (system === 'helix') {
    if (id === 'z') return 'Slide along the axis and the wire is no longer where it was: p_z keeps changing.';
    if (id === 'rotate') return 'Turn about the axis and the wire has moved: L_z keeps changing. Try the screw.';
    if (id === 'screw') return 'Neither L_z nor p_z is conserved, but a corkscrew looks the same if you turn it and slide it together, and that one combination of the two is constant.';
  }
  if (system === 'cart') {
    if (id === 'x') return 'The bob’s momentum swings back and forth and so does the cart’s. Only the total is constant, and the rail cannot push sideways.';
    if (id === 'y') return 'Lifting the cart takes it off its rail, which the system does not allow. The theorem only speaks of moves from one allowed arrangement to another.';
    if (id === 'z' || id === 'screw') return 'This move takes the cart off its rail, which the system does not allow, so there is nothing to test.';
    if (id === 'rotate') return 'Turning the pendulum about its pivot changes its height, and its angular momentum is not conserved.';
  }
  if (id === 'boost' && kind === 'derivative')
    return 'L does change, but only by the rate of change of M x_{cm}, which cannot affect the motion. The constant P_x t − M x_{cm} says that the centre of mass moves at the steady speed P_x/M.';
  if (id === 'boost') return 'A boost is no symmetry here: something is at rest in one frame in particular.';
  if (system === 'gravity' && id === 'y')
    return 'Lifting the ball changes L by the constant −mg, which is the rate of change of −mgt. So p_y alone falls steadily, while p_y + mgt is constant. This is the near miss of the first demo.';
  if (system === 'pulsing' && id === 'time') return 'The spring’s stiffness depends on the clock, so the energy is not conserved.';
  if (system === 'pulsing' && id === 'rotate') return 'The spring pulses equally in all directions: angular momentum survives even though the energy does not.';
  if (id === 'time') return 'L does not mention the time, so the energy Σ p q̇ − L is conserved.';
  if (system === 'orbit' && id === 'rotate') return 'The centre has a place but no direction: no momentum is conserved and the angular momentum is.';
  if (system === 'pair') return 'The spring passes momentum from one mass to the other. It cannot change the total.';
  if (kind === 'symmetry') return 'L does not change, so the recipe gives a constant.';
  return 'L notices this move, so the recipe’s number is not constant.';
}

const VERDICT: Record<SymmetryKind, { words: string; tone: 'emerald' | 'teal' | 'rose' | undefined; mark: string }> = {
  symmetry: { words: 'a symmetry: L does not change', tone: 'emerald', mark: '✓' },
  derivative: { words: 'a symmetry: L changes only by a total time derivative', tone: 'teal', mark: '✓*' },
  none: { words: 'not a symmetry', tone: 'rose', mark: '✗' },
  impossible: { words: 'not a move of this system', tone: undefined, mark: '–' },
};

const EPSILONS = [0.1, 0.01, 0.001, 0.0001];
const HOLD = 1;

/** Pieces of momentum in shades of the momentum colour; energies in their own. */
const pieceColour = (name: string, k: number) =>
  name === 'kinetic' ? INK.kinetic : name === 'potential' ? INK.potential : ['#a78bfa', '#f9a8d4'][k % 2];

type Point3 = [number, number, number];

export function TheNoetherMachine() {
  const [systemId, setSystemId] = useState<SystemId>('helix');
  const [transformId, setTransformId] = useState<TransformId>('screw');
  const [eps, setEps] = useState(0.6);
  const [variant, setVariant] = useState(0);
  const [showParts, setShowParts] = useState(true);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [tick, redraw] = useRedraw();
  const clock = useRef(0);
  const camera = useRef<{ azimuth: number; elevation: number } | null>(null);
  const grab = useRef<[number, number] | null>(null);

  const system = SYSTEMS[systemId];
  const view = VIEWS[systemId];
  const n = system.n;
  const transform = useMemo(() => transformationOf(system, transformId), [system, transformId]);
  const verdicts = useMemo(
    () => SYSTEM_IDS.map((s) => ({ system: s, cells: TRANSFORM_IDS.map((t) => ({ transform: t, kind: classify(SYSTEMS[s], t).kind })) })),
    [],
  );
  const verdict = useMemo(() => classify(system, transformId), [system, transformId]);
  const { kind } = verdict;
  const run = useMemo(() => runSystem(system, variant), [system, variant]);
  const charge = useMemo(() => {
    if (!transform) return null;
    const along = chargeAlong(system, transformId, run);
    const parts = run.states.map((s, i) => chargeParts(system, transformId, s.slice(0, n), s.slice(n), i * run.dt));
    const names = parts[0].map((p) => p.name);
    return { ...along, names, parts };
  }, [system, transform, transformId, run, n]);

  useAnimationLoop((dt) => {
    clock.current += dt * rate * view.rate;
    if (clock.current > system.duration + HOLD * view.rate) clock.current = 0;
    redraw();
  }, running);

  const pickSystem = (id: SystemId) => {
    setSystemId(id);
    setVariant(0);
    camera.current = null;
    clock.current = 0;
  };

  const now = Math.min(clock.current, system.duration);
  const state = stateAt(run, now);
  const q = state.slice(0, n);
  const v = state.slice(n);
  const rows = transform
    ? EPSILONS.map((e) => {
        const change = lagrangianChange(system, transform, q, v, now, e);
        const rateK = boundaryRate(transform, q, v, now);
        return { e, change, rateK, left: change - rateK };
      })
    : [];

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const cam = camera.current ?? view;
      const az = cam.azimuth * DEG;
      const el = cam.elevation * DEG;
      const scale = Math.min(height / 2, width / 2.3) / view.reach;
      const project = (p: ArrayLike<number>): [number, number] => {
        const x = p[0] - view.centre[0];
        const y = p[1] - view.centre[1];
        const z = p[2] - view.centre[2];
        const right = x * Math.cos(az) + z * Math.sin(az);
        const depth = -x * Math.sin(az) + z * Math.cos(az);
        return [width / 2 + right * scale, height / 2 - (y * Math.cos(el) - depth * Math.sin(el)) * scale];
      };
      const segment = (a: Point3, b: Point3, colour: string, w = 1, dash: number[] = []) => {
        const [ax, ay] = project(a);
        const [bx, by] = project(b);
        line(ctx, ax, ay, bx, by, colour, w, dash);
      };
      const polyline = (points: Point3[], colour: string, w = 1.5) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = w;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        points.forEach((p, i) => {
          const [x, y] = project(p);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();
      };
      const particles = (qs: ArrayLike<number>): Point3[] => {
        if (systemId === 'cart') return [[qs[0] + CART.length * Math.sin(qs[1]), -CART.length * Math.cos(qs[1]), 0]];
        return Array.from({ length: n / 3 }, (_, i): Point3 => [qs[3 * i], qs[3 * i + 1], qs[3 * i + 2]]);
      };

      // Axes through the origin.
      const A = view.reach * 0.85;
      const axes: [Point3, string][] = [
        [[A, 0, 0], 'x'],
        [[0, A, 0], 'y'],
        [[0, 0, A], 'z'],
      ];
      for (const [tip, name] of axes) {
        segment([0, 0, 0], tip, INK.muted, 1);
        const [x, y] = project(tip);
        label(ctx, name, x + 5, y - 5, INK.dim);
      }

      const drawSystem = (qs: ArrayLike<number>, t: number, ghost: boolean) => {
        ctx.save();
        if (ghost) ctx.globalAlpha = 0.75;
        const colour = ghost ? INK.other : INK.body;
        const ps = particles(qs);
        if (systemId === 'cart') {
          const X = qs[0];
          segment([X - 0.45, 0, 0], [X + 0.45, 0, 0], colour, 10);
          segment([X, 0, 0], ps[0], ghost ? colour : INK.text, 2);
        } else if (systemId === 'pair') {
          zigzag(ctx, project(ps[0]), project(ps[1]), ghost ? colour : INK.potential);
        } else if (systemId === 'helix') {
          const c: Point3 = [HELIX.R * Math.cos(ps[0][2] / HELIX.h), HELIX.R * Math.sin(ps[0][2] / HELIX.h), ps[0][2]];
          segment(c, ps[0], ghost ? colour : INK.potential, 1.5, [4, 3]);
          const [cx, cy] = project(c);
          ring(ctx, cx, cy, 4, ghost ? colour : INK.text, 1.5);
        } else if (systemId === 'pulsing') {
          zigzag(ctx, project([0, 0, 0]), project(ps[0]), ghost ? colour : INK.potential, pulsingStiffness(t) * 1.1);
        }
        ps.forEach((p, i) => {
          const [x, y] = project(p);
          disc(ctx, x, y, i === 1 ? 10 : 8, colour);
          if (!ghost && systemId === 'pair') label(ctx, i === 0 ? 'A' : 'B', x + 13, y - 11, INK.body);
        });
        ctx.restore();
      };

      if (systemId === 'helix') {
        const wire: Point3[] = [];
        for (let z = -4; z <= 4; z += 0.06) wire.push([HELIX.R * Math.cos(z / HELIX.h), HELIX.R * Math.sin(z / HELIX.h), z]);
        polyline(wire, 'rgba(226, 232, 240, 0.55)', 2);
        segment([0, 0, -4], [0, 0, 4], INK.grid, 1, [3, 5]);
      }
      if (systemId === 'cart') segment([-4, -0.09, 0], [4, -0.09, 0], INK.axis, 2);
      if (systemId === 'orbit' || systemId === 'pulsing') {
        const [x, y] = project([0, 0, 0]);
        disc(ctx, x, y, 6, INK.text);
      }
      if (systemId === 'gravity') {
        for (const x of [-6, -2, 2, 6]) {
          const [ax, ay] = project([x, 6, 0]);
          line(ctx, ax, ay, ax, ay + 22, 'rgba(251, 113, 133, 0.5)', 1.5);
          line(ctx, ax - 4, ay + 16, ax, ay + 22, 'rgba(251, 113, 133, 0.5)', 1.5);
          line(ctx, ax + 4, ay + 16, ax, ay + 22, 'rgba(251, 113, 133, 0.5)', 1.5);
        }
      }

      // The path so far, and the moved path beside it.
      const upTo = Math.floor(now / run.dt);
      const bodies = particles(q).length;
      for (let b = 0; b < bodies; b++) {
        const mine: Point3[] = [];
        const ghosts: Point3[] = [];
        for (let i = 0; i <= upTo; i += 2) {
          const s = run.states[i];
          mine.push(particles(s)[b]);
          if (transform && transformId !== 'time') ghosts.push(particles(transform.apply(s.slice(0, n), s.slice(n), i * run.dt, eps).q)[b]);
        }
        polyline(mine, 'rgba(251, 146, 60, 0.5)');
        if (ghosts.length > 1) polyline(ghosts, 'rgba(163, 230, 53, 0.4)');
      }
      if (transform && transformId === 'time') {
        if (now >= eps) drawSystem(stateAt(run, now - eps), now, true);
        else label(ctx, 'the delayed copy has not started yet', 10, height - 14, INK.other);
      } else if (transform) {
        drawSystem(transform.apply(q, v, now, eps).q, now, true);
      }
      drawSystem(q, now, false);
      label(ctx, 'drag to look round', width - 10, height - 14, INK.dim, 'right');
      label(ctx, `${fixed(now, 2)} s`, 10, 14, INK.text);
    },
    [tick, systemId, transformId, transform, eps, run],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      if (!charge) {
        label(ctx, 'no transformation, no charge', width / 2, height / 2, INK.dim, 'center');
        return;
      }
      const T = system.duration;
      const multi = charge.names.length > 1;
      let lo = Infinity;
      let hi = -Infinity;
      const widen = (x: number) => {
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      };
      charge.values.forEach(widen);
      if (multi && showParts) charge.parts.forEach((p) => p.forEach((x) => widen(x.value)));
      widen(0);
      const pad = Math.max(0.15, 0.12 * (hi - lo));
      const plot = makePlot(width, height, [0, T], [lo - pad, hi + pad], { left: 54, right: 14, top: 44, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, T, 4), niceTicks(lo - pad, hi + pad, 5), {
        xLabel: 'time (s)',
        yLabel: `Q (${TRANSFORMS[transformId].chargeUnit})`,
        fmtX: (x) => String(x),
        fmtY: (x) => fixed(x, Math.abs(hi - lo) < 2 ? 1 : 0),
      });
      const upTo = Math.floor(now / run.dt);
      if (multi && showParts) {
        charge.names.forEach((name, k) => {
          const pts: [number, number][] = [];
          for (let i = 0; i <= upTo; i++) pts.push([i * run.dt, charge.parts[i][k].value]);
          drawCurve(ctx, plot, pts, pieceColour(name, k), 1.5);
        });
      }
      const pts: [number, number][] = [];
      for (let i = 0; i <= upTo; i++) pts.push([i * run.dt, charge.values[i]]);
      const colour = kind === 'none' ? INK.momentum : INK.conserved;
      if (kind !== 'none') drawCurve(ctx, plot, [[0, charge.values[0]], [T, charge.values[0]]], INK.exact, 1.5, [5, 5]);
      drawCurve(ctx, plot, pts, colour, 3);
      disc(ctx, plot.x(upTo * run.dt), plot.y(charge.values[upTo]), 4, colour);
      label(ctx, `Q = ${fixed(charge.values[upTo], 5)}`, 54, 14, colour);
      if (multi && showParts) {
        let x = 54;
        charge.names.forEach((name, k) => {
          label(ctx, name, x, 32, pieceColour(name, k));
          x += 18 + 7.2 * name.replace(/[{}_]/g, '').length;
        });
      }
    },
    [tick, charge, showParts, kind, systemId, transformId, run],
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    grab.current = pointerPos(e);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!grab.current) return;
    const p = pointerPos(e);
    const cam = camera.current ?? { azimuth: view.azimuth, elevation: view.elevation };
    camera.current = {
      azimuth: cam.azimuth + (p[0] - grab.current[0]) * 0.5,
      elevation: clamp(cam.elevation + (p[1] - grab.current[1]) * 0.4, -80, 80),
    };
    grab.current = p;
    redraw();
  };
  const onUp = () => {
    grab.current = null;
  };

  const info = TRANSFORMS[transformId];

  return (
    <DemoFrame>
      <div className="space-y-3 border-b p-3">
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">The system</div>
          <OptionGroup
            options={SYSTEM_IDS.map((id) => ({ value: id, label: VIEWS[id].name }))}
            value={systemId}
            onValueChange={pickSystem}
            aria-label="The system"
          />
        </div>
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">The transformation</div>
          <OptionGroup
            options={TRANSFORM_IDS.map((id) => ({ value: id, label: TRANSFORMS[id].name }))}
            value={transformId}
            onValueChange={setTransformId}
            aria-label="The transformation"
          />
        </div>
      </div>
      <div style={{ background: INK.background }} className="grid md:grid-cols-2">
        <canvas
          ref={sceneRef}
          className="h-[320px] w-full touch-none cursor-grab"
          role="img"
          aria-label="The chosen system in motion, in orange, and the same motion moved by the chosen transformation, in green. Drag to turn the view."
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        <canvas
          ref={chartRef}
          className="h-[320px] w-full"
          role="img"
          aria-label="The quantity built by the recipe, plotted against time, with the pieces that make it up"
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => {
            clock.current = Math.min(system.duration, clock.current + system.duration / 80);
            redraw();
          }}
          rate={rate}
          onRate={setRate}
        >
          <ActionButton
            onClick={() => {
              clock.current = 0;
              redraw();
            }}
          >
            Rewind
          </ActionButton>
          <ActionButton
            onClick={() => {
              setVariant((k) => (k + 1) % 5);
              clock.current = 0;
            }}
          >
            Another start
          </ActionButton>
          <ToggleButton pressed={showParts} onPressedChange={setShowParts}>
            Show the pieces of Q
          </ToggleButton>
        </SimButtons>
        <LabeledSlider
          label="How far the green copy is moved, ε"
          value={eps}
          displayValue={`${fixed(eps, 2)} ${info.eps}`}
          min={0}
          max={1}
          step={0.01}
          onValueChange={setEps}
          tone="emerald"
        />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-2 rounded-lg border p-3">
            <div className="text-sm font-semibold">1. Move it a little. Does L change?</div>
            <div className="text-xs text-muted-foreground">
              <MathText>{`L = ${view.lagrangian}`}</MathText>
            </div>
            {transform ? (
              <div className="relative overflow-x-auto">
                <table className="w-full text-left font-mono text-xs tabular-nums">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="py-0.5 pr-2 font-normal">ε ({info.eps})</th>
                      <th className="py-0.5 pr-2 font-normal">δL/ε ({info.unit})</th>
                      {transform.K && <th className="py-0.5 pr-2 font-normal">dK/dt</th>}
                      {transform.K && <th className="py-0.5 font-normal">left over</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.e} className="border-t border-border/50">
                        <td className="py-0.5 pr-2">{r.e}</td>
                        <td className="py-0.5 pr-2">{fixed(r.change, 4)}</td>
                        {transform.K && <td className="py-0.5 pr-2">{fixed(r.rateK, 4)}</td>}
                        {transform.K && <td className="py-0.5">{fixed(r.left, 4)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-xs">The cart has to stay on its rail.</div>
            )}
            <div className="text-sm text-module" data-accent={VERDICT[kind].tone}>
              {VERDICT[kind].mark} {VERDICT[kind].words}
            </div>
            {kind !== 'impossible' && (
              <div className="text-xs text-muted-foreground">
                Worst case over 40 arbitrary states: {fixed(transform?.K ? verdict.leftOver : verdict.change, 5)} {info.unit}
                {transform?.K ? ' left over' : ''}
              </div>
            )}
          </div>
          <div className="space-y-2 rounded-lg border p-3">
            <div className="text-sm font-semibold">2. Build Q = {transformId === 'time' ? 'Σ p q̇ − L' : transform?.K ? 'Σ p δq − K' : 'Σ p δq'}</div>
            {transform ? (
              <>
                <div className="text-xs text-muted-foreground">
                  <MathText>
                    {systemId === 'cart' && transformId === 'rotate'
                      ? 'How the coordinates move: δθ = 1, δX = 0'
                      : systemId === 'cart' && transformId === 'x'
                        ? 'How the coordinates move: δX = 1, δθ = 0'
                        : systemId === 'cart' && transformId === 'boost'
                          ? 'How the coordinates move: δX = t, δθ = 0'
                          : `How the coordinates move: ${info.delta}`}
                  </MathText>
                </div>
                {transform.K && (
                  <div className="text-xs text-muted-foreground">
                    <MathText>{kind === 'none' ? 'Trying K = M x_{cm}, as for a free particle' : `Take away ${boundaryName(systemId, transformId)}`}</MathText>
                  </div>
                )}
                <div className="font-mono text-sm text-module" data-accent={kind === 'none' ? 'rose' : 'emerald'}>
                  <MathText>{`Q = ${chargeFormula(systemId, transformId, kind)}`}</MathText>
                </div>
                {charge && charge.names.length > 1 && (
                  <div className="text-xs">
                    <MathText>
                      {`now: ${chargeParts(system, transformId, q, v, now)
                        .map((p) => `${p.name} = ${fixed(p.value, 3)}`)
                        .join(',  ')}`}
                    </MathText>
                  </div>
                )}
                {kind === 'none' && <div className="text-xs text-muted-foreground">The theorem makes no promise about this number.</div>}
              </>
            ) : (
              <div className="text-xs">Nothing to build.</div>
            )}
          </div>
          <div className="space-y-2 rounded-lg border p-3">
            <div className="text-sm font-semibold">3. Run the motion and watch Q</div>
            {charge ? (
              <div className="grid grid-cols-2 gap-3">
                <DemoStat value={fixed(charge.values[0], 5)} label={`Q at the start (${info.chargeUnit})`} tone={kind === 'none' ? 'rose' : 'emerald'} />
                <DemoStat
                  value={fixed(charge.values[Math.floor(now / run.dt)], 5)}
                  label={`Q now (${info.chargeUnit})`}
                  tone={kind === 'none' ? 'rose' : 'emerald'}
                />
                <DemoStat
                  value={fixed(charge.drift, 5)}
                  label="largest change during the run"
                  tone={kind === 'none' ? 'rose' : 'emerald'}
                  className="col-span-2"
                />
              </div>
            ) : (
              <div className="text-xs">Nothing to plot.</div>
            )}
          </div>
        </div>
        <DemoCallout tone={VERDICT[kind].tone}>{surprise(systemId, transformId, kind)}</DemoCallout>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-center text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 text-left font-normal">every system, every move: tap a cell</th>
                {TRANSFORM_IDS.map((id) => (
                  <th key={id} className="px-1 py-1 font-normal">
                    {TRANSFORMS[id].name.split(':')[0].replace(' to a moving frame', '')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {verdicts.map((row) => (
                <tr key={row.system} className="border-t border-border/50">
                  <td className="py-0.5 pr-2 text-left">{VIEWS[row.system].name}</td>
                  {row.cells.map((cell) => {
                    const on = row.system === systemId && cell.transform === transformId;
                    return (
                      <td key={cell.transform} className="p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (row.system !== systemId) pickSystem(row.system);
                            setTransformId(cell.transform);
                          }}
                          aria-label={`${VIEWS[row.system].name}, ${TRANSFORMS[cell.transform].name}: ${VERDICT[cell.kind].words}`}
                          data-accent={VERDICT[cell.kind].tone}
                          className={`h-7 w-full rounded text-module ${on ? 'ring-2 ring-primary' : 'bg-primary/10'}`}
                        >
                          {VERDICT[cell.kind].mark}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.body}>the motion</Key>
          <Key colour={INK.other}>the same motion, moved by ε</Key>
          <Key colour={INK.conserved}>Q, where the theorem promises a constant</Key>
          <Key colour={INK.momentum}>Q, where it does not</Key>
          <Key colour={INK.exact} dashed>
            Q at the start
          </Key>
        </Legend>
        <DemoNote>
          ✓ L is unchanged; ✓* L changes by dK/dt, which cannot alter the motion; ✗ neither; – the move is not possible. SI units; h ={' '}
          {HELIX.h} m per radian for every screw, the pitch of this wire. The corkscrew is a smooth attraction to a fixed helical wire,
          far from gravity: a bead threaded tightly on a rigid wire would not do, because its L and p along the axis are locked in
          proportion. Nothing has friction. The motion is computed with RK4 steps of 1/200 to 1/500 s, and the charges that should be
          constant stay so to better than 10⁻⁷. M is the total mass, and the cart’s own mass is m<sub>c</sub>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** A spring between two points in pixels. */
function zigzag(ctx: CanvasRenderingContext2D, [ax, ay]: [number, number], [bx, by]: [number, number], colour: string, width = 1.5) {
  const length = Math.hypot(bx - ax, by - ay);
  if (length < 1) return;
  const ux = (bx - ax) / length;
  const uy = (by - ay) / length;
  const turns = 12;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  for (let i = 1; i < turns; i++) {
    const s = (i / turns) * length;
    const side = i % 2 ? 5 : -5;
    ctx.lineTo(ax + ux * s - uy * side, ay + uy * s + ux * side);
  }
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.restore();
}
