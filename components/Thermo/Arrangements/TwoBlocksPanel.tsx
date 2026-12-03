'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { countText, createBlocks, energySplits, gainFactor, hop, oddsText, type Blocks, type EnergySplits } from '@/lib/thermo/counting';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { useRedraw } from '../FirstLaw/shared';
import { line, useVisible } from '../Gas/shared';

/**
 * Two blocks of oscillators sharing whole quanta of energy. One quantum hops
 * at a time between oscillators picked at random, and the split of the energy
 * wanders over the counted numbers of arrangements.
 */

const A = INK.energy;
const B = INK.other;
const MAX_N = 300;
const MAX_Q = 1000;

interface Setup {
  nA: number;
  nB: number;
  q: number;
  /** Quanta in A at the start. */
  start: number;
}

type View = 'log' | 'odds' | 'factor';
const VIEWS: { value: View; label: string }[] = [
  { value: 'odds', label: 'Share of all arrangements' },
  { value: 'log', label: 'Counts (powers of ten)' },
  { value: 'factor', label: 'Factor per quantum' },
];

const PRESETS: { name: string; setup: Setup }[] = [
  { name: 'All the energy in A', setup: { nA: 60, nB: 40, q: 200, start: 200 } },
  { name: 'Big cold A, small hot B', setup: { nA: 200, nB: 20, q: 400, start: 260 } },
  { name: 'A handful', setup: { nA: 3, nB: 3, q: 6, start: 6 } },
  { name: 'Large blocks', setup: { nA: 300, nB: 300, q: 1000, start: 1000 } },
];

interface Sim {
  blocks: Blocks;
  rng: Rng;
  histogram: Float64Array;
  counting: boolean;
  counted: number;
  /** Quanta in A against tries, thinned as it grows. */
  trace: [number, number][];
  stride: number;
  clock: number;
  /** Tallest column, falling slowly, so the picture's scale does not jump. */
  tallest: number;
}

function newSim(s: Setup, seed: number): Sim {
  const rng = makeRng(seed);
  return {
    blocks: createBlocks(s.nA, s.nB, s.start, s.q - s.start, rng),
    rng,
    histogram: new Float64Array(s.q + 1),
    counting: false,
    counted: 0,
    trace: [[0, s.start]],
    stride: 1,
    clock: 0,
    tallest: 4,
  };
}

function tryHops(sim: Sim, count: number, splits: EnergySplits): void {
  const b = sim.blocks;
  for (let i = 0; i < count; i++) {
    hop(b, sim.rng);
    if (!sim.counting && Math.abs(b.inA - splits.mean) <= Math.max(1, splits.deviation)) sim.counting = true;
    if (sim.counting) {
      sim.histogram[b.inA]++;
      sim.counted++;
    }
    if (b.tries % sim.stride === 0) {
      sim.trace.push([b.tries, b.inA]);
      if (sim.trace.length > 1200) {
        sim.stride *= 2;
        sim.trace = sim.trace.filter(([t]) => t % sim.stride === 0);
      }
    }
  }
}

export function TwoBlocksPanel() {
  const [setup, setSetup] = useState<Setup>(PRESETS[0].setup);
  const [view, setView] = useState<View>('odds');
  const [logSpeed, setLogSpeed] = useState(3.5);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(21);
  const ref = useRef<Sim | null>(null);
  ref.current ??= newSim(setup, seed.current);
  const sim = ref.current;
  const { nA, nB, q } = setup;
  const splits = useMemo(() => energySplits(nA, nB, q), [nA, nB, q]);

  const restart = (next: Setup) => {
    setSetup(next);
    ref.current = newSim(next, ++seed.current);
    redraw();
  };
  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    // Keep the starting share of the energy when the total changes.
    next.start = part.q === undefined ? Math.min(next.start, next.q) : Math.round((setup.start / setup.q) * part.q);
    restart(next);
  };

  useAnimationLoop((dt) => {
    sim.clock += dt * 10 ** logSpeed;
    const stop = performance.now() + 9;
    while (sim.clock >= 1 && performance.now() < stop) {
      const batch = Math.min(500, Math.floor(sim.clock));
      tryHops(sim, batch, splits);
      sim.clock -= batch;
    }
    sim.clock = Math.min(sim.clock, 2000);
    redraw();
  }, running && visible);

  const b = sim.blocks;
  const qA = b.inA;
  const qB = q - qA;
  const gA = gainFactor(nA, qA);
  const gB = gainFactor(nB, qB);
  const share = splits.logAB[qA] - splits.logTotal;
  const crossed = b.uphill + b.downhill + b.level;

  const blocksRef = useCanvas(
    (ctx, w, h) => {
      const gapPx = 26;
      const left = 10;
      const unit = (w - 2 * left - gapPx) / (nA + nB);
      let tallest = 4;
      for (const v of b.quanta) if (v > tallest) tallest = v;
      sim.tallest = Math.max(tallest, 0.99 * sim.tallest);
      const base = h - 46;
      const step = Math.min(16, (base - 24) / sim.tallest);
      const draw = (from: number, count: number, x0: number, colour: string) => {
        ctx.fillStyle = INK.panel;
        ctx.fillRect(x0, 16, unit * count, base - 16);
        ctx.fillStyle = colour;
        const gap = unit > 4 ? 1 : 0;
        for (let i = 0; i < count; i++) {
          const v = b.quanta[from + i];
          if (step > 4) {
            for (let k = 0; k < v; k++) ctx.fillRect(x0 + i * unit + gap, base - (k + 1) * step + 1, Math.max(0.8, unit - 2 * gap), step - 1);
          } else {
            ctx.fillRect(x0 + i * unit + gap, base - v * step, Math.max(0.8, unit - 2 * gap), v * step);
          }
        }
        line(ctx, x0, base, x0 + unit * count, base, colour, 2);
      };
      const xB = left + unit * nA + gapPx;
      draw(0, nA, left, A);
      draw(nA, nB, xB, B);
      // The walk may have moved on since this render, so read it afresh.
      const inA = b.inA;
      label(ctx, `A: ${inA} quanta on ${nA}, ${fixed(inA / nA, 2)} each`, left, h - 30, A, 'left');
      label(ctx, `B: ${q - inA} quanta on ${nB}, ${fixed((q - inA) / nB, 2)} each`, w - left, h - 12, B, 'right');
    },
    [tick, setup],
  );

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const end = Math.max(sim.blocks.tries, 400);
      const plot = makePlot(w, h, [0, end], [0, q], { left: 56, right: 26, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, end, 4), niceTicks(0, q, 4), {
        xLabel: 'hops tried',
        yLabel: 'quanta in A',
        fmtX: (v) => (v >= 1e6 ? `${sig(v / 1e6, 3)} million` : v.toLocaleString('en-US')),
      });
      const lo = plot.y(Math.max(0, splits.mean - splits.deviation));
      const hi = plot.y(Math.min(q, splits.mean + splits.deviation));
      ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
      ctx.fillRect(plot.left, hi, plot.width, lo - hi);
      line(ctx, plot.left, plot.y(splits.mean), plot.left + plot.width, plot.y(splits.mean), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, [...sim.trace, [b.tries, b.inA]], INK.measured, 1.5);
    },
    [tick, setup],
  );

  const chartPlot = (w: number, h: number, y: [number, number]) =>
    makePlot(w, h, [-0.6, q + 0.6], y, { left: 56, right: 22, top: 18, bottom: 38 });

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const xTicks = niceTicks(0, q, w < 420 ? 4 : 6).filter(Number.isInteger);
      const axis = { xLabel: 'quanta in A (the rest are in B)' };
      let markerY: number | null = null;
      const at = b.inA;
      let plot = chartPlot(w, h, [0, 1]);
      if (view === 'odds') {
        const peak = splits.p[splits.peak];
        const top = Math.max(1.2 * peak, Math.min(1.6 * peak, sim.counted > 200 ? (1.05 * Math.max(...sim.histogram)) / sim.counted : 0));
        plot = chartPlot(w, h, [0, top]);
        drawAxes(ctx, plot, xTicks, niceTicks(0, top, 4), { ...axis, yLabel: 'share', fmtY: (v) => sig(v, 2) });
        const width = plot.x(1) - plot.x(0);
        ctx.fillStyle = INK.measured;
        ctx.globalAlpha = 0.55;
        if (sim.counted > 0) {
          for (let k = 0; k <= q; k++) {
            if (sim.histogram[k] === 0) continue;
            const y = Math.max(plot.top, plot.y(sim.histogram[k] / sim.counted));
            ctx.fillRect(plot.x(k) - width / 2, y, Math.max(0.8, width - (width > 4 ? 1 : 0)), plot.top + plot.height - y);
          }
        }
        ctx.globalAlpha = 1;
        const stairs: [number, number][] = [];
        for (let k = 0; k <= q; k++) stairs.push([k - 0.5, splits.p[k]], [k + 0.5, splits.p[k]]);
        drawCurve(ctx, plot, stairs, INK.exact, 1.75, [5, 3]);
        markerY = splits.p[at];
      } else if (view === 'log') {
        const top = 1.12 * Math.max(1, splits.logAB[splits.peak] * Math.LOG10E);
        plot = chartPlot(w, h, [0, top]);
        drawAxes(ctx, plot, xTicks, niceTicks(0, top, 4), { ...axis, yLabel: 'arrangements', fmtY: (v) => (Number.isInteger(v) ? `10^${v}` : '') });
        const curve = (values: Float64Array): [number, number][] => Array.from(values, (v, k) => [k, v * Math.LOG10E]);
        drawCurve(ctx, plot, curve(splits.logA), A, 2);
        drawCurve(ctx, plot, curve(splits.logB), B, 2);
        drawCurve(ctx, plot, curve(splits.logAB), INK.entropy, 2.5);
        label(ctx, 'Ω_A', plot.x(0.96 * q), plot.y(splits.logA[Math.round(0.96 * q)] * Math.LOG10E) + 13, A, 'center');
        label(ctx, 'Ω_B', plot.x(0.04 * q), plot.y(splits.logB[Math.round(0.04 * q)] * Math.LOG10E) + 13, B, 'center');
        label(ctx, 'Ω_A × Ω_B', plot.x(splits.peak), plot.y(splits.logAB[splits.peak] * Math.LOG10E) + 16, INK.entropy, 'center');
        markerY = splits.logAB[at] * Math.LOG10E;
      } else {
        const top = 1.05 * Math.log10(Math.max(gainFactor(nA, 0), gainFactor(nB, 0), 2));
        plot = chartPlot(w, h, [0, top]);
        const ticks = [1, 2, 5, 10, 20, 50, 100, 200, 300].map(Math.log10).filter((v) => v <= top);
        drawAxes(ctx, plot, xTicks, ticks, { ...axis, yLabel: 'factor', fmtY: (v) => `×${Math.round(10 ** v)}` });
        const a: [number, number][] = [];
        const c: [number, number][] = [];
        for (let k = 0; k <= q; k++) {
          a.push([k, Math.log10(gainFactor(nA, k))]);
          c.push([k, Math.log10(gainFactor(nB, q - k))]);
        }
        drawCurve(ctx, plot, a, A, 2.5);
        drawCurve(ctx, plot, c, B, 2.5);
        disc(ctx, plot.x(at), plot.y(Math.log10(gainFactor(nA, at))), 5, A);
        disc(ctx, plot.x(at), plot.y(Math.log10(gainFactor(nB, q - at))), 5, B);
        line(ctx, plot.x(splits.mean), plot.top, plot.x(splits.mean), plot.top + plot.height, INK.exact, 1.5, [6, 4]);
        label(ctx, 'most arrangements', plot.x(splits.mean), plot.top + 12, INK.exact, 'center');
      }
      line(ctx, plot.x(at), plot.top, plot.x(at), plot.top + plot.height, INK.accent, 1.5);
      if (markerY !== null) disc(ctx, plot.x(at), clamp(plot.y(markerY), plot.top, plot.top + plot.height), 5, INK.accent);
    },
    [tick, setup, view],
  );

  /** Put the energy where the reader points, shared at random within each block. */
  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = chartPlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, [0, 1]);
    const start = Math.round(clamp(plot.xInv(px), 0, q));
    if (start !== setup.start || sim.blocks.tries > 0) restart({ ...setup, start });
  };

  const toB = qA > 0 ? gB / gainFactor(nA, qA - 1) : 0;
  const toA = qB > 0 ? gA / gainFactor(nB, qB - 1) : 0;
  // Near the top a crossing hardly changes the count, and it would be wrong to speak of a direction.
  const towards = toB > 1.03 && toB > toA ? 'B' : toA > 1.03 ? 'A' : null;
  const gainer = towards === 'A' ? gA : gB;
  const loser = towards === 'A' ? gainFactor(nB, Math.max(0, qB - 1)) : gainFactor(nA, Math.max(0, qA - 1));
  const net = towards === 'A' ? toA : toB;

  return (
    <>
      <div ref={watch} style={{ background: INK.background }}>
        <canvas
          ref={blocksRef}
          className="h-[230px] w-full"
          role="img"
          aria-label={`Two blocks: A with ${nA} oscillators and B with ${nB}, sharing ${q} quanta of energy drawn as stacked blocks.`}
        />
        <div className="grid md:grid-cols-2">
          <canvas ref={traceRef} className="h-[230px] w-full" role="img" aria-label="Quanta in block A against the number of hops tried, with the predicted average and scatter." />
          <canvas
            ref={chartRef}
            className="h-[230px] w-full cursor-ew-resize touch-none"
            role="img"
            aria-label="Number of arrangements against the split of the energy. Drag to change the split."
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0) drag(e);
            }}
          />
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="What the chart of splits shows" />
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onStep={() => {
              tryHops(sim, 1, splits);
              redraw();
            }}
            onReset={() => restart(setup)}
            resetLabel="Start again"
          />
          <ActionButton
            onClick={() => {
              sim.histogram.fill(0);
              sim.counted = 0;
              sim.counting = true;
              redraw();
            }}
          >
            Clear the histogram
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <ActionButton key={preset.name} onClick={() => restart(preset.setup)}>
              {preset.name}
            </ActionButton>
          ))}
          <ActionButton onClick={() => restart({ ...setup, start: 0 })}>All in B</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Oscillators in A" value={nA} min={1} max={MAX_N} onValueChange={(v) => change({ nA: v })} tone="orange" />
          <LabeledSlider label="Oscillators in B" value={nB} min={1} max={MAX_N} onValueChange={(v) => change({ nB: v })} tone="emerald" />
          <LabeledSlider label="Quanta altogether, q" value={q} min={1} max={MAX_Q} onValueChange={(v) => change({ q: v })} />
          <LabeledSlider
            label="Hops tried each second"
            value={logSpeed}
            displayValue={Math.round(10 ** logSpeed).toLocaleString('en-US')}
            min={0.5}
            max={6}
            step={0.25}
            onValueChange={setLogSpeed}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={countText(splits.logAB[qA] * Math.LOG10E)} label="arrangements with this split, Ω_A × Ω_B" tone="violet" />
          <DemoStat value={oddsText(share * Math.LOG10E)} label="share of all arrangements" tone="teal" />
          <DemoStat value={`×${fixed(gA, 2)} and ×${fixed(gB, 2)}`} label="factor that one more quantum would bring A and B" />
          <DemoStat
            value={crossed > 0 ? `${b.uphill.toLocaleString('en-US')} / ${b.downhill.toLocaleString('en-US')}` : '—'}
            label="quanta that crossed towards more / towards fewer arrangements"
          />
        </div>
        <DemoCallout>
          {towards === null ? (
            <>
              Near the top: a crossing either way hardly changes the number of arrangements, so nothing drives the energy one way rather than the other. It
              wobbles, because quanta go on crossing at random.
            </>
          ) : (
            <>
              A quantum crossing to {towards} would multiply {towards}’s arrangements by {fixed(gainer, 2)} and divide{' '}
              {towards === 'A' ? 'B' : 'A'}’s by {fixed(loser, 2)}: ×{fixed(net, 2)} in all. So heat tends to go to {towards}
              {(towards === 'A' ? qA > qB : qB > qA) ? ', though ' + towards + ' has more energy already' : ''}. Nothing pushes it; there
              is just more room that way.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={A}>block A</Key>
          <Key colour={B}>block B</Key>
          <Key colour={INK.measured}>the walk</Key>
          <Key colour={INK.exact} dashed>
            counted (band: ± one standard deviation)
          </Key>
          <Key colour={INK.accent}>the split now: drag it</Key>
        </Legend>
        <DemoNote>
          At each try two different oscillators are picked at random, and if the first has a quantum it passes one to the second; nothing else. Every
          arrangement is then visited equally often in the long run. The histogram begins when the walk first reaches the bulge.
          Energy is in whole quanta, as in a simple model of a solid, and the real oscillators would hop for reasons of their own. The factor per quantum
          is what temperature will turn out to be made of. See also: Temperature and the Second Law.
        </DemoNote>
      </DemoControls>
    </>
  );
}
