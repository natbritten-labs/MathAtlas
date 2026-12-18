'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg, WRAP_STAT, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { binomialPmf, normalPdf } from '@/lib/statistics/distributions';
import { galtonDrop } from '@/lib/probability/limits';
import { normalApproximationError } from '@/lib/probability/distributions';
import { mulberry32 } from '@/lib/probability/random';
import { BarChart, ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { int, pct } from '../shared/format';

/**
 * Galton's board. Each ball bounces left or right at every row of pins, so the bin it lands in
 * counts its right bounces: a binomial count, a sum of independent yes-or-no steps. With enough
 * rows the bins trace a bell curve. Tilting the board (p ≠ ½) skews a short board, but a tall one
 * is bell-shaped anyway.
 */

const TRAIL = 12;
/** Balls already on the board when the demo opens, so the pile is visible before any press. */
const START_BALLS = 300;

/** A board of `rows` rows with `k` balls dropped from a seeded generator. */
function seeded(rows: number, p: number, k: number) {
  const rng = mulberry32(1873);
  const counts = new Array<number>(rows + 1).fill(0);
  const balls = Array.from({ length: k }, () => galtonDrop(rng, rows, p));
  for (const b of balls) counts[b.bin]++;
  return { counts, total: k, paths: balls.slice(-TRAIL).map((b) => b.path) };
}

export function GaltonBoardDemo() {
  const [rows, setRows] = useState(12);
  const [p, setP] = useState(0.5);
  const [running, setRunning] = useState(false);
  const [state, setState] = useState(() => seeded(12, 0.5, START_BALLS));
  const rng = useRef(mulberry32(1874));
  const frameRef = useRef<HTMLDivElement>(null);
  const carry = useRef(0);

  const drop = (k: number) => {
    const balls = Array.from({ length: k }, () => galtonDrop(rng.current, rows, p));
    setState((s) => {
      const counts = s.counts.slice();
      for (const b of balls) counts[b.bin]++;
      return { counts, total: s.total + k, paths: [...s.paths, ...balls.slice(-TRAIL).map((b) => b.path)].slice(-TRAIL) };
    });
  };

  useLoop(frameRef, running, (dt) => {
    carry.current += dt * 40;
    const k = Math.floor(carry.current);
    if (k > 0) {
      carry.current -= k;
      drop(k);
    }
  });

  const reset = (r = rows, q = p) => {
    setRows(r);
    setP(q);
    setState({ counts: new Array(r + 1).fill(0), total: 0, paths: [] });
  };

  const ks = Array.from({ length: rows + 1 }, (_, k) => k);
  const exact = ks.map((k) => binomialPmf(k, rows, p));
  const mu = rows * p;
  const sd = Math.sqrt(rows * p * (1 - p));
  const curve = ks.map((k) => normalPdf(k, mu, sd));
  const observed = state.total ? state.counts.map((c) => c / state.total) : undefined;
  const dist = normalApproximationError(rows, p, true);

  let callout = state.total
    ? `${int(state.total)} balls through ${rows} rows. Each lands in the bin numbered by how many times it bounced right, so the bins follow the binomial distribution (cyan outlines), and that is close to the bell curve with mean ${mu.toFixed(1)} and standard deviation ${sd.toFixed(2)} (pink).`
    : 'Drop some balls. Each one bounces right or left at every row, independently.';
  callout += ` The chance of landing in bin k or below never differs from the bell curve's area up to k + ½ by more than ${pct(dist, 1)}.`;
  if (Math.abs(p - 0.5) >= 0.2 && rows <= 6) callout += ' The board is tilted and short, so the pile is lopsided. Add rows and it straightens into a bell anyway: that is the central limit theorem at work.';

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <ChartPanel>
          <PixelSvg height={(w) => Math.min(220, Math.max(150, w * 0.34))} label={`A Galton board with ${rows} rows of pins and the paths of the last few balls.`}>
            {(w, h) => {
              const top = 10;
              const bottom = h - 8;
              const dy = (bottom - top) / rows;
              const dx = Math.min(dy * 1.1, (w - 20) / (rows + 1));
              const cx = w / 2;
              const at = (r: number, b: number) => [cx + (b - r / 2) * dx, top + r * dy] as const;
              const pins: React.ReactNode[] = [];
              for (let r = 0; r < rows; r++)
                for (let b = 0; b <= r; b++) {
                  const [x, y] = at(r, b);
                  pins.push(<circle key={`${r}-${b}`} cx={x} cy={y + dy * 0.5} r={Math.max(1.4, Math.min(3, dx * 0.12))} fill={INK.axis} />);
                }
              return (
                <>
                  {pins}
                  {state.paths.map((path, i) => (
                    <polyline
                      key={i}
                      points={path.map((b, r) => at(r, b).join(',')).join(' ')}
                      fill="none"
                      stroke={INK.sim}
                      strokeOpacity={0.25 + (0.75 * (i + 1)) / state.paths.length}
                      strokeWidth={1.5}
                    />
                  ))}
                </>
              );
            }}
          </PixelSvg>
          <BarChart
            labels={ks.map(String)}
            observed={observed}
            exact={exact}
            curve={curve}
            xLabel="bin (number of right bounces)"
            yLabel="share of balls"
            height={(w) => Math.min(220, Math.max(170, w * 0.36))}
            label="Share of balls in each bin, with the binomial probabilities and the normal curve."
          />
          <Legend
            items={[
              { colour: INK.sim, label: 'balls dropped' },
              { colour: INK.exact, label: 'binomial', outline: true },
              { colour: INK.approx, label: 'bell curve' },
            ]}
          />
        </ChartPanel>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={running} onPressedChange={setRunning}>
            {running ? 'Pause' : 'Run'}
          </ToggleButton>
          <ActionButton onClick={() => drop(1)}>Drop 1</ActionButton>
          <ActionButton onClick={() => drop(1000)}>Drop 1,000</ActionButton>
          <ActionButton onClick={() => reset()}>Clear</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Rows of pins" value={rows} min={1} max={24} step={1} onValueChange={(v) => reset(Math.round(v), p)} />
          <LabeledSlider label="Chance of bouncing right" value={p} min={0.05} max={0.95} step={0.05} displayValue={p.toFixed(2)} onValueChange={(v) => reset(rows, v)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={int(state.total)} label="balls" />
          <DemoStat value={`${mu.toFixed(1)} ± ${sd.toFixed(2)}`} label="mean ± sd, exact" tone="cyan" className={WRAP_STAT} />
          <DemoStat value={pct(dist, 1)} label="gap to the bell curve" tone="fuchsia" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Changing the rows or the tilt clears the board. The gap is the largest difference between the binomial&rsquo;s cumulative probabilities and the normal approximation with the continuity correction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
