'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Loan, bathBeta, createLoan, lnLoan, loanProbabilities, stepLoan } from '@/lib/thermo/partition';
import { RunningMean } from '@/lib/thermo/kinetic';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { grip, power, withError } from './shared';

/** A small system borrows energy from a bath of oscillators. The arrangements left in the bath are counted, and the loans are tallied. */

type Kind = 'oscillator' | 'ladder';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'oscillator', label: 'One oscillator' },
  { value: 'ladder', label: 'A ladder you drag' },
];
const RATES = [
  { value: 12, label: 'One loan at a time' },
  { value: 3000, label: 'Faster' },
  { value: 150_000, label: 'Very fast' },
];
/** Bath sizes the slider steps through. */
const SIZES = [2, 3, 4, 6, 8, 12, 20, 30, 50, 80, 120, 200, 300, 500, 700, 1000];
/** Tries averaged into one sample: long enough for the small system to forget. */
const BOOK = 400;
const TOP = 14;
const LADDER = [0, 2, 3, 6, 10];
/** Bars are drawn down to this power of ten on the logarithmic axis. */
const FLOOR = -5;
const RUNGS = { left: 34, right: 12, top: 26, bottom: 20 };

interface Sim {
  loan: Loan;
  tally: Float64Array;
  count: number;
  mean: RunningMean;
  /** The tally when an average was last added to `mean`. */
  booked: { count: number; sum: number };
  owed: number;
}

function makeSim(energies: readonly number[], n: number, q: number, seed: number): Sim {
  return { loan: createLoan(energies, n, q, seed), tally: new Float64Array(energies.length), count: 0, mean: new RunningMean(), booked: { count: 0, sum: 0 }, owed: 0 };
}

export function LoanPanel() {
  const [kind, setKind] = useState<Kind>('oscillator');
  const [size, setSize] = useState(6);
  const [perUnit, setPerUnit] = useState(2);
  const [ladder, setLadder] = useState<readonly number[]>(LADDER);
  const [held, setHeld] = useState(0);
  const [log, setLog] = useState(false);
  const [rate, setRate] = useState(3000);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(17);

  const n = SIZES[size];
  const q = Math.max(1, Math.round(perUnit * n));
  const energies = useMemo(() => (kind === 'ladder' ? ladder : Array.from({ length: q + 1 }, (_, i) => i)), [kind, ladder, q]);
  const exact = useMemo(() => loanProbabilities(energies, n, q), [energies, n, q]);
  const beta = useMemo(() => bathBeta(n, q), [n, q]);
  const predicted = useMemo(() => {
    const w = energies.map((e) => Math.exp(-beta * e));
    const z = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / z);
  }, [energies, beta]);

  const ref = useRef<Sim | null>(null);
  const built = useRef<readonly number[] | null>(null);
  const builtN = useRef(0);
  const builtQ = useRef(0);
  if (!ref.current || built.current !== energies || builtN.current !== n || builtQ.current !== q) {
    ref.current = makeSim(energies, n, q, seed.current);
    built.current = energies;
    builtN.current = n;
    builtQ.current = q;
  }
  const s = ref.current;

  const advance = (tries: number) => {
    stepLoan(s.loan, tries, s.tally);
    s.count += tries;
    if (s.count - s.booked.count >= BOOK) {
      const sum = s.tally.reduce((a, c, i) => a + c * energies[i], 0);
      s.mean.add((sum - s.booked.sum) / (s.count - s.booked.count));
      s.booked = { count: s.count, sum };
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    s.owed += dt * rate;
    const tries = Math.floor(s.owed);
    s.owed -= tries;
    if (tries > 0) advance(tries);
  }, running && visible);
  const reset = () => {
    seed.current++;
    ref.current = makeSim(energies, n, q, seed.current);
    redraw();
  };

  const meanExact = exact.reduce((a, p, i) => a + p * energies[i], 0);
  const borrowed = energies[s.loan.level];
  const inBath = q - borrowed;

  const rungY = (h: number, e: number) => h - RUNGS.bottom - (e / TOP) * (h - RUNGS.top - RUNGS.bottom);
  const smallRef = useCanvas(
    (ctx, w, h) => {
      label(ctx, 'small system', w / 2, 12, INK.text, 'center', SMALL);
      const shown = kind === 'ladder' ? energies : energies.slice(0, TOP + 1);
      shown.forEach((e, i) => {
        const y = rungY(h, e);
        const on = i === s.loan.level;
        ctx.strokeStyle = on ? INK.energy : INK.axis;
        ctx.lineWidth = on ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(RUNGS.left, y);
        ctx.lineTo(w - RUNGS.right, y);
        ctx.stroke();
        if (kind === 'ladder' || e % 2 === 0) label(ctx, String(e), RUNGS.left - 8, y, INK.dim, 'right', SMALL);
        if (kind === 'ladder' && i > 0) grip(ctx, w - RUNGS.right - 12, y, INK.accent, held === i);
      });
      const y = Math.max(RUNGS.top - 4, rungY(h, energies[s.loan.level]));
      disc(ctx, (RUNGS.left + w - RUNGS.right) / 2, y - 8, 7, INK.energy);
    },
    [kind, energies, tick, held],
  );

  const bathRef = useCanvas(
    (ctx, w, h) => {
      label(ctx, `bath of ${n}: ${q - energies[s.loan.level]} quanta`, w / 2, 12, INK.text, 'center', SMALL);
      const boxW = w - 16;
      const boxH = h - 34;
      let columns = Math.max(1, Math.round(Math.sqrt((n * boxW) / boxH)));
      while (columns < n && (boxH * columns) / Math.ceil(n / columns) < 0.001) columns++;
      const rows = Math.ceil(n / columns);
      const cell = Math.min(boxW / columns, boxH / rows);
      const x0 = (w - cell * columns) / 2;
      const y0 = 26 + (boxH - cell * rows) / 2;
      const bright = 3 * perUnit + 2;
      const { bath } = s.loan;
      for (let i = 0; i < n; i++) {
        const x = x0 + (i % columns) * cell;
        const y = y0 + Math.floor(i / columns) * cell;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.fillRect(x + 0.5, y + 0.5, Math.max(1, cell - 1), Math.max(1, cell - 1));
        ctx.globalAlpha = clamp(bath[i] / bright, 0, 1);
        ctx.fillStyle = INK.energy;
        ctx.fillRect(x + 0.5, y + 0.5, Math.max(1, cell - 1), Math.max(1, cell - 1));
        ctx.globalAlpha = 1;
        if (cell > 17) label(ctx, String(bath[i]), x + cell / 2, y + cell / 2, INK.text, 'center', SMALL);
      }
    },
    [n, q, perUnit, tick, energies],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const peak = Math.max(...exact, ...predicted);
      const plot = makePlot(w, h, [-0.7, TOP + 0.7], log ? [FLOOR, 0.2] : [0, peak * 1.15], { left: 62, right: 14, top: 16, bottom: 38 });
      const yTicks = log ? [0, -1, -2, -3, -4, -5] : niceTicks(0, peak * 1.15, 4);
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10, 12, 14], yTicks, {
        xLabel: 'energy borrowed, quanta',
        yLabel: 'probability',
        fmtY: log ? power : (v) => sig(v, 2),
      });
      const yOf = (p: number) => (log ? Math.log10(p) : p);
      const bottom = plot.top + plot.height;
      energies.forEach((e, i) => {
        if (e > TOP || !(exact[i] > 0)) return;
        const y = plot.y(yOf(exact[i]));
        if (y >= bottom) return;
        const half = Math.min(13, plot.width / 40);
        ctx.fillStyle = INK.entropy;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(plot.x(e) - half, y, 2 * half, bottom - y);
        ctx.globalAlpha = 1;
      });
      // The straight line: Boltzmann's factor with the bath's own slope.
      const scale = predicted[0];
      drawCurve(
        ctx,
        plot,
        Array.from({ length: 141 }, (_, i): [number, number] => {
          const e = (i / 140) * TOP;
          return [e, yOf(scale * Math.exp(-beta * e))];
        }),
        INK.exact,
        2.5,
        [7, 4],
      );
      if (s.count > 0) {
        energies.forEach((e, i) => {
          const p = s.tally[i] / s.count;
          if (e > TOP || !(p > 0)) return;
          const y = plot.y(yOf(p));
          if (y <= bottom) disc(ctx, plot.x(e), y, 4, INK.measured);
        });
      }
    },
    [energies, exact, predicted, beta, log, tick],
  );

  const drag = useDrag(
    (_x, y) => {
      const el = smallRef.current;
      if (!el || kind !== 'ladder' || held < 1) return;
      const h = el.clientHeight;
      const e = Math.round(((h - RUNGS.bottom - y) / (h - RUNGS.top - RUNGS.bottom)) * TOP);
      const lo = ladder[held - 1] + 1;
      const hi = held + 1 < ladder.length ? ladder[held + 1] - 1 : TOP;
      const next = clamp(e, lo, Math.max(lo, hi));
      if (next !== ladder[held]) setLadder(ladder.map((x, i) => (i === held ? next : x)));
    },
    (_x, y) => {
      const el = smallRef.current;
      if (!el || kind !== 'ladder') return;
      let nearest = 1;
      for (let i = 1; i < ladder.length; i++) if (Math.abs(rungY(el.clientHeight, ladder[i]) - y) < Math.abs(rungY(el.clientHeight, ladder[nearest]) - y)) nearest = i;
      setHeld(nearest);
    },
  );

  const factor = (e: number) => Math.exp(lnLoan(n, q, e) - lnLoan(n, q, e - 1));
  const later = Math.min(8, q);
  const steady = q >= 8 && Math.abs(factor(later) / factor(1) - 1) < 0.02;
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <div className="grid grid-cols-[1fr_2fr]">
          <canvas
            ref={smallRef}
            className={`h-[230px] w-full ${kind === 'ladder' ? 'cursor-ns-resize touch-none' : ''}`}
            role="img"
            aria-label={`The small system’s ladder of energies; it now holds ${borrowed} quanta.`}
            {...(kind === 'ladder' ? drag : {})}
          />
          <canvas ref={bathRef} className="h-[230px] w-full" role="img" aria-label={`The bath: ${n} oscillators holding ${inBath} quanta.`} />
        </div>
        <canvas ref={chartRef} className="h-[280px] w-full" role="img" aria-label="Probability of each amount borrowed: exact count, Boltzmann’s exponential and the tally of the exchanges." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={KINDS} value={kind} onValueChange={setKind} aria-label="The small system" />
          <ToggleButton pressed={log} onPressedChange={setLog} tone="teal">
            Logarithmic axis
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(1)} onReset={reset} resetLabel="Clear the tally" />
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Speed of the exchanges" />
          {kind === 'ladder' && <ActionButton onClick={() => setLadder(LADDER)}>Put the rungs back</ActionButton>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Oscillators in the bath" value={size} displayValue={String(n)} min={0} max={SIZES.length - 1} onValueChange={setSize} tone="violet" />
          <LabeledSlider label="Energy to share, quanta per oscillator of the bath" value={perUnit} displayValue={`${fixed(perUnit, 2)} (${q} in all)`} min={0.25} max={4} step={0.25} onValueChange={setPerUnit} tone="orange" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`× ${fixed(factor(1), 4)}`} label="what lending the 1st quantum does to the bath’s arrangements" tone="violet" />
          <DemoStat value={later > 1 ? `× ${fixed(factor(later), 4)}` : '—'} label={`what lending the ${later === 8 ? '8th' : 'last'} one does`} tone="violet" />
          <DemoStat value={`${sig(1 / beta, 4)} quanta`} label={`kT of the bath, from its slope. e^{−1/kT} = ${fixed(Math.exp(-beta), 4)}`} tone="teal" />
          <DemoStat
            value={withError(s.mean.mean, s.mean.error, (v) => fixed(v, 3))}
            label={`average energy borrowed; exactly ${fixed(meanExact, 3)} if every arrangement is equally likely`}
          />
        </div>
        <DemoCallout>
          {steady
            ? 'The bath is so big that lending a quantum hardly changes what it is like. Each one costs it the same factor, so the probability falls by that factor every time: an exponential, and a straight line on the logarithmic axis. Nothing about the small system was used except the energy it borrows.'
            : n <= 4
              ? 'A bath this small notices every loan. Each quantum lent cuts its arrangements by more than the one before, so the bars curl down below the line, and they stop dead when it has nothing left to lend.'
              : 'The factors are already alike, but not equal: a loan still cools the bath a little. Make the bath bigger at the same energy per oscillator, and the bars climb onto the line.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>arrangements left to the bath, as a probability</Key>
          <Key colour={INK.exact} dashed>
            <span>
              e<sup>−E/kT</sup>, with kT from the bath’s slope
            </span>
          </Key>
          <Key colour={INK.measured}>share of the time in the running exchange</Key>
          <Key colour={INK.energy}>quanta</Key>
        </Legend>
        <DemoNote>
          Energies are whole quanta and k = 1. The bath’s arrangements with q quanta are counted exactly, Ω = (q + N − 1 choose q). In the exchange, quanta hop between
          oscillators at random and the small system tries steps up and down, paid for by one oscillator; every step is as likely as its reverse, and nothing in it
          mentions temperature or an exponential. The oscillator’s rungs go on above the picture. The ± is one standard error of the run so far, once there has been enough of it.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
