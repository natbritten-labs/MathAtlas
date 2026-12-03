'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Gas, WALLS, createGas, stepGas, temperatureOf } from '@/lib/thermo/gas';
import {
  RunningMean,
  SCATTER_WINDOW,
  WallGauge,
  crowding,
  forceScatter,
  hardDiscPressure,
  idealPressure,
  scaleVelocities,
  wallLength,
} from '@/lib/thermo/kinetic';
import { INK, arrow, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { type Frame, drawDiscs, errorDot, line, useGasLoop, useVisible } from './shared';

/**
 * A box of discs whose right-hand wall the reader drags. Every hit on that wall
 * is a spike on a chart of the push against time; the running average is the
 * pressure. The other three walls are heat baths at the chosen temperature.
 */

const HEIGHT = 1;
const W_MIN = 0.5;
const W_MAX = 2;
const COUNTS = [1, 10, 100, 300];
const BIN = 1 / 30;
const CHART_WINDOW = 8;

/** The fattest discs allowed: they fill 30% of the box when it is at its narrowest. */
const largestRadius = (n: number) => Math.min(0.03, Math.sqrt((0.3 * W_MIN * HEIGHT) / (Math.PI * n)));

interface Hit {
  y: number;
  t: number;
  kick: number;
}

interface Bin {
  t: number;
  p: number;
  average: number;
}

function makeSim(n: number, radius: number, width: number, temperature: number, mass: number, seed: number) {
  const gas = createGas({ n, width, height: HEIGHT, radius, temperature, mass, seed });
  gas.bath = { left: temperature, bottom: temperature, top: temperature };
  return {
    gas,
    gauge: new WallGauge(gas),
    scatter: new RunningMean(),
    temperature: new RunningMean(),
    settleUntil: 0,
    settled: true,
    windowStart: 0,
    windowImpulse: 0,
    bins: [] as Bin[],
    binStart: 0,
    binImpulse: 0,
    hits: [] as Hit[],
    before: new Float64Array(n),
    hitCount: 0,
    top: 0,
  };
}
type Sim = ReturnType<typeof makeSim>;

/** Forget the averages and wait a couple of crossing times before starting new ones. */
function remeasure(sim: Sim, temperature: number): void {
  const { gas } = sim;
  sim.settleUntil = gas.t + (1.5 * gas.width) / Math.sqrt(temperature / gas.m[0]);
  sim.settled = false;
  sim.gauge = new WallGauge(gas);
  sim.scatter = new RunningMean();
  sim.temperature = new RunningMean();
  sim.hitCount = 0;
}

const windowLength = (gas: Gas, temperature: number) => (SCATTER_WINDOW * wallLength(gas, 'top')) / Math.sqrt(temperature / gas.m[0]);

export function KicksPanel() {
  const [n, setN] = useState(1);
  const [temperature, setTemperature] = useState(1);
  const [mass, setMass] = useState(1);
  const [radius, setRadius] = useState(0.012);
  const [target, setTarget] = useState(1);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [scatterPoints, setScatterPoints] = useState<Record<number, { value: number; error: number }>>({});
  const [visible, watch] = useVisible();

  const r = Math.min(radius, largestRadius(n));
  const seed = useRef(11);
  const sim = useRef<Sim | null>(null);
  sim.current ??= makeSim(n, r, target, temperature, mass, seed.current);
  const s = sim.current;

  const tau = windowLength(s.gas, temperature);
  const slice = tau / Math.max(1, Math.ceil(tau * 120));

  const step = (h: number) => {
    const { gas } = s;
    const gap = target - gas.width;
    const moving = gap !== 0;
    if (moving) {
      const limit = Math.max(0.6, 0.6 * Math.sqrt(temperature / mass));
      gas.piston.v = clamp(gap / h, -limit, limit);
    }
    s.before.set(gas.vx.subarray(0, gas.n));
    const impulse = gas.impulse.right;
    stepGas(gas, h);
    if (moving) {
      gas.piston.v = 0;
      if (Math.abs(target - gas.width) < 1e-9) gas.width = target;
      remeasure(s, temperature);
    }
    if (gas.impulse.right > impulse) {
      for (let i = 0; i < gas.n; i++) {
        if (s.before[i] > 0 && gas.vx[i] < 0 && gas.x[i] > gas.width - gas.r[i] - 1.05 * h * Math.abs(s.before[i])) {
          s.hits.push({ y: gas.y[i], t: gas.t, kick: 2 * mass * s.before[i] });
          s.hitCount++;
        }
      }
      if (s.hits.length > 160) s.hits.splice(0, s.hits.length - 160);
    }
    if (gas.t - s.binStart >= BIN) {
      const p = (gas.impulse.right - s.binImpulse) / ((gas.t - s.binStart) * wallLength(gas, 'right'));
      s.bins.push({ t: gas.t, p, average: s.gauge.walls.right.mean });
      s.binStart = gas.t;
      s.binImpulse = gas.impulse.right;
      while (s.bins.length && s.bins[0].t < gas.t - CHART_WINDOW - BIN) s.bins.shift();
    }
    if (!s.settled) {
      if (gas.t < s.settleUntil) return;
      s.settled = true;
      s.gauge = new WallGauge(gas);
      s.hitCount = 0;
      s.windowStart = gas.t;
      s.windowImpulse = gas.impulse.right;
      return;
    }
    if (gas.t - s.windowStart >= tau * (1 - 1e-6)) {
      s.scatter.add(gas.impulse.right - s.windowImpulse);
      s.temperature.add(temperatureOf(gas));
      s.gauge.sample();
      s.windowStart = gas.t;
      s.windowImpulse = gas.impulse.right;
      if (s.scatter.count >= 40 && s.scatter.count % 20 === 0 && s.scatter.mean > 0) {
        const value = s.scatter.deviation / s.scatter.mean;
        setScatterPoints((points) => ({ ...points, [n]: { value, error: value / Math.sqrt(2 * s.scatter.count) } }));
      }
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, slow ? 0.25 : 1, slice);

  const rebuild = (nextN: number, nextRadius: number) => {
    seed.current += 1;
    sim.current = makeSim(nextN, Math.min(nextRadius, largestRadius(nextN)), s.gas.width, temperature, mass, seed.current);
    redraw();
  };
  const changeN = (value: number) => {
    setN(value);
    rebuild(value, radius);
  };
  const changeRadius = (value: number) => {
    setRadius(value);
    setScatterPoints({});
    rebuild(n, value);
  };
  const changeTemperature = (value: number) => {
    scaleVelocities(s.gas, Math.sqrt(value / temperature));
    s.gas.bath = { left: value, bottom: value, top: value };
    setTemperature(value);
    remeasure(s, value);
    redraw();
  };
  const changeMass = (value: number) => {
    scaleVelocities(s.gas, Math.sqrt(mass / value));
    s.gas.m.fill(value);
    setMass(value);
    remeasure(s, temperature);
    redraw();
  };
  const changeWidth = (value: number) => {
    setTarget(clamp(Math.round(value * 100) / 100, W_MIN, W_MAX));
    // The wall moves only while time does.
    setRunning(true);
  };
  const reset = () => {
    rebuild(n, radius);
    setScatterPoints({});
  };

  const { gas, gauge } = s;
  const width = gas.width;
  const ideal = idealPressure(n, temperature, width, HEIGHT);
  const predicted = hardDiscPressure(n, temperature, width, HEIGHT, r);
  const scatterPredicted = forceScatter(n, crowding(n, width, HEIGHT, r));
  const scatterNow = scatterPoints[n];
  const p = gauge.all;

  const frameOf = (w: number, h: number): Frame => {
    const scale = Math.min((w - 34) / W_MAX, (h - 26) / HEIGHT);
    return { x: Math.max(12, (w - W_MAX * scale) / 2 - 8), y: (h + HEIGHT * scale) / 2, scale };
  };

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = frameOf(w, h);
      const wall = frame.x + width * frame.scale;
      const top = frame.y - HEIGHT * frame.scale;
      // Where the box could reach.
      ctx.strokeStyle = INK.grid;
      ctx.strokeRect(frame.x, top, W_MAX * frame.scale, HEIGHT * frame.scale);
      ctx.strokeStyle = INK.hot;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wall, top - 1.5);
      ctx.lineTo(frame.x - 1.5, top - 1.5);
      ctx.lineTo(frame.x - 1.5, frame.y + 1.5);
      ctx.lineTo(wall, frame.y + 1.5);
      ctx.stroke();
      ctx.globalAlpha = 1;
      drawDiscs(ctx, gas, frame, Math.sqrt(1.5));
      // Flashes where discs have just hit.
      const fade = 0.4;
      const typical = 2 * Math.sqrt(mass * temperature);
      const crowd = Math.min(1, 12 / Math.sqrt(n * 4));
      for (const hit of s.hits) {
        const age = (gas.t - hit.t) / fade;
        if (age > 1 || age < 0) continue;
        const y = frame.y - hit.y * frame.scale;
        ctx.globalAlpha = (1 - age) * crowd;
        ctx.fillStyle = INK.pressure;
        const size = clamp((hit.kick / typical) * 10, 4, 24);
        ctx.beginPath();
        ctx.ellipse(wall, y, 4 + 3 * age, size * (0.6 + age), 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillRect(wall, y - 1, size * 1.4 * (1 - 0.4 * age), 2);
      }
      ctx.globalAlpha = 1;
      line(ctx, wall, top - 4, wall, frame.y + 4, dragging ? INK.text : INK.pressure, 5);
      // A handle.
      ctx.fillStyle = dragging ? INK.text : INK.pressure;
      ctx.beginPath();
      ctx.roundRect(wall - 7, frame.y - 0.5 * HEIGHT * frame.scale - 16, 14, 32, 5);
      ctx.fill();
      const middle = frame.y - 0.5 * HEIGHT * frame.scale;
      arrow(ctx, wall + 9, middle, 14, 0, INK.text, 2);
      arrow(ctx, wall - 9, middle, -14, 0, INK.text, 2);
    },
    [tick, n, r, temperature, mass, width, dragging],
  );

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(CHART_WINDOW, gas.t);
      const t0 = t1 - CHART_WINDOW;
      let high = 2.2 * predicted;
      for (const bin of s.bins) high = Math.max(high, bin.p * 1.05);
      s.top = s.top > 0 ? Math.max(high, s.top * 0.985) : high;
      const plot = makePlot(w, h, [t0, t1], [0, s.top], { left: 60, right: 10, top: 12, bottom: 34 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 4), niceTicks(0, s.top, 4), { xLabel: 'time', yLabel: 'push on the wall', fmtY: (v) => sig(v, 3), fmtX: (v) => fixed(v, 0) });
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.fillStyle = INK.pressure;
      ctx.globalAlpha = 0.75;
      const barWidth = Math.max(1.5, (BIN / CHART_WINDOW) * plot.width - 0.5);
      for (const bin of s.bins) {
        const y = plot.y(bin.p);
        ctx.fillRect(plot.x(bin.t) - barWidth, y, barWidth, plot.top + plot.height - y);
      }
      ctx.restore();
      drawCurve(ctx, plot, [[t0, predicted], [t1, predicted]], INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, s.bins.map((bin) => [bin.t, bin.average]), INK.measured, 2.5);
    },
    [tick, n, r, temperature, mass, width],
  );

  const scatterRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-0.1, 2.6], [-1.1, 0.75], { left: 56, right: 10, top: 12, bottom: 34 });
      const text = (v: number) => sig(10 ** v, 2);
      drawAxes(ctx, plot, [0, 1, 2, Math.log10(300)], [-1, -0.5, 0, 0.5], { xLabel: 'number of discs N', yLabel: 'scatter ÷ mean', fmtX: (v) => String(Math.round(10 ** v)), fmtY: text });
      drawCurve(ctx, plot, [[0, Math.log10(forceScatter(1))], [2.6, Math.log10(forceScatter(10 ** 2.6))]], INK.exact, 2, [6, 4]);
      label(ctx, '∝ 1/√N', plot.x(1.15) + 6, plot.y(Math.log10(forceScatter(10 ** 1.15))) - 12, INK.exact, 'left');
      for (const [key, point] of Object.entries(scatterPoints)) {
        const x = Math.log10(Number(key));
        const y = Math.log10(Math.max(point.value, 1e-3));
        errorDot(ctx, plot, x, y, (point.error / Math.max(point.value, 1e-3)) * Math.LOG10E, Number(key) === n ? INK.pressure : INK.measured, Number(key) === n ? 4.5 : 3.5);
      }
      if (Object.keys(scatterPoints).length === 0) label(ctx, 'measuring…', plot.left + 10, plot.top + plot.height - 14, INK.dim);
    },
    [scatterPoints, n],
  );

  const wallAt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [px] = pointerPos(e);
    const frame = frameOf(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return [px - (frame.x + width * frame.scale), (px - frame.x) / frame.scale];
  };

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[240px] w-full cursor-ew-resize touch-pan-y sm:h-[290px]"
          role="img"
          aria-label={`A box ${fixed(width, 2)} wide holding ${n} moving disc${n === 1 ? '' : 's'}. Drag the right-hand wall to change its width. Each hit on that wall flashes.`}
          onPointerDown={(e) => {
            if (Math.abs(wallAt(e)[0]) > 44) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (dragging) changeWidth(wallAt(e)[1]);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
        />
        <div className="grid sm:grid-cols-[3fr_2fr]">
          <canvas
            ref={traceRef}
            className="h-[190px] w-full"
            role="img"
            aria-label="The push on the right-hand wall against time, as a row of spikes, with its running average and the predicted pressure."
          />
          <canvas
            ref={scatterRef}
            className="h-[190px] w-full"
            role="img"
            aria-label="Scatter of the push divided by its average, against the number of discs, on logarithmic axes, with a line falling as one over the square root of the number."
          />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {COUNTS.map((count) => (
            <ActionButton key={count} primary={n === count} onClick={() => changeN(count)}>
              {count === 1 ? '1 disc' : `${count} discs`}
            </ActionButton>
          ))}
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => advance((slow ? 4 : 1) / 20)}
            onReset={reset}
            resetLabel="Start again"
            slow={slow}
            onSlow={setSlow}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Number of discs, N" value={n} min={1} max={300} onValueChange={changeN} />
          <LabeledSlider label="Width of the box (or drag the wall)" value={target} displayValue={fixed(width, 2)} min={W_MIN} max={W_MAX} step={0.01} onValueChange={changeWidth} />
          <LabeledSlider label="Temperature, kT" value={temperature} displayValue={fixed(temperature, 2)} min={0.25} max={4} step={0.05} onValueChange={changeTemperature} tone="rose" />
          <LabeledSlider label="Mass of each disc" value={mass} displayValue={fixed(mass, 2)} min={0.25} max={8} step={0.25} onValueChange={changeMass} />
          <LabeledSlider
            label="Radius of each disc"
            value={radius}
            displayValue={r < radius - 1e-9 ? `${fixed(r, 4)} (the most that fits)` : fixed(radius, 3)}
            min={0.004}
            max={0.03}
            step={0.001}
            onValueChange={changeRadius}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={Number.isFinite(p.error) ? `${sig(p.mean, 4)} ± ${sig(p.error, 2)}` : Number.isFinite(p.mean) ? `${sig(p.mean, 3)} ± …` : 'settling…'}
            label="pressure measured, all four walls"
          />
          <DemoStat value={sig(predicted, 4)} label="predicted, allowing for the discs’ size" tone="teal" />
          <DemoStat value={sig(ideal, 4)} label="predicted for points: NkT/A" tone="teal" />
          <DemoStat
            value={s.settled && gauge.all.count > 0 ? fixed(s.hitCount / Math.max(1e-9, gauge.all.count * tau), 1) : '—'}
            label="hits counted on the right-hand wall, per unit of time"
            tone="fuchsia"
          />
          <DemoStat value={Number.isFinite(s.temperature.mean) ? fixed(s.temperature.mean, 3) : '—'} label={`measured average energy per disc (kT = ${fixed(temperature, 2)})`} tone="rose" />
          <DemoStat value={scatterNow ? `${fixed(100 * scatterNow.value, 0)}% ± ${fixed(100 * scatterNow.error, 0)}%` : '—'} label="scatter of the push, measured" />
          <DemoStat value={`${fixed(100 * scatterPredicted, 0)}%`} label="scatter predicted, ∝ 1/√N" tone="teal" />
          <DemoStat value={fixed(Math.sqrt((2 * temperature) / mass), 2)} label="r.m.s. speed, √(2kT/m) in a flat gas" />
        </div>
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">The four walls: </span>
          {WALLS.map((wall) => {
            const m = gauge.walls[wall];
            const name = { left: 'left', right: 'right', bottom: 'floor', top: 'ceiling' }[wall];
            return (
              <span key={wall} className="mr-3 inline-block font-mono tabular-nums">
                {name} {Number.isFinite(m.mean) ? sig(m.mean, 3) : '—'}
                {Number.isFinite(m.error) ? ` ± ${sig(m.error, 1)}` : ''}
              </span>
            );
          })}
        </p>
        <DemoCallout>
          {n < 5
            ? 'Nothing here pushes steadily. There are only kicks, each with a long gap after it. But keep the average running and it heads for the dashed line.'
            : n < 60
              ? 'The kicks now overlap into a ragged push. Four times as many discs make it half as ragged, compared with its average.'
              : 'So many kicks arrive that the wall feels a nearly steady push. That is all pressure is. With the 10²³ or so molecules in a bottle of air, the raggedness is far too small to notice.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.pressure}>kicks on the right-hand wall</Key>
          <Key colour={INK.measured}>running average, and measured points</Key>
          <Key colour={INK.exact} dashed>
            prediction
          </Key>
          <Key colour={INK.hot}>walls kept at the set temperature</Key>
        </Legend>
        <DemoNote>
          The gas is flat, the units are the simulation’s own and Boltzmann’s constant is 1, so a temperature is an
          energy and a pressure is a force per length of wall (the length the discs’ edges can reach). The discs are
          hard and do not attract each other. Three walls are warm: a disc leaves them with a fresh random velocity at the
          set temperature. The wall you drag is smooth. “Scatter” is for the push averaged over a quarter of the time
          √(m/kT) × width. The size correction (Henderson’s equation, with the crowding along the walls) is good to a few
          per cent. The ± is one standard error. Colour shows speed, blue slow to red fast.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
