'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  addGramBlock,
  emptyGramStatistics,
  fastZ,
  gramBlock,
  gramRecord,
  type GramBlock,
  type GramRecord,
  type GramStatistics,
} from '@/lib/rh/riemann-siegel';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, PanelHeading, grouped } from './shared';

/**
 * Z(t) with the Gram points marked good or bad and the zeros between them,
 * for any stretch of the first 5000 Gram intervals; running statistics of how
 * often the rule holds; and the average value of ζ at Gram points that explains it.
 */

const N_MAX = 5000;
const BLOCKS_PER_FRAME = 36;
const HIST_LO = -3;
const HIST_HI = 9;
const HIST_BINS = 48;

const WIDTHS = [
  { value: 10, label: '10' },
  { value: 20, label: '20' },
  { value: 40, label: '40' },
];

interface Run {
  stats: GramStatistics;
  /** ζ(½ + i g_n) for the points examined. */
  values: Float64Array;
  /** Zeros in the Gram interval that starts at g_n. */
  counts: Uint8Array;
  next: GramRecord;
  firstTriple: number;
}

function newRun(): Run {
  return {
    stats: emptyGramStatistics(),
    values: new Float64Array(N_MAX + 80),
    counts: new Uint8Array(N_MAX + 80),
    next: gramRecord(0),
    firstTriple: -1,
  };
}

interface View {
  points: GramRecord[];
  counts: number[];
  zeros: number[];
  blocks: GramBlock[];
  curve: [number, number][];
  peak: number;
}

/** Everything drawn in the window of Gram intervals n0 … n0 + width. */
function buildView(n0: number, width: number): View {
  let record = gramRecord(n0);
  while (!record.good && record.n > 0) record = gramRecord(record.n - 1);
  const blocks: GramBlock[] = [];
  while (record.n < n0 + width) {
    const block = gramBlock(record.n, fastZ, record);
    blocks.push(block);
    record = block.points[block.length];
  }
  const points: GramRecord[] = [];
  const counts: number[] = [];
  const zeros: number[] = [];
  for (const block of blocks) {
    for (let i = 0; i < block.length; i++) {
      const point = block.points[i];
      if (point.n < n0 || point.n > n0 + width) continue;
      points.push(point);
      if (point.n < n0 + width) counts.push(block.counts[i]);
    }
    zeros.push(...block.zeros);
  }
  if (points[points.length - 1].n < n0 + width) points.push(record);
  const lo = points[0].g;
  const hi = points[points.length - 1].g;
  const curve: [number, number][] = [];
  const samples = 30 * width;
  let peak = 2;
  for (let i = 0; i <= samples; i++) {
    const t = lo + ((hi - lo) * i) / samples;
    const z = fastZ(t);
    curve.push([t, z]);
    if (Math.abs(z) > peak) peak = Math.abs(z);
  }
  return { points, counts, zeros: zeros.filter((z) => z >= lo && z < hi), blocks, curve, peak };
}

const percent = (part: number, whole: number) => (whole > 0 ? `${fixed((100 * part) / whole, 1)}%` : '—');

export function GramsLaw() {
  const [n0, setN0] = useState(119);
  const [width, setWidth] = useState(20);
  const [running, setRunning] = useState(true);
  const [examined, setExamined] = useState(0);
  const run = useRef<Run | null>(null);
  if (!run.current) run.current = newRun();
  const stats = run.current.stats;

  const view = useMemo(() => buildView(n0, width), [n0, width]);

  useChunkedLoop(
    (budgetMs) => {
      const state = run.current!;
      const t0 = performance.now();
      for (let i = 0; i < BLOCKS_PER_FRAME && performance.now() - t0 < budgetMs; i++) {
        if (state.stats.points >= N_MAX) break;
        const block = gramBlock(state.next.n, fastZ, state.next);
        for (let j = 0; j < block.length; j++) {
          const n = block.points[j].n;
          state.values[n] = block.points[j].zetaValue;
          state.counts[n] = block.counts[j];
          if (block.counts[j] >= 3 && state.firstTriple < 0) state.firstTriple = n;
        }
        addGramBlock(state.stats, block);
        state.next = block.points[block.length];
      }
      setExamined(state.stats.points);
      if (state.stats.points >= N_MAX) return false;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const restart = () => {
    run.current = newRun();
    setExamined(0);
    setRunning(true);
  };

  const goTo = (n: number) => setN0(Math.max(0, Math.min(N_MAX - width, Math.round(n))));

  /** The next Gram interval after the middle of the window that does not hold exactly one zero. */
  const nextFailure = () => {
    const state = run.current!;
    for (let n = n0 + Math.floor(width / 2) + 1; n < state.stats.points; n++) {
      if (state.counts[n] !== 1) {
        goTo(n - Math.floor(width / 2));
        return;
      }
    }
  };

  // --- Z(t) with its Gram points -----------------------------------------------------

  const mainRef = useCanvas(
    (ctx, w, h) => {
      const { points, counts, zeros, blocks, curve, peak } = view;
      const lo = points[0].g;
      const hi = points[points.length - 1].g;
      const top = peak * 1.12;
      const plot = makePlot(w, h, [lo, hi], [-top, top], { left: 40, right: 10, top: 30, bottom: 50 });
      const every = Math.max(1, Math.ceil((points.length * (n0 > 900 ? 34 : 26)) / plot.width));
      const index = new Map(points.map((p) => [p.g, p.n]));
      drawAxes(
        ctx,
        plot,
        points.filter((p) => (p.n - n0) % every === 0).map((p) => p.g),
        niceTicks(-top, top, 4),
        { fmtX: (v) => String(index.get(v) ?? ''), fmtY: (v) => fixed(v, 0), xLabel: 'Gram point number n' },
      );

      // Intervals that break the law, shaded, with their zero counts along the top.
      for (let i = 0; i < counts.length; i++) {
        const xa = plot.x(points[i].g);
        const xb = plot.x(points[i + 1].g);
        if (counts[i] !== 1) {
          ctx.fillStyle = INK.errorSoft;
          ctx.fillRect(xa, plot.top, xb - xa, plot.height);
        }
        if (xb - xa > 11) label(ctx, String(counts[i]), (xa + xb) / 2, plot.top - 9, counts[i] === 1 ? INK.dim : INK.error, 'center');
      }
      label(ctx, 'zeros in each interval', plot.left, 8, INK.dim);

      drawCurve(ctx, plot, [[lo, 0], [hi, 0]], INK.axis, 1.2);
      for (const point of points) {
        const colour = point.good ? INK.line : INK.error;
        drawCurve(ctx, plot, [[point.g, -top], [point.g, top]], point.good ? INK.lineSoft : INK.error, point.good ? 1 : 1.6);
        disc(ctx, plot.x(point.g), plot.y(point.z), point.good ? 3.5 : 5, colour);
      }
      drawCurve(ctx, plot, curve, INK.computed, 1.8);
      for (const zero of zeros) disc(ctx, plot.x(zero), plot.y(0), 3.5, INK.zero);
      for (const point of points) if (!point.good) disc(ctx, plot.x(point.g), plot.y(point.z), 5, INK.error);

      // Gram blocks longer than one interval, bracketed under the axis.
      const by = plot.top + plot.height + 24;
      for (const block of blocks) {
        if (block.length < 2) continue;
        const xa = Math.max(plot.left, plot.x(block.points[0].g));
        const xb = Math.min(plot.left + plot.width, plot.x(block.points[block.length].g));
        if (xb <= xa) continue;
        ctx.strokeStyle = INK.proved;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xa + 1, by - 5);
        ctx.lineTo(xa + 1, by);
        ctx.lineTo(xb - 1, by);
        ctx.lineTo(xb - 1, by - 5);
        ctx.stroke();
      }
    },
    [view, n0],
  );

  // --- The average value of ζ at Gram points -------------------------------------------

  const meanRef = useCanvas(
    (ctx, w, h) => {
      const state = run.current!;
      const count = state.stats.points;
      const plot = makePlot(w, h, [0, N_MAX], [1.6, 2.4], { left: 40, right: 12, top: 22, bottom: 36 });
      drawAxes(ctx, plot, [0, 1000, 2000, 3000, 4000, 5000], [1.6, 1.8, 2, 2.2, 2.4], {
        xLabel: 'number of Gram points averaged',
        fmtX: (v) => grouped(v),
        fmtY: (v) => fixed(v, 1),
      });
      drawCurve(ctx, plot, [[0, 2], [N_MAX, 2]], INK.proved, 1.5, [6, 4]);
      const pts: [number, number][] = [];
      let sum = 0;
      for (let n = 0; n < count; n++) {
        sum += state.values[n];
        if (n < 60 || n % 5 === 0 || n === count - 1) pts.push([n + 1, sum / (n + 1)]);
      }
      drawCurve(ctx, plot, pts, INK.computed, 1.8);
      label(ctx, 'running mean of ζ(½ + ig_n)', plot.left + 4, 10, INK.dim);
      label(ctx, 'Titchmarsh: the mean tends to 2', plot.left + plot.width - 4, plot.y(2) - 10, INK.proved, 'right');
    },
    [examined],
  );

  const histRef = useCanvas(
    (ctx, w, h) => {
      const state = run.current!;
      const count = state.stats.points;
      const bins = new Array<number>(HIST_BINS).fill(0);
      let above = 0;
      for (let n = 0; n < count; n++) {
        const v = state.values[n];
        if (v >= HIST_HI) above++;
        const bin = Math.floor(((v - HIST_LO) / (HIST_HI - HIST_LO)) * HIST_BINS);
        if (bin >= 0 && bin < HIST_BINS) bins[bin]++;
      }
      const tallest = Math.max(10, ...bins);
      const plot = makePlot(w, h, [HIST_LO, HIST_HI], [0, tallest * 1.1], { left: 44, right: 12, top: 22, bottom: 36 });
      drawAxes(ctx, plot, [-2, 0, 2, 4, 6, 8], niceTicks(0, tallest * 1.1, 4), {
        xLabel: 'value of ζ(½ + ig_n)',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => grouped(v),
      });
      const binWidth = (HIST_HI - HIST_LO) / HIST_BINS;
      for (let b = 0; b < HIST_BINS; b++) {
        if (!bins[b]) continue;
        const left = HIST_LO + b * binWidth;
        ctx.fillStyle = left < 0 ? INK.error : INK.line;
        const x = plot.x(left);
        const y = plot.y(bins[b]);
        ctx.fillRect(x + 0.5, y, plot.x(left + binWidth) - x - 1, plot.top + plot.height - y);
      }
      drawCurve(ctx, plot, [[0, 0], [0, tallest * 1.1]], INK.text, 1.2);
      if (count > 0) {
        const mean = state.stats.zetaSum / count;
        drawCurve(ctx, plot, [[mean, 0], [mean, tallest * 1.1]], INK.computed, 1.5, [4, 3]);
        label(ctx, `mean ${fixed(mean, 3)}`, plot.x(mean) + 6, plot.top + 10, INK.computed);
      }
      label(ctx, 'bad', plot.x(-0.2), plot.top + 10, INK.error, 'right');
      if (above) label(ctx, `${above} beyond 9`, plot.left + plot.width - 4, plot.top + 26, INK.dim, 'right');
      label(ctx, 'how the values are spread', plot.left + 4, 10, INK.dim);
    },
    [examined],
  );

  // --- Words for the window ---------------------------------------------------------------

  const badInView = view.points.filter((p) => !p.good);
  const longBlocks = view.blocks.filter((b) => b.length > 1);
  let story: string;
  if (badInView.length === 0) {
    story = `Every Gram point from g_${n0} to g_${n0 + width} is good, and every interval between them holds exactly one zero: zeros and Gram points interlace, as Gram’s law says.`;
  } else {
    const bad = badInView[0];
    const block = view.blocks.find((b) => b.start < bad.n && b.start + b.length > bad.n);
    story = `g_${bad.n} = ${fixed(bad.g, 3)} is a bad Gram point: ζ(½ + ig_${bad.n}) = ${fixed(bad.zetaValue, 4)}, on the wrong side of zero.`;
    if (block) {
      story += ` The block from g_${block.start} to g_${block.start + block.length} has ${block.length} intervals holding ${block.counts.join(' and ')} zeros: ${block.zeros.length} in all, so Rosser’s rule ${block.rosser ? 'holds' : 'fails'} for it.`;
    }
    if (badInView.length > 1) story += ` There ${badInView.length === 2 ? 'is one more bad point' : `are ${badInView.length - 1} more bad points`} in this window.`;
  }

  const total = stats.points;
  const finished = total >= N_MAX;

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={mainRef}
          className="h-[340px] w-full"
          role="img"
          aria-label={`Hardy's function Z of t across Gram points ${n0} to ${n0 + width}, with ${badInView.length} bad Gram points and ${view.zeros.length} zeros; ${longBlocks.length} Gram blocks longer than one interval`}
        />
      </div>

      <DemoControls>
        <LabeledSlider
          label="First Gram point in the window"
          value={n0}
          displayValue={`g_${n0} = ${fixed(view.points[0].g, 3)}`}
          min={0}
          max={N_MAX - width}
          step={1}
          onValueChange={goTo}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => goTo(stats.firstBad - Math.floor(width / 2) + 1)} disabled={stats.firstBad < 0}>
            {stats.firstBad < 0 ? 'First failure' : `First failure: n = ${stats.firstBad}`}
          </ActionButton>
          <ActionButton onClick={nextFailure} disabled={total === 0}>
            Next failure →
          </ActionButton>
          <ActionButton onClick={() => goTo(run.current!.firstTriple - Math.floor(width / 2))} disabled={run.current.firstTriple < 0}>
            {run.current.firstTriple < 0 ? 'First interval with three zeros' : `Three zeros in one interval: n = ${run.current.firstTriple}`}
          </ActionButton>
          <ActionButton onClick={() => goTo(0)}>Start</ActionButton>
          <span className="ml-1 text-xs text-muted-foreground">Intervals shown:</span>
          <OptionGroup
            options={WIDTHS}
            value={width}
            onValueChange={(value) => {
              setWidth(value);
              setN0((n) => Math.max(0, Math.min(N_MAX - value, n)));
            }}
            aria-label="Number of Gram intervals shown"
          />
        </div>
        <DemoCallout tone={badInView.length ? 'rose' : 'emerald'}>{story}</DemoCallout>
      </DemoControls>

      <PanelHeading step="Count" title="How often does the law hold?">
        The same test run over the first {grouped(N_MAX)} Gram points, a few blocks per frame.
      </PanelHeading>
      <DemoControls className="border-t-0 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)} disabled={finished}>
            {running ? 'Pause' : finished ? 'Done' : 'Run'}
          </ActionButton>
          <ActionButton onClick={restart}>Restart</ActionButton>
          <span className="text-xs text-muted-foreground">
            {grouped(total)} of {grouped(N_MAX)} Gram points examined, up to height t = {total ? fixed(run.current.next.g, 1) : '—'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={percent(stats.good, total)} label={`good Gram points (${grouped(stats.good)} of ${grouped(total)})`} tone="emerald" />
          <DemoStat value={percent(stats.byZeros[1], total)} label={`intervals with exactly one zero (${grouped(stats.byZeros[1])})`} tone="emerald" />
          <DemoStat value={grouped(stats.byZeros[0])} label={`intervals with no zero (${percent(stats.byZeros[0], total)})`} tone="rose" />
          <DemoStat value={grouped(stats.byZeros[2])} label={`intervals with two zeros (${percent(stats.byZeros[2], total)})`} tone="rose" />
          <DemoStat value={grouped(stats.byZeros[3] + stats.byZeros[4])} label="intervals with three or more" tone="rose" />
          <DemoStat value={`${grouped(stats.blocks[2])} / ${grouped(stats.blocks[3])}`} label="Gram blocks of length 2 / length 3" tone="teal" />
          <DemoStat value={grouped(stats.rosserFailures)} label="blocks that break Rosser’s rule" tone="teal" alarming={stats.rosserFailures > 0} />
          <DemoStat value={grouped(stats.zeros)} label={`zeros found between g_0 and g_${total}`} />
        </div>
      </DemoControls>

      <PanelHeading step="Why" title="Zeta is 2 on average at Gram points">
        At a Gram point ζ is real. Its values are spread widely, but they average to 2, so most are positive.
      </PanelHeading>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={meanRef}
          className="h-[230px] w-full"
          role="img"
          aria-label={`Running mean of zeta at the first ${total} Gram points, now ${total ? fixed(stats.zetaSum / total, 3) : 'not yet computed'}, against the limit 2`}
        />
        <canvas
          ref={histRef}
          className="h-[230px] w-full"
          role="img"
          aria-label="Histogram of the values of zeta at Gram points: most are positive, a few are negative"
        />
      </div>

      <DemoControls>
        <Legend>
          <Key colour={INK.computed}>Z(t), and averages computed here</Key>
          <Key colour={INK.line}>good Gram point: ζ(½ + ig<sub>n</sub>) &gt; 0</Key>
          <Key colour={INK.error}>bad Gram point, and intervals without exactly one zero</Key>
          <Key colour={INK.zero}>zero</Key>
          <Key colour={INK.proved}>Gram block longer than one interval; proved limit</Key>
        </Legend>
        <DemoNote>
          Gram points are the heights g<sub>n</sub> where θ(g<sub>n</sub>) = nπ; there Z(g<sub>n</sub>) equals (−1)
          <sup>n</sup> ζ(½ + ig<sub>n</sub>), so at good points the dots alternate above and below the axis and Z must cross between
          them. The numbers along the top count the zeros in each interval. Below t = 200 the values are
          Euler–Maclaurin sums and above it Riemann–Siegel sums, in double precision. Zeros are found from sign changes
          on a grid of six points per interval, refined whenever a block comes up short. The cap is n = 5,000, about
          t = 5,449.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
