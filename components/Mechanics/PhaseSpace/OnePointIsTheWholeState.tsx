'use client';

import React, { useRef, useState } from 'react';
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
import {
  type State,
  newLapTimer,
  orbitPeriod,
  pendulumPeriodAtEnergy,
  place,
  stepState,
  tickLapTimer,
} from '@/lib/mechanics/hamiltonian';
import { G_EARTH } from '@/lib/mechanics/integrators';
import {
  INK,
  arrow,
  disc,
  drawAxes,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { Key, Legend, SimButtons, block, clamp, drawBars, drawSpring, line, useRedraw, useStepBudget } from '../Oscillations/shared';
import { CONTOUR, PENDULUM_LENGTH, SEPARATRIX, TWO_PI, clipped, cross, strokeCurves, yInv } from './shared';
import { START, TOYS, TOY_IDS, type Toy, type ToyId } from './toys';

/**
 * A moving body beside its phase plane. One point in the plane is the whole
 * state; dragging either one moves the other. Leapfrog without friction (so
 * closed orbits stay closed), Runge–Kutta with it.
 */

const H_STEP = 1 / 960;
const TRAIL = 2600;
const MARGIN = { left: 50, right: 12, top: 12, bottom: 38 };
const COLOURS = [INK.body, INK.other];

interface Body extends State {
  /** Visited states, flat: q, p, q, p, …; NaN lifts the pen. */
  trail: number[];
  launch: State;
}

const newBody = (s: State): Body => ({ q: s.q, p: s.p, trail: [], launch: { q: s.q, p: s.p } });

function drawTrail(ctx: CanvasRenderingContext2D, toy: Toy, plot: ReturnType<typeof makePlot>, trail: number[], colour: string) {
  clipped(ctx, plot, () => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.75;
    ctx.lineJoin = 'round';
    for (const shift of toy.system.periodic ? [-TWO_PI, 0, TWO_PI] : [0]) {
      ctx.beginPath();
      let pen = false;
      let last = NaN;
      for (let i = 0; i < trail.length; i += 2) {
        const q = trail[i];
        if (Number.isNaN(q)) {
          pen = false;
          continue;
        }
        // Wrapping from one edge to the other is not a movement.
        if (toy.system.periodic && Math.abs(q - last) > Math.PI) pen = false;
        const px = plot.x(q + shift);
        const py = plot.y(trail[i + 1]);
        if (pen) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
        pen = true;
        last = q;
      }
      ctx.stroke();
    }
  });
}

/** Where things are in the left-hand picture. */
function sceneView(toy: Toy, width: number, height: number) {
  const [q0, q1] = toy.qRange;
  if (toy.id === 'pendulum') return { cx: width / 2, cy: 138, sx: 56, sy: 56, base: 0 };
  if (toy.id === 'ball') {
    const sy = (height - 110) / (q1 + 0.2);
    return { cx: width / 2, cy: height - 70, sx: 0, sy, base: 0 };
  }
  return { cx: width / 2 - ((q0 + q1) / 2) * ((width - 40) / (q1 - q0)), cy: 190, sx: (width - 40) / (q1 - q0), sy: 0, base: 0 };
}

/** Pixel position of a body in the left-hand picture. */
function bodyPixel(toy: Toy, s: State, width: number, height: number, hillScale: number): [number, number] {
  const v = sceneView(toy, width, height);
  if (toy.id === 'pendulum') {
    const r = PENDULUM_LENGTH * v.sx;
    return [v.cx + r * Math.sin(s.q), v.cy + r * Math.cos(s.q)];
  }
  if (toy.id === 'ball') return [v.cx, v.cy - s.q * v.sy];
  if (toy.id === 'spring') return [v.cx + s.q * v.sx, 130];
  return [v.cx + s.q * v.sx, 214 - toy.system.potential(s.q) * hillScale];
}

export function OnePointIsTheWholeState() {
  const [toyId, setToyId] = useState<ToyId>('pendulum');
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [showAll, setShowAll] = useState(true);
  const [field, setField] = useState(true);
  const [two, setTwo] = useState(false);
  const [friction, setFriction] = useState(false);
  const [gamma, setGamma] = useState(0.3);
  const [arrows, setArrows] = useState({ velocity: true, force: true });
  const [tick, redraw] = useRedraw();

  const toy = TOYS[toyId];
  const { system } = toy;
  const rate = friction ? gamma : 0;
  const bodies = useRef<Body[]>([newBody(START.pendulum), newBody(TOYS.pendulum.second)]);
  const clock = useRef(0);
  const timer = useRef(newLapTimer());
  const sampled = useRef(0);
  const drag = useRef<{ body: number; where: 'plane' | 'scene'; samples: { t: number; q: number }[] } | null>(null);
  const budget = useStepBudget(H_STEP);

  const put = (index: number, s: State) => {
    bodies.current[index] = newBody(s);
    if (index === 0) timer.current = newLapTimer();
    redraw();
  };

  const choose = (id: ToyId) => {
    setToyId(id);
    bodies.current = [newBody(START[id]), newBody(TOYS[id].second)];
    timer.current = newLapTimer();
    setRunning(true);
  };

  const step = (steps: number) => {
    const list = two ? bodies.current : bodies.current.slice(0, 1);
    for (let i = 0; i < steps; i++) {
      clock.current += H_STEP;
      for (const b of list) {
        stepState(system, b, H_STEP, rate);
        if (toy.id === 'hill' && Math.abs(b.q) > 4.6) {
          // Out of the picture: launch it again.
          b.q = b.launch.q;
          b.p = b.launch.p;
          b.trail.push(NaN, NaN);
          if (b === bodies.current[0]) timer.current = newLapTimer();
        }
      }
      const first = list[0];
      tickLapTimer(timer.current, system, clock.current, first, toy.watch ? toy.watch.inside(first.q) : false);
      if (++sampled.current % 6 === 0) {
        for (const b of list) {
          b.trail.push(place(system, b.q), b.p);
          if (b.trail.length > TRAIL * 2) b.trail.splice(0, b.trail.length - TRAIL * 2 + 400);
        }
      }
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    if (!drag.current) step(budget(dt * (slow ? 0.25 : 1)));
  }, running);

  const main = bodies.current[0];
  const other = bodies.current[1];
  const energy = toy.H(place(system, main.q), main.p);
  const energy2 = toy.H(place(system, other.q), other.p);
  const period = friction
    ? NaN
    : toy.id === 'pendulum'
      ? pendulumPeriodAtEnergy(1, PENDULUM_LENGTH, G_EARTH, energy)
      : orbitPeriod(system, main.q, main.p, toy.reach);
  const hillScale = toy.id === 'well' ? 24 : 9;
  const floorQ = system.floor ? 0 : -Infinity;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const v = sceneView(toy, width, height);
      const list = two ? [other, main] : [main];
      if (toy.id === 'pendulum') {
        const r = PENDULUM_LENGTH * v.sx;
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(v.cx, v.cy, r, 0, TWO_PI);
        ctx.stroke();
        line(ctx, v.cx, v.cy - r, v.cx, v.cy + r, INK.grid, 1, [3, 4]);
      } else if (toy.id === 'spring') {
        const floorY = 152;
        line(ctx, 10, floorY, width - 10, floorY, INK.axis, 1.5);
        line(ctx, 10, floorY, 10, 78, INK.axis, 3);
        line(ctx, v.cx, 78, v.cx, floorY + 6, INK.muted, 1, [3, 4]);
        label(ctx, 'rest', v.cx, floorY + 14, INK.dim, 'center');
      } else if (toy.id === 'ball') {
        line(ctx, 20, v.cy + 10, width - 20, v.cy + 10, INK.axis, 2);
        for (let m = 1; m <= 4; m++) {
          line(ctx, 30, v.cy - m * v.sy, width - 30, v.cy - m * v.sy, INK.grid);
          label(ctx, `${m} m`, 32, v.cy - m * v.sy - 8, INK.dim);
        }
      } else {
        const base = 214;
        ctx.beginPath();
        for (let x = 10; x <= width - 10; x += 2) {
          const y = base - system.potential((x - v.cx) / v.sx) * hillScale;
          if (x === 10) ctx.moveTo(x, Math.max(-20, y));
          else ctx.lineTo(x, Math.max(-20, y));
        }
        ctx.strokeStyle = INK.potential;
        ctx.lineWidth = 2;
        ctx.stroke();
        const level = base - energy * hillScale;
        if (level > 8) {
          line(ctx, 10, level, width - 10, level, INK.conserved, 1.25, [6, 4]);
          label(ctx, 'energy H', width - 12, level - 9, INK.conserved, 'right');
        }
        label(ctx, 'potential energy V(q)', 12, base + 14, INK.potential);
      }
      for (const b of list) {
        const colour = b === main ? COLOURS[0] : COLOURS[1];
        const [x, y] = bodyPixel(toy, b, width, height, hillScale);
        if (toy.id === 'pendulum') {
          line(ctx, v.cx, v.cy, x, y, b === main ? INK.text : INK.muted, 1.5);
          disc(ctx, v.cx, v.cy, 3, INK.text);
        }
        if (toy.id === 'spring') drawSpring(ctx, 10, b === main ? 130 : 98, x - 13, b === main ? 130 : 98, 11, 7, INK.muted);
        // Velocity and force along the direction of motion.
        const [tx, ty] = toy.id === 'pendulum' ? [Math.cos(b.q), -Math.sin(b.q)] : toy.id === 'ball' ? [0, -1] : [1, 0];
        const yDraw = toy.id === 'spring' && b !== main ? 98 : y;
        // Measured from the edge of the body, so that a slow body still shows its arrow.
        const vPx = Math.abs(b.p) < 1e-3 * toy.pRange[1] ? 0 : clamp((b.p / toy.pRange[1]) * 80, -90, 90) + 13 * Math.sign(b.p);
        const atRest = system.floor && b.q <= 0 && b.p === 0;
        const force = atRest ? 0 : system.force(b.q) - rate * b.p;
        const fPx = clamp(force * { pendulum: 2.4, spring: 7, well: 8, ball: 3.4, hill: 4 }[toy.id], -80, 80);
        // The force is drawn to one side, so that it does not lie on top of the velocity.
        const aside = toy.id === 'pendulum' ? 14 : 7;
        if (arrows.velocity) arrow(ctx, x, yDraw, tx * vPx, ty * vPx, INK.velocity, 2);
        if (arrows.force) arrow(ctx, x - ty * aside, yDraw + tx * aside, tx * fPx, ty * fPx, INK.force, 3);
        if (toy.id === 'spring') block(ctx, x - 13, yDraw - 12, 26, 24, colour, 'rgba(10, 10, 26, 0.8)');
        else disc(ctx, x, y, toy.id === 'pendulum' ? 11 : 9, colour);
      }
      const kinetic = (main.p * main.p) / (2 * system.inertia);
      drawBars(
        ctx,
        14,
        height - 52,
        width - 28,
        [
          { name: 'kinetic', value: kinetic, colour: INK.kinetic },
          { name: 'potential', value: energy - kinetic, colour: INK.potential },
          { name: 'total H', value: energy, colour: INK.conserved },
        ],
        Math.max(energy, 1e-9) * 1.02,
        'J',
        3,
      );
    },
    [tick, toyId, two, arrows, friction, gamma],
  );

  const planeRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, toy.qRange, toy.pRange, MARGIN);
      drawAxes(ctx, plot, toy.qTicks, toy.pTicks, {
        xLabel: toy.qLabel,
        yLabel: toy.pLabel,
        fmtX: toy.fmtQ,
        fmtY: (p) => fixed(p, 0),
      });
      if (system.floor) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.fillRect(plot.left, plot.top, plot.x(0) - plot.left, plot.height);
      }
      if (showAll) for (const curves of toy.contours) strokeCurves(ctx, plot, curves, CONTOUR, 1);
      if (toy.separatrix.length) strokeCurves(ctx, plot, toy.separatrix, SEPARATRIX, 1.25, [6, 4]);
      if (field && showAll) {
        // The flow (q̇, ṗ) on screen. Longer arrows where the contours crowd together.
        clipped(ctx, plot, () => {
          const nx = 13;
          const ny = 9;
          const sx = plot.width / (toy.qRange[1] - toy.qRange[0]);
          const sy = plot.height / (toy.pRange[1] - toy.pRange[0]);
          const vectors: [number, number, number, number][] = [];
          let most = 1e-9;
          for (let i = 0; i < nx; i++) {
            for (let j = 0; j < ny; j++) {
              const q = toy.qRange[0] + ((i + 0.5) / nx) * (toy.qRange[1] - toy.qRange[0]);
              const p = toy.pRange[0] + ((j + 0.5) / ny) * (toy.pRange[1] - toy.pRange[0]);
              if (q < floorQ) continue;
              const dx = (p / system.inertia) * sx;
              const dy = -(system.force(q) - rate * p) * sy;
              most = Math.max(most, Math.hypot(dx, dy));
              vectors.push([plot.x(q), plot.y(p), dx, dy]);
            }
          }
          for (const [x, y, dx, dy] of vectors) {
            const speed = Math.hypot(dx, dy);
            const f = speed ? ((plot.width / nx) * 0.85 * Math.sqrt(speed / most)) / speed : 0;
            arrow(ctx, x - (dx * f) / 2, y - (dy * f) / 2, dx * f, dy * f, 'rgba(56, 189, 248, 0.45)', 1);
          }
        });
      }
      for (const f of toy.fixed) {
        if (f.stable) disc(ctx, plot.x(f.q), plot.y(0), 4, INK.conserved);
        else cross(ctx, plot.x(f.q), plot.y(0), 5, INK.heat);
      }
      if (two) drawTrail(ctx, toy, plot, other.trail, COLOURS[1]);
      drawTrail(ctx, toy, plot, main.trail, COLOURS[0]);
      clipped(ctx, plot, () => {
        for (const b of two ? [other, main] : [main]) {
          const q = place(system, b.q);
          for (const shift of system.periodic ? [-TWO_PI, 0, TWO_PI] : [0]) {
            const x = plot.x(q + shift);
            disc(ctx, x, plot.y(b.p), 8, INK.background);
            disc(ctx, x, plot.y(b.p), 6.5, b === main ? COLOURS[0] : COLOURS[1]);
          }
        }
      });
      if (toy.id === 'pendulum' && showAll) {
        label(ctx, 'over the top →', plot.left + plot.width - 8, plot.top + 14, INK.dim, 'right');
        label(ctx, '← over the top', plot.left + 8, plot.top + plot.height - 14, INK.dim);
      }
    },
    [tick, toyId, showAll, field, two, friction, gamma],
  );

  const planeState = (e: React.PointerEvent<HTMLCanvasElement>): State => {
    const [x, y] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, toy.qRange, toy.pRange, MARGIN);
    return {
      q: Math.max(floorQ, clamp(plot.xInv(x), toy.qRange[0], toy.qRange[1])),
      p: clamp(yInv(plot, y), toy.pRange[0], toy.pRange[1]),
    };
  };

  const planeDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = planeState(e);
    const span = (b: State) => {
      const dq = (place(system, b.q) - place(system, s.q)) / (toy.qRange[1] - toy.qRange[0]);
      return Math.hypot(dq, (b.p - s.p) / (toy.pRange[1] - toy.pRange[0]));
    };
    const body = two && span(bodies.current[1]) < span(bodies.current[0]) ? 1 : 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { body, where: 'plane', samples: [] };
    put(body, s);
  };

  const sceneQ = (e: React.PointerEvent<HTMLCanvasElement>): number => {
    const [x, y] = pointerPos(e);
    const v = sceneView(toy, e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    if (toy.id === 'pendulum') return Math.atan2(x - v.cx, y - v.cy);
    if (toy.id === 'ball') return clamp((v.cy - y) / v.sy, 0, 4.8);
    return clamp((x - v.cx) / v.sx, toy.qRange[0], toy.qRange[1]);
  };

  const sceneDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const { clientWidth: w, clientHeight: h } = e.currentTarget;
    const gap = (b: State) => {
      const [bx, by] = bodyPixel(toy, b, w, h, hillScale);
      return Math.hypot(bx - x, by - y);
    };
    const body = two && gap(bodies.current[1]) < gap(bodies.current[0]) ? 1 : 0;
    if (gap(bodies.current[body]) > 46) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const q = sceneQ(e);
    drag.current = { body, where: 'scene', samples: [{ t: e.timeStamp, q }] };
    put(body, { q, p: 0 });
  };

  const sceneMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d || d.where !== 'scene') return;
    const q = sceneQ(e);
    d.samples.push({ t: e.timeStamp, q });
    put(d.body, { q, p: 0 });
  };

  // Letting go: the flick is the pointer's speed over the last tenth of a second.
  const release = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (d.where === 'scene') {
      const recent = d.samples.filter((s) => e.timeStamp - s.t < 100);
      const b = bodies.current[d.body];
      if (recent.length > 1) {
        const first = recent[0];
        const last = recent[recent.length - 1];
        const dt = (last.t - first.t) / 1000;
        const v = dt > 0.005 ? place(system, last.q - first.q) / dt : 0;
        // No flick so hard that the curve would leave the picture.
        const most = Math.sqrt(Math.max(0, (0.95 * toy.pRange[1]) ** 2 - 2 * system.inertia * system.potential(b.q)));
        put(d.body, { q: b.q, p: clamp(system.inertia * v, -most, most) });
      }
    }
    setRunning(true);
  };

  const nearTop = toy.id === 'pendulum' && Math.abs(Math.abs(place(system, main.q)) - Math.PI) < 1e-6 && Math.abs(main.p) < 1e-6;
  let story: React.ReactNode;
  if (friction) {
    story = two
      ? 'With friction, curves that began apart wind into the same stable point and draw together without limit. Without friction that can never happen.'
      : 'Friction takes energy away, so the state slips down from one level curve to the next and spirals into a stable point. Turn on the second point and watch both arrive at the same place.';
  } else if (two) {
    story =
      Math.abs(energy - energy2) < 1e-3 * Math.max(energy, energy2)
        ? 'These two states have the same energy, so they may share a curve, one following the other. They still never meet.'
        : 'Two states with different energies are on different level curves, and level curves never cross. If two curves did meet, the state at the meeting point would have two futures.';
  } else if (toy.id === 'pendulum') {
    if (nearTop)
      story =
        'Exactly upside down and still: a fixed point. It stays here for minutes, until rounding in the sixteenth digit of the arithmetic tips it. Now try “A hair off”.';
    else if (energy > toy.top)
      story = 'Above the separatrix: the pendulum goes over the top every time, and the curve is a wave that never turns back.';
    else if (energy > 0.97 * toy.top)
      story =
        'Very close to the separatrix: the pendulum lingers near the top, and the point crawls past the cross. The closer the curve, the longer the period, without limit.';
    else if (energy < 0.02 * toy.top)
      story = 'A small swing: the curve is very nearly an ellipse, as it would be for a mass on a spring.';
    else story = 'A closed loop: the pendulum swings to one side, comes back, and after one lap is in exactly the state it began in.';
  } else if (toy.id === 'spring')
    story = 'Every curve is an ellipse, and each takes the same time to go round. Measured in suitable units they are circles, traversed at a steady rate.';
  else if (toy.id === 'well')
    story =
      energy > toy.top
        ? 'Enough energy to clear the hump: one long curve that visits both valleys.'
        : 'Not enough energy to clear the hump: the curve circles one valley only. The dashed figure of eight divides the two kinds of motion.';
  else if (toy.id === 'ball')
    story = 'In flight the momentum falls at a steady rate, and the curve is part of a parabola. At the floor it jumps straight from −p to +p: the bounce.';
  else
    story =
      energy > toy.top
        ? 'Over the top: the particle slows as it climbs, and leaves on the far side as fast as it came.'
        : 'Turned back: on its return the particle has the opposite momentum at each place. The dashed curve is the energy of the hilltop.';

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-[2fr_3fr]" style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[320px] w-full cursor-grab touch-none lg:h-[400px]"
          role="img"
          aria-label={`${toy.label}: drag the body and let go, with a flick if you like. Its energy is ${fixed(energy, 2)} joules.`}
          onPointerDown={sceneDown}
          onPointerMove={sceneMove}
          onPointerUp={release}
          onPointerCancel={() => {
            drag.current = null;
          }}
        />
        <canvas
          ref={planeRef}
          className="h-[340px] w-full cursor-crosshair touch-none border-t border-white/10 lg:h-[400px] lg:border-l lg:border-t-0"
          role="img"
          aria-label={`Phase plane: ${toy.qLabel} across, ${toy.pLabel} up. Drag the point to set the whole state.`}
          onPointerDown={planeDown}
          onPointerMove={(e) => {
            if (drag.current?.where === 'plane') put(drag.current.body, planeState(e));
          }}
          onPointerUp={release}
          onPointerCancel={() => {
            drag.current = null;
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          options={TOY_IDS.map((id) => ({ value: id, label: TOYS[id].label }))}
          value={toyId}
          onValueChange={choose}
          aria-label="System"
        />
        <div className="flex flex-wrap items-center gap-2">
          {toy.presets.map((preset) => (
            <ActionButton
              key={preset.label}
              onClick={() => {
                put(0, preset);
                setRunning(true);
              }}
            >
              {preset.label}
            </ActionButton>
          ))}
        </div>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => step(32)}
          slow={slow}
          onSlow={setSlow}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showAll} onPressedChange={setShowAll} tone="emerald">
            Show all curves
          </ToggleButton>
          <ToggleButton pressed={field} onPressedChange={setField} disabled={!showAll} tone="blue">
            Flow arrows
          </ToggleButton>
          <ToggleButton
            pressed={two}
            onPressedChange={(on) => {
              if (on) bodies.current[1] = newBody(toy.second);
              setTwo(on);
            }}
          >
            Second point
          </ToggleButton>
          <ToggleButton
            pressed={friction}
            onPressedChange={(on) => {
              setFriction(on);
              for (const b of bodies.current) b.trail.length = 0;
              timer.current = newLapTimer();
            }}
            tone="rose"
          >
            Friction
          </ToggleButton>
          <ToggleButton pressed={arrows.velocity} onPressedChange={(velocity) => setArrows((a) => ({ ...a, velocity }))} tone="blue">
            Velocity arrow
          </ToggleButton>
          <ToggleButton pressed={arrows.force} onPressedChange={(force) => setArrows((a) => ({ ...a, force }))} tone="rose">
            Force arrow
          </ToggleButton>
        </div>
        {friction && (
          <LabeledSlider
            label="Friction rate γ"
            value={gamma}
            displayValue={`${fixed(gamma, 2)} per second`}
            min={0.05}
            max={1}
            step={0.05}
            onValueChange={setGamma}
            className="max-w-sm"
          />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(energy, 4)} J`} label="energy H of the state" tone="emerald" />
          {two ? (
            <DemoStat value={`${fixed(energy2, 4)} J`} label="energy H of the second point" tone="emerald" />
          ) : (
            <DemoStat value={`${fixed(main.p, 3)}`} label={`momentum p (${toy.pUnit})`} tone="fuchsia" />
          )}
          <DemoStat
            value={Number.isFinite(period) ? `${fixed(period, 4)} s` : period === Infinity ? 'never returns' : '—'}
            label={friction ? 'no period: the curve does not close' : 'period of this curve, calculated'}
            tone="teal"
          />
          <DemoStat
            value={Number.isFinite(timer.current.lap) ? `${fixed(timer.current.lap, 4)} s` : '—'}
            label="stopwatch: the last lap"
            tone="orange"
          />
          {toy.watch && (
            <DemoStat
              value={Number.isFinite(timer.current.lapInside) ? `${fixed(timer.current.lapInside, 2)} s` : '—'}
              label={`of which ${toy.watch.label}`}
              tone="orange"
            />
          )}
          {Number.isFinite(toy.top) && (
            <DemoStat value={`${fixed(toy.top, 3)} J`} label="energy of the separatrix" tone="teal" />
          )}
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.body}>the state and its path</Key>
          {two && <Key colour={INK.other}>second point</Key>}
          <Key colour={INK.conserved}>level curves of H</Key>
          {toy.separatrix.length > 0 && (
            <Key colour={INK.text} dashed>
              separatrix
            </Key>
          )}
          <span>● stable point</span>
          {toy.fixed.some((f) => !f.stable) && <span style={{ color: INK.heat }}>× unstable point</span>}
        </Legend>
        <DemoNote>
          {toy.id === 'pendulum' &&
            'A 1 kg point mass on a rigid 2 m rod with no mass. Its momentum here is the one that goes with an angle, p = ml²·(angular velocity), and the picture repeats every 360°. '}
          {toy.id === 'spring' && 'A 1 kg mass on a 4 N/m spring. '}
          {toy.id === 'well' && 'A 1 kg particle with the potential energy drawn, two valleys and a hump 2 J high. The curve is a graph of energy, not a track. '}
          {toy.id === 'ball' && 'A 1 kg ball that bounces off the floor without loss. '}
          {toy.id === 'hill' &&
            'A 1 kg particle with the potential energy drawn, a hill 10 J high. The curve is a graph of energy, not a track. When it leaves the picture it is launched again. '}
          {friction
            ? 'Friction is a force −γp, as in thin oil. Stepped with fourth-order Runge–Kutta at 960 steps a second.'
            : toy.id === 'ball'
              ? 'No air resistance. Each flight is worked out exactly, and each bounce located exactly.'
              : 'No friction. Stepped with the leapfrog method at 960 steps a second, so the energy wobbles in its last digits but does not drift.'}{' '}
          The level curves are equally spaced in energy, so the state moves fastest where they crowd together. Flow arrows are shortened to
          fit: their lengths go as the square root of the speed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
