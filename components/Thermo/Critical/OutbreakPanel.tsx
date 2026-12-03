'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { SizeBins, borel, meanOutbreak, neverEnds, outbreak } from '@/lib/thermo/percolation';
import { INK, disc, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL, useRedraw } from '../SecondLaw/shared';
import { plusMinus } from '../Ising/shared';
import { drawPower, logAxes } from './shared';

/** Outbreaks in which each case makes a random number of others: how large they grow. */

const CAP = 10_000;
const TRIALS = 40_000;
const SHOWN_GENERATIONS = 24;
const MARGIN = { left: 56, right: 14, top: 14, bottom: 38 };

interface Tally {
  R: number;
  rng: ReturnType<typeof makeRng>;
  bins: SizeBins;
  trials: number;
  capped: number;
  total: number;
  squares: number;
}

const fresh = (R: number, seed: number): Tally => ({ R, rng: makeRng(seed), bins: new SizeBins(CAP), trials: 0, capped: 0, total: 0, squares: 0 });

export function OutbreakPanel() {
  const [R, setR] = useState(1);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const data = useRef<Tally | null>(null);
  if (data.current?.R !== R) data.current = fresh(R, 7 + Math.round(R * 100));
  const d = data.current;
  useChunkedLoop(
    (budget) => {
      const now = data.current as Tally;
      const deadline = performance.now() + budget;
      if (now.trials >= TRIALS) return true;
      while (now.trials < TRIALS && performance.now() < deadline) {
        const o = outbreak(now.R, now.rng, CAP);
        now.trials++;
        now.bins.sites = now.trials;
        if (o.capped) now.capped++;
        else now.bins.add(o.total);
        now.total += o.total;
        now.squares += o.total * o.total;
      }
      redraw();
      return true;
    },
    running && visible,
    { budgetMs: 7 },
  );

  // Outbreaks one after another, each drawn as a family tree; those that have ended are kept below as discs.
  const show = useRef<{ rng: ReturnType<typeof makeRng>; parents: number[][]; waves: number[]; age: number; total: number; R: number; capped: boolean; past: { total: number; capped: boolean }[] } | null>(null);
  const begin = () => {
    const old = show.current;
    const rng = old?.rng ?? makeRng(12);
    const past = old && old.R === R ? [...old.past, { total: old.total, capped: old.capped }].slice(-60) : [];
    const parents: number[][] = [];
    const o = outbreak(R, rng, 2000, parents);
    show.current = { rng, parents, waves: o.generations, age: 0, total: o.total, R, capped: o.capped, past };
  };
  const [playing, setPlaying] = useState(true);
  useAnimationLoop((dt) => {
    const s = show.current;
    if (!s || s.R !== R) begin();
    else {
      s.age += 9 * dt;
      if (s.age > Math.min(SHOWN_GENERATIONS, s.waves.length) + (s.total < 8 ? 2 : 10)) begin();
    }
    redraw();
  }, playing && visible);

  const treeRef = useCanvas(
    (ctx, w, h) => {
      const s = show.current;
      if (!s) return;
      const strip = 78;
      const rows = Math.min(SHOWN_GENERATIONS, s.waves.length, Math.floor(s.age) + 1);
      const dy = (h - strip - 44) / (SHOWN_GENERATIONS - 1);
      const gapOf = (n: number) => Math.min(16, (w - 24) / Math.max(1, n));
      const xOf = (g: number, i: number) => w / 2 + (i - (s.waves[g] - 1) / 2) * gapOf(s.waves[g]);
      const yOf = (g: number) => 14 + g * dy;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.4)';
      ctx.lineWidth = 1;
      for (let g = 1; g < rows; g++) {
        for (let i = 0; i < s.waves[g]; i++) {
          ctx.beginPath();
          ctx.moveTo(xOf(g - 1, s.parents[g - 1][i]), yOf(g - 1));
          ctx.lineTo(xOf(g, i), yOf(g));
          ctx.stroke();
        }
      }
      for (let g = 0; g < rows; g++) {
        const r = Math.max(1, Math.min(4, gapOf(s.waves[g]) * 0.4, dy * 0.4));
        for (let i = 0; i < s.waves[g]; i++) disc(ctx, xOf(g, i), yOf(g), r, g === rows - 1 ? INK.accent : INK.energy);
      }
      const all = rows >= s.waves.length;
      const more = s.waves.length > SHOWN_GENERATIONS && rows === SHOWN_GENERATIONS;
      label(
        ctx,
        s.capped && (all || more)
          ? 'past 2,000 cases and still going'
          : all
            ? `over: ${s.total.toLocaleString('en-US')} case${s.total === 1 ? '' : 's'}`
            : more
              ? `and so on: ${s.total.toLocaleString('en-US')} cases in ${s.waves.length} generations`
              : `generation ${rows - 1}`,
        w / 2,
        h - strip - 10,
        INK.text,
        'center',
        SMALL,
      );
      // Earlier outbreaks, newest first, each with an area in proportion to its cases.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, h - strip, w, strip);
      ctx.clip();
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, h - strip, w, strip);
      let x = 8;
      for (let k = s.past.length - 1; k >= 0 && x < w; k--) {
        const r = Math.min(strip / 2 - 4, 0.78 * Math.sqrt(s.past[k].total));
        disc(ctx, x + r, h - strip / 2, r, s.past[k].capped ? INK.accent : INK.energy);
        x += 2 * r + 3;
      }
      ctx.restore();
      label(ctx, 'earlier ones, by number of cases', 8, h - strip + 9, INK.dim, 'left', SMALL);
    },
    [tick],
  );

  const exact = useMemo(() => {
    // Averaged over the same ranges as the counts.
    const bins = new SizeBins(CAP);
    const out: [number, number][] = [];
    let below = 0;
    for (let b = 0; b < bins.counts.length; b++) {
      let sum = 0;
      for (let n = bins.edges[b]; n < bins.edges[b + 1]; n++) {
        const chance = borel(n, R);
        sum += chance;
        if (n < CAP) below += chance;
      }
      const width = bins.edges[b + 1] - bins.edges[b];
      out.push([Math.log10(Math.sqrt(bins.edges[b] * (bins.edges[b + 1] - 1))), sum > 0 ? Math.log10(sum / width) : NaN]);
    }
    return { curve: out, passing: Math.max(0, 1 - below) };
  }, [R]);
  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-0.1, 4.05], [-8, 0.2], MARGIN);
      logAxes(ctx, plot, [0, 1, 2, 3, 4], [-8, -6, -4, -2, 0], 'cases in the outbreak, n', 'chance');
      drawPower(ctx, plot, -0.5 * Math.log10(2 * Math.PI), -1.5, 0, 4.05, INK.other, 1.5, [2, 4]);
      drawCurve(ctx, plot, exact.curve, INK.exact, 2, [6, 4]);
      for (const q of d.bins.density()) errorDot(ctx, plot, Math.log10(q.s), Math.log10(q.value), Math.min(1, q.error / q.value / Math.LN10), INK.measured, 3);
    },
    [tick, exact],
  );

  const share = d.trials ? d.capped / d.trials : 0;
  const mean = d.trials ? d.total / d.trials : NaN;
  const meanError = d.trials > 1 ? Math.sqrt(Math.max(0, d.squares / d.trials - mean * mean) / d.trials) : NaN;
  const predicted = meanOutbreak(R);
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[2fr_3fr]" style={{ background: INK.background }}>
        <canvas ref={treeRef} className="h-[380px] w-full md:h-[400px]" role="img" aria-label="One outbreak, drawn as a family tree, one row of cases per generation, above discs for the outbreaks before it." />
        <canvas ref={ref} className="h-[320px] w-full md:h-[400px]" role="img" aria-label="Chance of an outbreak of each size, measured and exact, both axes marked by factors." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => { begin(); redraw(); }} primary>
            Start another outbreak
          </ActionButton>
          <ActionButton onClick={() => setPlaying((v) => !v)}>{playing ? 'Pause the picture' : 'Play the picture'}</ActionButton>
          <ActionButton onClick={() => setRunning((v) => !v)} disabled={d.trials >= TRIALS}>
            {d.trials >= TRIALS ? 'Counted' : running ? 'Pause counting' : 'Go on counting'}
          </ActionButton>
          <ActionButton onClick={() => setR(1)} disabled={R === 1}>
            Set R to 1
          </ActionButton>
        </div>
        <LabeledSlider label="R: others infected by each case, on average" value={R} displayValue={fixed(R, 2)} min={0} max={2} step={0.01} onValueChange={setR} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={d.trials ? `${fixed(100 * share, 2)}%` : '—'} label={`of outbreaks reached ${CAP.toLocaleString('en-US')} cases`} />
          <DemoStat value={`${fixed(100 * exact.passing, 2)}%`} label={`exact chance of that. Of never ending, in an endless population: ${fixed(100 * neverEnds(R), 2)}%`} tone="teal" />
          <DemoStat value={R < 1 ? plusMinus(mean, meanError) : 'no mean'} label={R < 1 ? 'mean number of cases' : `at R ≥ 1 the mean is infinite, and what is measured (${sig(mean, 3)}) only reflects the cut-off`} />
          <DemoStat value={Number.isFinite(predicted) ? sig(predicted, 4) : '∞'} label="exact mean, 1/(1 − R)" tone="teal" />
        </div>
        <DemoCallout>
          {Math.abs(R - 1) < 0.005
            ? 'At R = 1 each outbreak only just replaces itself. Most die young, every one of them ends, and yet there is no typical size: the chance falls as n^{−3/2}, so slowly that the average is infinite. Most of the cases belong to a few enormous outbreaks.'
            : R < 1
              ? 'Below 1 the sizes follow the critical line for a while and then fall off a cliff. The nearer R is to 1, the further out the cliff.'
              : 'Above 1 there are two kinds of outbreak: those that fizzle out early, and those that never stop. The fizzled ones have a cliff again, as they do below 1.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            exact (Borel)
          </Key>
          <Key colour={INK.other} dashed>
            <span>
              n<sup>−3/2</sup>/√(2π), the critical line
            </span>
          </Key>
        </Legend>
        <DemoNote>
          Each case infects a Poisson-distributed number of people who have never been infected, with mean R; nobody is immune, and no two cases share a contact. That is percolation on a tree with no loops, and its exponents are the mean-field ones. {d.trials.toLocaleString('en-US')} outbreaks of {TRIALS.toLocaleString('en-US')}; those still going at{' '}
          {CAP.toLocaleString('en-US')} cases are stopped and left off the chart. A real epidemic uses up its population, meets people in circles, and has cases that infect many more than others.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
