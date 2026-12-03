'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type RatchetShape, meanWithError, ratchetEnergy, ratchetPrediction, sawtooth, stepRatchet } from '@/lib/thermo/brownian';
import { makeRng } from '@/lib/mechanics/numerics';
import { line, useGasLoop, useVisible } from '../Gas/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { GRAIN } from './shared';

/** A sawtooth switched on and off: random motion made to go one way, at a price. */

type Mode = 'flashing' | 'on' | 'off';
const MODES: { value: Mode; label: string }[] = [
  { value: 'flashing', label: 'Flashing' },
  { value: 'on', label: 'Always on' },
  { value: 'off', label: 'Always off' },
];
interface Setup extends RatchetShape {
  onTime: number;
  offTime: number;
}
const DEFAULT: Setup = { V: 10, peak: 0.2, load: 0, onTime: 0.1, offTime: 0.04 };
const N = 400;
const DT = 2e-4;
const SLICE = 1e-3;

function make(seed: number) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    x: new Float64Array(N),
    t: 0,
    /** Time into the present phase, and which it is. */
    phase: 0,
    on: true,
    cycles: 0,
    energyIn: 0,
    history: [[0, 0, 0]] as [number, number, number][],
    /** Places when counting began, at the end of the first cycle, and at the end of the latest one. */
    from: null as Float64Array | null,
    latest: null as Float64Array | null,
    fromCycles: 0,
    fromEnergy: 0,
    samples: 0,
  };
}

export function RatchetPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [mode, setMode] = useState<Mode>('flashing');
  const [running, setRunning] = useState(true);
  const [fast, setFast] = useState(0);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(1);
  const s = sim.current;
  const cycle = setup.onTime + setup.offTime;

  const step = (h: number) => {
    const shape: RatchetShape = setup;
    const on = mode === 'on' || (mode === 'flashing' && s.on);
    for (let k = 0; k < Math.round(h / DT); k++) stepRatchet(s.x, shape, on, DT, s.rng);
    s.t += h;
    s.phase += h;
    if (s.phase >= (s.on ? setup.onTime : setup.offTime) - 1e-9) {
      s.phase = 0;
      // Switching on lifts every walker by the sawtooth where it stands; switching off gives that back.
      if (mode === 'flashing') s.energyIn += (s.on ? -1 : 1) * ratchetEnergy(s.x, shape);
      s.on = !s.on;
      if (s.on) {
        s.cycles++;
        if (s.from) s.latest = s.x.slice();
        else if (s.cycles >= 2) {
          s.from = s.x.slice();
          s.fromCycles = s.cycles;
          s.fromEnergy = s.energyIn;
        }
      }
    }
    s.samples++;
    if (s.samples % 5 === 0) {
      const [mean, error] = meanWithError(s.x);
      s.history.push([s.t, mean, error]);
      if (s.history.length > 900) s.history = s.history.filter((_, i) => i % 2 === 0);
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, fast ? 0.5 : 0.12, SLICE);

  const prediction = useMemo(
    () => ratchetPrediction({ V: setup.V, peak: setup.peak, load: setup.load }, mode === 'off' ? 0 : mode === 'on' ? cycle : setup.onTime, mode === 'on' ? 0 : mode === 'off' ? cycle : setup.offTime),
    [setup, mode, cycle],
  );

  const rebuild = (part: Partial<Setup>, nextMode: Mode = mode) => {
    setSetup({ ...setup, ...part });
    setMode(nextMode);
    sim.current = make(s.seed + 1);
    setRunning(true);
    redraw();
  };

  const isOn = mode === 'on' || (mode === 'flashing' && s.on);
  const [mean] = meanWithError(s.x);

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const span = 10; // periods across
      const left = mean - span / 2;
      const X = (x: number) => ((x - left) / span) * w;
      const base = h - 40;
      const high = h - 96;
      const Y = (u: number) => base - (u / 15) * high;
      const from = Math.floor(left) - 1;
      ctx.lineWidth = 2;
      ctx.strokeStyle = isOn ? INK.entropy : INK.grid;
      ctx.fillStyle = isOn ? INK.entropySoft : 'rgba(0, 0, 0, 0)';
      ctx.beginPath();
      ctx.moveTo(X(from), base);
      for (let k = from; k <= left + span + 1; k++) {
        ctx.lineTo(X(k), Y(0));
        ctx.lineTo(X(k + setup.peak), Y(setup.V));
      }
      ctx.lineTo(X(left + span + 2), base);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < N; i++) {
        const px = X(s.x[i]);
        if (px < -4 || px > w + 4) continue;
        const u = isOn ? sawtooth(s.x[i], setup) : 0;
        disc(ctx, px, Y(u) - 5 - ((i * 37) % 28), 2, i === 0 ? INK.other : GRAIN);
      }
      for (let k = Math.ceil(left); k <= left + span; k++) label(ctx, String(k).replace('-', '−'), X(k), base + 14, INK.dim, 'center');
      label(ctx, isOn ? 'sawtooth on' : 'sawtooth off', 12, 16, isOn ? INK.entropy : INK.dim);
      const mx = X(mean);
      line(ctx, mx, base + 24, mx, base + 36, INK.measured, 3);
      label(ctx, `average ${fixed(mean, 2)}`, mx + 8, base + 31, INK.measured);
      if (setup.load > 0) label(ctx, '← load', w - 12, 16, INK.pressure, 'right');
      label(ctx, 'place, in periods', 12, base + 31, INK.dim);
    },
    [tick, setup, mode],
  );

  const slope = prediction.shift / cycle;
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const span = Math.max(1, s.t);
      const values = s.history.map((p) => p[1]);
      const lo = Math.min(-0.6, 1.15 * Math.min(...values, slope * span));
      const hi = Math.max(0.6, 1.15 * Math.max(...values, slope * span));
      const plot = makePlot(w, h, [0, span], [lo, hi], { left: 50, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, span, 5), niceTicks(lo, hi, 4), { xLabel: 'time', yLabel: 'average place, periods', fmtX: (v) => sig(v, 3), fmtY: (v) => sig(v, 2) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.muted, 1);
      drawCurve(ctx, plot, [[0, 0], [span, slope * span]], INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, s.history.map(([t, m, e]) => [t, m + e]), INK.grid, 1);
      drawCurve(ctx, plot, s.history.map(([t, m, e]) => [t, m - e]), INK.grid, 1);
      drawCurve(ctx, plot, s.history.map(([t, m]) => [t, m]), INK.measured, 2.5);
    },
    [tick, setup, mode],
  );

  const counted = s.from ? s.cycles - s.fromCycles : 0;
  const { from: started, latest } = s;
  const [moved, movedError] = started && latest && counted > 0 ? meanWithError(latest.map((v, i) => (v - started[i]) / counted)) : [NaN, NaN];
  const energyIn = mode === 'flashing' ? (counted > 0 ? (s.energyIn - s.fromEnergy) / counted : NaN) : 0;
  const work = prediction.shift * setup.load;
  const stalled = mode === 'flashing' && Math.abs(prediction.shift) < 0.01;

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[260px] w-full" role="img" aria-label={`Walkers on a sawtooth that is ${isOn ? 'on' : 'off'}. Their average place is ${fixed(mean, 2)} periods.`} />
        <canvas ref={chartRef} className="h-[210px] w-full" role="img" aria-label="Average place of the walkers against time, measured and predicted." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={MODES} value={mode} onValueChange={(m) => rebuild({}, m)} aria-label="What the sawtooth does" />
          <OptionGroup
            options={[
              { value: 0, label: 'Slow' },
              { value: 1, label: 'Fast' },
            ]}
            value={fast}
            onValueChange={setFast}
            aria-label="Speed of the film"
          />
        </div>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={() => rebuild({})} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Height of the teeth" value={setup.V} displayValue={`${setup.V} kT`} min={1} max={15} onValueChange={(V) => rebuild({ V })} tone="violet" />
          <LabeledSlider label="Where the peak is" value={setup.peak} displayValue={setup.peak === 0.5 ? 'halfway: symmetric' : fixed(setup.peak, 2)} min={0.1} max={0.9} step={0.05} onValueChange={(v) => rebuild({ peak: Math.round(v * 100) / 100 })} tone="violet" />
          <LabeledSlider label="Time on" value={setup.onTime} displayValue={fixed(setup.onTime, 2)} min={0.01} max={0.3} step={0.01} onValueChange={(onTime) => rebuild({ onTime })} />
          <LabeledSlider label="Time off" value={setup.offTime} displayValue={fixed(setup.offTime, 2)} min={0.01} max={0.2} step={0.01} onValueChange={(offTime) => rebuild({ offTime })} />
          <LabeledSlider label="Load pulling backwards" value={setup.load} displayValue={`${fixed(setup.load, 1)} kT per period`} min={0} max={4} step={0.2} onValueChange={(load) => rebuild({ load })} tone="fuchsia" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(movedError) ? `${fixed(moved, 3)} ± ${fixed(movedError, 3)}` : '—'} label={`periods moved per cycle, ${N} walkers`} />
          <DemoStat value={fixed(prediction.shift, 3)} label="the same from the diffusion equation" tone="teal" />
          <DemoStat value={Number.isFinite(energyIn) ? `${fixed(energyIn, 2)} kT` : '—'} label={`put in per walker per cycle by switching; predicted ${fixed(mode === 'flashing' ? prediction.energyIn : 0, 2)}`} tone="orange" />
          <DemoStat
            value={setup.load > 0 && mode === 'flashing' && work > 0 ? `${fixed(work, 2)} kT, ${sig((100 * work) / prediction.energyIn, 2)}%` : setup.load > 0 ? `${fixed(work, 2)} kT` : 'no load'}
            label="work done on the load per cycle (predicted), and share of the energy put in"
            tone="amber"
          />
        </div>
        <DemoCallout>
          {mode === 'on'
            ? setup.load > 0
              ? 'Left on, the teeth hold the walkers back a little and the load drags them the way it pulls. A standing ratchet does no work for you.'
              : 'A sawtooth that just stands there, however lopsided, moves nobody. Walkers that climb the short steep side are exactly balanced by those that climb the long gentle one. If it were not so, heat at one temperature would be doing work.'
            : mode === 'off'
              ? 'Plain diffusion: the cloud spreads both ways, and its average goes nowhere except where the load drags it.'
              : setup.peak === 0.5
                ? 'Flashing, but symmetric: there is nothing to tell forwards from backwards.'
                : stalled
                  ? 'Hardly a drift: the load, or the timing, has the better of it.'
                  : prediction.shift > 0
                    ? 'On: everyone slides into a valley. Off: everyone wanders, and no way is favoured. On again: the ridge ahead is near, so some have got past it and are swept on to the next valley; hardly any have passed the far ridge behind. Switching is what pays for the motion.'
                    : setup.load > 0
                      ? 'The load wins: the walkers are dragged back.'
                      : 'With the near ridge behind them, the same flashing carries the walkers backwards.'}
        </DemoCallout>
        <Legend>
          <Key colour={GRAIN}>walkers</Key>
          <Key colour={INK.entropy}>the sawtooth</Key>
          <Key colour={INK.measured}>average place, with its error</Key>
          <Key colour={INK.exact} dashed>
            predicted drift, once settled
          </Key>
        </Legend>
        <DemoNote>
          Units in which the period, kT and the diffusion constant are all 1, so a walker left alone spreads by one period in a time ½. The walkers are moved in time steps of 0.0002; the prediction solves the diffusion equation on a ring of 60 cells. For scale: the
          motor kinesin takes steps of 8 nm, each paid for by one ATP, worth about 20 kT. A real motor is a machine with moving parts and couples its fuel far more tightly than this; a flashing ratchet shows only that energy and lopsidedness are enough.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
