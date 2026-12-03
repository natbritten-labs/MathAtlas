'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { createGas, stepGas } from '@/lib/thermo/gas';
import {
  type Start,
  boltzmannH,
  componentDensity,
  equilibriumH,
  histogram,
  setStart,
  speedDensity2D,
  speedSpread,
  speeds2D,
  speedsOf,
} from '@/lib/thermo/kinetic';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { drawBars, drawBox, drawDiscs, fitFrame, line, stairs, useGasLoop, useVisible } from './shared';

/**
 * A gas far from equilibrium, and the bell curve its collisions make of it.
 * Histograms of the speeds and of one component, Boltzmann's H, and one tagged
 * disc whose own history fills the same curve.
 */

const STARTS: { value: Start; label: string }[] = [
  { value: 'equal', label: 'All the same speed' },
  { value: 'two', label: 'Half fast, half slow' },
  { value: 'right', label: 'All moving right' },
  { value: 'one', label: 'One fast, the rest still' },
];
const COUNTS = [
  { value: 20, label: '20 discs' },
  { value: 100, label: '100' },
  { value: 400, label: '400' },
];
const RATES = [
  { value: 0.1, label: 'Slow 0.1×' },
  { value: 0.4, label: '0.4×' },
  { value: 2, label: '2×' },
];
const V_TOP = 5;
const SPEED_BINS = 25;
const COMPONENT_BINS = 41;
const C_TOP = 4.1;
const SAMPLE = 0.02;
/** Samples kept for the averaged histograms: two time units. */
const KEPT = 100;
const H_WINDOW = 6;
/** The tagged disc's history counts from this time, when the crowd has settled. */
const TAG_FROM = 1;

const discRadius = (n: number) => clamp(1.8 / n, 0.005, 0.02);

function makeSim(n: number, start: Start, temperature: number, mass: number, seed: number) {
  const gas = createGas({ n, width: 1.5, height: 1, radius: discRadius(n), temperature, mass, seed });
  setStart(gas, start, temperature);
  // Follow a disc near the middle of the box.
  let tagged = 0;
  for (let i = 1; i < n; i++) if (Math.hypot(gas.x[i] - 0.5, gas.y[i] - 0.5) < Math.hypot(gas.x[tagged] - 0.5, gas.y[tagged] - 0.5)) tagged = i;
  return {
    gas,
    tagged,
    next: 0,
    h: [[0, boltzmannH(gas, temperature)]] as [number, number][],
    speedHistory: [] as Float64Array[],
    componentHistory: [] as Float64Array[],
    tagSpeed: [[0, Math.hypot(gas.vx[tagged], gas.vy[tagged])]] as [number, number][],
    tagCounts: new Float64Array(SPEED_BINS),
    tagTotal: 0,
    trail: [] as [number, number][],
    topSpeed: 0,
    topComponent: 0,
  };
}

const density = (counts: ArrayLike<number>, total: number, width: number) =>
  Float64Array.from(counts, (c) => (total > 0 ? c / (total * width) : 0));

function averageOf(list: Float64Array[]): Float64Array {
  const out = new Float64Array(list[0].length);
  for (const h of list) for (let b = 0; b < out.length; b++) out[b] += h[b] / list.length;
  return out;
}

export function RelaxPanel() {
  const [start, setStartKind] = useState<Start>('equal');
  const [n, setN] = useState(400);
  const [temperature, setTemperature] = useState(1);
  const [mass, setMass] = useState(1);
  const [running, setRunning] = useState(false);
  const [rate, setRate] = useState(0.1);
  const [curves, setCurves] = useState(false);
  const [averaged, setAveraged] = useState(false);
  const [tag, setTag] = useState(false);
  const [visible, watch] = useVisible();
  const seed = useRef(61);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(n, start, temperature, mass, seed.current);
  const s = ref.current;
  const s2 = temperature / mass;

  const step = (h: number) => {
    const { gas, tagged } = s;
    stepGas(gas, h);
    const v = Math.hypot(gas.vx[tagged], gas.vy[tagged]);
    s.tagSpeed.push([gas.t, v]);
    if (s.tagSpeed.length > 3000) s.tagSpeed.splice(0, 600);
    if (gas.t > TAG_FROM) {
      // Time-weighted: a slice counts for as long as it lasts.
      s.tagCounts[Math.min(SPEED_BINS - 1, Math.floor((v / V_TOP) * SPEED_BINS))] += h;
      s.tagTotal += h;
    }
    if (gas.t < s.next) return;
    s.next = gas.t + SAMPLE * (1 - 1e-9);
    s.trail.push([gas.x[tagged], gas.y[tagged]]);
    if (s.trail.length > 60) s.trail.shift();
    s.h.push([gas.t, boltzmannH(gas, temperature)]);
    if (s.h.length > 2000) s.h.splice(0, 400);
    s.speedHistory.push(histogram(speedsOf(gas), gas.n, 0, V_TOP, SPEED_BINS));
    s.componentHistory.push(histogram(gas.vx, gas.n, -C_TOP, C_TOP, COMPONENT_BINS));
    if (s.speedHistory.length > KEPT) {
      s.speedHistory.shift();
      s.componentHistory.shift();
    }
  };
  // Slices fine enough that slow motion is smooth and the tagged disc's jumps are sharp.
  const { tick, advance, redraw } = useGasLoop(step, running && visible, rate, rate < 0.3 ? 1 / 1200 : 1 / 240);

  const rebuild = (over: Partial<{ start: Start; n: number; temperature: number; mass: number }> = {}) => {
    const next = { start, n, temperature, mass, ...over };
    seed.current += 1;
    ref.current = makeSim(next.n, next.start, next.temperature, next.mass, seed.current);
    redraw();
  };
  const restart = () => {
    rebuild();
    setRunning(true);
  };

  const { gas, tagged } = s;
  const now = s.h[s.h.length - 1][1];
  const equilibrium = React.useMemo(() => equilibriumH(n), [n]);
  const hits = (2 * gas.collisions) / n;
  const spread = speedSpread(gas);
  const speeds = speeds2D(s2);

  const boxFrame = (w: number, h: number) => fitFrame(gas.width, 1, 10, 8, w - 20, h - 16);
  const clearTag = () => {
    s.tagCounts.fill(0);
    s.tagTotal = 0;
    redraw();
  };
  const tagDisc = (x: number, y: number) => {
    let nearest = 0;
    for (let i = 1; i < gas.n; i++) if (Math.hypot(gas.x[i] - x, gas.y[i] - y) < Math.hypot(gas.x[nearest] - x, gas.y[nearest] - y)) nearest = i;
    s.tagged = nearest;
    s.tagSpeed = [[gas.t, Math.hypot(gas.vx[nearest], gas.vy[nearest])]];
    s.trail = [];
    setTag(true);
    clearTag();
  };

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = boxFrame(w, h);
      drawBox(ctx, frame, 0, gas.width, 1);
      if (tag && s.trail.length > 1) {
        ctx.strokeStyle = INK.other;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        s.trail.forEach(([x, y], k) => {
          if (k === 0) ctx.moveTo(frame.x + x * frame.scale, frame.y - y * frame.scale);
          else ctx.lineTo(frame.x + x * frame.scale, frame.y - y * frame.scale);
        });
        ctx.lineTo(frame.x + gas.x[tagged] * frame.scale, frame.y - gas.y[tagged] * frame.scale);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      drawDiscs(ctx, gas, frame, Math.sqrt(2 * s2));
      if (tag) {
        ctx.strokeStyle = INK.other;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(frame.x + gas.x[tagged] * frame.scale, frame.y - gas.y[tagged] * frame.scale, gas.r[tagged] * frame.scale + 5, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [tick, n, start, temperature, mass, tag],
  );

  const shown = averaged && s.speedHistory.length > 0;
  const speedBars = density(shown ? averageOf(s.speedHistory) : histogram(speedsOf(gas), n, 0, V_TOP, SPEED_BINS), n, V_TOP / SPEED_BINS);
  const componentBars = density(
    shown ? averageOf(s.componentHistory) : histogram(gas.vx, n, -C_TOP, C_TOP, COMPONENT_BINS),
    n,
    (2 * C_TOP) / COMPONENT_BINS,
  );

  const speedRef = useCanvas(
    (ctx, w, h) => {
      const peak = speedDensity2D(speeds.mostLikely, s2);
      const want = clamp(1.1 * Math.max(...speedBars), 1.45 * peak, 3 * peak);
      s.topSpeed = s.topSpeed > 0 ? Math.max(want, s.topSpeed * 0.97) : want;
      const plot = makePlot(w, h, [0, V_TOP], [0, s.topSpeed], { left: 50, right: 10, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], niceTicks(0, s.topSpeed, 3), { xLabel: 'speed', yLabel: 'share per unit', fmtY: (v) => sig(v, 2) });
      drawBars(ctx, plot, speedBars, 0, V_TOP, INK.measured);
      if (tag && s.tagTotal > 0) drawCurve(ctx, plot, stairs(density(s.tagCounts, s.tagTotal, V_TOP / SPEED_BINS), 0, V_TOP), INK.other, 2);
      if (curves) drawCurve(ctx, plot, Array.from({ length: 160 }, (_, i) => [(V_TOP * i) / 159, speedDensity2D((V_TOP * i) / 159, s2)]), INK.exact, 2.5, [7, 4]);
      label(ctx, 'speeds', plot.left + plot.width - 8, plot.top + 12, INK.text, 'right');
    },
    [tick, n, start, temperature, mass, curves, averaged, tag],
  );

  const componentRef = useCanvas(
    (ctx, w, h) => {
      const peak = componentDensity(0, s2);
      const want = clamp(1.1 * Math.max(...componentBars), 1.45 * peak, 4 * peak);
      s.topComponent = s.topComponent > 0 ? Math.max(want, s.topComponent * 0.97) : want;
      const plot = makePlot(w, h, [-C_TOP, C_TOP], [0, s.topComponent], { left: 50, right: 10, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [-4, -2, 0, 2, 4], niceTicks(0, s.topComponent, 3), { xLabel: 'velocity to the right', yLabel: 'share per unit', fmtX: (v) => fixed(v, 0), fmtY: (v) => sig(v, 2) });
      drawBars(ctx, plot, componentBars, -C_TOP, C_TOP, INK.measured);
      if (curves) {
        drawCurve(ctx, plot, Array.from({ length: 200 }, (_, i) => [-C_TOP + (2 * C_TOP * i) / 199, componentDensity(-C_TOP + (2 * C_TOP * i) / 199, s2)]), INK.exact, 2.5, [7, 4]);
      }
      label(ctx, 'one component', plot.left + plot.width - 8, plot.top + 12, INK.text, 'right');
    },
    [tick, n, start, temperature, mass, curves, averaged],
  );

  const hRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(H_WINDOW / 6, gas.t * 1.02);
      const t0 = Math.max(0, t1 - H_WINDOW);
      const plot = makePlot(w, h, [t0, t1], [-1.2, 2.2], { left: 50, right: 10, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 4), [-1, 0, 1, 2], { xLabel: 'time', yLabel: 'Boltzmann’s H', fmtX: (v) => sig(v, 3), fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(equilibrium.expected), plot.left + plot.width, plot.y(equilibrium.expected), INK.exact, 2, [6, 4]);
      drawCurve(ctx, plot, s.h, INK.entropy, 2);
    },
    [tick, n, start, temperature, mass],
  );

  const tagRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(1, gas.t);
      const t0 = t1 - 1;
      const top = Math.max(3.5 * Math.sqrt(s2), 1);
      const plot = makePlot(w, h, [t0, t1], [0, top], { left: 50, right: 10, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 4), niceTicks(0, top, 3), { xLabel: 'time', yLabel: 'its speed', fmtX: (v) => fixed(v, 2), fmtY: (v) => sig(v, 2) });
      if (!tag) {
        label(ctx, 'tag a disc to follow its speed here', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
        return;
      }
      const points: [number, number][] = [];
      let previous = NaN;
      for (const [t, v] of s.tagSpeed) {
        if (t < t0) {
          previous = v;
          continue;
        }
        if (Number.isFinite(previous)) points.push([t, previous]);
        points.push([t, v]);
        previous = v;
      }
      drawCurve(ctx, plot, points, INK.other, 2);
    },
    [tick, n, start, temperature, mass, tag],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[230px] w-full cursor-pointer sm:h-[300px]"
          role="img"
          aria-label={`A box of ${n} discs coloured by speed. Tap a disc to tag it.`}
          onClick={(e) => {
            const [px, py] = pointerPos(e);
            const frame = boxFrame(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            tagDisc((px - frame.x) / frame.scale, (frame.y - py) / frame.scale);
          }}
        />
        <div className="grid sm:grid-cols-2">
          <canvas ref={speedRef} className="h-[210px] w-full" role="img" aria-label="Histogram of the discs’ speeds." />
          <canvas ref={componentRef} className="h-[210px] w-full" role="img" aria-label="Histogram of the discs’ velocities to the right." />
          <canvas ref={hRef} className="h-[190px] w-full" role="img" aria-label={`Boltzmann’s H against time, now ${fixed(now, 2)}, heading for ${fixed(equilibrium.expected, 2)}.`} />
          <canvas ref={tagRef} className="h-[190px] w-full" role="img" aria-label="Speed of the tagged disc against time, changing at each collision." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Start with</span>
          <OptionGroup
            options={STARTS}
            value={start}
            onValueChange={(value) => {
              setStartKind(value);
              rebuild({ start: value });
            }}
            aria-label="How the discs start"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.01 / rate)} onReset={restart} resetLabel="Start again and play" />
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Speed of the simulation" />
          <OptionGroup
            options={COUNTS}
            value={n}
            onValueChange={(value) => {
              setN(value);
              rebuild({ n: value });
            }}
            aria-label="Number of discs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={curves} onPressedChange={setCurves} tone="teal">
            Show the predicted curves
          </ToggleButton>
          <ToggleButton pressed={averaged} onPressedChange={setAveraged}>
            Average the bars over 2 time units
          </ToggleButton>
          <ToggleButton pressed={tag} onPressedChange={setTag} tone="emerald">
            Tag one disc (or tap it)
          </ToggleButton>
          {tag && (
            <ActionButton onClick={clearTag}>Clear its history</ActionButton>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Temperature, kT (average energy per disc)"
            value={temperature}
            displayValue={fixed(temperature, 2)}
            min={0.4}
            max={2}
            step={0.1}
            onValueChange={(v) => {
              setTemperature(v);
              rebuild({ temperature: v });
            }}
            tone="rose"
          />
          <LabeledSlider
            label="Mass of each disc"
            value={mass}
            displayValue={fixed(mass, 1)}
            min={1}
            max={4}
            step={0.5}
            onValueChange={(v) => {
              setMass(v);
              rebuild({ mass: v });
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(hits, 1)} label="collisions per disc so far" />
          <DemoStat value={fixed(now, 2)} label="Boltzmann’s H now" tone="violet" />
          <DemoStat value={fixed(equilibrium.expected, 2)} label={`its average at equilibrium, for ${n} discs`} tone="teal" />
          <DemoStat value={fixed(spread, 2)} label="⟨v⁴⟩/⟨v²⟩²: 1 for equal speeds, 2 for the curve" />
          {tag && <DemoStat value={sig(s.tagTotal, 3)} label="time in the tagged disc’s history" tone="emerald" />}
        </div>
        <DemoCallout>
          {hits < 0.3
            ? 'Nothing much has collided yet. Press Play and watch the bars.'
            : now > equilibrium.expected + 0.35
              ? 'Collisions are spreading the energy about. No disc knows where it is heading; each bounce only follows Newton’s laws.'
              : n <= 20
                ? 'Settled, but with so few discs the bars never hold still, and H wobbles up as readily as down. The curve is only an average.'
                : 'Settled. Whatever the start, the same two curves: a hump for the speed and a bell for one component. Further collisions change which disc is fast, and not how many are.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>the discs now</Key>
          <Key colour={INK.exact} dashed>
            predicted: Maxwell’s curves for a flat gas, and the average H
          </Key>
          <Key colour={INK.entropy}>Boltzmann’s H</Key>
          <Key colour={INK.other}>the tagged disc and its history</Key>
        </Legend>
        <DemoNote>
          Flat gas, k = 1, insulating walls. The far bars also collect anything faster than the chart. H is Σ f ln f over 36 equal cells of the plane of velocities (nine
          rings of energy 0.7 kT, four quarters); a small crowd cannot fill the cells evenly, so its average H is higher. The tagged disc’s
          history counts from time 1, by how long it spends at each speed; it needs some hundreds of collisions, so use 2×. Every collision is exactly
          reversible; how H can fall all the same is the subject of The Arrow of Time, in this module.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
