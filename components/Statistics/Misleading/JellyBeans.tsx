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
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  CORRECTIONS,
  addToFamilyTally,
  countDiscoveries,
  drawFamily,
  familyRates,
  familyWiseErrorRate,
  newFamilyTally,
  orderOfP,
  rejectWith,
  thresholdAtRank,
  type Correction,
  type FamilyTally,
} from '@/lib/statistics/power';
import { mulberry32, shuffle, type Rng } from '@/lib/statistics/random';
import { INK, MONO, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { clamp, count, dashedLine, fixed, pValue, percent, withAlpha } from './shared';

/**
 * Twenty jelly beans. Every press of "Run the study" tests m hypotheses at
 * once; with nothing real to find, most studies still find something. Three
 * corrections change which beans count, and the lower chart shows how: the
 * sorted p-values against each procedure's threshold.
 */

const LEVEL = 0.05;
const BEAN_HEIGHT = 300;
const CHART_HEIGHT = 270;
const BATCH = 1000;
const PER_FRAME = 20;
const ZOOM_TOP = 0.2;

const BASE_BEANS: { name: string; hue: number }[] = [
  { name: 'red', hue: 0 },
  { name: 'vermilion', hue: 12 },
  { name: 'orange', hue: 28 },
  { name: 'amber', hue: 42 },
  { name: 'yellow', hue: 54 },
  { name: 'lime', hue: 76 },
  { name: 'green', hue: 120 },
  { name: 'emerald', hue: 146 },
  { name: 'mint', hue: 162 },
  { name: 'teal', hue: 176 },
  { name: 'cyan', hue: 190 },
  { name: 'azure', hue: 206 },
  { name: 'blue', hue: 222 },
  { name: 'indigo', hue: 240 },
  { name: 'violet', hue: 262 },
  { name: 'purple', hue: 280 },
  { name: 'magenta', hue: 302 },
  { name: 'pink', hue: 326 },
  { name: 'rose', hue: 342 },
  { name: 'crimson', hue: 352 },
];
// beyond the first twenty, the same colours in other finishes
const FINISHES = [
  { prefix: '', saturation: 82, lightness: 58 },
  { prefix: 'pale ', saturation: 72, lightness: 78 },
  { prefix: 'dark ', saturation: 78, lightness: 36 },
  { prefix: 'dusty ', saturation: 38, lightness: 62 },
  { prefix: 'neon ', saturation: 100, lightness: 50 },
];
// deliberately silly: nothing here is a real finding
const OUTCOMES = [
  'losing your keys',
  'humming in lifts',
  'vanishing socks',
  'a fondness for puns',
  'sneezing on Tuesdays',
  'better parallel parking',
  'forgotten umbrellas',
  'louder yawns',
  'talking to houseplants',
  'winning at conkers',
  'misplaced teaspoons',
  'an urge to alphabetise',
];

const METHOD_NAMES: Record<Correction, string> = {
  none: 'No correction',
  bonferroni: 'Bonferroni',
  holm: 'Holm',
  bh: 'Benjamini–Hochberg',
};

function beanName(i: number): string {
  return FINISHES[Math.floor(i / BASE_BEANS.length) % FINISHES.length].prefix + BASE_BEANS[i % BASE_BEANS.length].name;
}

function beanColour(i: number, alpha = 1): string {
  const finish = FINISHES[Math.floor(i / BASE_BEANS.length) % FINISHES.length];
  return `hsla(${BASE_BEANS[i % BASE_BEANS.length].hue}, ${finish.saturation}%, ${finish.lightness}%, ${alpha})`;
}

interface Sim {
  rng: Rng;
  /** Which hypotheses have a real effect behind them. */
  real: boolean[];
  /** The latest study's p-values. */
  ps: Float64Array;
  tallies: Record<Correction, FamilyTally>;
  /** Studies still queued by "Run 1,000 studies". */
  pending: number;
}

function runStudy(sim: Sim, delta: number, realCount: number) {
  sim.ps = drawFamily(sim.rng, sim.real, delta);
  for (const method of CORRECTIONS) {
    addToFamilyTally(sim.tallies[method], countDiscoveries(rejectWith(method, sim.ps, LEVEL), sim.real), realCount);
  }
}

/** Columns for m cells in a width × height box, keeping each cell about 1.5 times as wide as tall. */
function gridColumns(m: number, width: number, height: number): number {
  let best = 1;
  let bestSize = 0;
  for (let cols = 1; cols <= m; cols++) {
    const rows = Math.ceil(m / cols);
    const size = Math.min(width / cols / 1.5, height / rows);
    if (size > bestSize) {
      bestSize = size;
      best = cols;
    }
  }
  return best;
}

export function JellyBeans() {
  const [m, setM] = useState(20);
  const [realCount, setRealCount] = useState(0);
  const [delta, setDelta] = useState(3);
  const [method, setMethod] = useState<Correction>('none');
  const [reveal, setReveal] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [seed, setSeed] = useState(1);
  const [tick, setTick] = useState(0);

  // a fresh run of studies whenever the world changes; the first study is already in
  const sim = useMemo<Sim>(() => {
    const places = shuffle(mulberry32(seed * 101 + m), Array.from({ length: m }, (_, i) => i));
    const real = new Array<boolean>(m).fill(false);
    for (let k = 0; k < realCount; k++) real[places[k]] = true;
    const fresh: Sim = {
      rng: mulberry32(seed * 7919 + m * 131 + realCount * 17 + Math.round(delta * 100)),
      real,
      ps: new Float64Array(m),
      tallies: {
        none: newFamilyTally(),
        bonferroni: newFamilyTally(),
        holm: newFamilyTally(),
        bh: newFamilyTally(),
      },
      pending: 0,
    };
    runStudy(fresh, delta, realCount);
    return fresh;
  }, [m, realCount, delta, seed]);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let done = 0;
      while (sim.pending > 0 && done < PER_FRAME && performance.now() - start < budgetMs) {
        runStudy(sim, delta, realCount);
        sim.pending--;
        done++;
      }
      setTick((t) => t + 1);
      return sim.pending > 0;
    },
    sim.pending > 0,
    { budgetMs: 8 },
  );

  const runOne = () => {
    if (sim.pending > 0) return;
    runStudy(sim, delta, realCount);
    setTick((t) => t + 1);
  };
  const runBatch = () => {
    sim.pending = BATCH;
    setTick((t) => t + 1);
  };

  const studies = sim.tallies.none.studies;
  const reject = rejectWith(method, sim.ps, LEVEL);
  const uncorrected = rejectWith('none', sim.ps, LEVEL);
  const order = orderOfP(sim.ps);
  const found = countDiscoveries(reject, sim.real);
  const rates = familyRates(sim.tallies[method]);
  const nulls = m - realCount;
  const theoryUncorrected = familyWiseErrorRate(nulls, LEVEL);

  // the headline: the most impressive-looking discovery of this study
  const lead = order.find((i) => reject[i]);
  const outcome = OUTCOMES[(studies * 7 + (lead ?? 0) * 3) % OUTCOMES.length];
  const leadName = lead === undefined ? '' : beanName(lead);

  /** Colour of a declared discovery: amber until the truth is revealed, then right or wrong. */
  const verdictColour = (i: number) => (!reveal ? INK.estimate : sim.real[i] ? INK.good : INK.bad);

  const beanRef = useCanvas(
    (ctx, width, height) => {
      const pad = 10;
      const cols = gridColumns(m, width - 2 * pad, height - 2 * pad);
      const rows = Math.ceil(m / cols);
      const cellW = (width - 2 * pad) / cols;
      const cellH = (height - 2 * pad) / rows;
      const showP = cellH >= 46 && cellW >= 52;
      const room = showP ? cellH - 16 : cellH;
      const rx = Math.max(3, Math.min(cellW * 0.36, room * 0.52, 44));
      const ry = rx * 0.62;
      for (let i = 0; i < m; i++) {
        const cx = pad + (i % cols) * cellW + cellW / 2;
        const cy = pad + Math.floor(i / cols) * cellH + room / 2;
        const lit = reject[i];
        const nearly = !lit && uncorrected[i];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.35);
        if (lit) {
          ctx.shadowColor = verdictColour(i);
          ctx.shadowBlur = 16;
        }
        ctx.fillStyle = beanColour(i, lit ? 1 : nearly ? 0.5 : 0.24);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;
        // the shine
        ctx.fillStyle = `rgba(255, 255, 255, ${lit ? 0.4 : 0.12})`;
        ctx.beginPath();
        ctx.ellipse(-rx * 0.3, -ry * 0.38, rx * 0.34, ry * 0.2, 0, 0, 2 * Math.PI);
        ctx.fill();
        if (lit || nearly) {
          ctx.strokeStyle = lit ? verdictColour(i) : INK.muted;
          ctx.lineWidth = lit ? 2.5 : 1.25;
          ctx.setLineDash(lit ? [] : [3, 3]);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx + 4, ry + 4, 0, 0, 2 * Math.PI);
          ctx.stroke();
        }
        ctx.restore();
        if (reveal && sim.real[i]) {
          disc(ctx, cx, cy, Math.max(2.5, ry * 0.3), INK.background);
          disc(ctx, cx, cy, Math.max(1.75, ry * 0.2), INK.truth);
        }
        if (showP) {
          label(ctx, pValue(sim.ps[i]), cx, cy + ry + 14, lit ? verdictColour(i) : INK.dim, 'center', MONO);
        }
      }
    },
    [sim, tick, m, method, reveal],
  );

  const chartRef = useCanvas(
    (ctx, width) => {
      const top = showAll ? 1 : ZOOM_TOP;
      const plot = makePlot(width, CHART_HEIGHT, [0, m + 0.6], [0, top * 1.04], {
        left: 58,
        right: 14,
        top: 16,
        bottom: 40,
      });
      const step = m <= 10 ? 1 : m <= 25 ? 5 : m <= 60 ? 10 : 20;
      const xTicks: number[] = [1];
      for (let k = step; k <= m; k += step) if (k !== 1) xTicks.push(k);
      drawAxes(ctx, plot, xTicks, showAll ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.05, 0.1, 0.15, 0.2], {
        xLabel: 'rank of the p-value, smallest first',
        yLabel: 'p-value',
        fmtY: (v) => fixed(v, 2),
      });

      // each procedure's bar; the one in use is drawn bold in rose
      const line = (which: Correction): [number, number][] => {
        if (which === 'none' || which === 'bonferroni') {
          const bar = thresholdAtRank(which, 1, m, LEVEL);
          return [[0, bar], [m + 0.6, bar]];
        }
        if (which === 'bh') return [[0, 0], [m, LEVEL]];
        if (m === 1) return [[0.6, LEVEL], [1.4, LEVEL]];
        return Array.from({ length: m }, (_, k) => [k + 1, thresholdAtRank('holm', k + 1, m, LEVEL)] as [number, number]);
      };
      for (const which of CORRECTIONS) {
        if (which !== method) drawCurve(ctx, plot, line(which), INK.muted, 1.25, which === 'none' ? [] : [4, 3]);
      }
      drawCurve(ctx, plot, line(method), INK.bad, 2.5);
      const right = plot.left + plot.width - 6;
      label(ctx, 'α = 0.05', right, plot.y(LEVEL) - 9, method === 'none' ? INK.bad : INK.dim, 'right');
      if (m > 1) {
        const lineName =
          method === 'bh'
            ? 'Benjamini–Hochberg: q × rank ÷ m'
            : method === 'holm'
              ? 'Holm: α ÷ (m − rank + 1)'
              : method === 'bonferroni'
                ? 'Bonferroni: α ÷ m'
                : '';
        const at = method === 'bh' ? 0.55 * m : method === 'holm' ? Math.max(1, m - 1.5) : 0.5 * m;
        const rankAt = clamp(Math.round(at), 1, m);
        if (lineName) {
          label(
            ctx,
            lineName,
            clamp(plot.x(at), plot.left + 100, plot.left + plot.width - 100),
            plot.y(thresholdAtRank(method, rankAt, m, LEVEL)) + (method === 'bonferroni' ? -10 : 14),
            INK.bad,
            'center',
          );
        }
      }

      // where the discoveries stop
      if (found.discoveries > 0 && found.discoveries < m) {
        const cut = plot.x(found.discoveries + 0.5);
        dashedLine(ctx, cut, plot.top, cut, plot.top + plot.height, INK.bad, 1, [2, 3]);
      }

      const r = m <= 30 ? 4.5 : m <= 60 ? 3.5 : 2.75;
      for (let k = 0; k < m; k++) {
        const i = order[k];
        const px = plot.x(k + 1);
        const p = sim.ps[i];
        if (p > top) {
          // off the top of the zoomed chart: a small marker on the upper edge
          ctx.fillStyle = withAlpha(INK.estimate, 0.4);
          ctx.fillRect(px - 1, plot.top, 2, 6);
          continue;
        }
        const py = plot.y(p);
        disc(ctx, px, py, r, reject[i] ? verdictColour(i) : withAlpha(INK.estimate, 0.45));
        if (reveal && sim.real[i]) disc(ctx, px, py, r * 0.4, INK.truth);
      }
      if (found.discoveries > 0) {
        label(
          ctx,
          `${found.discoveries} ${found.discoveries === 1 ? 'discovery' : 'discoveries'}`,
          plot.left + 8,
          plot.top + 12,
          INK.bad,
        );
      } else {
        label(ctx, 'no discoveries', plot.left + 8, plot.top + 12, INK.dim);
      }
    },
    [sim, tick, m, method, reveal, showAll],
  );

  const running = sim.pending > 0;

  return (
    <DemoFrame>
      <canvas
        ref={beanRef}
        className="block w-full"
        style={{ height: BEAN_HEIGHT }}
        role="img"
        aria-label={`${m} jelly-bean colours, each tested once. ${found.discoveries} of them count as discoveries under ${METHOD_NAMES[method]}.`}
      />
      <div className="border-t px-4 py-3" aria-live="polite">
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Press release for study {count(studies)} (a joke: every number here is simulated)
        </div>
        {lead === undefined ? (
          <p className="font-serif text-lg text-muted-foreground">
            No headline today. Nothing cleared the bar, so nobody will hear about this study.
          </p>
        ) : (
          <p className="font-serif text-lg font-semibold">
            {leadName.charAt(0).toUpperCase() + leadName.slice(1)} jelly beans linked to {outcome}{' '}
            <span className="font-mono text-sm font-normal text-muted-foreground">
              (p {sim.ps[lead] < 0.001 ? '< 0.001' : `= ${pValue(sim.ps[lead])}`})
            </span>
            {reveal && (
              <span className={`ml-2 text-sm font-normal ${sim.real[lead] ? 'text-emerald-400' : 'text-rose-400'}`}>
                {sim.real[lead] ? 'This effect is real.' : 'A false alarm: this bean does nothing.'}
              </span>
            )}
          </p>
        )}
      </div>
      <canvas
        ref={chartRef}
        className="block w-full border-t"
        style={{ height: CHART_HEIGHT }}
        role="img"
        aria-label={`The ${m} p-values of this study sorted from smallest to largest, against the threshold of ${METHOD_NAMES[method]}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={runOne} disabled={running}>
            Run the study
          </ActionButton>
          <ActionButton onClick={runBatch} disabled={running}>
            {running ? `Running… ${count(sim.pending)} to go` : `Run ${count(BATCH)} studies`}
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Reset with a new seed</ActionButton>
          <ToggleButton pressed={reveal} onPressedChange={setReveal}>
            Reveal which effects are real
          </ToggleButton>
          <ToggleButton pressed={showAll} onPressedChange={setShowAll}>
            Chart every p-value up to 1
          </ToggleButton>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">What counts as a discovery:</span>
          <OptionGroup
            aria-label="Correction for multiple testing"
            value={method}
            onValueChange={setMethod}
            options={CORRECTIONS.map((c) => ({ value: c, label: METHOD_NAMES[c] }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Colours tested in each study, m"
            value={m}
            min={1}
            max={100}
            onValueChange={(v) => {
              setM(v);
              setRealCount((k) => Math.min(k, v));
            }}
          />
          <LabeledSlider
            label="How many of the effects are real"
            value={realCount}
            displayValue={`${realCount} of ${m}`}
            min={0}
            max={m}
            onValueChange={setRealCount}
          />
          <LabeledSlider
            label="Size of each real effect (in standard errors)"
            value={delta}
            displayValue={fixed(delta, 2)}
            min={1}
            max={5}
            step={0.25}
            onValueChange={setDelta}
            disabled={realCount === 0}
            tone="violet"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(studies)} label="studies run at these settings" />
          <DemoStat
            value={percent(familyRates(sim.tallies.none).familyWiseErrorRate)}
            label="of studies had at least one false alarm with no correction"
            tone="rose"
          />
          <DemoStat
            value={percent(theoryUncorrected)}
            label={
              <>
                theory for that: 1 − 0.95<sup>{nulls}</sup>, with {nulls} true {nulls === 1 ? 'null' : 'nulls'}
              </>
            }
            tone="cyan"
          />
          <DemoStat
            value={`${found.discoveries}`}
            label={`${found.discoveries === 1 ? 'discovery' : 'discoveries'} in this study under ${METHOD_NAMES[method]}`}
            tone="amber"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="py-1.5 pr-3 font-medium">Over {count(studies)} studies</th>
                <th className="py-1.5 pr-3 font-medium">Studies with any false alarm</th>
                <th className="py-1.5 pr-3 font-medium">Average share of discoveries that are false</th>
                <th className="py-1.5 pr-3 font-medium">Real effects found</th>
                <th className="py-1.5 font-medium">Studies with a headline</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {CORRECTIONS.map((c) => {
                const row = familyRates(sim.tallies[c]);
                return (
                  <tr key={c} className={`border-b last:border-0 ${c === method ? 'bg-primary/10' : ''}`}>
                    <td className="py-1.5 pr-3 font-sans">{METHOD_NAMES[c]}</td>
                    <td className="py-1.5 pr-3">{percent(row.familyWiseErrorRate)}</td>
                    <td className="py-1.5 pr-3">{percent(row.falseDiscoveryRate)}</td>
                    <td className="py-1.5 pr-3">{realCount ? percent(row.power) : '—'}</td>
                    <td className="py-1.5">{percent(row.anyDiscovery)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <DemoCallout tone={method === 'none' ? 'rose' : method === 'bh' ? 'emerald' : 'amber'}>
          {method === 'none' ? (
            <>
              Each test on its own raises a false alarm 5% of the time. With {nulls} true{' '}
              {nulls === 1 ? 'null' : 'nulls'} in every study, the chance that at least one of them does is{' '}
              {percent(theoryUncorrected)}, and so far {percent(rates.familyWiseErrorRate)} of the studies had one.
              {nulls >= 14 ? ' A study like this nearly always has something to announce.' : ''}
            </>
          ) : method === 'bonferroni' ? (
            <>
              Bonferroni holds every test to α ÷ m = {fixed(LEVEL / m, 4)}. That keeps the chance of any false alarm
              in a study at or below 5% (so far {percent(rates.familyWiseErrorRate)}), at a price:{' '}
              {realCount
                ? `it has found ${percent(rates.power, 0)} of the real effects, against ${percent(familyRates(sim.tallies.none).power, 0)} with no correction.`
                : 'mix in some real effects to see how many it misses.'}
            </>
          ) : method === 'holm' ? (
            <>
              Holm tests the smallest p-value against α ÷ m, the next against α ÷ (m − 1), and so on, stopping at the
              first failure. It gives the same protection against any false alarm as Bonferroni (so far{' '}
              {percent(rates.familyWiseErrorRate)}) and never finds fewer effects
              {realCount ? `: ${percent(rates.power, 0)} of the real ones here.` : '.'}
            </>
          ) : (
            <>
              Benjamini–Hochberg finds the last p-value under the sloped line and accepts everything up to it. It does
              not promise zero false alarms. It promises that, on average, at most 5% of what it announces is false
              (so far {percent(rates.falseDiscoveryRate)}
              {realCount ? `), and it has found ${percent(rates.power, 0)} of the real effects.` : ').'}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Each bean is one hypothesis, tested once, with its p-value underneath when there is room. Bright beans with
          a solid ring are declared discoveries; a dashed grey ring marks p &lt; 0.05 that the chosen correction does
          not accept. Rings and points are amber until you reveal the truth, then emerald for a real effect found and
          rose for a false alarm, and a white dot marks every real effect. Bean colours are only labels. In the chart
          the rose line is the bar in use and the grey lines are the other three. The tests are independent two-sided
          z tests, and all the data are simulated.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
