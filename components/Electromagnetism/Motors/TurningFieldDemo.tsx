'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { outOfPage } from '@/lib/electromagnetism/biot';
import { cageTorque, statorField, stepCage, type Cage, type CageState } from '@/lib/electromagnetism/motor';
import { DemoCallout, INK, Key, Legend, PlayButtons, above, arrow, disc, drawAxes, drawCurve, fmt, line, panel, tick, useCanvas, useLatest, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** Coils that never move, and a magnetic field that goes round: the induction motor. Scaled units. */

const CAGE: Cage = { flux: 1, ohms: 1.5, henries: 1, inertia: 0.45, friction: 0.01 };
const THIRD = (2 * Math.PI) / 3;
const COLOURS = ['#fb7185', '#fbbf24', '#38bdf8'];
const DASH: number[][] = [[], [8, 5], [2, 4]];
const BARS = 14;
type Feed = 'three' | 'swapped' | 'one';
const FEEDS: Record<Feed, { phases: number[]; amps: number[] }> = {
  three: { phases: [0, THIRD, 2 * THIRD], amps: [1, 1, 1] },
  swapped: { phases: [0, 2 * THIRD, THIRD], amps: [1, 1, 1] },
  one: { phases: [0, 0, 0], amps: [1, 0, 0] },
};

export function TurningFieldDemo() {
  const [feed, setFeed] = useState<Feed>('three');
  const [hertz, setHertz] = useState(1);
  const [load, setLoad] = useState(0.3);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const sim = useRef<{ s: CageState; wt: number; pull: number; speed: number }>({ s: { angle: 0, omega: 0, i: [0, 0], t: 0 }, wt: 0.5, pull: 0, speed: 0 });
  const live = useLatest({ feed, hertz, load });

  useSimLoop(
    (dt) => {
      const q = sim.current;
      const o = live.current;
      const f = FEEDS[o.feed];
      const rate = 2 * Math.PI * o.hertz;
      const wt0 = q.wt;
      const t0 = q.s.t;
      const steps = Math.max(1, Math.ceil(Math.min(dt, 0.05) / 2e-3));
      const e = Math.min(dt, 0.05) / steps;
      for (let k = 0; k < steps; k++) {
        const before = q.s.omega;
        q.s = stepCage(CAGE, q.s, (t) => statorField(f.phases, f.amps, wt0 + rate * (t - t0)), o.load, e);
        const c = 1 - Math.exp(-e / 0.8);
        q.pull += c * ((CAGE.inertia * (q.s.omega - before)) / e - q.pull);
        q.speed += c * (q.s.omega - q.speed);
      }
      q.wt = (wt0 + rate * steps * e) % (2 * Math.PI);
      redraw();
    },
    running,
    box,
  );

  const sync = 2 * Math.PI * hertz;
  const way = feed === 'swapped' ? -1 : 1;
  /** Average torque at a speed: a single coil is two half-strength fields turning opposite ways. */
  const pull = useMemo(() => (o: number) => (feed === 'one' ? cageTorque(CAGE, sync, o, 0.5) + cageTorque(CAGE, -sync, o, 0.5) : cageTorque(CAGE, way * sync, o)), [feed, sync, way]);
  const curve = useMemo(() => Array.from({ length: 161 }, (_, i) => { const o = ((i / 160) * 2.4 - 1.2) * sync; return [o / 2 / Math.PI, pull(o)] as [number, number]; }), [pull, sync]);
  const q = sim.current;
  const f = FEEDS[feed];
  const beside = w >= 640;
  const pic = beside ? { x: 0, y: 0, w: w * 0.52, h } : { x: 0, y: 0, w, h: h * 0.52 };
  const rest = beside ? { x: pic.w, y: 0, w: w - pic.w, h } : { x: 0, y: pic.h, w, h: h - pic.h };
  const pad = { left: 44, right: 14, top: 30, bottom: 40 };
  const c1 = panel(w, h, { ...rest, h: rest.h * 0.46 }, [0, 1], [-1.2, 1.2], pad);
  const c2 = panel(w, h, { ...rest, y: rest.y + rest.h * 0.46, h: rest.h * 0.54 }, [-1.2 * hertz, 1.2 * hertz], [-1.35, 1.35], pad);

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      const [cx, cy] = [pic.x + pic.w / 2, pic.y + pic.h / 2];
      const R = Math.min(pic.w, pic.h) / 2 - 10;
      const now = f.phases.map((p, k) => f.amps[k] * Math.cos(q.wt - p));
      // The iron ring, and each coil as two groups of wires square to the way it points.
      ctx.fillStyle = '#273449';
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.arc(cx, cy, R * 0.66, 0, 2 * Math.PI, true);
      ctx.fill();
      f.phases.forEach((_, k) => {
        const a = k * THIRD;
        for (const side of [1, -1] as const) {
          const b = a + (side * Math.PI) / 2;
          for (const off of [-0.16, 0, 0.16]) {
            const [x, y] = [cx + R * 0.76 * Math.cos(b + off), cy - R * 0.76 * Math.sin(b + off)];
            const r = R * 0.055;
            ctx.globalAlpha = f.amps[k] ? 0.25 + 0.75 * Math.abs(now[k]) : 0.12;
            disc(ctx, x, y, r, COLOURS[k]);
            ctx.globalAlpha = 1;
            const out = outOfPage(side, now[k]);
            if (Math.abs(out) > 0.12) {
              ctx.strokeStyle = '#0a0a1a';
              ctx.lineWidth = 1.8;
              if (out > 0) disc(ctx, x, y, r * 0.34, '#0a0a1a');
              else {
                ctx.beginPath();
                for (const s of [1, -1]) {
                  ctx.moveTo(x - r * 0.5, y - s * r * 0.5);
                  ctx.lineTo(x + r * 0.5, y + s * r * 0.5);
                }
                ctx.stroke();
              }
            }
          }
        }
      });
      const total = now.reduce<[number, number]>(([x, y], i, k) => [x + i * Math.cos(k * THIRD), y + i * Math.sin(k * THIRD)], [0, 0]);
      // The rotor: a cage of bars, brighter where more current runs, each pushed by the field.
      ctx.fillStyle = '#141b2e';
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.6, 0, 2 * Math.PI);
      ctx.fill();
      for (let b = 0; b < BARS; b++) {
        const a = q.s.angle + (2 * Math.PI * b) / BARS;
        const I = q.s.i[0] * Math.sin(a - q.s.angle) - q.s.i[1] * Math.cos(a - q.s.angle);
        ctx.globalAlpha = 0.18 + 0.82 * Math.min(1, Math.abs(I) / 1.1);
        const [x, y] = [cx + R * 0.5 * Math.cos(a), cy - R * 0.5 * Math.sin(a)];
        const r = R * 0.05;
        disc(ctx, x, y, r, INK.current);
        ctx.globalAlpha = 1;
        if (Math.abs(I) < 0.12) continue;
        if (I > 0) disc(ctx, x, y, r * 0.34, '#0a0a1a');
        else {
          ctx.strokeStyle = '#0a0a1a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (const s of [1, -1]) {
            ctx.moveTo(x - r * 0.5, y - s * r * 0.5);
            ctx.lineTo(x + r * 0.5, y + s * r * 0.5);
          }
          ctx.stroke();
        }
        // Current out of the page, crossed with the field: only the part along the rim turns the rotor.
        const F = R * 0.1 * I;
        const [fx, fy] = [-total[1] * F, total[0] * F];
        const l = Math.hypot(fx, fy);
        const cut = Math.min(1, (R * 0.3) / Math.max(l, 1e-9));
        const edge = (r + 1) / Math.max(l, 1e-9);
        if (l > 5) arrow(ctx, x + fx * edge, y - fy * edge, x + fx * (edge + cut), y - fy * (edge + cut), INK.force, 1.6);
      }
      disc(ctx, cx + R * 0.38 * Math.cos(q.s.angle), cy - R * 0.38 * Math.sin(q.s.angle), R * 0.03, '#ffffff');
      // What each coil adds, head to tail, and the sum.
      const unit = R * 0.3;
      let [px, py] = [cx, cy];
      now.forEach((i, k) => {
        if (!f.amps[k]) return;
        const [nx, ny] = [px + unit * i * Math.cos(k * THIRD), py - unit * i * Math.sin(k * THIRD)];
        arrow(ctx, px, py, nx, ny, COLOURS[k], 1.8);
        [px, py] = [nx, ny];
      });
      arrow(ctx, cx, cy, px, py, INK.B, 5);

      drawAxes(ctx, c1, [0, 0.25, 0.5, 0.75, 1], [-1, 0, 1], { xLabel: 'part of a cycle', fmtX: tick, fmtY: tick });
      above(ctx, c1, 'current in each coil');
      f.phases.forEach((p, k) => {
        if (!f.amps[k]) return;
        drawCurve(ctx, c1, Array.from({ length: 81 }, (_, i) => [i / 80, Math.cos((2 * Math.PI * i) / 80 - p)] as [number, number]), COLOURS[k], 2, DASH[k]);
        disc(ctx, c1.x(q.wt / 2 / Math.PI), c1.y(now[k]), 4, COLOURS[k]);
      });
      line(ctx, c1.x(q.wt / 2 / Math.PI), c1.top, c1.x(q.wt / 2 / Math.PI), c1.top + c1.height, INK.dim, 1.2);
      drawAxes(ctx, c2, [-hertz, -hertz / 2, 0, hertz / 2, hertz].map((v) => Number(v.toFixed(3))), [-1, 0, 1], { xLabel: 'turns of the rotor each second', fmtX: tick, fmtY: tick });
      above(ctx, c2, 'turning force on the rotor, on average');
      line(ctx, c2.x(0), c2.top, c2.x(0), c2.top + c2.height, INK.axis, 1);
      line(ctx, c2.left, c2.y(0), c2.left + c2.width, c2.y(0), INK.axis, 1);
      drawCurve(ctx, c2, curve, INK.power, 2.4);
      for (const s of [1, -1]) line(ctx, c2.left, c2.y(s * load), c2.left + c2.width, c2.y(s * load), INK.exact, 1.2, [5, 5]);
      disc(ctx, c2.x(q.speed / 2 / Math.PI), c2.y(pull(q.speed)), 6, INK.measured);
    },
    [w, h, q.s.t, q.wt, feed, hertz, load, curve],
  );
  const slip = 1 - (way * q.speed) / sync;
  const still = Math.abs(q.speed) < 0.12 * sync;
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[700px] w-full overflow-hidden sm:h-[460px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`Still coils round a rotor. The field turns ${fmt(hertz, 1)} times a second and the rotor ${fmt(Math.abs(q.speed) / 2 / Math.PI, 2)} times.`} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="How the coils are fed" options={[{ value: 'three', label: 'Three currents, a third apart' }, { value: 'swapped', label: 'Two wires swapped' }, { value: 'one', label: 'One coil only' }]} value={feed} onValueChange={setFeed} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Cycles each second" value={hertz} displayValue={fmt(hertz, 1)} min={0.2} max={2} step={0.1} onValueChange={setHertz} />
          <LabeledSlider label="Load on the shaft" value={load} displayValue={fmt(load, 2)} min={0} max={1.2} step={0.05} onValueChange={setLoad} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => { q.s = { ...q.s, omega: q.s.omega + 0.7 * sync }; q.speed = q.s.omega; redraw(); }}>Give it a push</ActionButton>
          <ActionButton onClick={() => { q.s = { ...q.s, omega: 0, i: [0, 0] }; q.speed = 0; redraw(); }}>Stop it</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(Math.abs(q.speed) / 2 / Math.PI, 2)} label="turns of the rotor each second" />
          <DemoStat value={feed === 'one' ? 'to and fro' : fmt(hertz, 2)} label="turns of the field each second" />
          <DemoStat value={feed === 'one' ? '—' : `${fmt(100 * slip, 0)}%`} label="how far the rotor lags in speed: the slip" />
        </div>
        <DemoCallout>
          {feed === 'one' ? (
            still ? <>One coil’s field only grows, shrinks and turns over, and the rotor does not know which way to go. Give it a push.</> : <>Once moving, it is dragged along, for a field that beats to and fro is two half-strength fields turning opposite ways. Small household motors need a trick to get started for just this reason.</>
          ) : still ? (
            load > Math.abs(pull(0)) ? <>The load is more than the motor can start. The field sweeps past the rotor and heats its bars. Lighten the load.</> : <>The field is sweeping past the rotor, stirring up currents in its bars, and those currents drag it round.</>
          ) : (
            <>
              No coil moves, yet the sum of the three is an arrow of constant length that goes round. The rotor follows, always a little behind: if it caught up, nothing would change inside it and there would be no current to pull on. {feed === 'swapped' ? 'Swapping any two wires sends it the other way.' : ''}
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={COLOURS[0]}>first coil</Key>
          <Key colour={COLOURS[1]} dashed>second</Key>
          <Key colour={COLOURS[2]} dashed>third</Key>
          <Key colour={INK.B}>the field they make together</Key>
          <Key colour={INK.current} dot>current in the bars of the rotor: dot towards you, cross away</Key>
          <Key colour={INK.force}>push of the field on each bar</Key>
          <Key colour={INK.measured} dot>where the motor is running</Key>
          <Key colour={INK.exact} dashed>load</Key>
        </Legend>
        <DemoNote>A motor seen end on, slowed to about one cycle a second; mains current makes 50 or 60. Forces are in scaled units. The rotor has no wires to the outside and no magnet, only a cage of bars joined at their ends, worked out here as two closed loops at right angles.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
