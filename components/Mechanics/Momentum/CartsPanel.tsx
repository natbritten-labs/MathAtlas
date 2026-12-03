'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import {
  type CartParams,
  collide1D,
  contactTime,
  energyLost,
  kineticEnergy,
  peakContactForce,
  storedEnergy,
} from '@/lib/mechanics/collisions';
import { INK, arrow, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clampLength, namedArrow } from '../Newton/shared';
import { LIGHT_MOMENTUM, TRACK_WIDTH, clamp, drawCarts, useCartRun } from './shared';

/**
 * Two carts on a frictionless track. The collision is not applied as a rule:
 * while the bumpers touch, a stiff contact spring pushes the carts apart
 * (velocity Verlet inside `stepCarts`), and the final velocities are compared
 * with the textbook formula. The total momentum shown is the raw sum.
 */

interface Setup {
  m1: number;
  m2: number;
  u1: number;
  u2: number;
  e: number;
}

const PRESETS: { name: string; setup: Setup }[] = [
  { name: 'Equal carts, one at rest', setup: { m1: 1, m2: 1, u1: 2, u2: 0, e: 1 } },
  { name: 'Heavy hits light', setup: { m1: 5, m2: 0.5, u1: 1.5, u2: 0, e: 1 } },
  { name: 'Light hits heavy', setup: { m1: 0.5, m2: 5, u1: 3, u2: 0, e: 1 } },
  { name: 'Sticky head-on', setup: { m1: 2, m2: 2, u1: 2, u2: -2, e: 0 } },
];

const DARK_KINETIC = '#d97706';

export function CartsPanel() {
  const [setup, setSetup] = useState<Setup>({ m1: 2, m2: 1, u1: 2, u2: -0.5, e: 0.6 });
  const [logK, setLogK] = useState(4);
  const [zoom, setZoom] = useState(true);
  const { m1, m2, u1, u2, e } = setup;
  const p: CartParams = { m1, m2, e, k: 10 ** logK };
  const run = useCartRun(p, u1, u2, zoom);
  const drag = useRef<{ cart: 1 | 2; px: number } | null>(null);

  const change = (patch: Partial<Setup>, play = true) => {
    const next = { ...setup, ...patch };
    setSetup(next);
    run.reset(play, next.u1, next.u2);
  };

  const s = run.sim.current;
  const meets = u1 > u2;
  const closing = u1 - u2;
  const predicted = meets ? collide1D(m1, u1, m2, u2, e) : { v1: u1, v2: u2 };
  const p1 = m1 * s.v1;
  const p2 = m2 * s.v2;
  const energy0 = kineticEnergy(m1, u1) + kineticEnergy(m2, u2);
  const ke1 = kineticEnergy(m1, s.v1);
  const ke2 = kineticEnergy(m2, s.v2);
  const stored = storedEnergy(p, s);
  const heat = Math.max(0, energy0 - ke1 - ke2 - stored);
  const peak = meets ? peakContactForce(p, closing) : 0;
  const duration = contactTime(p);
  const squeeze = Math.max(0, s.x1 - s.x2);

  const trackRef = useCanvas(
    (ctx, width) => {
      const floor = 118;
      const { c1, c2, top1, top2 } = drawCarts(ctx, width, floor, s, p);
      const cx = width / 2;
      const reach = cx - 14;
      const scale = (0.42 * width) / Math.max(0.5, 2 * (Math.abs(m1 * u1) + Math.abs(m2 * u2)));
      namedArrow(ctx, c1, top1 - 12, clampLength(p1 * scale, reach), 0, INK.momentum, `${fixed(p1, 2)}`, 3);
      namedArrow(ctx, c2, top2 - 12, clampLength(p2 * scale, reach), 0, INK.momentum, `${fixed(p2, 2)}`, 3);
      // Velocity now, and the formula's answer for afterwards.
      const at1 = clamp(c1 + 12, 120, cx - 4);
      const at2 = clamp(c2 - 12, cx + 4, width - 120);
      label(ctx, `${fixed(s.v1, 2)} m/s`, at1, floor + 19, INK.velocity, 'right');
      label(ctx, `${fixed(s.v2, 2)} m/s`, at2, floor + 19, INK.velocity);
      label(ctx, `after: ${fixed(predicted.v1, 2)} m/s`, at1, floor + 35, INK.exact, 'right');
      label(ctx, `after: ${fixed(predicted.v2, 2)} m/s`, at2, floor + 35, INK.exact);
      label(
        ctx,
        s.phase === 'contact'
          ? `touching: bumpers squeezed ${fixed(squeeze * 1000, 1)} mm, force ${sig(s.force, 3)} N`
          : s.phase === 'after'
            ? 'apart again: no force on either cart'
            : s.t === 0
              ? 'drag a cart sideways to flick it'
              : 'coasting: no force on either cart',
        10,
        13,
        INK.dim,
      );

      // The two momenta laid head to tail, and their total.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, 180);
      ctx.lineTo(cx, 226);
      ctx.stroke();
      label(ctx, 'momenta head to tail (kg·m/s)', 10, 174, INK.dim);
      const a = clampLength(p1 * scale, reach);
      const b = clampLength((p1 + p2) * scale, reach);
      arrow(ctx, cx, 190, a, 0, INK.momentum, 3);
      arrow(ctx, cx + a, 198, b - a, 0, LIGHT_MOMENTUM, 3);
      arrow(ctx, cx, 214, b, 0, INK.conserved, 4);
      label(ctx, `total ${fixed(p1 + p2, 3)}`, width - 10, 230, INK.conserved, 'right');
    },
    [run.tick, setup, logK],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      // Kinetic energy before and now.
      const left = 56;
      const barWidth = width - left - 74;
      const row = (y: number, name: string, parts: [number, string][]) => {
        label(ctx, name, 8, y + 7, INK.dim);
        let x = left;
        let kinetic = 0;
        parts.forEach(([value, colour], i) => {
          const w = energy0 > 0 ? (value / energy0) * barWidth : 0;
          ctx.fillStyle = colour;
          ctx.fillRect(x, y, w, 14);
          x += w;
          if (i < 2) kinetic += value;
        });
        ctx.strokeStyle = INK.axis;
        ctx.strokeRect(left, y, barWidth, 14);
        label(ctx, `${fixed(kinetic, 2)} J`, width - 8, y + 7, INK.kinetic, 'right');
      };
      row(10, 'before', [[kineticEnergy(m1, u1), INK.kinetic], [kineticEnergy(m2, u2), DARK_KINETIC]]);
      row(32, 'now', [[ke1, INK.kinetic], [ke2, DARK_KINETIC], [stored, INK.potential], [heat, INK.heat]]);

      // Force on each cart against time, through the contact.
      const tMax = meets ? duration * 1150 : 1;
      const fMax = meets ? peak * 1.25 : 1;
      const plot = makePlot(width, height, [0, tMax], [-fMax, fMax], { left: 52, right: 12, top: 66, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, tMax, 4), niceTicks(-fMax, fMax, 4), {
        xLabel: 'time since first touch (ms)',
        yLabel: 'force (N)',
        fmtX: (v) => sig(v, 3),
        fmtY: (v) => sig(v, 3),
      });
      if (!meets) {
        label(ctx, 'these carts never meet', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
        return;
      }
      // Every eighth of the few thousand force samples is plenty to draw.
      const trace = s.trace.filter((_, i) => i % 8 === 0 || i === s.trace.length - 1);
      for (const sign of [1, -1]) {
        if (trace.length > 1) {
          ctx.fillStyle = INK.forceSoft;
          ctx.beginPath();
          ctx.moveTo(plot.x(0), plot.y(0));
          for (const [t, f] of trace) ctx.lineTo(plot.x(t * 1000), plot.y(sign * f));
          ctx.lineTo(plot.x(trace[trace.length - 1][0] * 1000), plot.y(0));
          ctx.closePath();
          ctx.fill();
        }
        drawCurve(ctx, plot, [[0, sign * peak], [tMax, sign * peak]], INK.exact, 1.3, [6, 4]);
        drawCurve(ctx, plot, trace.map(([t, f]): [number, number] => [t * 1000, sign * f]), INK.force, 2.2);
      }
      label(ctx, 'on cart 2 (forwards)', plot.left + plot.width - 6, plot.top + 11, INK.force, 'right');
      label(ctx, 'on cart 1 (backwards)', plot.left + plot.width - 6, plot.top + plot.height - 11, INK.force, 'right');
      if (trace.length > 1) {
        label(ctx, `area = ${fixed(s.impulse, 3)} N·s`, plot.x(Math.min(tMax, duration * 500)), plot.y(0) - 12, INK.text, 'center');
        label(ctx, `area = −${fixed(s.impulse, 3)} N·s`, plot.x(Math.min(tMax, duration * 500)), plot.y(0) + 12, INK.text, 'center');
      } else {
        label(ctx, 'the force between the carts will be drawn here', plot.left + plot.width / 2, plot.y(0) - 12, INK.dim, 'center');
      }
    },
    [run.tick, setup, logK],
  );

  const flick = {
    onPointerDown: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      const [px] = pointerPos(ev);
      ev.currentTarget.setPointerCapture(ev.pointerId);
      drag.current = { cart: px < ev.currentTarget.clientWidth / 2 ? 1 : 2, px };
      run.reset(false);
    },
    onPointerMove: (ev: React.PointerEvent<HTMLCanvasElement>) => {
      const d = drag.current;
      if (!d) return;
      const [px] = pointerPos(ev);
      const ppm = ev.currentTarget.clientWidth / TRACK_WIDTH;
      const u = clamp(Math.round(((px - d.px) / ppm) * 20) / 10, -4, 4);
      change(d.cart === 1 ? { u1: u } : { u2: u }, false);
    },
    onPointerUp: () => {
      if (!drag.current) return;
      drag.current = null;
      run.reset(true);
    },
    onPointerCancel: () => {
      drag.current = null;
    },
  };

  const lost = meets ? energyLost(m1, u1, m2, u2, e) : 0;
  const total0 = m1 * u1 + m2 * u2;
  let story: React.ReactNode;
  if (!meets) {
    story = <>Cart 1 is not catching cart 2, so they never meet. Each keeps its own momentum, and the total stays where it is.</>;
  } else if (e === 0 && Math.abs(total0) < 1e-9) {
    story = (
      <>
        Equal and opposite momenta, and a sticky contact: everything stops. All {fixed(energy0, 2)} J of kinetic energy
        has gone into heat and deformation, and yet momentum is untouched. It was zero before, +{fixed(Math.abs(m1 * u1), 2)}{' '}
        and −{fixed(Math.abs(m1 * u1), 2)}, and it is zero after.
      </>
    );
  } else if (e === 1 && m1 === m2) {
    story = (
      <>
        Equal masses, perfectly elastic: the carts simply swap velocities. Cart 1 hands over everything it had and cart 2
        carries it on. This is what happens, ball by ball, along a Newton’s cradle.
      </>
    );
  } else if (e === 1 && u2 === 0 && m1 >= 4 * m2) {
    story = (
      <>
        The heavy cart barely notices, and the light one leaves at {fixed(predicted.v2 / u1, 2)} times the heavy cart’s
        speed. However heavy cart 1 is made, that factor never passes 2.
      </>
    );
  } else if (e === 1 && u2 === 0 && m2 >= 4 * m1) {
    story = (
      <>
        The light cart bounces back at {fixed(Math.abs(predicted.v1 / u1) * 100, 0)}% of its own speed. Its momentum has
        changed by almost twice what it had, so the heavy cart now carries more momentum than the light one brought.
      </>
    );
  } else {
    story = (
      <>
        Whatever the bounciness, the green total does not move: the force on cart 2 is the mirror image of the force on
        cart 1, so one gains exactly the momentum the other loses.{' '}
        {e === 1
          ? 'With bounciness 1 the kinetic energy comes back in full as well.'
          : `With bounciness ${fixed(e, 2)} the carts part at ${fixed(e, 2)} times the speed they closed at, and ${fixed(lost, 2)} J of kinetic energy stays behind as heat and deformation.`}
      </>
    );
  }

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={trackRef}
          className="h-[242px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`Two carts on a track. Cart 1, ${m1} kilograms, moves at ${fixed(s.v1, 2)} metres per second; cart 2, ${m2} kilograms, at ${fixed(s.v2, 2)}. Total momentum ${fixed(p1 + p2, 3)} kilogram metres per second`}
          {...flick}
        />
        <canvas
          ref={chartRef}
          className="h-[290px] w-full"
          role="img"
          aria-label="Bars of kinetic energy before and now, and a chart of the force on each cart against time during the contact: two mirror-image humps"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={run.running} onToggle={run.toggle} onStep={run.step} onReset={() => run.reset(false)} slow={run.slow} onSlow={run.setSlow} />
          <ToggleButton pressed={zoom} onPressedChange={setZoom}>
            Slow down the instant of contact
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Try:</span>
          {PRESETS.map((preset) => (
            <ActionButton key={preset.name} onClick={() => change(preset.setup)}>
              {preset.name}
            </ActionButton>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Mass of cart 1" value={m1} displayValue={`${fixed(m1, 1)} kg`} min={0.5} max={5} step={0.5} onValueChange={(v) => change({ m1: v })} />
          <LabeledSlider label="Mass of cart 2" value={m2} displayValue={`${fixed(m2, 1)} kg`} min={0.5} max={5} step={0.5} onValueChange={(v) => change({ m2: v })} />
          <LabeledSlider label="Bounciness (coefficient of restitution)" value={e} displayValue={e === 0 ? '0 (they stick)' : e === 1 ? '1 (elastic)' : fixed(e, 2)} min={0} max={1} step={0.05} onValueChange={(v) => change({ e: v })} />
          <LabeledSlider label="Starting velocity of cart 1" value={u1} displayValue={`${fixed(u1, 1)} m/s`} min={-4} max={4} step={0.1} onValueChange={(v) => change({ u1: v })} />
          <LabeledSlider label="Starting velocity of cart 2" value={u2} displayValue={`${fixed(u2, 1)} m/s`} min={-4} max={4} step={0.1} onValueChange={(v) => change({ u2: v })} />
          <LabeledSlider
            label="Stiffness of the bumpers"
            value={logK}
            displayValue={`${sig(10 ** logK / 1000, 2)} kN/m`}
            min={3}
            max={6}
            step={0.25}
            onValueChange={(v) => {
              setLogK(v);
              run.reset(true);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(s.v1, 3)} m/s`} label={`velocity of cart 1 (formula, after: ${fixed(predicted.v1, 3)})`} />
          <DemoStat value={`${fixed(s.v2, 3)} m/s`} label={`velocity of cart 2 (formula, after: ${fixed(predicted.v2, 3)})`} />
          <DemoStat value={`${fixed(p1, 3)} / ${fixed(p2, 3)}`} label="momentum of cart 1 / cart 2 (kg·m/s)" tone="fuchsia" />
          <DemoStat value={`${fixed(p1 + p2, 9)}`} label={`total momentum, kg·m/s (at the start: ${fixed(total0, 9)})`} tone="emerald" />
          <DemoStat value={`${fixed(ke1 + ke2, 3)} J`} label={`kinetic energy now (at the start: ${fixed(energy0, 3)} J)`} tone="amber" />
          <DemoStat value={`${fixed(heat, 3)} J`} label={`heat and deformation (formula: ${fixed(lost, 3)} J)`} tone="rose" />
          <DemoStat value={`${fixed(s.impulse, 4)} N·s`} label={`impulse: area under the force curve (cart 2’s momentum has changed by ${fixed(p2 - m2 * u2, 4)})`} tone="rose" />
          <DemoStat
            value={`${sig(s.peakForce, 4)} N`}
            label={`peak force (predicted ${sig(peak, 4)} N), over ${sig((s.phase === 'after' ? s.contactEnd - s.contactStart : duration) * 1000, 3)} ms`}
            tone="rose"
          />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <Legend>
          <Key colour={INK.momentum}>momentum of cart 1</Key>
          <Key colour={LIGHT_MOMENTUM}>momentum of cart 2</Key>
          <Key colour={INK.conserved}>total momentum</Key>
          <Key colour={INK.kinetic}>kinetic energy (darker: cart 2)</Key>
          <Key colour={INK.potential}>stored in the squeezed bumpers</Key>
          <Key colour={INK.heat}>heat and deformation</Key>
          <Key colour={INK.force}>force on each cart</Key>
          <Key colour={INK.exact} dashed>
            predicted velocities and peak force
          </Key>
        </Legend>
        <DemoNote>
          Momentum is mass × velocity, in kg·m/s, positive to the right. The carts are not moved by the collision formula:
          while they touch, the bumpers act as a stiff spring that pushes back less on the way out than on the way in
          (how much less is the bounciness), stepped with the velocity-Verlet method at 2000 steps per squeeze, and the
          formula’s answer is printed beside the result. Softer bumpers, like a crumple zone or an airbag, deliver the
          same impulse over a longer time with a smaller peak force. Idealised: a frictionless track, and rigid carts
          apart from their bumpers.
        </DemoNote>
      </DemoControls>
    </>
  );
}
