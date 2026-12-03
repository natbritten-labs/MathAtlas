'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { powerLaw } from '@/lib/thermo/ising';
import { Averages } from '@/lib/thermo/criticality';
import { PILE_DENSITY, SizeBins, type Pile, addGrain, createPile, dropAndSettle, grainsOn, meanAvalanche, toppleWave } from '@/lib/thermo/percolation';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { plusMinus, squareIn } from '../Ising/shared';
import { drawPower, logAxes, usePixels, word } from './shared';

/** The sandpile of Bak, Tang and Wiesenfeld: grains, avalanches of all sizes, and how it got there. */

const L = 64;
const N = L * L;
const MARGIN = { left: 56, right: 14, top: 14, bottom: 38 };
const HEIGHTS = ['#2a2d4d', '#1e3a8a', '#0e7490', '#fbbf24'];
const HEIGHT_WORDS = [word(42, 45, 77), word(30, 58, 138), word(14, 116, 144), word(251, 191, 36)];
const TOPPLED = word(251, 113, 133);
const STEEP = word(255, 255, 255);
/** Grains dropped before avalanches are counted, starting from empty or after the rule is changed. */
const WARM_EMPTY = 3 * N;
const WARM_CHANGE = 2 * N;

interface Sim {
  pile: Pile;
  rng: ReturnType<typeof makeRng>;
  bins: SizeBins;
  mean: Averages;
  /** Grains still to be dropped before counting starts. */
  warm: number;
  trace: [number, number][];
  /** When each site last toppled, in frames. */
  glow: Int32Array;
  frame: number;
  /** The avalanche being watched: topplings so far, and whether it counts (one grain, dropped by itself). */
  size: number;
  counts: boolean;
  last: number;
  largest: number;
  dropped: number;
}

function start(seed: number): Sim {
  return {
    pile: createPile(L),
    rng: makeRng(seed),
    bins: new SizeBins(1e6),
    mean: new Averages(1),
    warm: WARM_EMPTY,
    trace: [[0, 0]],
    glow: new Int32Array(N).fill(-1000),
    frame: 0,
    size: 0,
    counts: false,
    last: 0,
    largest: 0,
    dropped: 0,
  };
}

export function SandPanel() {
  const [speed, setSpeed] = useState(50);
  const [spill, setSpill] = useState(0);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = usePixels();
  const sim = useRef<Sim | null>(null);
  const [seed, setSeed] = useState(3);
  sim.current ??= start(seed);
  const s = sim.current;

  const record = (size: number) => {
    s.last = size;
    s.largest = Math.max(s.largest, size);
    if (s.warm > 0) {
      s.warm--;
      return;
    }
    s.bins.add(size);
    s.bins.sites++;
    s.mean.add([size]);
  };
  const density = () => {
    s.trace.push([s.pile.added / N, grainsOn(s.pile) / N]);
    if (s.trace.length > 900) s.trace = s.trace.filter((_, i) => i % 2 === 0 || i === s.trace.length - 1);
  };
  /** One frame of watching: a wave of the avalanche in hand, or a fresh grain. */
  const wave = () => {
    if (s.pile.active.length) {
      const toppled = toppleWave(s.pile, spill, s.rng);
      s.size += toppled.length;
      for (const i of toppled) s.glow[i] = s.frame;
      if (!s.pile.active.length) {
        if (s.counts) record(s.size);
        else s.last = s.size;
      }
      return;
    }
    s.size = 0;
    s.counts = true;
    addGrain(s.pile, s.rng.int(N));
    if (!s.pile.active.length) record(0);
  };
  const advance = () => {
    s.frame++;
    if (speed === 0) wave();
    else {
      const deadline = performance.now() + 9;
      // An avalanche that was being watched is finished first.
      while (s.pile.active.length) wave();
      for (let k = 0; k < speed && performance.now() < deadline; k++) {
        const { size } = dropAndSettle(s.pile, s.rng.int(N), spill, s.rng);
        record(size);
      }
    }
    if (s.frame % 4 === 0) density();
    redraw();
  };
  useAnimationLoop(advance, running && visible);

  const ref = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 6);
      const { grains } = s.pile;
      tile.current.draw(ctx, L, L, (i) => (grains[i] >= 4 ? STEEP : s.frame - s.glow[i] < 10 ? TOPPLED : HEIGHT_WORDS[Math.max(0, grains[i])]), f.x, f.y, f.side, f.side);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(f.x, f.y, f.side, f.side);
    },
    [tick],
  );
  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const f = squareIn(el.clientWidth, el.clientHeight, 6);
    const x = Math.floor(((e.clientX - rect.left - f.x) / f.side) * L);
    const y = Math.floor(((e.clientY - rect.top - f.y) / f.side) * L);
    if (x < 0 || y < 0 || x >= L || y >= L) return;
    // Four grains from the finger always start something. They are not counted among the random drops.
    if (!s.pile.active.length) s.size = 0;
    s.counts = false;
    for (let k = 0; k < 4; k++) addGrain(s.pile, x + L * y);
    setSpeed(0);
    setRunning(true);
    redraw();
  };

  const bins = s.bins.density();
  const range: [number, number] = [8, spill === 0 ? (L * L) / 4 : Math.min((L * L) / 4, 8 / spill)];
  const used = bins.filter((q) => q.s >= range[0] && q.s <= range[1] && q.count >= 5);
  const fit = used.length >= 4 ? powerLaw(used.map((q) => q.s), used) : null;
  const histogramRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-0.1, 4.8], [-8.2, 0], MARGIN);
      logAxes(ctx, plot, [0, 1, 2, 3, 4], [-8, -6, -4, -2, 0], 'topplings in the avalanche', 'chance per grain');
      if (fit) drawPower(ctx, plot, Math.log10(fit.amplitude), fit.exponent.value, Math.log10(range[0]), Math.log10(range[1]), INK.other, 2, []);
      for (const q of bins) errorDot(ctx, plot, Math.log10(q.s), Math.log10(q.value), Math.min(1, q.error / q.value / Math.LN10), INK.measured, 2.8);
      if (!bins.length) label(ctx, `counting starts after ${s.warm.toLocaleString('en-US')} more grains`, plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center', SMALL);
    },
    [tick, spill],
  );
  const traceRef = useCanvas(
    (ctx, w, h) => {
      const end = Math.max(4, s.pile.added / N);
      const plot = makePlot(w, h, [0, end], [0, 2.4], MARGIN);
      drawAxes(ctx, plot, niceTicks(0, end, 4), [0, 1, 2], { xLabel: 'grains dropped, per site', yLabel: 'grains lying, per site', fmtX: (v) => sig(v, 2), fmtY: (v) => fixed(v, 0) });
      drawCurve(ctx, plot, [[0, PILE_DENSITY], [end, PILE_DENSITY]], INK.exact, 1.75, [6, 4]);
      drawCurve(ctx, plot, s.trace, INK.measured, 2);
      label(ctx, '17/8, endless pile', plot.left + plot.width - 6, plot.y(PILE_DENSITY) - 9, INK.exact, 'right', SMALL);
    },
    [tick],
  );

  const predicted = useMemo(() => meanAvalanche(L, spill), [spill]);
  const mean = s.mean.count ? s.mean.results()[0] : null;
  const changeSpill = (v: number) => {
    setSpill(v);
    s.bins = new SizeBins(1e6);
    s.mean = new Averages(1);
    s.warm = Math.max(s.warm, WARM_CHANGE);
    s.largest = 0;
  };
  const reset = () => {
    sim.current = start(seed + 1);
    setSeed(seed + 1);
    redraw();
  };
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[360px] w-full cursor-pointer touch-pan-y md:h-[500px]" role="img" aria-label={`A sandpile of ${L} by ${L} sites, coloured by the number of grains. Tap to drop four grains.`} onPointerUp={tap} />
        <div className="grid sm:grid-cols-2 md:grid-cols-1">
          <canvas ref={histogramRef} className="h-[270px] w-full" role="img" aria-label="Chance of avalanches of each size, both axes marked by factors." />
          <canvas ref={traceRef} className="h-[230px] w-full" role="img" aria-label="Grains lying on the pile against grains dropped, with the value 17/8." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={advance} onReset={reset} resetLabel="Empty the table" />
          <OptionGroup
            options={[
              { value: 0, label: 'Watch each avalanche' },
              { value: 50, label: '50 grains a frame' },
              { value: 400, label: '400 a frame' },
            ]}
            value={speed}
            onValueChange={setSpeed}
            aria-label="Speed"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Grains spilt as they move:</span>
          <OptionGroup
            options={[
              { value: 0, label: 'none' },
              { value: 0.01, label: '1 in 100' },
              { value: 0.1, label: '1 in 10' },
            ]}
            value={spill}
            onValueChange={changeSpill}
            aria-label="Share of moving grains that are spilt"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(grainsOn(s.pile) / N, 3)} label={spill === 0 ? 'grains per site now (17/8 = 2.125 on an endless table)' : 'grains per site now (17/8 only if none are spilt)'} />
          <DemoStat value={mean && mean.error > 0 ? plusMinus(mean.value, mean.error) : '—'} label={`mean topplings per grain dropped, over ${s.mean.count.toLocaleString('en-US')} grains`} />
          <DemoStat value={sig(predicted, 4)} label="exact mean: a quarter of the time a random walker takes to leave" tone="teal" />
          <DemoStat value={fit ? plusMinus(fit.exponent.value, fit.exponent.error) : '—'} label={`slope between ${range[0]} and ${sig(range[1], 4)} topplings only. Largest so far: ${s.largest.toLocaleString('en-US')}`} />
        </div>
        <DemoCallout>
          {s.warm > 0 && s.pile.added < WARM_EMPTY
            ? 'Grains land anywhere. Any site with four gives one to each side, which may set off the next. At first little happens; then the slopes are full, and the pile holds itself on the edge.'
            : spill > 0
              ? 'Let some of the grains vanish as they move and the large avalanches go. The pile is still steady, but its sizes have a limit again: it sits at its edge only because every grain must travel all the way to the rim.'
              : 'Nobody set a temperature or a density here. The pile fills until it topples, topples until it is just full, and stays there, with avalanches of one site and avalanches of thousands from the same single grain. Tap anywhere to drop four.'}
        </DemoCallout>
        <Legend>
          {HEIGHTS.map((c, k) => (
            <Key key={c} colour={c}>
              {k} grain{k === 1 ? '' : 's'}
            </Key>
          ))}
          <Key colour={INK.accent}>just toppled</Key>
          <Key colour={INK.other}>straight line through the middle of the range</Key>
        </Legend>
        <DemoNote>
          The model of Bak, Tang and Wiesenfeld, on {L} × {L} sites from which grains fall at the edges. It is a rule on a grid, and real sand mostly does not obey it. The line is not a prediction: its slope depends on where it is fitted, and even on endless
          tables these sizes do not follow one clean power. The first grains, {WARM_EMPTY.toLocaleString('en-US')} from an empty table and {WARM_CHANGE.toLocaleString('en-US')} after a change of rule, are not counted, nor are yours.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
