'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { createShuffle, expectedOrder, orderOf, relaxationMoves, shuffle, shuffledScatter, type Shuffle, type ShuffleKind } from '@/lib/thermo/counting';
import { RunningMean } from '@/lib/thermo/kinetic';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useRedraw } from '../FirstLaw/shared';
import { line, useVisible } from '../Gas/shared';

/** Cards, dye or coins, shuffled at three sizes at once: the larger, the smoother and the more one-way. */

const SIDES = [4, 16, 64];
const COLOURS = ['#38bdf8', '#fbbf24', '#fb7185'];
/** Relaxation times between readings, and across the chart. */
const STEP = 0.02;
const SPAN = 8;
/** When to begin measuring the wobble of what is already shuffled. */
const SETTLED = 5;

const KINDS: { value: ShuffleKind; label: string }[] = [
  { value: 'cards', label: 'Cards: swap two' },
  { value: 'dye', label: 'Dye: jostle neighbours' },
  { value: 'coins', label: 'Coins: toss one' },
];

const WHAT: Record<ShuffleKind, { order: string; on: string; off: string; text: string }> = {
  cards: {
    order: 'the share of the red cards that are in the top half',
    on: '#ef4444',
    off: '#334155',
    text: 'Red cards begin on top and black below. Each move exchanges two cards picked at random.',
  },
  dye: {
    order: 'the share of the dye that is in the left half',
    on: '#a78bfa',
    off: '#172554',
    text: 'Dye begins on the left and water on the right. Each move lets one cell change places with a neighbour.',
  },
  coins: {
    order: 'the share of the coins that are heads',
    on: '#fbbf24',
    off: '#334155',
    text: 'All the coins begin heads up. Each move picks one coin and tosses it.',
  },
};

interface Run {
  s: Shuffle;
  relax: number;
  owed: number;
  readings: [number, number][];
  /** Lowest order so far, and the largest climb from a low. */
  low: number;
  climb: number;
  wobble: RunningMean;
}

interface Sim {
  runs: Run[];
  time: number;
  clock: number;
  rng: Rng;
}

function newSim(kind: ShuffleKind, seed: number): Sim {
  const runs = SIDES.map((side): Run => {
    const s = createShuffle(kind, side);
    return { s, relax: relaxationMoves(kind, side), owed: 0, readings: [[0, 1]], low: 1, climb: 0, wobble: new RunningMean() };
  });
  return { runs, time: 0, clock: 0, rng: makeRng(seed) };
}

function advanceSim(sim: Sim): void {
  sim.time += STEP;
  for (const run of sim.runs) {
    run.owed += STEP * run.relax;
    const moves = Math.floor(run.owed);
    run.owed -= moves;
    shuffle(run.s, moves, sim.rng);
    const after = orderOf(run.s);
    run.readings.push([sim.time, after]);
    if (run.readings.length > SPAN / STEP + 2) run.readings.shift();
    run.low = Math.min(run.low, after);
    run.climb = Math.max(run.climb, after - run.low);
    if (sim.time > SETTLED) run.wobble.add((after - 0.5) ** 2);
  }
}

export function ShufflePanel() {
  const [kind, setKind] = useState<ShuffleKind>('dye');
  const [speed, setSpeed] = useState(0.4);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(61);
  const ref = useRef<Sim | null>(null);
  ref.current ??= newSim(kind, seed.current);
  const sim = ref.current;
  const what = WHAT[kind];

  const reset = (next: ShuffleKind) => {
    ref.current = newSim(next, ++seed.current);
    redraw();
  };
  useAnimationLoop((dt) => {
    sim.clock += dt * speed;
    const stop = performance.now() + 9;
    while (sim.clock >= STEP && performance.now() < stop) {
      advanceSim(sim);
      sim.clock -= STEP;
    }
    sim.clock = Math.min(sim.clock, 2 * STEP);
    redraw();
  }, running && visible);

  const picturesRef = useCanvas(
    (ctx, w, h) => {
      const size = Math.min((w - 40) / 3, h - 44);
      const gap = (w - 3 * size) / 4;
      sim.runs.forEach((run, r) => {
        const x0 = gap + r * (size + gap);
        const y0 = 10;
        const cell = size / run.s.side;
        ctx.fillStyle = what.off;
        ctx.fillRect(x0, y0, size, size);
        ctx.fillStyle = what.on;
        for (let i = 0; i < run.s.n; i++) {
          if (run.s.cells[i] === 0) continue;
          const x = x0 + (i % run.s.side) * cell;
          const y = y0 + Math.floor(i / run.s.side) * cell;
          if (kind === 'coins' && cell > 6) {
            ctx.beginPath();
            ctx.arc(x + cell / 2, y + cell / 2, cell * 0.42, 0, 2 * Math.PI);
            ctx.fill();
          } else if (kind === 'cards' && cell > 6) {
            ctx.fillRect(x + cell * 0.12, y + cell * 0.06, cell * 0.76, cell * 0.88);
          } else {
            ctx.fillRect(x, y, cell + 0.3, cell + 0.3);
          }
        }
        if (kind === 'dye') line(ctx, x0 + size / 2, y0, x0 + size / 2, y0 + size, INK.text, 1, [4, 4]);
        if (kind === 'cards') line(ctx, x0, y0 + size / 2, x0 + size, y0 + size / 2, INK.text, 1, [4, 4]);
        ctx.strokeStyle = COLOURS[r];
        ctx.lineWidth = 2;
        ctx.strokeRect(x0, y0, size, size);
        label(ctx, `${run.s.n.toLocaleString('en-US')}: ${fixed(100 * orderOf(run.s), 1)}%`, x0 + size / 2, y0 + size + 16, COLOURS[r], 'center');
      });
    },
    [tick, kind],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(SPAN, sim.time);
      const t0 = t1 - SPAN;
      const plot = makePlot(w, h, [t0, t1], [0, 1.05], { left: 56, right: 18, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'time, in relaxation times of each',
        yLabel: 'in the ordered place',
        fmtX: (v) => fixed(v, 0),
        fmtY: (v) => `${100 * v}%`,
      });
      sim.runs.forEach((run, r) => drawCurve(ctx, plot, run.readings, COLOURS[r], r === 2 ? 2.5 : 1.5));
      const predicted: [number, number][] = [];
      const side = SIDES[2];
      const relax = sim.runs[2].relax;
      for (let i = 0; i <= 100; i++) {
        const t = t0 + (SPAN * i) / 100;
        predicted.push([t, expectedOrder(kind, side, t * relax)]);
      }
      drawCurve(ctx, plot, predicted, INK.exact, 1.75, [6, 4]);
    },
    [tick, kind],
  );

  return (
    <>
      <div ref={watch} style={{ background: INK.background }}>
        <canvas ref={picturesRef} className="h-[150px] w-full sm:h-[280px]" role="img" aria-label="The same thing being shuffled at three sizes: 16, 256 and 4096 pieces." />
        <canvas ref={chartRef} className="h-[250px] w-full" role="img" aria-label="Percentage in the ordered place against time for the three sizes, with the predicted average." />
      </div>
      <DemoControls>
        <OptionGroup
          options={KINDS}
          value={kind}
          onValueChange={(next) => {
            setKind(next);
            reset(next);
          }}
          aria-label="What to shuffle"
        />
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => {
            advanceSim(sim);
            redraw();
          }}
          onReset={() => reset(kind)}
          resetLabel="Put it in order"
        />
        <LabeledSlider label="Speed" value={speed} displayValue={`${fixed(speed, 1)} relaxation times a second`} min={0.1} max={2} step={0.1} onValueChange={setSpeed} />
        <div className="grid grid-cols-3 gap-3">
          {sim.runs.map((run) => (
            <DemoStat
              key={run.s.n}
              value={`${fixed(100 * run.climb, 1)} points`}
              label={`largest climb back towards order so far, with ${run.s.n.toLocaleString('en-US')} pieces`}
            />
          ))}
          {sim.runs.map((run) => (
            <DemoStat
              key={-run.s.n}
              value={run.wobble.count > 10 ? `${fixed(100 * Math.sqrt(run.wobble.mean), 1)}%` : '—'}
              label={`wobble once shuffled (predicted ${fixed(100 * shuffledScatter(kind, run.s.n), 1)}%)`}
            />
          ))}
        </div>
        <DemoCallout>
          {what.text} A move can always be undone, and is as likely to be undone as made. Yet with 4,096 pieces the order drains
          away almost without a hiccup, and with 16 it comes and goes.
        </DemoCallout>
        <Legend>
          {SIDES.map((side, r) => (
            <Key key={side} colour={COLOURS[r]}>
              {(side * side).toLocaleString('en-US')} pieces
            </Key>
          ))}
          <Key colour={INK.exact} dashed>
            exact average for the largest
          </Key>
        </Legend>
        <DemoNote>
          The percentage is {what.order}. A relaxation time is the number of moves in which what is left of the
          order falls by a factor e, about 2.7; it is longer for larger systems, so each runs on its own clock. Wobble means the root-mean-square distance from 50% since
          time {SETTLED}.
        </DemoNote>
      </DemoControls>
    </>
  );
}
