'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, plusMinus, sig } from '@/components/QFT/Vacuum/plot';
import { SITES, createRatchet, ratchetRunner, ratchetSteady, stallLoad, type Ratchet } from '@/lib/thermo/demon';
import { line, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/** Feynman’s ratchet and pawl: a wheel that can only turn one way, or so it seems, between two temperatures. */

const TEETH = 10;
/** Chain time per second, and the length of a block for the error bar. */
const RATES = [
  { value: 40, label: 'Slow' },
  { value: 400, label: 'Normal' },
  { value: 8000, label: 'Fast' },
];
const BLOCK = 500;

interface Setup {
  T1: number;
  T2: number;
  tooth: number;
  load: number;
  leak: number;
}

function makeSim(seed: number) {
  return { ratchet: createRatchet(seed) as Ratchet, trace: [[0, 0]] as [number, number][], blocks: [] as number[], last: 0, next: BLOCK, angle: 0, jitter: 0 };
}

export function RatchetPanel() {
  const [setup, setSetup] = useState<Setup>({ T1: 2, T2: 1, tooth: 3, load: 0, leak: 0 });
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(400);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const seed = useRef(4);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(seed.current);
  const s = ref.current;
  const run = useMemo(() => ratchetRunner(setup), [setup]);
  const steady = useMemo(() => ratchetSteady(setup), [setup]);

  const advance = (dt: number) => {
    const r = s.ratchet;
    const deadline = performance.now() + 9;
    let left = dt * rate;
    while (left > 0 && performance.now() < deadline) {
      const h = Math.min(left, 20, s.next - r.time);
      run(r, h);
      left -= h;
      if (r.time >= s.next - 1e-6) {
        s.blocks.push((r.teeth - s.last) / BLOCK);
        s.last = r.teeth;
        s.next += BLOCK;
      }
      const step = Math.max(10, r.time / 300);
      if (r.time - s.trace[s.trace.length - 1][0] >= step) s.trace.push([r.time, r.teeth]);
    }
    if (s.trace.length > 900) s.trace = s.trace.filter((_, i) => i % 2 === 0);
    const target = r.teeth + (0.92 * r.site) / (SITES - 1);
    s.angle += Math.abs(target - s.angle) > 4 ? target - s.angle : (target - s.angle) * Math.min(1, 25 * dt);
    s.jitter = r.site;
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const rebuild = () => {
    seed.current++;
    ref.current = makeSim(seed.current);
    redraw();
  };
  const set = (over: Partial<Setup>) => {
    setSetup((now) => ({ ...now, ...over }));
    rebuild();
    setRunning(true);
  };

  const n = s.blocks.length;
  const mean = n > 0 ? s.blocks.reduce((a, b) => a + b, 0) / n : NaN;
  const error = n > 2 ? Math.sqrt(s.blocks.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) / n) : NaN;
  const stall = stallLoad(setup);
  const per = 1000;

  const wheelRef = useCanvas(
    (ctx, w, h) => {
      const R = Math.min(h * 0.33, w * 0.17);
      const cx = w * 0.7;
      const cy = h * 0.56;
      const turn = (s.angle / TEETH) * 2 * Math.PI;
      // The two boxes of gas.
      const box = (x: number, width: number, T: number, name: string) => {
        ctx.fillStyle = T > 1.05 ? INK.hotSoft : T < 0.95 ? INK.coldSoft : INK.panel;
        ctx.fillRect(x, 34, width, h - 58);
        ctx.strokeStyle = INK.axis;
        ctx.strokeRect(x, 34, width, h - 58);
        label(ctx, name, x + 4, 16, INK.text, 'left', SMALL);
      };
      box(12, w * 0.32, setup.T1, `vane’s gas, T₁ = ${fixed(setup.T1, 1)}`);
      box(w * 0.46, w * 0.5, setup.T2, `pawl’s gas, T₂ = ${fixed(setup.T2, 1)}`);
      // Axle and vane.
      const vx = 12 + w * 0.16;
      line(ctx, vx, cy, cx, cy, '#94a3b8', 4);
      for (let k = 0; k < 4; k++) {
        const a = turn + (k * Math.PI) / 2;
        line(ctx, vx, cy, vx + Math.sin(a) * 10, cy - Math.cos(a) * R * 0.85, INK.energy, 5);
      }
      // Wheel: each tooth climbs gently, then drops.
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = 0; k <= TEETH; k++) {
        const base = (k / TEETH) * 2 * Math.PI - turn - Math.PI / 2;
        const tip = base - 0.001;
        if (k > 0) ctx.lineTo(cx + R * Math.cos(tip), cy + R * Math.sin(tip));
        ctx.lineTo(cx + 0.78 * R * Math.cos(base), cy + 0.78 * R * Math.sin(base));
      }
      ctx.fill();
      ctx.stroke();
      disc(ctx, cx, cy, 5, INK.text);
      const mark = -turn - Math.PI / 2;
      disc(ctx, cx + 0.55 * R * Math.cos(mark), cy + 0.55 * R * Math.sin(mark), 4, INK.accent);
      // Pawl resting on the tooth under it.
      const within = s.angle - Math.floor(s.angle);
      const lift = 0.78 + 0.22 * within;
      const pawlY = cy - R * lift - 3;
      line(ctx, cx + R * 0.95, cy - R * 1.18, cx, pawlY, INK.accent, 4);
      disc(ctx, cx + R * 0.95, cy - R * 1.18, 4, INK.accent);
      disc(ctx, cx, pawlY, 4, INK.accent);
      // The load hangs from the axle.
      const weight = cy + 22 + Math.max(0, Math.min(h * 0.3, h * 0.15 - s.angle * 0.6));
      const lx = w * 0.4;
      if (setup.load > 0) {
        line(ctx, lx, cy, lx, weight, INK.axis, 1.5);
        ctx.fillStyle = INK.work;
        ctx.fillRect(lx - 8, weight, 16, 8 + 2 * setup.load);
      }
    },
    [tick, setup],
  );

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(1000, s.ratchet.time);
      const ys = s.trace.map((p) => p[1]).concat(s.ratchet.teeth, steady.turning * t1, 5, -5);
      const lo = Math.min(...ys);
      const hi = Math.max(...ys);
      const pad = 0.08 * (hi - lo);
      const plot = makePlot(w, h, [0, t1], [lo - pad, hi + pad], { left: 56, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, t1, 3), niceTicks(lo - pad, hi + pad, 4), { xLabel: 'time', yLabel: 'teeth turned', fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      drawCurve(ctx, plot, [[0, 0], [t1, steady.turning * t1]], INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, [...s.trace, [s.ratchet.time, s.ratchet.teeth]], INK.measured, 1.75);
    },
    [tick, steady],
  );

  const efficiencyRef = useCanvas(
    (ctx, w, h) => {
      const most = Math.max(1, Math.min(8, stall > 0 ? 1.1 * stall : 8));
      const top = Math.max(0.1, 1.15 * steady.carnot);
      const plot = makePlot(w, h, [0, most], [0, top], { left: 52, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, most, 4), niceTicks(0, top, 4), { xLabel: 'load, energy per tooth', yLabel: 'efficiency' });
      line(ctx, plot.left, plot.y(steady.carnot), plot.left + plot.width, plot.y(steady.carnot), INK.exact, 1.5, [6, 4]);
      label(ctx, 'Carnot', plot.left + 8, plot.y(steady.carnot) + (steady.carnot > 0 ? 11 : -11), INK.exact, 'left', SMALL);
      const points = Array.from({ length: 121 }, (_, i): [number, number] => {
        const load = (most * i) / 120;
        return [load, ratchetSteady({ ...setup, load }).efficiency ?? NaN];
      });
      drawCurve(ctx, plot, points, INK.work, 2);
      if (steady.efficiency !== null && setup.load <= most) disc(ctx, plot.x(setup.load), plot.y(steady.efficiency), 6, INK.work);
    },
    [setup, steady],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={wheelRef} className="h-[240px] w-full" role="img" aria-label={`A vane in a gas at ${fixed(setup.T1, 1)} turning a toothed wheel held by a pawl in a gas at ${fixed(setup.T2, 1)}. Turned ${s.ratchet.teeth} teeth so far.`} />
        <div className="grid md:grid-cols-2">
          <canvas ref={traceRef} className="h-[220px] w-full" role="img" aria-label={`Teeth turned against time, beside the exact average rate of ${sig(per * steady.turning, 3)} per thousand`} />
          <canvas ref={efficiencyRef} className="h-[220px] w-full" role="img" aria-label={`Exact efficiency against load, below Carnot’s limit of ${fixed(100 * steady.carnot, 0)} per cent`} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => set({ T1: 1, T2: 1 })}>
            Equal temperatures
          </ActionButton>
          <ActionButton onClick={() => set({ T1: 2, T2: 1 })}>Hot vane</ActionButton>
          <ActionButton onClick={() => set({ T1: 1, T2: 2 })}>Hot pawl</ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.05)} onReset={rebuild} resetLabel="Start again" />
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Speed of the simulation" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <LabeledSlider label="Temperature of the vane’s gas, T₁" value={setup.T1} displayValue={fixed(setup.T1, 1)} min={0.5} max={3} step={0.1} tone="rose" onValueChange={(T1) => set({ T1 })} />
          <LabeledSlider label="Temperature of the pawl’s gas, T₂" value={setup.T2} displayValue={fixed(setup.T2, 1)} min={0.5} max={3} step={0.1} tone="blue" onValueChange={(T2) => set({ T2 })} />
          <LabeledSlider label="Energy to lift the pawl over a tooth" value={setup.tooth} displayValue={fixed(setup.tooth, 1)} min={1} max={5} step={0.5} onValueChange={(tooth) => set({ tooth })} />
          <LabeledSlider label="Load: energy to wind the weight up by a tooth" value={setup.load} displayValue={fixed(setup.load, 1)} min={0} max={6} step={0.1} tone="amber" onValueChange={(load) => set({ load })} />
          <LabeledSlider label="Heat leaking along the axle and spring" value={setup.leak} displayValue={`${fixed(100 * setup.leak, 0)}%`} min={0} max={0.5} step={0.05} onValueChange={(leak) => set({ leak })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n > 2 ? plusMinus(per * mean, per * error, 2) : 'measuring'} label="measured: teeth per 1,000 units of time" />
          <DemoStat value={fixed(per * steady.turning, 2)} label="exact, from the steady state of the chain" tone="teal" />
          <DemoStat value={`${fixed(per * steady.heat1, 1)}, ${fixed(per * steady.heat2, 1)}`} label="exact heat out of the vane’s gas, and into the pawl’s, per 1,000" tone="rose" />
          <DemoStat value={steady.efficiency === null ? 'no work' : `${fixed(100 * steady.efficiency, 1)}%`} label={`efficiency; Carnot’s limit ${fixed(100 * steady.carnot, 1)}%`} tone="amber" />
        </div>
        <DemoCallout>
          {Math.abs(setup.T1 - setup.T2) < 0.05
            ? setup.load === 0
              ? 'At one temperature it jerks both ways and gets nowhere. The pawl is as warm as everything else, and now and then it jumps off the wheel by itself, exactly as often as the vane manages to climb a tooth.'
              : 'At one temperature the load simply pulls the wheel backwards, a slip at a time.'
            : steady.efficiency !== null
              ? setup.leak > 0
                ? 'It lifts the weight, but heat also runs straight from one gas to the other, whether or not the wheel turns. Near stalling that is all it does, so the efficiency falls to nothing there.'
                : 'It is a heat engine, like any other. Raise the load towards the stalling point and the efficiency climbs to Carnot’s limit, as the turning dies away.'
              : setup.load > 0
                ? 'The wheel goes backwards, and the weight comes down.'
                : setup.T1 > setup.T2
                  ? 'With the pawl kept colder it seldom jumps by itself, and the wheel goes forwards. Give it some load to lift.'
                  : 'With the pawl hotter than the vane, it jumps about, the spring drives it down the slope of the teeth, and the wheel turns the other way.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>this wheel</Key>
          <Key colour={INK.exact} dashed>
            exact average, and Carnot’s limit
          </Key>
          <Key colour={INK.work}>efficiency, exact</Key>
        </Legend>
        <DemoNote>
          A Markov chain: {SITES} places up each tooth, hops up and down the slope with energy from the vane’s gas, and the drop over the edge (or the rare jump back) with
          energy from the pawl’s. k = 1, and a hop that costs no energy is tried once per unit of time. The drawing turns smoothly between hops. With no leak, stalling needs a load of {fixed(Math.max(0, stall), 1)}.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
