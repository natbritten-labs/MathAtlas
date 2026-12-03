'use client';

import React, { useMemo, useState } from 'react';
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
  analyseTable,
  fisherExact,
  independenceDraw,
  oddsRatio,
  riskDifference,
  riskRatio,
  shrinkTable,
  tableIsTestable,
  tableMargins,
} from '@/lib/statistics/counts';
import { SALK } from '@/lib/statistics/datasets';
import { chiSquaredPdf, chiSquaredQuantile } from '@/lib/statistics/distributions';
import { mulberry32 } from '@/lib/statistics/random';
import { INK, curvePoints, drawAxes, drawCurve, label, makePlot, shadeUnder, useCanvas, useChunkedLoop } from '../shared/canvas';
import { addToTally, count, fixed, newTally, pText, percent, withAlpha } from './shared';

/**
 * Two-way tables. The Salk vaccine trial as a 2 × 2 table, or any table up
 * to 3 × 4 that the reader types in: observed and expected counts, residuals
 * that show which cells drive χ², mosaic plots of the table as it is and as
 * independence would have it, a slider that shrinks the study, and tables
 * drawn at random with the same margins to build the null distribution.
 */

type Preset = 'salk' | 'invented' | 'custom';

interface Sheet {
  rows: string[];
  columns: string[];
  counts: number[][];
}

const SHEETS: Record<Exclude<Preset, 'custom'>, Sheet> = {
  salk: {
    rows: ['Vaccine', 'Placebo'],
    columns: ['Polio', 'No polio'],
    counts: [
      [SALK.vaccine.cases, SALK.vaccine.children - SALK.vaccine.cases],
      [SALK.placebo.cases, SALK.placebo.children - SALK.placebo.cases],
    ],
  },
  invented: {
    rows: ['Group A', 'Group B', 'Group C'],
    columns: ['Never', 'Sometimes', 'Often', 'Always'],
    counts: [
      [30, 42, 28, 20],
      [22, 40, 36, 32],
      [18, 30, 34, 48],
    ],
  },
};

const PRESET_OPTIONS = [
  { value: 'salk' as const, label: 'Salk vaccine trial, 1954' },
  { value: 'invented' as const, label: 'An invented 3 × 4 table' },
];

const FACTORS = [1, 2, 5, 10, 20, 50, 100];
const CATEGORY_COLOURS = ['#2dd4bf', '#64748b', '#a78bfa', '#f472b6'];
const EXCESS = '#fb923c';
const DEFICIT = '#38bdf8';
const SIM_BATCH = 5000;
const SIM_LIMIT = 20000;
const SIM_HEIGHT = 250;
const BINS = 60;
const FISHER_LIMIT = 50000;

function residualTint(r: number): string | undefined {
  if (!Number.isFinite(r) || Math.abs(r) < 0.05) return undefined;
  return withAlpha(r > 0 ? EXCESS : DEFICIT, Math.min(0.6, (Math.abs(r) / 4) * 0.6));
}

/** A rate as "28.4 per 100,000" when it is small, or as a percentage. */
function rateText(rate: number, perHundredThousand: boolean): string {
  return perHundredThousand ? `${fixed(rate * 1e5, 1)} per 100,000` : percent(rate);
}

function Mosaic({
  title,
  cells,
  rows,
  zoom,
  reference,
  decimals,
}: {
  title: string;
  cells: readonly (readonly number[])[];
  rows: readonly string[];
  /** The share of each bar, measured from the top, that the drawing shows. */
  zoom: number;
  /** Where each split would fall if rows and columns were independent. */
  reference?: readonly number[];
  decimals: number;
}) {
  const W = 300;
  const H = 190;
  const gap = 6;
  const top = 8;
  const totals = cells.map((r) => r.reduce((a, b) => a + b, 0));
  const total = totals.reduce((a, b) => a + b, 0);
  const usable = W - gap * (cells.length - 1);
  let x = 0;
  return (
    <figure className="min-w-0">
      <figcaption className="mb-1 text-xs text-muted-foreground">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 30}`} className="block w-full rounded-md" style={{ background: INK.background }} role="img" aria-label={title}>
        {cells.map((row, i) => {
          const width = total > 0 ? (totals[i] / total) * usable : 0;
          const x0 = x;
          x += width + gap;
          let acc = 0;
          return (
            <g key={i}>
              {row.map((v, j) => {
                const share = totals[i] > 0 ? v / totals[i] : 0;
                const y0 = Math.min(1, acc / zoom) * H;
                acc += share;
                const y1 = Math.min(1, acc / zoom) * H;
                const h = y1 - y0;
                if (h <= 0 || width <= 0) return null;
                return (
                  <g key={j}>
                    <rect
                      x={x0}
                      y={top + y0}
                      width={width}
                      height={Math.max(0, h - 1)}
                      fill={CATEGORY_COLOURS[j]}
                      fillOpacity={0.78}
                    />
                    {h > 15 && width > 40 && (
                      <text
                        x={x0 + width / 2}
                        y={top + y0 + Math.min(h / 2, 60) + 4}
                        textAnchor="middle"
                        fontSize={11}
                        fill="#0a0a1a"
                        fontWeight={600}
                      >
                        {decimals > 0 ? fixed(v, decimals) : count(v)}
                      </text>
                    )}
                  </g>
                );
              })}
              <text x={x0 + width / 2} y={top + H + 15} textAnchor="middle" fontSize={11} fill={INK.text}>
                {rows[i]}
              </text>
            </g>
          );
        })}
        {reference?.map((level, k) =>
          level / zoom < 1 ? (
            <line
              key={k}
              x1={0}
              x2={W}
              y1={top + (level / zoom) * H}
              y2={top + (level / zoom) * H}
              stroke={INK.null}
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
          ) : null,
        )}
      </svg>
    </figure>
  );
}

export function TablesAndIndependence() {
  const [preset, setPreset] = useState<Preset>('salk');
  const [sheet, setSheet] = useState<Sheet>(SHEETS.salk);
  const [factorIndex, setFactorIndex] = useState(0);
  const [simSeed, setSimSeed] = useState(1);
  const [tick, setTick] = useState(0);

  const factor = FACTORS[factorIndex];
  const nRows = sheet.rows.length;
  const nCols = sheet.columns.length;
  const table = useMemo(() => shrinkTable(sheet.counts, factor), [sheet, factor]);
  const testable = tableIsTestable(table);
  const margins = useMemo(() => tableMargins(table), [table]);
  const analysis = useMemo(() => (testable ? analyseTable(table) : null), [table, testable]);
  const fullAnalysis = useMemo(
    () => (factor > 1 && tableIsTestable(sheet.counts) ? analyseTable(sheet.counts) : null),
    [sheet, factor],
  );
  const twoByTwo = nRows === 2 && nCols === 2;
  // Fisher's test walks through every possible table, so it is kept for tables whose smallest margin is modest.
  const fisher = useMemo(
    () =>
      twoByTwo && testable && Math.min(...margins.rows, ...margins.columns) <= FISHER_LIMIT ? fisherExact(table) : null,
    [table, twoByTwo, testable, margins],
  );

  const xMax = analysis ? Math.max(8, chiSquaredQuantile(0.999, analysis.df) * 1.15) : 8;
  const sim = useMemo(
    () => ({ rng: mulberry32(simSeed * 9973 + margins.total), tally: newTally(BINS, xMax), beyond: 0, pending: 0 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [table, simSeed],
  );

  useChunkedLoop(
    (budgetMs) => {
      if (!analysis) {
        sim.pending = 0;
        return false;
      }
      const end = performance.now() + budgetMs;
      while (sim.pending > 0 && performance.now() < end) {
        for (let k = 0; k < 10 && sim.pending > 0; k++) {
          const s = independenceDraw(sim.rng, margins);
          addToTally(sim.tally, s);
          if (s >= analysis.statistic - 1e-9) sim.beyond++;
          sim.pending--;
        }
      }
      setTick((t) => t + 1);
      return sim.pending > 0;
    },
    sim.pending > 0,
    { budgetMs: 8 },
  );

  // ---- effect sizes for a 2 × 2 table ----------------------------------------
  const [a, b] = table[0];
  const [c, d] = table[1];
  const rate1 = a / (a + b);
  const rate2 = c / (c + d);
  const small = Math.max(rate1, rate2) < 0.005;
  const ratiosDefined = twoByTwo && testable && a > 0 && c > 0 && b > 0 && d > 0;
  const rr = ratiosDefined ? riskRatio(a, a + b, c, c + d) : null;
  const or = ratiosDefined ? oddsRatio(table) : null;
  const rd = twoByTwo && testable ? riskDifference(a, a + b, c, c + d) : null;

  // ---- mosaics ----------------------------------------------------------------
  const firstShares = table.map((row, i) => (margins.rows[i] > 0 ? row[0] / margins.rows[i] : 0));
  const overallFirst = margins.total > 0 ? margins.columns[0] / margins.total : 0;
  const zoom = overallFirst > 0 && overallFirst < 0.04 ? Math.min(1, Math.max(...firstShares, overallFirst) * 1.35) : 1;
  const reference: number[] = [];
  let cumulative = 0;
  for (let j = 0; j < nCols - 1; j++) {
    cumulative += margins.total > 0 ? margins.columns[j] / margins.total : 0;
    reference.push(cumulative);
  }

  const canvasRef = useCanvas(
    (ctx, width) => {
      if (!analysis) {
        label(ctx, 'Every row and every column needs at least one observation.', width / 2, SIM_HEIGHT / 2, INK.dim, 'center');
        return;
      }
      const { df, statistic } = analysis;
      const binWidth = xMax / BINS;
      const density = (cnt: number) => (sim.tally.runs > 0 ? cnt / (sim.tally.runs * binWidth) : 0);
      const pdf = (x: number) => chiSquaredPdf(x, df);
      let tallest = 0;
      for (let k = 0; k < BINS - 1; k++) tallest = Math.max(tallest, sim.tally.bins[k]);
      const yMax = sim.tally.runs > 0 ? density(tallest) * 1.15 : df <= 2 ? pdf(binWidth) : pdf(Math.max(df - 2, 0.5)) * 1.3;
      const plot = makePlot(width, SIM_HEIGHT, [0, xMax], [0, yMax], { left: 14, right: 14, top: 34, bottom: 40 });
      const step = xMax > 30 ? 10 : xMax > 14 ? 5 : 2;
      const ticks: number[] = [];
      for (let t = 0; t <= xMax; t += step) ticks.push(t);
      drawAxes(ctx, plot, ticks, [], { xLabel: 'χ²' });
      label(
        ctx,
        sim.tally.runs > 0
          ? `χ² of ${count(sim.tally.runs)} random tables with the same totals`
          : 'What chance alone does to χ²: press Simulate',
        14,
        16,
        INK.text,
      );
      for (let k = 0; k < BINS; k++) {
        if (!sim.tally.bins[k]) continue;
        const x0 = plot.x(k * binWidth);
        const x1 = plot.x((k + 1) * binWidth);
        const y = plot.y(Math.min(yMax, density(sim.tally.bins[k])));
        ctx.fillStyle = k * binWidth >= statistic ? withAlpha(INK.bad, 0.75) : withAlpha(INK.null, 0.5);
        ctx.fillRect(x0 + 0.5, y, Math.max(1, x1 - x0 - 1), plot.y(0) - y);
      }
      if (statistic < xMax) shadeUnder(ctx, plot, (x) => Math.min(pdf(x), yMax), Math.max(statistic, 1e-6), xMax, INK.badSoft);
      drawCurve(ctx, plot, curvePoints(pdf, xMax / 400, xMax, 240), INK.truth, 2, [6, 4]);
      const mark = Math.min(statistic, xMax);
      ctx.strokeStyle = INK.estimate;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(plot.x(mark), plot.top + 14);
      ctx.lineTo(plot.x(mark), plot.y(0));
      ctx.stroke();
      const flip = plot.x(mark) > width * 0.55;
      label(
        ctx,
        statistic > xMax ? `this table: χ² = ${fixed(statistic, 1)}, off the scale →` : `this table: χ² = ${fixed(statistic)}`,
        plot.x(mark) + (flip ? -6 : 6),
        plot.top + 22,
        INK.estimate,
        flip ? 'right' : 'left',
      );
      label(
        ctx,
        `chi-squared, ${df} degree${df === 1 ? '' : 's'} of freedom`,
        flip ? plot.left + 6 : plot.left + plot.width - 4,
        plot.top + 44,
        INK.truth,
        flip ? 'left' : 'right',
      );
    },
    [sim, tick, analysis, xMax],
  );

  // ---- editing ------------------------------------------------------------------
  const edit = (next: Sheet) => {
    setPreset('custom');
    setSheet(next);
  };
  const setCell = (i: number, j: number, value: number) => {
    const v = Number.isFinite(value) ? Math.min(9_999_999, Math.max(0, Math.round(value))) : 0;
    edit({ ...sheet, counts: sheet.counts.map((row, r) => row.map((x, k) => (r === i && k === j ? v : x))) });
  };
  const addRow = () =>
    edit({ ...sheet, rows: [...sheet.rows, `Row ${nRows + 1}`], counts: [...sheet.counts, sheet.columns.map(() => 10)] });
  const removeRow = () => edit({ ...sheet, rows: sheet.rows.slice(0, -1), counts: sheet.counts.slice(0, -1) });
  const addColumn = () =>
    edit({ ...sheet, columns: [...sheet.columns, `Column ${nCols + 1}`], counts: sheet.counts.map((row) => [...row, 10]) });
  const removeColumn = () =>
    edit({ ...sheet, columns: sheet.columns.slice(0, -1), counts: sheet.counts.map((row) => row.slice(0, -1)) });

  const simP = sim.tally.runs > 0 ? sim.beyond / sim.tally.runs : NaN;
  const decimalsExpected = analysis && analysis.smallestExpected < 100 ? 1 : 0;

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Which table"
            options={PRESET_OPTIONS}
            value={preset}
            onValueChange={(next) => {
              if (next === 'custom') return;
              setPreset(next);
              setSheet(SHEETS[next]);
              setFactorIndex(0);
            }}
          />
          <ActionButton disabled={nRows >= 3} onClick={addRow}>Add a row</ActionButton>
          <ActionButton disabled={nRows <= 2} onClick={removeRow}>Remove a row</ActionButton>
          <ActionButton disabled={nCols >= 4} onClick={addColumn}>Add a column</ActionButton>
          <ActionButton disabled={nCols <= 2} onClick={removeColumn}>Remove a column</ActionButton>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-max border-collapse text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">
                  {preset === 'salk' ? 'Randomised arm' : preset === 'invented' ? 'Invented data' : 'Your table'}
                </th>
                {sheet.columns.map((name, j) => (
                  <th key={j} className="px-3 py-2 text-left font-medium">
                    <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: CATEGORY_COLOURS[j] }} />
                    {name}
                  </th>
                ))}
                <th className="px-3 py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((name, i) => (
                <tr key={i} className="border-b align-top">
                  <th className="px-3 py-2 text-left font-medium text-foreground">{name}</th>
                  {sheet.columns.map((column, j) => {
                    const r = analysis ? analysis.residuals[i][j] : NaN;
                    return (
                      <td key={j} className="px-3 py-2" style={{ background: residualTint(r) }}>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={9999999}
                          value={sheet.counts[i][j]}
                          onChange={(e) => setCell(i, j, parseFloat(e.target.value))}
                          aria-label={`Count for ${name}, ${column}`}
                          className="h-8 w-28 rounded-md border border-input bg-background/60 px-2 font-mono text-sm tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        />
                        <div className="mt-1 space-y-0.5 font-mono text-[11px] leading-tight tabular-nums text-muted-foreground">
                          {factor > 1 && <div className="text-foreground">÷ {factor} → {count(table[i][j])}</div>}
                          <div>expected {analysis ? fixed(analysis.expected[i][j], decimalsExpected) : '—'}</div>
                          <div>residual {analysis ? fixed(r, 2) : '—'}</div>
                        </div>
                      </td>
                    );
                  })}
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-foreground">{count(margins.rows[i])}</td>
                </tr>
              ))}
              <tr className="text-xs text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Total</th>
                {margins.columns.map((v, j) => (
                  <td key={j} className="px-3 py-2 font-mono tabular-nums">{count(v)}</td>
                ))}
                <td className="px-3 py-2 text-right font-mono tabular-nums text-foreground">{count(margins.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Mosaic
            title="The table as it is: area in proportion to count"
            cells={table}
            rows={sheet.rows}
            zoom={zoom}
            reference={reference}
            decimals={0}
          />
          <Mosaic
            title="If rows and columns were independent: the same split in every bar"
            cells={analysis ? analysis.expected : table}
            rows={sheet.rows}
            zoom={zoom}
            reference={reference}
            decimals={decimalsExpected}
          />
        </div>
        {zoom < 1 && (
          <p className="text-xs text-muted-foreground">
            Magnified: {sheet.columns[0].toLowerCase()} is so rare that only the top {percent(zoom, zoom < 0.01 ? 2 : 1)} of
            each bar is drawn. At full scale the difference between the arms would be thinner than a hair.
          </p>
        )}
      </div>

      <canvas
        ref={canvasRef}
        className="block w-full border-t"
        style={{ height: SIM_HEIGHT }}
        role="img"
        aria-label={
          analysis
            ? `Histogram of chi-squared for ${count(sim.tally.runs)} random tables with the same margins, with the chi-squared density on ${analysis.df} degrees of freedom and the observed value ${fixed(analysis.statistic)} marked.`
            : 'The table cannot be tested: a row or column is empty.'
        }
      />

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            disabled={!analysis || sim.pending > 0 || sim.tally.runs >= SIM_LIMIT}
            onClick={() => {
              sim.pending = Math.min(SIM_BATCH, SIM_LIMIT - sim.tally.runs);
              setTick((t) => t + 1);
            }}
          >
            Simulate {count(SIM_BATCH)} random tables
          </ActionButton>
          <ActionButton onClick={() => setSimSeed((s) => s + 1)}>Clear the simulation</ActionButton>
        </div>

        <LabeledSlider
          label="Shrink the study: divide every count by"
          value={factorIndex}
          displayValue={factor === 1 ? 'full size' : `${factor} (about ${count(margins.total / nRows)} per row)`}
          min={0}
          max={FACTORS.length - 1}
          onValueChange={setFactorIndex}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={analysis ? fixed(analysis.statistic, analysis.statistic >= 100 ? 1 : 2) : '—'} label="χ², the squared residuals added up" tone="amber" />
          <DemoStat value={analysis ? String(analysis.df) : '—'} label={`degrees of freedom: (${nRows} − 1) × (${nCols} − 1)`} />
          <DemoStat value={analysis ? pText(analysis.p) : '—'} label="p-value from the chi-squared curve" tone="rose" />
          <DemoStat
            value={fisher ? pText(fisher.pTwoSided) : sim.tally.runs === 0 ? '—' : sim.beyond === 0 ? `< ${pText(1 / sim.tally.runs)}` : pText(simP)}
            label={
              fisher
                ? 'p-value by Fisher’s exact test (two-sided)'
                : `p-value by simulation: ${count(sim.beyond)} of ${count(sim.tally.runs)} random tables`
            }
            tone="cyan"
          />
          <DemoStat
            value={analysis ? fixed(analysis.smallestExpected, 1) : '—'}
            label="smallest expected count (the curve is trusted from about 5 up)"
            alarming={!!analysis && analysis.smallestExpected < 5}
          />
        </div>

        {twoByTwo && testable && rd && (
          <div className="grid grid-cols-2 gap-3 rounded-lg border p-3 sm:grid-cols-4">
            <DemoStat
              value={`${rateText(rate1, small).replace(' per 100,000', '')} vs ${rateText(rate2, small).replace(' per 100,000', '')}`}
              label={`${sheet.columns[0]} ${small ? 'per 100,000' : 'rate'}: ${sheet.rows[0]} against ${sheet.rows[1]}`}
            />
            <DemoStat
              value={rr ? fixed(rr.estimate) : '—'}
              label={rr ? `risk ratio; 95% interval ${fixed(rr.interval.lo)} to ${fixed(rr.interval.hi)}` : 'risk ratio (needs a count above zero in every cell)'}
              tone="amber"
            />
            <DemoStat
              value={small ? fixed(rd.estimate * 1e5, 1) : `${fixed(rd.estimate * 100, 1)} pts`}
              label={
                small
                  ? `risk difference per 100,000; 95% interval ${fixed(rd.interval.lo * 1e5, 1)} to ${fixed(rd.interval.hi * 1e5, 1)}`
                  : `risk difference in percentage points; 95% interval ${fixed(rd.interval.lo * 100, 1)} to ${fixed(rd.interval.hi * 100, 1)}`
              }
              tone="amber"
            />
            <DemoStat
              value={or ? fixed(or.estimate) : '—'}
              label={or ? `odds ratio; 95% interval ${fixed(or.interval.lo)} to ${fixed(or.interval.hi)}` : 'odds ratio'}
              tone="amber"
            />
          </div>
        )}

        <DemoCallout tone={analysis && analysis.p < 0.05 ? undefined : 'amber'}>
          {!analysis ? (
            <>
              A row or a column of this table is empty, so there is nothing to compare. Type some counts in, or make the
              study larger again.
            </>
          ) : (
            <>
              {factor > 1 && fullAnalysis && (
                <>
                  The same proportions in a study {factor} times smaller: the p-value has gone from{' '}
                  {pText(fullAnalysis.p)} to {pText(analysis.p)}.{' '}
                </>
              )}
              {analysis.p < 0.05 ? (
                <>
                  χ² = {fixed(analysis.statistic, 1)} on {analysis.df} degree{analysis.df === 1 ? '' : 's'} of freedom, p ={' '}
                  {pText(analysis.p)}: tables this far from independence almost never arise from chance alone with these
                  totals.{' '}
                </>
              ) : (
                <>
                  χ² = {fixed(analysis.statistic, 2)} on {analysis.df} degree{analysis.df === 1 ? '' : 's'} of freedom, p ={' '}
                  {pText(analysis.p)}: chance alone often produces tables this far from independence. That is not evidence
                  that rows and columns are unrelated, only that this study cannot tell.{' '}
                </>
              )}
              {rr && (
                <>
                  The size of the effect is a separate matter: the {sheet.columns[0].toLowerCase()} rate for{' '}
                  {sheet.rows[0].toLowerCase()} is {fixed(rr.estimate)} times the rate for {sheet.rows[1].toLowerCase()}, with a
                  95% interval from {fixed(rr.interval.lo)} to {fixed(rr.interval.hi)}.{' '}
                </>
              )}
              {analysis.smallestExpected < 5 && (
                <>
                  The smallest expected count is {fixed(analysis.smallestExpected, 1)}, below 5, so the smooth curve is a
                  poor guide here; {fisher ? 'Fisher’s exact test is the one to read' : 'the simulation is the better guide'}.
                </>
              )}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Type in any cell to change the table. Each cell shows its expected count if rows and columns were independent
          (row total × column total / grand total) and its residual, (observed − expected) / √expected; cells tinted orange
          hold more than expected, sky fewer, and the squared residuals add up to χ². In the mosaics the width of a bar
          is its row total and the sky dashed lines mark where independence would put the splits. The histogram is built
          from tables drawn at random with the same row and column totals; the white dashed curve is the chi-squared
          density, the amber line is this table, and rose marks the simulated tables at least as far from independence.
          The Salk counts are the real ones from the 1954 randomised trial; the 3 × 4 table is made up for you to edit.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
