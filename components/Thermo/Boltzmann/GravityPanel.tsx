'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Gas, stepGas } from '@/lib/thermo/gas';
import { RunningMean } from '@/lib/thermo/kinetic';
import { ColumnTally, createColumn, heightDensity, meanHeight } from '@/lib/thermo/partition';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { drawBox, fitFrame, line, useGasLoop, useVisible } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';
import { clipped, power, withError } from './shared';

/** Light and heavy discs under gravity: how their numbers fall with height, and how their temperature does not. */

const N = 200;
const WIDTH = 1.5;
const HEIGHT = 2;
const RADIUS = 0.004;
const L = HEIGHT - 2 * RADIUS;
const SLICES = 20;
const SAMPLE = 0.04;
/** Samples in one entry of the averages: one unit of time. */
const BLOCK = 25;
const COLOURS = [INK.cold, INK.work] as const;

interface Setup {
  gravity: number;
  heavy: number;
  temperature: number;
}

interface Sim {
  gas: Gas;
  tally: ColumnTally;
  rise: [RunningMean, RunningMean];
  warmth: RunningMean[][];
  whole: [RunningMean, RunningMean];
  next: number;
  /** What has been added up towards the next entry in the averages. */
  block: { samples: number; rise: number[]; whole: number[]; energy: Float64Array[]; count: Float64Array[] };
}

/** Slices of the tally in one point of the temperature chart. */
const CHART = 4;
const SPEED = 4;

function makeSim(o: Setup, start: 'settled' | 'lifted', seed: number): Sim {
  return {
    gas: createColumn({ n: N, width: WIDTH, height: HEIGHT, radius: RADIUS, ...o, seed, start }),
    ...blank(),
  };
}

function blank() {
  return {
    tally: new ColumnTally(SLICES),
    rise: [new RunningMean(), new RunningMean()] as [RunningMean, RunningMean],
    warmth: [0, 1].map(() => Array.from({ length: SLICES / CHART }, () => new RunningMean())),
    whole: [new RunningMean(), new RunningMean()] as [RunningMean, RunningMean],
    next: 0,
    block: { samples: 0, rise: [0, 0], whole: [0, 0], energy: [0, 1].map(() => new Float64Array(SLICES / CHART)), count: [0, 1].map(() => new Float64Array(SLICES / CHART)) },
  };
}

function sample(s: Sim): void {
  const { gas, block } = s;
  s.tally.add(gas);
  const bins = SLICES / CHART;
  const seen = [0, 0];
  for (let i = 0; i < gas.n; i++) seen[gas.kind[i]]++;
  for (let i = 0; i < gas.n; i++) {
    const k = gas.kind[i];
    const y = clamp(gas.y[i] - gas.r[i], 0, L);
    const ke = 0.5 * gas.m[i] * (gas.vx[i] ** 2 + gas.vy[i] ** 2);
    const b = Math.min(bins - 1, Math.floor((y / L) * bins));
    block.rise[k] += y / seen[k];
    block.whole[k] += ke / seen[k];
    block.energy[k][b] += ke;
    block.count[k][b]++;
  }
  // Neighbouring moments are alike, so a block of them makes one entry.
  if (++block.samples < BLOCK) return;
  for (const k of [0, 1]) {
    s.rise[k].add(block.rise[k] / BLOCK);
    s.whole[k].add(block.whole[k] / BLOCK);
    for (let b = 0; b < bins; b++) if (block.count[k][b] > 0) s.warmth[k][b].add(block.energy[k][b] / block.count[k][b]);
  }
  s.block = blank().block;
}

export function GravityPanel() {
  const [setup, setSetup] = useState<Setup>({ gravity: 2, heavy: 4, temperature: 1 });
  const [log, setLog] = useState(true);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const seed = useRef(3);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(setup, 'settled', seed.current);
  const s = ref.current;
  const { gravity, heavy, temperature } = setup;
  const { tick, advance, redraw } = useGasLoop(
    (h) => {
      stepGas(s.gas, h);
      if (s.gas.t < s.next) return;
      s.next = s.gas.t + SAMPLE * (1 - 1e-9);
      sample(s);
    },
    running && visible,
    SPEED,
  );
  const rebuild = (over: Partial<Setup> = {}, start: 'settled' | 'lifted' = 'settled') => {
    const next = { ...setup, ...over };
    setSetup(next);
    seed.current++;
    ref.current = makeSim(next, start, seed.current);
    redraw();
  };
  const clear = () => {
    Object.assign(s, blank(), { next: s.gas.t });
    redraw();
  };

  const masses = [1, heavy];
  const H = masses.map((m) => (gravity > 0 ? temperature / (m * gravity) : Infinity));

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = fitFrame(WIDTH, HEIGHT, 8, 10, w - 16, h - 20);
      drawBox(ctx, frame, 0, WIDTH, HEIGHT);
      line(ctx, frame.x, frame.y, frame.x + WIDTH * frame.scale, frame.y, INK.hot, 4);
      for (const k of [0, 1]) {
        for (let i = 0; i < N; i++) {
          if (s.gas.kind[i] !== k) continue;
          disc(ctx, frame.x + s.gas.x[i] * frame.scale, frame.y - s.gas.y[i] * frame.scale, k ? 3.2 : 2, COLOURS[k]);
        }
      }
    },
    [tick, setup],
  );

  const range: [number, number] = [0, L];
  const margin = { left: 34, right: 10, top: 22, bottom: 38 };
  const densityRef = useCanvas(
    (ctx, w, h) => {
      const top = Math.max(heightDensity(0, H[0], L), heightDensity(0, H[1], L)) * 1.2;
      const plot = makePlot(w, h, log ? [-3, Math.log10(top) + 0.1] : [0, top], range, margin);
      const ticks = log ? [-2, 0] : niceTicks(0, top, 3);
      drawAxes(ctx, plot, ticks, [0, 0.5, 1, 1.5], { xLabel: 'share per unit height', yLabel: undefined, fmtX: log ? power : (v) => sig(v, 2), fmtY: (v) => fixed(v, 1) });
      label(ctx, 'how many, at each height', plot.left + 4, 10, INK.text, 'left', SMALL);
      const xOf = (d: number) => (log ? Math.log10(d) : d);
      for (const k of [0, 1] as const) {
        const d = s.tally.density(k, L);
        clipped(ctx, plot, () => {
          for (let b = 0; b < SLICES; b++) if (d[b] > 0) disc(ctx, plot.x(xOf(d[b])), plot.y(((b + 0.5) / SLICES) * L), 3.5, COLOURS[k]);
        });
        drawCurve(
          ctx,
          plot,
          Array.from({ length: 101 }, (_, i): [number, number] => [xOf(heightDensity((i / 100) * L, H[k], L)), (i / 100) * L]),
          INK.exact,
          2,
          [6, 4],
        );
      }
    },
    [tick, setup, log],
  );

  const warmthRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 2 * temperature], range, margin);
      drawAxes(ctx, plot, [0, temperature], [0, 0.5, 1, 1.5], { xLabel: 'temperature', fmtX: (v) => sig(v, 2), fmtY: (v) => fixed(v, 1) });
      label(ctx, 'temperature at each height', plot.left + 4, 10, INK.text, 'left', SMALL);
      line(ctx, plot.x(temperature), plot.top, plot.x(temperature), plot.top + plot.height, INK.exact, 2, [6, 4]);
      const bins = SLICES / CHART;
      for (const k of [0, 1] as const) {
        s.warmth[k].forEach((m, b) => {
          let visits = 0;
          for (let j = b * CHART; j < (b + 1) * CHART; j++) visits += s.tally.counts[k][j];
          // A disc seen at one moment is still there, with much the same speed, for the next dozen.
          const least = temperature / Math.sqrt(Math.max(1, visits / 12));
          if (least > 0.2 * temperature || m.count === 0) return;
          const error = Number.isFinite(m.error) ? Math.max(m.error, least) : least;
          const y = plot.y(((b + 0.5) / bins) * L + (k ? 0.04 : -0.04));
          const x = plot.x(clamp(m.mean, 0, 2 * temperature));
          line(ctx, plot.x(clamp(m.mean - error, 0, 2 * temperature)), y, plot.x(clamp(m.mean + error, 0, 2 * temperature)), y, COLOURS[k], 1.5);
          disc(ctx, x, y, 3.5, COLOURS[k]);
        });
      }
    },
    [tick, setup],
  );

  const f3 = (v: number) => fixed(v, 3);
  return (
    <div ref={watch}>
      <div className="grid grid-cols-2 md:grid-cols-4" style={{ background: INK.background }}>
        <canvas ref={boxRef} className="col-span-2 h-[340px] w-full" role="img" aria-label="A tall box of light and heavy discs under gravity, thickest at the bottom." />
        <canvas ref={densityRef} className="h-[340px] w-full" role="img" aria-label="Share of the light and of the heavy discs at each height, with the predicted exponentials." />
        <canvas ref={warmthRef} className="h-[340px] w-full" role="img" aria-label="Temperature of the light and of the heavy discs at each height, the same throughout." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.02 / SPEED)} onReset={clear} resetLabel="Average afresh" />
          <ActionButton onClick={() => rebuild({}, 'lifted')}>Lift them all and let go</ActionButton>
          <ToggleButton pressed={log} onPressedChange={setLog} tone="teal">
            Logarithmic axis
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Gravity, g" value={gravity} displayValue={fixed(gravity, 1)} min={0} max={4} step={0.5} onValueChange={(v) => rebuild({ gravity: v })} />
          <LabeledSlider label="Mass of a heavy disc (a light one is 1)" value={heavy} displayValue={fixed(heavy, 1)} min={1} max={5} step={0.5} onValueChange={(v) => rebuild({ heavy: v })} tone="amber" />
          <LabeledSlider label="Temperature of the floor, kT" value={temperature} displayValue={fixed(temperature, 1)} min={0.6} max={2} step={0.1} onValueChange={(v) => rebuild({ temperature: v })} tone="rose" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={withError(s.rise[0].mean, s.rise[0].error, f3)} label={`average height of a light disc; predicted ${f3(meanHeight(H[0], L))}`} tone="cyan" />
          <DemoStat value={withError(s.rise[1].mean, s.rise[1].error, f3)} label={`average height of a heavy disc; predicted ${f3(meanHeight(H[1], L))}`} tone="amber" />
          <DemoStat value={withError(s.whole[0].mean, s.whole[0].error, f3)} label="temperature of the light discs (average energy of motion)" tone="cyan" />
          <DemoStat value={withError(s.whole[1].mean, s.whole[1].error, f3)} label="temperature of the heavy discs" tone="amber" />
        </div>
        <DemoCallout>
          {gravity === 0
            ? 'No gravity, so no height costs more than any other, and both kinds fill the box evenly. Turn it up.'
            : s.rise[0].count < 15
              ? 'Every disc that climbs to height y has borrowed mgy. The floor is the only warm thing in the box, yet watch the temperature higher up as the averages settle.'
              : 'It is thinner higher up, but no colder. A climbing disc does slow down; but only fast ones get far, and the losses and the sorting cancel exactly. Each kind has its own scale height, kT/mg, at one shared temperature.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.cold}>light discs</Key>
          <Key colour={INK.work}>heavy discs</Key>
          <Key colour={INK.exact} dashed>
            <span>
              predicted: e<sup>−mgy/kT</sup>, and the floor’s temperature
            </span>
          </Key>
          <Key colour={INK.hot}>warm floor</Key>
        </Legend>
        <DemoNote>
          The module’s hard-disc gas with k = 1: 100 light and 100 heavy discs (drawn larger than they are, and here coloured by kind), {HEIGHT} units high, with a floor that is a heat bath and other walls that
          keep energy in. Each change starts the discs near the predicted spread, to save waiting;
          lift them all to see that they go there by themselves, then average afresh. The discs take up room, which lifts the crowded heavy ones by some per cent. Bars and ± are one standard error; energy crosses the thin gas slowly, so give the averages a minute.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
