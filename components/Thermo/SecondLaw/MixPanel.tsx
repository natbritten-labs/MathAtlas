'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type Gas, stepGas } from '@/lib/thermo/gas';
import { type MixingMeasure, createHalves, idealMixing, measureMixing } from '@/lib/thermo/entropy';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { drawBox, fitFrame, line, useGasLoop, useVisible } from '../Gas/shared';
import { GAS_A, GAS_B } from './shared';

/** Two gases in the halves of a box, a partition to pull out, and a grid that decides how finely we look. */

const HALF = 0.8;
const COUNTS = [
  { value: 10, label: '10' },
  { value: 100, label: '100' },
  { value: 400, label: '400' },
];
/** Columns and rows of each grid, from one cell to many more cells than discs. */
const GRIDS: readonly [number, number][] = [
  [1, 1],
  [2, 1],
  [4, 2],
  [8, 5],
  [16, 10],
  [32, 20],
  [64, 40],
  [160, 100],
];
const SAMPLE = 0.1;

interface Sample {
  t: number;
  seen: MixingMeasure[];
}
interface Sim {
  gas: Gas;
  next: number;
  samples: Sample[];
  pulledAt: number | null;
}

const look = (gas: Gas): MixingMeasure[] => GRIDS.map(([c, r]) => measureMixing(gas.x, gas.y, gas.kind, gas.n, gas, c, r));

function makeSim(n: number, seed: number): Sim {
  const gas = createHalves(n, HALF, n > 200 ? 0.009 : n > 50 ? 0.012 : 0.02, seed);
  return { gas, next: SAMPLE, samples: [{ t: 0, seen: look(gas) }], pulledAt: null };
}

export function MixPanel() {
  const [n, setN] = useState(100);
  const [grid, setGrid] = useState(2);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const seed = useRef(5);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(n, seed.current);
  const s = ref.current;
  const { gas } = s;

  const { tick, advance, redraw } = useGasLoop(
    (h) => {
      stepGas(s.gas, h);
      if (s.gas.t < s.next) return;
      s.next = s.gas.t + SAMPLE * (1 - 1e-9);
      s.samples.push({ t: s.gas.t, seen: look(s.gas) });
      if (s.samples.length > 500) s.samples.splice(0, 50);
    },
    running && visible,
    1.4,
  );
  const rebuild = (count: number) => {
    seed.current += 3;
    ref.current = makeSim(count, seed.current);
    setRunning(true);
    redraw();
  };
  const toggleWall = () => {
    if (gas.partition) {
      gas.partition = null;
      s.pulledAt ??= gas.t;
    } else {
      gas.partition = { x: HALF, gapFrom: 0, gapTo: 0 };
    }
    setRunning(true);
    redraw();
  };

  const [columns, rows] = GRIDS[grid];
  const full = idealMixing(n / 2, n / 2);
  const now = s.samples[s.samples.length - 1].seen;

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = fitFrame(2 * HALF, 1, 10, 10, w - 20, h - 20);
      const cw = (2 * HALF * frame.scale) / columns;
      const ch = frame.scale / rows;
      if (columns <= 64) {
        const a = new Int32Array(columns * rows);
        const b = new Int32Array(columns * rows);
        for (let i = 0; i < gas.n; i++) {
          const c = Math.min(columns - 1, Math.max(0, Math.floor((gas.x[i] / gas.width) * columns)));
          const r = Math.min(rows - 1, Math.max(0, Math.floor(gas.y[i] * rows)));
          (gas.kind[i] === 1 ? b : a)[r * columns + c]++;
        }
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < columns; c++) {
            const inA = a[r * columns + c];
            const inB = b[r * columns + c];
            if (inA + inB === 0) continue;
            const f = inB / (inA + inB);
            const mix = [163, 230, 53].map((v, k) => Math.round(v + ([251, 146, 60][k] - v) * f));
            ctx.fillStyle = `rgba(${mix.join(', ')}, 0.22)`;
            ctx.fillRect(frame.x + c * cw, frame.y - (r + 1) * ch, cw, ch);
          }
        }
        for (let c = 1; c < columns; c++) line(ctx, frame.x + c * cw, frame.y - frame.scale, frame.x + c * cw, frame.y, INK.grid, 1);
        for (let r = 1; r < rows; r++) line(ctx, frame.x, frame.y - r * ch, frame.x + 2 * HALF * frame.scale, frame.y - r * ch, INK.grid, 1);
      }
      for (let i = 0; i < gas.n; i++) disc(ctx, frame.x + gas.x[i] * frame.scale, frame.y - gas.y[i] * frame.scale, Math.max(2, gas.r[i] * frame.scale), gas.kind[i] === 1 ? GAS_B : GAS_A);
      drawBox(ctx, frame, 0, 2 * HALF, 1);
      if (gas.partition) line(ctx, frame.x + HALF * frame.scale, frame.y - frame.scale, frame.x + HALF * frame.scale, frame.y, INK.text, 4);
    },
    [tick, n, grid],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(20, gas.t);
      const t0 = Math.max(0, t1 - 45);
      const plot = makePlot(w, h, [t0, t1], [0, 1.15 * full], { left: 58, right: 18, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), niceTicks(0, 1.15 * full, 4), { xLabel: 'time', yLabel: 'entropy of mixing, k', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(full), plot.left + plot.width, plot.y(full), INK.exact, 1.5, [6, 4]);
      const rowsShown = s.samples.filter((q) => q.t >= t0);
      drawCurve(ctx, plot, rowsShown.map((q) => [q.t, q.seen[grid].shuffled]), INK.muted, 1.5, [3, 3]);
      drawCurve(ctx, plot, rowsShown.map((q) => [q.t, q.seen[grid].entropy]), INK.entropy, 2.5);
      if (s.pulledAt !== null && s.pulledAt > t0) {
        line(ctx, plot.x(s.pulledAt), plot.top, plot.x(s.pulledAt), plot.top + plot.height, INK.dim, 1, [3, 3]);
        label(ctx, 'pulled', plot.x(s.pulledAt) + 4, plot.top + plot.height - 10, INK.dim, 'left');
      }
      label(ctx, 'N ln 2', plot.left + plot.width - 6, plot.y(full) - 9, INK.exact, 'right');
    },
    [tick, n, grid],
  );

  const resolutionRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-0.4, GRIDS.length - 0.6], [0, 1.15], { left: 58, right: 18, top: 14, bottom: 38 });
      drawAxes(ctx, plot, GRIDS.map((_, i) => i), [0, 0.5, 1], { xLabel: 'cells in the grid', yLabel: 'share of N ln 2', fmtX: (i) => String(GRIDS[i][0] * GRIDS[i][1]), fmtY: (v) => fixed(v, 1) });
      line(ctx, plot.x(grid), plot.top, plot.x(grid), plot.top + plot.height, INK.accentSoft, 2);
      drawCurve(ctx, plot, now.map((m, i) => [i, m.shuffled / full]), INK.muted, 1.5, [3, 3]);
      drawCurve(ctx, plot, s.samples[0].seen.map((m, i) => [i, m.entropy / full]), INK.dim, 1.25);
      drawCurve(ctx, plot, now.map((m, i) => [i, m.entropy / full]), INK.entropy, 2);
      now.forEach((m, i) => disc(ctx, plot.x(i), plot.y(m.entropy / full), i === grid ? 5.5 : 3.5, i === grid ? INK.accent : INK.entropy));
    },
    [tick, n, grid],
  );

  const perCell = n / (columns * rows);
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[240px] w-full sm:h-[320px]"
          role="img"
          aria-label={`Two gases of ${n / 2} discs each, seen through a grid of ${columns} by ${rows} cells. The partition is ${gas.partition ? 'in' : 'out'}.`}
        />
        <div className="grid md:grid-cols-2">
          <canvas ref={chartRef} className="h-[230px] w-full" role="img" aria-label={`Entropy of mixing against time, now ${fixed(now[grid].entropy, 1)} k. Full mixing is ${fixed(full, 1)} k.`} />
          <canvas ref={resolutionRef} className="h-[230px] w-full" role="img" aria-label="Entropy of mixing seen now through each grid, from one cell to more cells than discs." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={toggleWall}>
            {gas.partition ? (s.pulledAt === null ? 'Pull out the partition' : 'Pull it out again') : 'Push it back in'}
          </ActionButton>
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={() => rebuild(n)} resetLabel="Start again" />
          <OptionGroup
            options={COUNTS}
            value={n}
            onValueChange={(v) => {
              setN(v);
              rebuild(v);
            }}
            aria-label="Number of discs"
          />
          <span className="text-xs text-muted-foreground">discs</span>
        </div>
        <LabeledSlider label="How finely we look" value={grid} displayValue={`${columns} × ${rows} cells`} min={0} max={GRIDS.length - 1} onValueChange={setGrid} tone="violet" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(now[grid].entropy, 1)} k`} label="entropy of mixing seen through this grid" tone="violet" />
          <DemoStat value={`${fixed(full, 1)} k`} label={`N ln 2, for ${n} discs fully mixed`} tone="teal" />
          <DemoStat value={`${fixed(now[grid].shuffled, 1)} k`} label="average on this grid if colours were dealt at random to these discs" />
          <DemoStat value={perCell >= 10 ? fixed(perCell, 0) : fixed(perCell, 2)} label="discs per cell" />
        </div>
        <DemoCallout>
          {grid === 0
            ? 'With a single cell you only know how many of each there are in the whole box. Mixed or not looks the same, so there is nothing to gain: the entropy of mixing is always at its full value.'
            : perCell < 0.5
              ? 'So fine a grid follows nearly every disc on its own. One disc in a cell is never a mixture, and the entropy of mixing is nearly zero before and after. Nothing is wrong: at this level of description nothing has been lost sight of.'
              : s.pulledAt === null
                ? 'Each side is pure, so every cell on its own is pure and the entropy of mixing is zero. Pull the partition.'
                : perCell < 8
                  ? 'With only a few discs to a cell, many cells hold one kind by chance, so the grid sees some order that means nothing. The dotted line, colours dealt at random, shows how much.'
                  : 'Anywhere from a few cells up to about one for every ten discs, the gain is nearly the same: close to N ln 2. The entropy depends on how finely you look, but over a very wide range of looking it hardly notices. With 10²³ molecules that range is enormous.'}
        </DemoCallout>
        <Legend>
          <Key colour={GAS_A}>one gas</Key>
          <Key colour={GAS_B}>the other gas</Key>
          <Key colour={INK.entropy}>entropy of mixing, as seen now</Key>
          <Key colour={INK.dim}>before the partition was pulled</Key>
          <Key colour={INK.exact} dashed>
            N ln 2
          </Key>
          <Key colour={INK.muted} dashed>
            colours dealt at random
          </Key>
        </Legend>
        <DemoNote>
          Two kinds of disc that differ only in colour, in a flat gas. In each cell we record how many of each kind there are, and count the ways those could be
          arranged among the discs there, −Σ n ln(fraction). Finding a little less than N ln 2 is partly this counting: cells with few discs look purer than they are, by chance.
          Pushing the partition back in does not unmix anything.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
