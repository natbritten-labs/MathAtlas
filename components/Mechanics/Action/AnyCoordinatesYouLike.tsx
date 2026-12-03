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
import { lagrangeCharges, lagrangeEquations, lagrangianOf, systemEnergies } from '@/lib/mechanics/action';
import { type Derivative, rk4Step } from '@/lib/mechanics/integrators';
import { INK, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, line, polyline, ring, useRedraw, useStepBudget } from './shared';
import { SYSTEMS, type SystemId, type View } from './systems';

/**
 * A gallery of systems whose equations of motion come out of T − V by the
 * library's Lagrangian engine, each checked against the same system run by
 * Newton's laws in x and y with its constraint forces written out.
 */

const IDS: SystemId[] = ['pendulum', 'hoop', 'cart', 'spring', 'planet'];
const OPTIONS = IDS.map((value) => ({ value, label: SYSTEMS[value].name }));

// RK4 at a fixed step: the energies here depend on both q and q̇ together, so
// the simpler Verlet step does not apply.
const H = 1 / 600;
const WINDOW = 10;

interface Sample {
  t: number;
  values: number[];
}

export function AnyCoordinatesYouLike() {
  const [id, setId] = useState<SystemId>('pendulum');
  return (
    <DemoFrame>
      <div className="border-b p-3">
        <OptionGroup options={OPTIONS} value={id} onValueChange={setId} aria-label="Which system" />
      </div>
      <SystemPanel key={id} id={id} />
    </DemoFrame>
  );
}

function Definition({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{term}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function SystemPanel({ id }: { id: SystemId }) {
  const spec = SYSTEMS[id];
  const [params, setParams] = useState(spec.defaults);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [newtonOn, setNewtonOn] = useState(true);
  const [forceOn, setForceOn] = useState(id !== 'hoop');
  const [velocityOn, setVelocityOn] = useState(true);
  const [tick, redraw] = useRedraw();
  const budget = useStepBudget(H * spec.rate);
  const dragging = useRef<number | null>(null);

  const built = useMemo(() => {
    const system = spec.build(params);
    const L = lagrangianOf(system);
    const free = lagrangeEquations(L, system.dof);
    const damped: Derivative = (t, y, out) => {
      free(t, y, out);
      for (let i = 0; i < system.dof; i++) out[system.dof + i] -= 1.2 * y[system.dof + i];
    };
    return { system, L, derivative: params.friction ? damped : free };
  }, [spec, params]);
  const { system, L, derivative } = built;
  const n = system.dof;

  const launch = (q: number[], v: number[], s = system) => {
    const y = [...q, ...v];
    return { t: 0, y, z: s.newton.start(q, v), gap: 0, lowest: Infinity, peak: 0 };
  };
  const firstLaunch = useRef<ReturnType<typeof launch> | null>(null);
  if (firstLaunch.current === null) {
    const { q, v } = spec.start(spec.defaults);
    firstLaunch.current = launch(q, v);
  }
  const sim = useRef(firstLaunch.current);
  const samples = useRef<Sample[]>([]);
  const trail = useRef<[number, number][]>([]);
  const count = useRef(0);

  const restart = (q: number[], v: number[], s = system) => {
    sim.current = launch(q, v, s);
    samples.current = [];
    trail.current = [];
    redraw();
  };

  /** New parameters keep the present motion going, unless the parameter is part of the start itself. */
  const change = (next: typeof params, fresh: boolean) => {
    setParams(next);
    const s = spec.build(next);
    if (fresh) {
      const start = spec.start(next);
      restart(start.q, start.v, s);
      return;
    }
    const y = sim.current.y;
    sim.current = launch(y.slice(0, n), y.slice(n), s);
    samples.current = [];
    trail.current = [];
    redraw();
  };

  const step = (steps: number) => {
    const s = sim.current;
    const h = H * spec.rate;
    for (let i = 0; i < steps; i++) {
      s.y = rk4Step(derivative, s.t, s.y, h);
      s.z = rk4Step(system.newton.derivative, s.t, s.z, h);
      s.t += h;
      if (++count.current % 6) continue;
      samples.current.push({ t: s.t, values: spec.series.map((c) => c.value(s.y)) });
    }
    const a = system.place(s.y);
    const b = system.newton.positions(s.z, s.t);
    s.gap = a.reduce((max, p, i) => Math.max(max, Math.hypot(p.x - b[i].x, p.y - b[i].y)), 0);
    const e = systemEnergies(system, s.y);
    s.lowest = Math.min(s.lowest, e.potential);
    s.peak = Math.max(s.peak, e.kinetic + e.potential - (spec.floor(params) ?? s.lowest));
    while (samples.current.length && samples.current[0].t < s.t - WINDOW * spec.rate) samples.current.shift();
    const last = a[a.length - 1];
    trail.current.push([last.x, last.y]);
    if (trail.current.length > 420) trail.current.shift();
    redraw();
  };
  useAnimationLoop((dt) => {
    if (dragging.current === null) step(budget(dt * spec.rate * (slow ? 0.25 : 1)));
  }, running);

  const s = sim.current;
  // The present state, held still for this frame: stepping replaces these arrays.
  const { t, y: state, z } = s;
  const energies = systemEnergies(system, state);
  const charges = lagrangeCharges(L, n, state);
  const plane = system.place(state);
  const project = (p: { x: number; y: number }) => (spec.project ? spec.project(p, t, params) : p);
  const bodies = plane.map(project);
  const moment = { t, y: state, bodies, params };
  const damped = !!params.friction;
  const showNewton = newtonOn && !damped;

  const toPx = (view: View, p: { x: number; y: number }): [number, number] => [view.cx + p.x * view.scale, view.cy - p.y * view.scale];

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const view = spec.view(width, height, params);
      if (!params.room) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        polyline(ctx, trail.current.map(([x, y]) => toPx(view, { x, y })), INK.body, 1.25);
        ctx.restore();
      }
      spec.scene(ctx, view, moment);
      const [x, y] = toPx(view, bodies[bodies.length - 1]);
      const capped = (fx: number, fy: number): [number, number] => {
        const length = Math.hypot(fx, fy);
        const f = length > 110 ? 110 / length : 1;
        return [fx * f, -fy * f];
      };
      if (velocityOn && !params.room) {
        // Velocity by a small step either way along the motion.
        const e = 1e-5;
        const ahead = system.place(Array.from(state, (q, i) => (i < n ? q + e * state[n + i] : q)));
        const p = ahead[ahead.length - 1];
        const q = plane[plane.length - 1];
        const [dx, dy] = capped(((p.x - q.x) / e) * spec.velocityScale, ((p.y - q.y) / e) * spec.velocityScale);
        arrow(ctx, x, y, dx, dy, INK.velocity, 2);
      }
      if (forceOn && !params.room && !damped) {
        const f = system.newton.hiddenForce(z, t);
        const [dx, dy] = capped(f.x * spec.forceScale, f.y * spec.forceScale);
        arrow(ctx, x, y, dx, dy, INK.force, 2.5);
      }
      disc(ctx, x, y, 10, INK.body);
      if (showNewton) {
        for (const p of system.newton.positions(z, t).slice(-1)) {
          const [nx, ny] = toPx(view, project(p));
          ring(ctx, nx, ny, 14, INK.other, 2);
        }
      }
    },
    [tick, params, showNewton, forceOn, velocityOn],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      if (spec.chart) {
        spec.chart(ctx, width, height, moment);
        return;
      }
      const rows = spec.series.length;
      const colours = [INK.body, INK.momentum];
      const t1 = Math.max(t, WINDOW * spec.rate);
      const t0 = t1 - WINDOW * spec.rate;
      spec.series.forEach((c, r) => {
        const top = 10 + (r * (height - 24)) / rows;
        const h = (height - 24) / rows - 8;
        let lo = Infinity;
        let hi = -Infinity;
        for (const sample of samples.current) {
          lo = Math.min(lo, sample.values[r]);
          hi = Math.max(hi, sample.values[r]);
        }
        const pad = Math.max(0.08 * (hi - lo), 1e-3);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(10, top, width - 20, h);
        if (samples.current.length > 1) {
          const x = (t: number) => 10 + ((t - t0) / (t1 - t0)) * (width - 20);
          const y = (v: number) => top + h - ((v - lo + pad) / (hi - lo + 2 * pad)) * h;
          if (lo < 0 && hi > 0) line(ctx, 10, y(0), width - 10, y(0), INK.grid, 1);
          polyline(ctx, samples.current.map((q): [number, number] => [x(q.t), y(q.values[r])]), colours[r], 1.75);
        }
        label(ctx, `${c.name}: ${fixed(c.value(state), c.unit === '°' ? 1 : 3)} ${c.unit}`, 16, top + 10, colours[r]);
      });
      label(ctx, `the last ${fixed(WINDOW * spec.rate, 0)} ${spec.unit.time === 's' ? 'seconds' : 'years'}`, width - 12, height - 7, INK.dim, 'right');
    },
    [tick, params],
  );

  const floor = spec.floor(params) ?? Math.min(s.lowest, energies.potential);
  const total = energies.kinetic + energies.potential - floor;
  const barsRef = useCanvas(
    (ctx, width) => {
      const bars = [
        { name: 'kinetic T', value: energies.kinetic, shown: energies.kinetic, colour: INK.kinetic },
        { name: 'potential V', value: energies.potential - floor, shown: energies.potential, colour: INK.potential },
        { name: 'T + V', value: total, shown: energies.kinetic + energies.potential, colour: id === 'hoop' ? INK.text : INK.conserved },
      ];
      const scale = Math.max(total, s.peak, 1e-6) * 1.05;
      bars.forEach((bar, i) => {
        const y = 8 + 18 * i;
        label(ctx, bar.name, 12, y + 6, INK.dim);
        const span = width - 190;
        ctx.fillStyle = INK.grid;
        ctx.fillRect(86, y, span, 11);
        ctx.fillStyle = bar.colour;
        ctx.fillRect(86, y, span * clamp(bar.value / scale, 0, 1), 11);
        // The numbers use the V of the panel beside; only the bars' lengths start from its lowest value.
        label(ctx, `${fixed(bar.shown, 3)} ${spec.unit.energy}`, width - 10, y + 6, bar.colour, 'right');
      });
    },
    [tick, params],
  );

  const pointerBody = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const view = spec.view(e.currentTarget.clientWidth, e.currentTarget.clientHeight, params);
    let body: number | null = null;
    let distance = 46;
    bodies.forEach((p, i) => {
      const [bx, by] = toPx(view, p);
      const d = Math.hypot(x - bx, y - by);
      if (d < distance) {
        body = i;
        distance = d;
      }
    });
    return { body: body as number | null, p: { x: (x - view.cx) / view.scale, y: (view.cy - y) / view.scale } };
  };

  const drag = (e: React.PointerEvent<HTMLCanvasElement>, body: number) => {
    const { q, v } = spec.drag(pointerBody(e).p, body, state.slice(0, n), params);
    restart(q, v);
  };

  const release = () => {
    if (dragging.current === null) return;
    dragging.current = null;
    setRunning(true);
  };

  return (
    <>
      <div className="grid lg:grid-cols-[3fr_2fr]">
        <div className="min-w-0" style={{ background: INK.background }}>
          <canvas
            ref={sceneRef}
            className="h-[340px] w-full cursor-grab touch-none"
            role="img"
            aria-label={`${spec.name}, moving. Drag the orange body to set a new starting position.`}
            onPointerDown={(e) => {
              const { body } = pointerBody(e);
              if (body === null) return;
              if (params.room) setParams({ ...params, room: 0 });
              e.currentTarget.setPointerCapture(e.pointerId);
              dragging.current = body;
              drag(e, body);
            }}
            onPointerMove={(e) => {
              if (dragging.current !== null) drag(e, dragging.current);
            }}
            onPointerUp={release}
            onPointerCancel={release}
          />
          <canvas ref={barsRef} className="h-[66px] w-full" role="img" aria-label="Kinetic, potential and total energy" />
          <canvas
            ref={chartRef}
            className={spec.chart ? 'h-[210px] w-full' : 'h-[170px] w-full'}
            role="img"
            aria-label={spec.chartLabel ?? `${spec.series.map((c) => c.name).join(' and ')} against time`}
          />
        </div>
        <div className="min-w-0 space-y-3 border-t p-4 lg:border-l lg:border-t-0">
          <dl className="space-y-3">
            <Definition term="1. Choose coordinates">{spec.coordinates}</Definition>
            <Definition term="2. Kinetic energy">{spec.kinetic}</Definition>
            <Definition term="3. Potential energy">{spec.potential}</Definition>
            <Definition term="4. Turn the handle on L = T − V">
              <span className="font-semibold text-module">{spec.equation}</span>
            </Definition>
          </dl>
          <DemoCallout>{spec.moral}</DemoCallout>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat
              value={damped ? 'friction on' : `${fixed(charges.energy, 5)} ${spec.unit.energy}`}
              label={id === 'hoop' ? 'conserved: θ̇ ∂L/∂θ̇ − L' : 'conserved energy T + V'}
              tone="emerald"
            />
            <DemoStat
              value={damped ? '—' : s.gap < 1e-6 ? `below 0.000001 ${spec.unit.length}` : `${fixed(s.gap, 6)} ${spec.unit.length}`}
              label="gap between Lagrange and Newton"
            />
            {spec.readouts(moment, charges.momenta).map((r) => (
              <DemoStat key={r.label} value={r.value} label={r.label} tone={r.tone} />
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => step(20)} slow={slow} onSlow={setSlow}>
          <ActionButton
            onClick={() => {
              const start = spec.start(params);
              restart(start.q, start.v);
              setRunning(true);
            }}
          >
            Restart
          </ActionButton>
          {spec.actions?.map((action) => (
            <ActionButton key={action.name} primary onClick={() => change(action.apply(params), true)}>
              {action.name}
            </ActionButton>
          ))}
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={newtonOn} onPressedChange={setNewtonOn} disabled={damped}>
            Newton’s version (lime ring)
          </ToggleButton>
          <ToggleButton pressed={forceOn} onPressedChange={setForceOn} tone="rose" disabled={damped}>
            {spec.forceName}
          </ToggleButton>
          <ToggleButton pressed={velocityOn} onPressedChange={setVelocityOn} tone="blue">
            Velocity
          </ToggleButton>
          {spec.switches?.map((sw) => (
            <ToggleButton key={sw.key} pressed={!!params[sw.key]} onPressedChange={(on) => change({ ...params, [sw.key]: on ? 1 : 0 }, false)}>
              {sw.name}
            </ToggleButton>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {spec.sliders.map((slider) => (
            <LabeledSlider
              key={slider.key}
              label={slider.name}
              value={params[slider.key]}
              displayValue={`${fixed(params[slider.key], slider.decimals)} ${slider.unit}`}
              min={slider.min}
              max={slider.max}
              step={slider.step}
              onValueChange={(value) => change({ ...params, [slider.key]: value }, !!slider.restart)}
            />
          ))}
        </div>
        <Legend>
          <Key colour={INK.body}>the Lagrangian engine’s motion</Key>
          <Key colour={INK.other}>Newton’s laws in x and y</Key>
          <Key colour={INK.force}>the force Newton has to find</Key>
          <Key colour={INK.velocity}>velocity</Key>
        </Legend>
        <DemoNote>
          The orange body moves by equations the library derives from T − V alone, differentiating it exactly by computer. The
          lime ring is a separate simulation in x and y with the forces worked out explicitly. Both use fourth-order
          Runge–Kutta, 600 steps for each second on screen, and nothing holds them together: they agree because the two
          formulations do. Long, wild swings of the spring are chaotic, so there rounding errors would in the end show.
          Idealised: point masses, massless rods and springs, no friction or air. The potential and total bars are drawn from
          the lowest potential energy; the numbers beside them are V and T + V as written above. {id === 'planet' && 'The planet is in astronomical units and years, with energies per unit mass; the Sun is held still.'}
          {id === 'hoop' && 'The friction switch adds a drag on the bead along the hoop to show where it settles; friction is not part of T − V, so the Newton check is off while it is on.'}
        </DemoNote>
      </DemoControls>
    </>
  );
}
