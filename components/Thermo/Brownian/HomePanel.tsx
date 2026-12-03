'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { createLatticeWalks, polyaConstant, returnChances, stepLatticeWalks } from '@/lib/thermo/brownian';
import { line, useVisible } from '../Gas/shared';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useDrag, useRedraw } from '../SecondLaw/shared';
import { powerTick } from './shared';

/** Lattice walks in one, two and three dimensions: whether they ever find their way back to the start. */

type Dimension = 1 | 2 | 3;
const DIMENSIONS = [
  { value: 1, label: 'On a line' },
  { value: 2, label: 'In the plane' },
  { value: 3, label: 'In space' },
];
const COUNTS = [
  { value: 10, label: '10 walkers' },
  { value: 4000, label: '4000' },
];
const LONGEST = 2000; // steps
const DRAWN = 12;

function make(d: Dimension, n: number, seed: number) {
  return {
    seed,
    walks: createLatticeWalks(d, n, seed),
    curve: [] as [number, number][],
    /** Recent places of the drawn walkers, projected each frame. */
    trails: Array.from({ length: Math.min(n, DRAWN) }, () => [0, 0, 0] as number[]),
    owed: 0,
    next: 2,
  };
}

export function HomePanel() {
  const [d, setD] = useState<Dimension>(3);
  const [n, setN] = useState(4000);
  const [running, setRunning] = useState(true);
  const [turn, setTurn] = useState(0.6);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(3, 4000, 1);
  const s = sim.current;

  const exact = useMemo(() => returnChances(d, LONGEST / 2), [d]);
  const polya = useMemo(() => polyaConstant(), []);

  const step = () => {
    const { walks } = s;
    if (walks.steps >= LONGEST) return;
    stepLatticeWalks(walks);
    s.trails.forEach((trail, i) => {
      if (walks.home[i] && trail.length > 3 && trail[trail.length - 1] === 0 && trail[trail.length - 2] === 0 && trail[trail.length - 3] === 0) return;
      trail.push(walks.at[3 * i], walks.at[3 * i + 1], walks.at[3 * i + 2]);
      if (trail.length > 3 * 260) trail.splice(0, 3);
    });
    if (walks.steps >= s.next) {
      s.curve.push([walks.steps, walks.returned / walks.n]);
      s.next = Math.max(walks.steps + 2, Math.round(walks.steps * 1.03));
    }
  };
  useAnimationLoop((dt) => {
    setTurn((v) => (v + dt * 0.25) % (2 * Math.PI));
    // Slow enough to follow at first, then faster.
    s.owed += dt * Math.min(400, 6 + s.walks.steps * 0.6);
    while (s.owed >= 1) {
      s.owed -= 1;
      step();
    }
    redraw();
  }, running && visible && s.walks.steps < LONGEST);

  const rebuild = (nextD: Dimension, nextN: number) => {
    setD(nextD);
    setN(nextN);
    sim.current = make(nextD, nextN, s.seed + 1);
    setRunning(true);
    redraw();
  };

  const held = useRef(0);
  const drag = useDrag(
    (x) => {
      setTurn((v) => v + (x - held.current) * 0.01);
      held.current = x;
    },
    (x) => {
      held.current = x;
    },
  );

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const size = Math.max(6, 2.4 * Math.sqrt(s.walks.steps / d + 1));
      const scale = Math.min(w, h) / 2 / size;
      const cx = w / 2;
      const cy = h / 2;
      const place = (x: number, y: number, z: number, i: number): [number, number] => {
        if (d === 1) return [cx + (x * w) / 2 / size, 22 + ((h - 44) * (i + 0.5)) / Math.max(1, s.trails.length)];
        if (d === 2) return [cx + x * scale, cy - y * scale];
        const u = x * Math.cos(turn) - z * Math.sin(turn);
        const v = x * Math.sin(turn) + z * Math.cos(turn);
        return [cx + u * scale, cy - (y * 0.92 + v * 0.35) * scale];
      };
      if (d === 1) line(ctx, cx, 8, cx, h - 8, INK.exact, 1.5, [4, 4]);
      s.trails.forEach((trail, i) => {
        const home = s.walks.home[i] === 1;
        ctx.strokeStyle = home ? INK.grid : SERIES[i % SERIES.length];
        ctx.lineWidth = 1.3;
        ctx.globalAlpha = home ? 1 : 0.75;
        ctx.beginPath();
        for (let k = 0; k < trail.length; k += 3) {
          const [px, py] = place(trail[k], trail[k + 1], trail[k + 2], i);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        const last = trail.length - 3;
        const [px, py] = place(trail[last], trail[last + 1], trail[last + 2], i);
        disc(ctx, px, py, 3, home ? INK.muted : SERIES[i % SERIES.length]);
      });
      if (d > 1) {
        disc(ctx, cx, cy, 5, INK.exact);
        label(ctx, 'home', cx + 9, cy - 9, INK.exact);
      } else {
        label(ctx, 'home', cx + 6, 14, INK.exact);
      }
      label(ctx, `${s.walks.steps.toLocaleString('en-US')} steps`, 12, h - 14, INK.text);
    },
    [tick, d, n, turn],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [Math.log10(2), Math.log10(LONGEST)], [0, 1], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3], niceTicks(0, 1, 5), { xLabel: 'steps taken', yLabel: 'share back home', fmtX: powerTick, fmtY: (v) => fixed(v, 1) });
      drawCurve(ctx, plot, Array.from(exact, (p, i): [number, number] => [Math.log10(2 * i), p]).slice(1), INK.exact, 2, [6, 4]);
      if (d === 3) {
        line(ctx, plot.left, plot.y(polya), plot.left + plot.width, plot.y(polya), INK.muted, 1, [2, 4]);
        label(ctx, 'never more than 0.3405', plot.left + plot.width - 6, plot.y(polya) - 12, INK.dim, 'right');
      }
      const points: [number, number][] = s.curve.map(([t, p]) => [Math.log10(t), p]);
      drawCurve(ctx, plot, points, INK.measured, 2.5);
      const last = s.curve[s.curve.length - 1];
      if (last) disc(ctx, plot.x(Math.log10(last[0])), plot.y(last[1]), 4, INK.measured);
    },
    [tick, d, n],
  );

  const share = s.walks.returned / s.walks.n;
  const pairs = Math.floor(Math.min(LONGEST, s.walks.steps) / 2);
  const theory = exact[pairs];
  const error = Math.sqrt((theory * (1 - theory)) / s.walks.n);

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={pictureRef}
          className={`h-[280px] w-full md:h-[340px] ${d === 3 ? 'cursor-ew-resize touch-pan-y' : ''}`}
          role="img"
          aria-label={`Random walks in ${d} dimension${d > 1 ? 's' : ''} after ${s.walks.steps} steps.`}
          {...drag}
        />
        <canvas ref={chartRef} className="h-[240px] w-full md:h-[340px]" role="img" aria-label="Share of walkers that have returned, against steps taken." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={DIMENSIONS} value={d} onValueChange={(v) => rebuild(v as Dimension, n)} aria-label="Dimension" />
          <OptionGroup options={COUNTS} value={n} onValueChange={(v) => rebuild(d, v)} aria-label="Number of walkers" />
          <SimButtons
            running={running && s.walks.steps < LONGEST}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => {
              step();
              redraw();
            }}
            onReset={() => rebuild(d, n)}
            resetLabel="Again"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={s.walks.steps.toLocaleString('en-US')} label={`steps (the film ends at ${LONGEST.toLocaleString('en-US')})`} />
          <DemoStat value={fixed(share, 3)} label={`share of ${s.walks.n.toLocaleString('en-US')} walkers that have been back home`} />
          <DemoStat value={pairs > 0 ? `${fixed(theory, 3)} ± ${fixed(error, 3)}` : '—'} label="exact chance by now, with the scatter expected" tone="teal" />
          <DemoStat value={d === 3 ? '0.3405' : '1'} label="chance of ever coming home" tone="rose" />
        </div>
        <DemoCallout>
          {d === 1
            ? 'On a line every walker comes home sooner or later, though some are away so long that the average wait is infinite.'
            : d === 2
              ? 'In the plane all of them still come home in the end, but the curve creeps: after two thousand steps three in ten are still away. A molecule on a surface will find what it is looking for, eventually.'
              : 'In space two thirds never come back. There is always somewhere else to go. A molecule looking for one target in the bulk of a cell may miss it for ever, while one that first lands on a membrane, or on a strand of DNA, and searches along it, does not.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>share that have come home</Key>
          <Key colour={INK.exact} dashed>
            exact chance
          </Key>
        </Legend>
        <DemoNote>
          Each walker steps to a neighbouring lattice point, all directions equally likely; it can be home only after an even number of steps, and stops when it gets there (grey). {DRAWN} of them are drawn, with their recent
          paths. The exact chances come from counting closed walks; George Pólya published the theorem in 1921. Drag the space picture to turn it.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
