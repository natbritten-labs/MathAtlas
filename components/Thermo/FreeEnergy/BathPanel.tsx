'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { countText, logOmega } from '@/lib/thermo/counting';
import { createLatchRun, latchBoltzmann, latchEntropies, latchFree, latchShares, latchTemperature, spreadOf, stepLatches, type Latches } from '@/lib/thermo/free-energy';
import { drawBars, line, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';

/** Where F comes from: the entropy of a small thing plus the entropy of its surroundings, both counted. */

const LATCHES = 12;
const K = LATCHES + 1;
const BATHS = [12, 24, 60, 150, 400, 1000, 3000, 10_000];
const RANGE: [number, number] = [-0.5, LATCHES + 0.5];
const TICKS = [0, 2, 4, 6, 8, 10, 12];

export function BathPanel() {
  const [size, setSize] = useState(3);
  const [warmth, setWarmth] = useState(1);
  const [ways, setWays] = useState(4);
  const [k, setK] = useState(3);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const l: Latches = useMemo(() => ({ latches: LATCHES, ways, bath: BATHS[size], quanta: Math.max(LATCHES, Math.round(BATHS[size] * warmth)) }), [ways, size, warmth]);
  const T = latchTemperature(l);

  const seed = useRef(1);
  const key = `${ways} ${size} ${warmth}`;
  const sim = useRef<{ key: string; run: ReturnType<typeof createLatchRun>; tally: Float64Array; total: number } | null>(null);
  if (sim.current?.key !== key) sim.current = { key, run: createLatchRun(l, seed.current++), tally: new Float64Array(K), total: 0 };
  const s = sim.current;
  const step = () => {
    stepLatches(l, s.run, 1200, s.total < 12_000 ? undefined : s.tally);
    s.total += 1200;
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1, 1 / 60);
  const reset = () => {
    sim.current = null;
    redraw();
  };

  const table = useMemo(() => {
    const rows = Array.from({ length: K }, (_, i) => ({ ...latchEntropies(l, i), free: -(latchFree(l, i) - latchFree(l, 0)) / T }));
    return { rows, exact: latchShares(l), boltzmann: latchBoltzmann(l) };
  }, [l, T]);
  const { rows, exact, boltzmann } = table;
  const best = exact.indexOf(Math.max(...exact));
  const counted = s.tally.reduce((a, b) => a + b, 0);

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const open = s.run.open;
      const pitch = Math.min(40, (w - 24) / LATCHES);
      const x0 = (w - pitch * LATCHES) / 2;
      s.run.state.forEach((state, i) => {
        const cx = x0 + (i + 0.5) * pitch;
        const r = Math.min(13, pitch * 0.4);
        ctx.strokeStyle = state ? INK.entropy : INK.axis;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(cx, 46, r, 0, 2 * Math.PI);
        ctx.stroke();
        if (state) {
          const a = -Math.PI / 2 + ((state - 1) * 2 * Math.PI) / ways;
          line(ctx, cx, 46, cx + r * Math.cos(a), 46 + r * Math.sin(a), INK.entropy, 3);
        } else disc(ctx, cx, 46, 3, INK.dim);
      });
      label(ctx, `${LATCHES} latches: ${open} open`, 12, 16, INK.entropy);
      // As much of the bath as will fit, one column of quanta per oscillator.
      const shown = Math.min(l.bath, Math.floor((w - 24) / 8));
      const base = h - 14;
      const unit = Math.min(16, (h - 130) / Math.max(4, 5 * (l.quanta / l.bath)));
      const cw = (w - 24) / shown;
      ctx.fillStyle = INK.hot;
      for (let i = 0; i < shown; i++) for (let q = 0; q < s.run.quanta[i]; q++) {
        const y = base - (q + 1) * unit;
        if (y > 96) ctx.fillRect(12 + i * cw, y, Math.max(1.5, cw - 1.5), Math.max(1, unit - 1.2));
      }
      line(ctx, 12, base + 1, w - 12, base + 1, INK.axis, 1.5);
      label(ctx, `bath: ${(l.quanta - open).toLocaleString('en-US')} quanta on ${l.bath.toLocaleString('en-US')} oscillators${shown < l.bath ? ` (${shown} drawn)` : ''}`, 12, 80, INK.hot);
    },
    [tick, l],
  );

  const entropyPlot = (w: number, h: number) => {
    const values = rows.flatMap((r) => [r.system, r.bath, r.total, r.free]).filter(Number.isFinite);
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const pad = 0.1 * (hi - lo);
    return makePlot(w, h, RANGE, [lo - pad, hi + pad], { left: 48, right: 14, top: 14, bottom: 38 });
  };
  const entropyRef = useCanvas(
    (ctx, w, h) => {
      const plot = entropyPlot(w, h);
      const values = rows.flatMap((r) => [r.system, r.bath, r.total, r.free]).filter(Number.isFinite);
      drawAxes(ctx, plot, TICKS, niceTicks(Math.min(...values), Math.max(...values), 5), { xLabel: 'latches open (drag)', yLabel: 'entropy over that with none open, k' });
      line(ctx, plot.x(k), plot.top, plot.x(k), plot.top + plot.height, INK.accentSoft, 10);
      drawCurve(ctx, plot, rows.map((r, i) => [i, r.system]), INK.entropy, 2);
      drawCurve(ctx, plot, rows.map((r, i) => [i, r.bath]), INK.hot, 2);
      drawCurve(ctx, plot, rows.map((r, i) => [i, r.free]), INK.exact, 2, [6, 4]);
      rows.forEach((r, i) => disc(ctx, plot.x(i), plot.y(r.total), i === k ? 5.5 : 3.5, i === k ? INK.accent : INK.measured));
      label(ctx, 'latches', plot.x(LATCHES) - 4, plot.y(rows[LATCHES].system) + 14, INK.entropy, 'right');
      label(ctx, 'bath', plot.x(LATCHES) - 4, plot.y(rows[LATCHES].bath) - 12, INK.hot, 'right');
      label(ctx, 'both', plot.x(best), plot.y(rows[best].total) - 13, INK.measured, 'center');
    },
    [l, k],
  );
  const drag = useDrag((px) => {
    const el = entropyRef.current;
    if (el) setK(Math.round(clamp(entropyPlot(el.clientWidth, el.clientHeight).xInv(px), 0, LATCHES)));
  });

  const sharesRef = useCanvas(
    (ctx, w, h) => {
      const top = 1.3 * Math.max(...exact, ...boltzmann);
      const plot = makePlot(w, h, RANGE, [0, top], { left: 48, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, TICKS, niceTicks(0, top, 4), { xLabel: 'latches open', yLabel: 'share of the time' });
      if (counted > 0) drawBars(ctx, plot, Array.from(s.tally, (v) => v / counted), ...RANGE, INK.measured);
      exact.forEach((p, i) => disc(ctx, plot.x(i), plot.y(p), 3.5, INK.entropy));
      drawCurve(ctx, plot, boltzmann.map((p, i) => [i, p]), INK.exact, 2, [6, 4]);
    },
    [tick, l],
  );

  const row = rows[k];
  const lnAll = logOmega(l.bath, l.quanta);
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[240px] w-full md:row-span-2 md:h-full" role="img" aria-label="Twelve latches exchanging quanta with a bath of oscillators." />
        <canvas ref={entropyRef} className="h-[280px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label="Entropy of the latches, the bath and both together, against the number of latches open. Drag to choose." {...drag} />
        <canvas ref={sharesRef} className="h-[220px] w-full" role="img" aria-label="How much of the time each number of latches is open: simulated, counted and from free energy." />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1 / 60)} onReset={reset} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size of the bath" value={size} displayValue={`${BATHS[size].toLocaleString('en-US')} oscillators`} min={0} max={BATHS.length - 1} onValueChange={setSize} tone="rose" />
          <LabeledSlider label="Warmth of the bath" value={warmth} displayValue={`${sig(l.quanta / l.bath, 3)} per oscillator, T = ${fixed(T, 2)}`} min={0.2} max={4} step={0.1} onValueChange={setWarmth} tone="rose" />
          <LabeledSlider label="Ways for a latch to be open" value={ways} min={1} max={10} onValueChange={setWays} tone="violet" />
          <LabeledSlider label="Look at this many open" value={k} min={0} max={LATCHES} onValueChange={setK} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={countText((row.system) / Math.LN10)} label={`arrangements of the latches with ${k} open`} tone="violet" />
          <DemoStat value={countText((row.bath + lnAll) / Math.LN10)} label="arrangements of the bath with what is left" tone="rose" />
          <DemoStat value={`${fixed(row.total, 2)} k`} label="entropy of both, over that with none open: counted" />
          <DemoStat value={`${fixed(row.free, 2)} k`} label={`−ΔF/T, which knows the bath only by its T (F = ${fixed(k, 0)} − ${fixed(T, 2)} × ${fixed(row.system, 2)})`} tone="teal" />
        </div>
        <DemoCallout>
          {Math.abs(spreadOf(exact).mean - spreadOf(boltzmann).mean) > 0.25
            ? 'This bath is too small to keep its temperature: every quantum it lends cools it noticeably, and −F/T misses the counted points. Make the bath bigger.'
            : 'The bath’s line is straight: each quantum lent costs it the same entropy, 1/T. So its part of the total can be written without it, as −U/T, and adding the latches’ own S gives −F/T. Least free energy is most entropy, all told.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>latches’ entropy; exact chances by counting</Key>
          <Key colour={INK.hot}>bath’s entropy</Key>
          <Key colour={INK.measured}>the two together; simulated</Key>
          <Key colour={INK.exact} dashed>
            <span>
              −F/T, and e<sup>−F/T</sup>
            </span>
          </Key>
        </Legend>
        <DemoNote>
          A shut latch costs nothing; opening one takes one quantum from the bath and gives it a choice of ways to be open. The bath is an Einstein solid, and T, in quanta with k = 1, is the slope of its counted entropy with all the quanta in it. The simulation
          moves quanta about at random so that every arrangement of latches and bath comes up equally often. It has never heard of F.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
