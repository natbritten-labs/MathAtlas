'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { RunningMean } from '@/lib/thermo/kinetic';
import { type Hoppers, type Member, createHoppers, hopLevels, lnCrowdChance, lnCrowdWays, oscillatorLevels, thermal } from '@/lib/thermo/partition';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { line, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { clipped, withError } from './shared';

/** A crowd at a fixed temperature: its energy wobbles, the width of the wobble is its heat capacity, and for a large crowd it is hardly there. */

const KINDS: { value: Member; label: string }[] = [
  { value: 'two', label: 'Two-level atoms' },
  { value: 'oscillator', label: 'Oscillators' },
];
const SIZES = [
  { value: 1, label: '1' },
  { value: 10, label: '10' },
  { value: 100, label: '100' },
  { value: 1000, label: '1000' },
];
const T_MAX = 3;
const TRACE = 260;
const TWO = { e: [0, 1], g: [1, 1] };
const OSC = oscillatorLevels(1, T_MAX);

interface Sim {
  hoppers: Hoppers;
  trace: number[];
  counts: Map<number, number>;
  seen: number;
  mean: RunningMean;
  square: RunningMean;
  settle: number;
}

function makeSim(kind: Member, n: number, seed: number): Sim {
  return {
    hoppers: createHoppers(kind === 'two' ? TWO : OSC, n, seed),
    trace: [],
    counts: new Map(),
    seen: 0,
    mean: new RunningMean(),
    square: new RunningMean(),
    settle: 30,
  };
}

export function WobblePanel() {
  const [kind, setKind] = useState<Member>('oscillator');
  const [n, setN] = useState(10);
  const [T, setT] = useState(1);
  const [parts, setParts] = useState(true);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(23);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(kind, n, seed.current);
  const s = ref.current;

  const rebuild = (k: Member, size: number) => {
    seed.current++;
    ref.current = makeSim(k, size, seed.current);
    redraw();
  };
  const one = useMemo(() => thermal(kind === 'two' ? TWO : OSC, T), [kind, T]);
  const U = n * one.U;
  const sd = Math.sqrt(n * one.variance);

  const step = () => {
    hopLevels(s.hoppers, T, (kind === 'two' ? 4 : 40) * n);
    let q = 0;
    for (const i of s.hoppers.at) q += i;
    s.trace.push(q);
    if (s.trace.length > TRACE) s.trace.shift();
    if (s.settle > 0) s.settle--;
    else {
      s.counts.set(q, (s.counts.get(q) ?? 0) + 1);
      s.seen++;
      s.mean.add(q);
      // About the exact mean, so that the average has no bias.
      s.square.add((q - U) ** 2);
    }
    redraw();
  };
  useAnimationLoop(step, running && visible);

  // The window of energies: the same per member, so that a bigger crowd looks narrower.
  const spread = one.U + (4 * Math.sqrt(one.variance)) / Math.sqrt(Math.min(n, 10));
  const yTop = n === 1 ? (kind === 'two' ? 1.2 : Math.max(2, spread)) : n * Math.max(0.06, kind === 'two' ? Math.min(1.02, spread) : spread);

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, TRACE], [0, yTop / n], { left: 50, right: 10, top: 24, bottom: 36 });
      drawAxes(ctx, plot, [], niceTicks(0, yTop / n, 4), { xLabel: 'time', yLabel: 'energy per member', fmtY: (v) => sig(v, 3) });
      ctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
      const hi = plot.y(Math.min(yTop / n, (U + sd) / n));
      const lo = plot.y(Math.max(0, (U - sd) / n));
      ctx.fillRect(plot.left, hi, plot.width, lo - hi);
      line(ctx, plot.left, plot.y(U / n), plot.left + plot.width, plot.y(U / n), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, s.trace.map((q, i): [number, number] => [i, q / n]), INK.energy, 1.75);
      label(ctx, `energy of ${n === 1 ? 'one' : n}, moment by moment`, plot.left + 4, 11, INK.energy, 'left', SMALL);
    },
    [tick, n, T, kind],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const steps = Math.ceil(yTop);
      const curve: [number, number][] = [];
      const stride = Math.max(1, Math.floor(steps / 300));
      let peak = 0;
      const most = kind === 'two' ? n : Infinity;
      for (let q = 0; q <= Math.min(steps, most); q += stride) {
        const p = Math.exp(lnCrowdChance(kind, n, q, T));
        curve.push([q / n, p]);
        peak = Math.max(peak, p);
      }
      // The bars gather neighbouring energies, so there are never more than about forty.
      const bin = Math.max(1, Math.round(sd / 4));
      const bars = new Map<number, number>();
      for (const [q, c] of s.counts) bars.set(Math.floor(q / bin), (bars.get(Math.floor(q / bin)) ?? 0) + c);
      const yMax = peak * 1.35;
      const half = 0.5 / n;
      const plot = makePlot(w, h, [-half, yTop / n + half], [0, yMax], { left: 14, right: 10, top: 24, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(0, yTop / n, 4), [], { xLabel: 'energy per member', fmtX: (v) => sig(v, 3) });
      clipped(ctx, plot, () => {
        if (s.seen > 0) {
          ctx.fillStyle = INK.measured;
          ctx.globalAlpha = 0.5;
          for (const [b, c] of bars) {
            const x0 = plot.x((b * bin - 0.5) / n);
            const x1 = plot.x((b * bin + bin - 0.5) / n);
            const y = plot.y(c / s.seen / bin);
            ctx.fillRect(x0, y, Math.max(1, x1 - x0 - 0.5), plot.top + plot.height - y);
          }
          ctx.globalAlpha = 1;
        }
        if (parts && n > 1) {
          // Ways and Boltzmann factor, on a logarithmic scale of their own, each through the middle of the picture at the average energy.
          const at = Math.max(0, Math.min(most, Math.round(U)));
          const ways0 = lnCrowdWays(kind, n, at);
          const full = Math.max(8, ...[0, steps].map((q) => Math.abs((q - at) / T)));
          const y = (v: number) => plot.top + plot.height * (0.45 - (0.4 * v) / full);
          const trace = (f: (q: number) => number, colour: string, dash: number[]) => {
            ctx.strokeStyle = colour;
            ctx.lineWidth = 2;
            ctx.setLineDash(dash);
            ctx.beginPath();
            let pen = false;
            for (let q = 0; q <= Math.min(steps, most); q += stride) {
              const v = f(q);
              if (!Number.isFinite(v)) continue;
              if (pen) ctx.lineTo(plot.x(q / n), y(v));
              else ctx.moveTo(plot.x(q / n), y(v));
              pen = true;
            }
            ctx.stroke();
            ctx.setLineDash([]);
          };
          trace((q) => lnCrowdWays(kind, n, q) - ways0, INK.entropy, []);
          trace((q) => -(q - at) / T, INK.hot, [4, 3]);
        }
      });
      drawCurve(ctx, plot, curve, INK.exact, 2.5, n > 1 ? [6, 4] : [2, 3]);
      label(ctx, 'how often each energy', plot.left + 4, 11, INK.text, 'left', SMALL);
    },
    [tick, n, T, kind, parts],
  );

  const C = s.square.mean / (T * T) / n;
  const cError = s.square.error / (T * T) / n;
  const warmer = thermal(kind === 'two' ? TWO : OSC, T * 1.001);
  const cooler = thermal(kind === 'two' ? TWO : OSC, T * 0.999);
  const slope = (warmer.U - cooler.U) / (0.002 * T);
  const f3 = (v: number) => fixed(v, 3);
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={traceRef} className="h-[270px] w-full" role="img" aria-label={`Energy of ${n} members against time, wobbling about ${sig(U, 3)}.`} />
        <canvas ref={chartRef} className="h-[270px] w-full" role="img" aria-label="Histogram of the energy, with the exact chance of each." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <OptionGroup options={KINDS} value={kind} onValueChange={(k) => { setKind(k); rebuild(k, n); }} aria-label="What the crowd is made of" />
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            members
            <OptionGroup options={SIZES} value={n} onValueChange={(size) => { setN(size); rebuild(kind, size); }} aria-label="Number of members" />
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={step} onReset={() => rebuild(kind, n)} resetLabel="Average afresh" />
          <ToggleButton pressed={parts} onPressedChange={setParts} tone="violet">
            Show the two factors
          </ToggleButton>
        </div>
        <LabeledSlider
          label="Temperature, kT, in quanta"
          value={T}
          displayValue={fixed(T, 2)}
          min={0.15}
          max={T_MAX}
          step={0.05}
          onValueChange={(v) => {
            setT(v);
            s.counts.clear();
            s.seen = 0;
            s.mean = new RunningMean();
            s.square = new RunningMean();
            s.settle = 30;
          }}
          tone="rose"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withError(s.mean.mean / n, s.mean.error / n, f3)} label={`energy per member; predicted ${f3(one.U)} quanta`} tone="orange" />
          <DemoStat value={withError(C, cError, f3)} label="heat capacity per member, k, from the wobble: Var(E)/NkT²" />
          <DemoStat value={f3(slope)} label="heat capacity per member, k, from the slope of energy against temperature" tone="teal" />
          <DemoStat value={`± ${sig((100 * sd) / U, 3)}%`} label={`size of the wobble for ${n}. For a mole it would be ± ${sig((100 * Math.sqrt(one.variance)) / one.U / Math.sqrt(6.02e23), 2)}%`} tone="teal" />
        </div>
        <DemoCallout>
          {n === 1
            ? 'A single member has no particular energy: the lowest state is always the likeliest, and it is often far from it. Add members.'
            : n < 100
              ? 'The number of ways to hold an energy rises steeply, and the Boltzmann factor falls steeply. Their product is a hump. How wide it is says how much the energy wobbles, and that is the heat capacity: a body that can take in much heat for little warming is one whose energy is easily pushed about.'
              : 'A hundred times the members, ten times the wobble, so a tenth as much in proportion. Fixed temperature and fixed energy are different conditions for an atom, and the same thing for a spoonful.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>energy now</Key>
          <Key colour={INK.measured}>how often it was found at each energy</Key>
          <Key colour={INK.exact} dashed>
            exact chance, and one standard deviation each way
          </Key>
          {parts && n > 1 && (
            <>
              <Key colour={INK.entropy}>log of the number of ways</Key>
              <Key colour={INK.hot} dashed>
                <span>
                  log of e<sup>−E/kT</sup>
                </span>
              </Key>
            </>
          )}
        </Legend>
        <DemoNote>
          Members are independent, with levels one quantum apart, and hop by the Metropolis rule of the first panel. The exact chance is ways × e<sup>−E/kT</sup>, divided by the sum of all
          of these. The logarithms of the two factors have a vertical scale of their own and are both drawn through the same point at the average energy: one rises and the other falls, with equal and opposite slopes
          there, which is the statement that the crowd’s temperature is the bath’s. The wobble is measured about the predicted mean. The same 260 frames are shown whatever the size.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
