'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { bigDistance, createCrowding, distanceDensity, dragBig, lensArea, roomForSmall, stepCrowding } from '@/lib/thermo/free-energy';
import { RunningMean } from '@/lib/thermo/kinetic';
import { withError } from '../Boltzmann/shared';
import { drawBars, line, useVisible } from '../Gas/shared';
import { useRedraw } from '../SecondLaw/shared';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/** Big discs in a crowd of small ones: the small ones' freedom pushes the big ones together. */

const COUNTS = [
  { value: 2, label: 'Two big discs' },
  { value: 12, label: 'A dozen' },
];
const BINS = 28;
const HI = 0.5;
const MOST_HARD = 160;

interface Setup {
  bigs: number;
  n: number;
  small: number;
  hard: boolean;
}
const DEFAULT: Setup = { bigs: 2, n: 260, small: 0.025, hard: false };
const bigRadius = (bigs: number) => (bigs === 2 ? 0.11 : 0.07);
/** Small discs of every kind fit at the settings allowed here. */
const legal = (s: Setup): Setup => ({ ...s, n: s.hard ? Math.min(s.n, MOST_HARD) : s.n, small: s.bigs > 2 && s.hard ? Math.min(s.small, 0.02) : s.small });

function make(setup: Setup, seed: number) {
  const run = createCrowding({ big: bigRadius(setup.bigs), small: setup.small, n: setup.n, bigs: setup.bigs, hard: setup.hard, seed });
  stepCrowding(run, 40);
  return { run, seed, tally: new Float64Array(BINS), total: 0, contact: new RunningMean() };
}

export function CrowdingPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [running, setRunning] = useState(true);
  const [fast, setFast] = useState(false);
  const [halos, setHalos] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(DEFAULT, 1);
  const s = sim.current;
  const { run } = s;
  const two = setup.bigs === 2;
  const lo = 2 * run.big;
  const crowd = useMemo(() => ({ big: bigRadius(setup.bigs), small: setup.small, n: setup.n }), [setup]);

  const measure = () => {
    if (run.held >= 0) return;
    if (two) {
      const d = bigDistance(run);
      if (d < HI) {
        const b = Math.floor(((d - lo) / (HI - lo)) * BINS);
        if (b >= 0 && b < BINS) s.tally[b]++;
        s.total++;
        s.contact.add(d < lo + 2 * run.small ? 1 : 0);
      }
    } else {
      // How many of the pairs are close enough to squeeze the small ones out.
      let close = 0;
      for (let i = 0; i < run.bigs; i++) for (let j = i + 1; j < run.bigs; j++) if (bigDistance(run, i, j) < lo + 0.04) close++;
      s.contact.add((2 * close) / run.bigs);
    }
  };
  useAnimationLoop(() => {
    stepCrowding(run, 2);
    measure();
    redraw();
  }, running && visible && !fast);
  useChunkedLoop(
    (budget) => {
      const end = performance.now() + budget;
      while (performance.now() < end) {
        for (let i = 0; i < 4; i++) {
          stepCrowding(run, 3, Math.ceil(run.n / 7));
          measure();
        }
      }
      redraw();
      return true;
    },
    running && visible && fast,
    { budgetMs: 9 },
  );

  const change = (part: Partial<Setup>) => {
    const next = legal({ ...setup, ...part });
    setSetup(next);
    sim.current = make(next, s.seed + 1);
    redraw();
  };

  const frame = (w: number, h: number) => {
    const side = Math.min(w, h) - 16;
    return { x0: (w - side) / 2, y0: (h - side) / 2, side };
  };
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const { x0, y0, side } = frame(w, h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, side, side);
      ctx.clip();
      const reach = run.big + run.small;
      // The same square repeats on every side.
      const copies = (x: number, y: number, r: number, draw: (px: number, py: number) => void) => {
        for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) {
          const X = x + ox;
          const Y = y + oy;
          if (X > -r && X < 1 + r && Y > -r && Y < 1 + r) draw(x0 + X * side, y0 + Y * side);
        }
      };
      if (halos) {
        for (let i = 0; i < run.bigs; i++) copies(run.x[i], run.y[i], reach, (px, py) => disc(ctx, px, py, reach * side, 'rgba(251, 146, 60, 0.13)'));
        // The room the halos share is room given back to every small disc.
        for (let i = 0; i < run.bigs; i++) for (let j = 0; j < i; j++) {
          let dx = run.x[j] - run.x[i];
          let dy = run.y[j] - run.y[i];
          dx -= Math.round(dx);
          dy -= Math.round(dy);
          if (Math.hypot(dx, dy) >= 2 * reach) continue;
          copies(run.x[i], run.y[i], reach * 2, (px, py) => {
            ctx.save();
            ctx.beginPath();
            ctx.arc(px, py, reach * side, 0, 2 * Math.PI);
            ctx.clip();
            disc(ctx, px + dx * side, py + dy * side, reach * side, 'rgba(167, 139, 250, 0.75)');
            ctx.restore();
          });
        }
      }
      for (let i = 0; i < run.bigs; i++) copies(run.x[i], run.y[i], run.big, (px, py) => disc(ctx, px, py, run.big * side, INK.energy));
      for (let i = run.bigs; i < run.bigs + run.n; i++) copies(run.x[i], run.y[i], run.small, (px, py) => disc(ctx, px, py, Math.max(1.5, run.small * side), run.hard ? INK.cold : 'rgba(56, 189, 248, 0.65)'));
      ctx.restore();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.25;
      ctx.strokeRect(x0, y0, side, side);
    },
    [tick, setup, halos],
  );
  const at = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [px, py] = pointerPos(e);
    const { x0, y0, side } = frame(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return [(px - x0) / side, (py - y0) / side];
  };

  const density = useMemo(() => distanceDensity(crowd), [crowd]);
  const bare = useMemo(() => distanceDensity({ ...crowd, n: 0 }), [crowd]);
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const along = Array.from({ length: 121 }, (_, i) => lo + ((HI - lo) * i) / 120);
      const width = (HI - lo) / BINS;
      const measured = Array.from(s.tally, (v) => (s.total > 0 ? v / (s.total * width) : 0));
      // Relative to what chance alone would give at the same distance.
      const ratio = measured.map((v, b) => v / bare(lo + (b + 0.5) * width));
      const exact = along.map((d): [number, number] => [d, density(d) / bare(d)]);
      const top = Math.min(9, Math.max(2, 1.25 * exact[0][1], s.total > 4000 ? 1.15 * Math.max(...ratio) : 0));
      const plot = makePlot(w, h, [lo, HI], [0, top], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0.25, 0.3, 0.35, 0.4, 0.45, 0.5].filter((v) => v > lo), [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((v) => v < top), {
        xLabel: 'distance between the two centres',
        yLabel: 'times as likely as by chance',
        fmtX: (v) => fixed(v, 2),
      });
      if (s.total > 0) drawBars(ctx, plot, ratio, lo, HI, INK.measured);
      line(ctx, plot.left, plot.y(1), plot.left + plot.width, plot.y(1), INK.muted, 1.25, [2, 4]);
      drawCurve(ctx, plot, exact, INK.exact, 2.25, [6, 4]);
      const d = bigDistance(run);
      if (d < HI) disc(ctx, plot.x(d), plot.top + plot.height - 4, 5, INK.accent);
      label(ctx, 'touching', plot.left + 4, plot.top + 10, INK.dim);
    },
    [tick, setup],
  );

  const d = bigDistance(run);
  const lens = lensArea(d, run.big + run.small);
  const far = roomForSmall(crowd, 1);
  const exactContact = useMemo(() => {
    const steps = 200;
    const upTo = lo + 2 * crowd.small;
    let sum = 0;
    for (let i = 0; i < steps; i++) sum += (density(lo + ((upTo - lo) * (i + 0.5)) / steps) * (upTo - lo)) / steps;
    return sum;
  }, [density, lo, crowd]);
  const chanceContact = ((lo + 2 * crowd.small) ** 2 - lo ** 2) / (HI ** 2 - lo ** 2);

  return (
    <div ref={watch}>
      <div className={two ? 'grid md:grid-cols-2' : ''} style={{ background: INK.background }}>
        <canvas
          ref={pictureRef}
          className="h-[340px] w-full cursor-grab touch-none"
          role="img"
          aria-label="Big discs among small ones in a square that joins up at its edges. Drag a big disc to move it."
          onPointerDown={(e) => {
            const [x, y] = at(e);
            for (let i = 0; i < run.bigs; i++) {
              let dx = run.x[i] - x;
              let dy = run.y[i] - y;
              dx -= Math.round(dx);
              dy -= Math.round(dy);
              if (Math.hypot(dx, dy) < run.big) {
                run.held = i;
                e.currentTarget.setPointerCapture(e.pointerId);
                break;
              }
            }
          }}
          onPointerMove={(e) => {
            if (run.held < 0) return;
            const [x, y] = at(e);
            dragBig(run, run.held, x, y);
            redraw();
          }}
          onPointerUp={() => {
            run.held = -1;
          }}
          onPointerCancel={() => {
            run.held = -1;
          }}
        />
        {two && <canvas ref={chartRef} className="h-[260px] w-full md:h-[340px]" role="img" aria-label="How much likelier each distance between the big discs is than by chance." />}
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((v) => !v)}
          onStep={() => {
            stepCrowding(run, 2);
            measure();
            redraw();
          }}
          onReset={() => change({})}
        >
          <OptionGroup options={COUNTS} value={setup.bigs} onValueChange={(bigs) => change({ bigs })} aria-label="Number of big discs" />
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast
          </ToggleButton>
          <ToggleButton pressed={halos} onPressedChange={setHalos}>
            Show the forbidden halos
          </ToggleButton>
          <ToggleButton pressed={setup.hard} onPressedChange={(hard) => change({ hard })} tone="cyan">
            Small discs also bump each other
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Number of small discs" value={setup.n} min={0} max={setup.hard ? MOST_HARD : 300} step={10} onValueChange={(n) => change({ n })} tone="cyan" />
          <LabeledSlider label="Radius of the small discs" value={setup.small} displayValue={fixed(setup.small, 3)} min={0.015} max={setup.hard && !two ? 0.02 : 0.025} step={0.005} onValueChange={(small) => change({ small })} tone="cyan" />
        </div>
        {two ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={fixed(far + lens, 4)} label={`of the square open to each small centre now (${fixed(far, 4)} when the big ones are far apart)`} tone="violet" />
            <DemoStat value={fixed(((far + lens) / far) ** setup.n, 2)} label={`times as many arrangements of the ${setup.n} for it`} tone="violet" />
            <DemoStat value={withError(s.contact.mean, s.contact.error, (v) => `${fixed(100 * v, 1)}%`)} label={`of the time too close for a small one to pass between (of distances under ${fixed(HI, 1)})`} />
            <DemoStat value={`${fixed(100 * exactContact, 1)}%`} label={`${setup.hard ? 'if the small ones ignored one another' : 'expected from the room'}; ${fixed(100 * chanceContact, 1)}% by chance`} tone="teal" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={withError(s.contact.mean, s.contact.error, (v) => fixed(v, 2))} label="neighbours touching or nearly (gap under 0.04), per big disc" />
            <DemoStat value={`${fixed(100 * Math.PI * (run.bigs * run.big ** 2 + (setup.hard ? run.n * run.small ** 2 : 0)), 0)}%`} label="of the square covered" />
          </div>
        )}
        <DemoCallout>
          {setup.n === 0
            ? 'Alone, the big discs wander and meet only by chance. Add the small ones.'
            : two
              ? 'No disc attracts another and energy never changes. But each big disc keeps small centres out of a halo, and where two halos overlap (violet) that room is handed back to every small disc at once. So the big ones are found together more often than chance would have it.'
              : 'Take the small discs away, then put them back. Order among the big ones is paid for by the freedom of the small. Proteins crowded in a cell feel it, and so do the particles in paint.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>big discs, and their halos</Key>
          <Key colour={INK.cold}>small discs</Key>
          <Key colour={INK.entropy}>room given back</Key>
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            <span>
              (free room)<sup>N</sup>, small ones ignoring one another
            </span>
          </Key>
        </Legend>
        <DemoNote>
          Hard discs in a square of side 1 whose edges join, moved at random whenever the move overlaps nothing, so that every allowed arrangement is equally likely. If small discs ignore one another the count is exact, after Asakura and Oosawa (1954). Where they bump one another the prediction is only
          a guide. Oil drops gathering in water, the hydrophobic effect, is a related case in which the water molecules have the freedom to gain.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
