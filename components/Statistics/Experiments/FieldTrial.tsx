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
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  FIELD_BASE,
  FIELD_COLS,
  FIELD_PLOTS,
  FIELD_ROWS,
  addEstimate,
  blockedLayout,
  blockedTheory,
  fieldBlocks,
  fieldFertility,
  fixedLayoutTheory,
  harvest,
  newEstimateTally,
  randomisedLayout,
  randomisedTheory,
  seasonEstimate,
  systematicLayout,
  tallyMean,
  tallySd,
  treatmentEstimate,
  type BlockDirection,
  type EstimateTally,
  type Layout,
  type SystematicLayout,
} from '@/lib/statistics/experiments';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { GROUP, INK, disc, drawAxes, drawBars, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { DASH, clamp, count, fixed, line, signed, withAlpha } from './shared';

/**
 * Fisher's problem at Rothamsted. Top: a field of 48 plots whose fertility
 * varies in a way the experimenter cannot see, with a layout the reader can
 * paint, and one season's harvest. Bottom: the estimate of the fertiliser's
 * effect over 2,000 seasons under three designs — the reader's fixed layout,
 * complete randomisation, and randomised blocks.
 */

const FIELD_HEIGHT = 330;
const HIST_HEIGHT = 340;
const SEASONS = 2000;
const PER_FRAME = 40;
const X_RANGE: [number, number] = [-4, 10];
const BINS = 70;

type Shown = 'fixed' | 'randomised' | 'blocked';

const DIRECTIONS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];

const PRESETS: { kind: SystematicLayout; name: string }[] = [
  { kind: 'halves', name: 'West half control, east half treated' },
  { kind: 'strips', name: 'Alternate strips' },
  { kind: 'checkerboard', name: 'Checkerboard' },
];

const ROWS: { key: Shown; name: string }[] = [
  { key: 'fixed', name: 'Your layout, kept every season' },
  { key: 'randomised', name: 'Completely randomised' },
  { key: 'blocked', name: 'Randomised blocks' },
];

function fieldBox(width: number) {
  const padX = 22;
  const top = 28;
  const bottom = 20;
  const cell = Math.min((width - 2 * padX) / FIELD_COLS, (FIELD_HEIGHT - top - bottom) / FIELD_ROWS);
  return {
    x0: (width - cell * FIELD_COLS) / 2,
    y0: top + (FIELD_HEIGHT - top - bottom - cell * FIELD_ROWS) / 2,
    cell,
  };
}

/** Fertility as a shade of slate: poor land dark, rich land pale. */
function heat(f: number): string {
  const t = clamp((f + 6) / 12, 0, 1);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `rgb(${mix(15, 160)}, ${mix(23, 174)}, ${mix(42, 196)})`;
}

interface Simulation {
  rng: Rng;
  tallies: Record<Shown, EstimateTally>;
  pending: number;
  scratch: Layout;
}

export function FieldTrial() {
  const [direction, setDirection] = useState(0);
  const [patchSeed, setPatchSeed] = useState(1);
  const [effect, setEffect] = useState(2);
  const [shown, setShown] = useState<Shown>('fixed');
  const [fixedLayout, setFixedLayout] = useState<Layout>(() => systematicLayout('halves'));
  const [blocks, setBlocks] = useState<BlockDirection>('columns');
  const [seasonSeed, setSeasonSeed] = useState(1);
  const [runSeed, setRunSeed] = useState(1);
  const [reveal, setReveal] = useState(false);
  const [, setTick] = useState(0);
  const brush = useRef<number | null>(null);

  const fertility = useMemo(() => fieldFertility(direction * 45, patchSeed), [direction, patchSeed]);

  // --- one season on the layout shown ---
  const season = useMemo(() => {
    const rng = mulberry32(seasonSeed * 7919 + 13);
    const layout =
      shown === 'fixed' ? fixedLayout : shown === 'randomised' ? randomisedLayout(rng) : blockedLayout(rng, blocks);
    const yields = harvest(rng, fertility, layout, effect);
    return { layout, yields, estimate: treatmentEstimate(yields, layout) };
  }, [seasonSeed, shown, fixedLayout, blocks, fertility, effect]);

  // --- 2,000 seasons under each design ---
  const sim = useMemo<Simulation>(
    () => ({
      rng: mulberry32(runSeed * 104729 + 7),
      tallies: {
        fixed: newEstimateTally(X_RANGE[0], X_RANGE[1], BINS),
        randomised: newEstimateTally(X_RANGE[0], X_RANGE[1], BINS),
        blocked: newEstimateTally(X_RANGE[0], X_RANGE[1], BINS),
      },
      pending: SEASONS,
      scratch: new Uint8Array(FIELD_PLOTS),
    }),
    // a new simulation whenever anything it depends on changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [runSeed, fertility, fixedLayout, blocks, effect],
  );

  useChunkedLoop(
    () => {
      const n = Math.min(PER_FRAME, sim.pending);
      for (let i = 0; i < n; i++) {
        addEstimate(sim.tallies.fixed, seasonEstimate(sim.rng, fertility, fixedLayout, effect));
        addEstimate(sim.tallies.randomised, seasonEstimate(sim.rng, fertility, randomisedLayout(sim.rng, sim.scratch), effect));
        addEstimate(sim.tallies.blocked, seasonEstimate(sim.rng, fertility, blockedLayout(sim.rng, blocks, sim.scratch), effect));
      }
      sim.pending -= n;
      setTick((t) => t + 1);
      return sim.pending > 0;
    },
    sim.pending > 0,
    { budgetMs: 8 },
  );

  const done = SEASONS - sim.pending;
  const running = sim.pending > 0;
  const theory = {
    fixed: fixedLayoutTheory(fertility, fixedLayout),
    randomised: randomisedTheory(fertility),
    blocked: blockedTheory(fertility, blocks),
  };
  const simulated = (key: Shown) => ({
    mean: tallyMean(sim.tallies[key]),
    bias: tallyMean(sim.tallies[key]) - effect,
    sd: tallySd(sim.tallies[key]),
  });
  const gain = (simulated('randomised').sd / simulated('blocked').sd) ** 2;
  const theoryGain = (theory.randomised.sd / theory.blocked.sd) ** 2;
  const treatedPlots = fixedLayout.reduce((s, t) => s + t, 0);
  const lopsided = treatedPlots === 0 || treatedPlots === FIELD_PLOTS;
  const blockName = blocks === 'columns' ? 'north–south strips' : 'west–east strips';

  // --- painting ---
  const plotAt = (e: React.PointerEvent<HTMLCanvasElement>): number | null => {
    const [px, py] = pointerPos(e);
    const box = fieldBox(e.currentTarget.clientWidth);
    const c = Math.floor((px - box.x0) / box.cell);
    const r = Math.floor((py - box.y0) / box.cell);
    if (c < 0 || c >= FIELD_COLS || r < 0 || r >= FIELD_ROWS) return null;
    return r * FIELD_COLS + c;
  };
  const paint = (plot: number, value: number, from: Layout) => {
    if (from[plot] === value && shown === 'fixed') return;
    const next = from.slice();
    next[plot] = value;
    setFixedLayout(next);
    setShown('fixed');
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = plotAt(e);
    if (plot === null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    brush.current = season.layout[plot] ? 0 : 1;
    paint(plot, brush.current, season.layout);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (brush.current === null) return;
    const plot = plotAt(e);
    if (plot !== null) paint(plot, brush.current, fixedLayout);
  };

  const fieldRef = useCanvas(
    (ctx, width) => {
      const { x0, y0, cell } = fieldBox(width);
      for (let i = 0; i < FIELD_PLOTS; i++) {
        const x = x0 + (i % FIELD_COLS) * cell;
        const y = y0 + Math.floor(i / FIELD_COLS) * cell;
        const colour = season.layout[i] ? GROUP.b : GROUP.a;
        ctx.fillStyle = reveal ? heat(fertility[i]) : withAlpha(colour, 0.22);
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        ctx.strokeStyle = colour;
        ctx.lineWidth = reveal ? 3 : 1.5;
        const inset = reveal ? 2.5 : 1.5;
        ctx.strokeRect(x + inset, y + inset, cell - 2 * inset, cell - 2 * inset);
        label(ctx, fixed(season.yields[i], 1), x + cell / 2, y + cell / 2, INK.text, 'center');
      }
      if (shown === 'blocked') {
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 2;
        for (const block of fieldBlocks(blocks)) {
          const first = block[0];
          const last = block[block.length - 1];
          const bx = x0 + (first % FIELD_COLS) * cell;
          const by = y0 + Math.floor(first / FIELD_COLS) * cell;
          const bw = ((last % FIELD_COLS) - (first % FIELD_COLS) + 1) * cell;
          const bh = (Math.floor(last / FIELD_COLS) - Math.floor(first / FIELD_COLS) + 1) * cell;
          ctx.strokeRect(bx, by, bw, bh);
        }
      }
      const midY = y0 + (FIELD_ROWS * cell) / 2;
      label(ctx, 'W', x0 - 11, midY, INK.dim, 'center');
      label(ctx, 'E', x0 + FIELD_COLS * cell + 11, midY, INK.dim, 'center');
      label(ctx, 'N', x0 + 5, y0 - 12, INK.dim, 'center');
      label(
        ctx,
        reveal ? `fertility rises towards the ${DIRECTIONS[direction]} (paler = richer)` : 'yield of each plot this season',
        width / 2,
        y0 - 12,
        reveal ? INK.truth : INK.dim,
        'center',
      );
      label(ctx, 'click or drag across plots to repaint them', width / 2, y0 + FIELD_ROWS * cell + 11, INK.dim, 'center');
    },
    [season, reveal, fertility, shown, blocks, direction],
  );

  const histRef = useCanvas(
    (ctx, width) => {
      const top = 26;
      const rowH = (HIST_HEIGHT - top - 40) / ROWS.length;
      const edges = Array.from({ length: BINS + 1 }, (_, i) => X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * i) / BINS);
      const ticks = [-4, -2, 0, 2, 4, 6, 8, 10];
      let truthX = 0;
      ROWS.forEach((row, i) => {
        const rowTop = top + i * rowH;
        const last = i === ROWS.length - 1;
        const plot = makePlot(width, HIST_HEIGHT, X_RANGE, [0, 1.08], {
          left: 14,
          right: 14,
          top: rowTop + 20,
          bottom: HIST_HEIGHT - (rowTop + rowH),
        });
        truthX = plot.x(effect);
        drawAxes(ctx, plot, ticks, [], {
          xLabel: last ? 'estimated effect of the fertiliser (treated mean − control mean)' : undefined,
          fmtX: (v) => (last ? fixed(v, 0) : ''),
        });
        const tally = sim.tallies[row.key];
        let peak = 1;
        for (const c of tally.counts) peak = Math.max(peak, c);
        drawBars(ctx, plot, edges, Array.from(tally.counts, (c) => c / peak), withAlpha(INK.estimate, 0.75));
        const s = simulated(row.key);
        const name = row.key === 'blocked' ? `${row.name} (${blockName})` : row.name;
        label(ctx, name, plot.left + 2, rowTop + 10, row.key === shown ? INK.text : INK.dim);
        if (Number.isFinite(s.sd)) {
          label(ctx, `bias ${signed(s.bias)}, sd ${fixed(s.sd)}`, plot.left + plot.width - 2, rowTop + 10, INK.estimate, 'right');
        }
        if (row.key === shown && Number.isFinite(season.estimate)) {
          const px = plot.x(clamp(season.estimate, X_RANGE[0], X_RANGE[1]));
          disc(ctx, px, plot.y(0) - 6, 6, INK.estimate);
          disc(ctx, px, plot.y(0) - 6, 2.5, INK.background);
        }
      });
      line(ctx, truthX, 16, truthX, HIST_HEIGHT - 40, INK.truth, 1.5, DASH);
      label(ctx, `true effect ${fixed(effect, 1)}`, clamp(truthX, 60, width - 60), 9, INK.truth, 'center');
    },
    [sim, done, effect, shown, season.estimate, blockName],
  );

  const fixedBias = theory.fixed.bias;
  const biased = Math.abs(fixedBias) > 2 * theory.fixed.sd;

  return (
    <DemoFrame>
      <canvas
        ref={fieldRef}
        className="block w-full touch-none cursor-pointer"
        style={{ height: FIELD_HEIGHT }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={() => (brush.current = null)}
        onPointerCancel={() => (brush.current = null)}
        role="img"
        aria-label={`A field of ${FIELD_PLOTS} plots, half treated with fertiliser. This season the treated plots out-yielded the controls by ${fixed(season.estimate)}; the true effect is ${fixed(effect, 1)}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<Shown>
            aria-label="Design shown on the field"
            value={shown}
            onValueChange={setShown}
            options={[
              { value: 'fixed', label: 'Your layout' },
              { value: 'randomised', label: 'Completely randomised' },
              { value: 'blocked', label: 'Randomised blocks' },
            ]}
          />
          <ActionButton primary onClick={() => setSeasonSeed((s) => s + 1)}>
            {shown === 'fixed' ? 'Harvest another season' : 'Randomise again and harvest'}
          </ActionButton>
          <ToggleButton pressed={reveal} onPressedChange={setReveal}>
            Reveal the fertility
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Systematic layouts:</span>
          {PRESETS.map((preset) => (
            <ActionButton
              key={preset.kind}
              onClick={() => {
                setFixedLayout(systematicLayout(preset.kind));
                setShown('fixed');
              }}
            >
              {preset.name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Blocks:</span>
          <OptionGroup<BlockDirection>
            aria-label="Shape of the blocks"
            value={blocks}
            onValueChange={setBlocks}
            options={[
              { value: 'columns', label: '8 north–south strips' },
              { value: 'rows', label: '6 west–east strips' },
            ]}
          />
          <ActionButton onClick={() => setPatchSeed((s) => s + 1)}>New field</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Direction in which the hidden fertility rises"
            value={direction}
            displayValue={DIRECTIONS[direction]}
            min={0}
            max={7}
            onValueChange={setDirection}
          />
          <LabeledSlider
            label="True effect of the fertiliser (yield units)"
            value={effect}
            displayValue={fixed(effect, 1)}
            min={0}
            max={4}
            step={0.5}
            onValueChange={setEffect}
          />
        </div>
      </DemoControls>

      <canvas
        ref={histRef}
        className="block w-full border-t"
        style={{ height: HIST_HEIGHT }}
        role="img"
        aria-label={`Histograms of the estimated effect over ${count(done)} seasons. Your fixed layout: bias ${signed(simulated('fixed').bias)}, standard deviation ${fixed(simulated('fixed').sd)}. Complete randomisation: bias ${signed(simulated('randomised').bias)}, standard deviation ${fixed(simulated('randomised').sd)}. Randomised blocks: bias ${signed(simulated('blocked').bias)}, standard deviation ${fixed(simulated('blocked').sd)}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setRunSeed((s) => s + 1)} disabled={running}>
            {running ? `Growing… ${count(sim.pending)} seasons to go` : `Repeat ${count(SEASONS)} seasons with new weather`}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(effect, 1)} label="true effect of the fertiliser, unknown to the experimenter" />
          <DemoStat value={fixed(season.estimate)} label="estimate from the season on the field above" tone="amber" />
          <DemoStat
            value={lopsided ? '—' : signed(fixedBias)}
            label="built into your layout: fertility of its treated plots minus its control plots"
            tone="amber"
            alarming={biased}
          />
          <DemoStat
            value={Number.isFinite(gain) ? `${fixed(gain, 1)}×` : '—'}
            label={`plots complete randomisation needs to match one blocked plot (theory ${fixed(theoryGain, 1)}×)`}
            tone="emerald"
          />
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-max border-collapse text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Design, over {count(done)} seasons</th>
                <th className="px-3 py-2 text-right font-medium">Average estimate</th>
                <th className="px-3 py-2 text-right font-medium">Bias</th>
                <th className="px-3 py-2 text-right font-medium">Standard deviation</th>
                <th className="px-3 py-2 text-right font-medium">Theory: bias, sd</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {ROWS.map((row) => {
                const s = simulated(row.key);
                return (
                  <tr key={row.key} className="border-b last:border-b-0">
                    <td className="px-3 py-1.5 text-left font-sans">
                      {row.key === 'blocked' ? `${row.name} (${blockName})` : row.name}
                    </td>
                    <td className="px-3 py-1.5 text-right">{fixed(s.mean)}</td>
                    <td className="px-3 py-1.5 text-right">{signed(s.bias)}</td>
                    <td className="px-3 py-1.5 text-right">{fixed(s.sd)}</td>
                    <td className="px-3 py-1.5 text-right text-muted-foreground">
                      {signed(theory[row.key].bias)}, {fixed(theory[row.key].sd)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <DemoCallout tone={lopsided ? undefined : biased ? 'rose' : 'emerald'}>
          {lopsided ? (
            <>Every plot has the same treatment, so there is nothing to compare. Paint some plots the other colour.</>
          ) : biased ? (
            <>
              Your layout puts the fertiliser on {fixedBias > 0 ? 'richer' : 'poorer'} land than the controls, by{' '}
              {fixed(Math.abs(fixedBias))} yield units on average. That amount is added to the estimate in every season,
              so its histogram is narrow and in the wrong place: repeating the experiment makes you more certain of the
              wrong answer. Nothing in the yields reveals it, because the fertility is hidden.
            </>
          ) : (
            <>
              With fertility rising towards the {DIRECTIONS[direction]}, your layout happens to be balanced: its treated
              and control plots differ in fertility by only {fixed(Math.abs(fixedBias))}. You know that because the demo
              shows you the truth. Turn the gradient or draw a new field, and the same layout may not survive.
            </>
          )}{' '}
          {theoryGain > 1.5 ? (
            <>
              Randomising is centred on the truth whichever way the gradient runs, and the {blockName} cut across the
              gradient, so each block is nearly uniform land and blocking removes most of the spread.
            </>
          ) : (
            <>
              Randomising is centred on the truth whichever way the gradient runs. These blocks are no more uniform than
              the field as a whole, so blocking gains almost nothing here; it is still unbiased. Try the other block
              shape.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Simulated field: every plot’s yield is {FIELD_BASE} + its hidden fertility + the true effect if treated + noise that
          changes each season. Sky plots are controls and orange plots are treated; white outlines mark blocks. In the
          histograms each amber bar counts seasons by the estimate they produced, the dashed line is the true effect,
          and the amber ring is the season on the field. “Your layout” is planted identically every season; the two
          randomised designs draw a fresh layout each season. Bias is the average estimate minus the truth. The theory
          column uses the fertility map, which only the demo can see.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
