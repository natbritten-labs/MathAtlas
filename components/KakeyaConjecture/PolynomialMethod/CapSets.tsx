'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { CapLocalSearch, ExactCapSearch, KNOWN_MAX_CAPS, MAX_EXACT_CAP_N, digits, ellenbergGijswijtBound } from '@/lib/kakeya/caps';
import { FONT, INK, disc, drawAxes, drawCurve, label, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';
import { grouped } from '../shared/format';

/**
 * Cap sets in 𝔽₃ⁿ: an exact search for n ≤ 3 and a heuristic search for n = 4, 5, against the
 * published maxima and the Ellenberg–Gijswijt bound.
 */

const NS = [1, 2, 3, 4, 5] as const;

/** Pixel position of a point of 𝔽₃ⁿ: coordinates pair up into nested 3 × 3 grids. */
function capLayout(width: number, height: number, n: number) {
  // Levels: (x0, x1) inside a block, (x2, x3) choose the block, x4 chooses one of three columns.
  const blocksAcross = n >= 5 ? 9 : n >= 3 ? 3 : 1;
  const blocksDown = n >= 4 ? 3 : 1;
  const cellsAcross = blocksAcross * 3;
  const cellsDown = blocksDown * 3;
  const gapsAcross = blocksAcross - 1 + (n >= 5 ? 2 : 0);
  const gap = 8;
  const cell = Math.max(6, Math.min((width - 20 - gapsAcross * gap) / cellsAcross, (height - 20 - (blocksDown - 1) * gap) / cellsDown));
  const totalW = cellsAcross * cell + gapsAcross * gap;
  const totalH = cellsDown * cell + (blocksDown - 1) * gap;
  const x0 = (width - totalW) / 2;
  const y0 = (height - totalH) / 2;
  return (p: number): [number, number, number] => {
    const c = digits(p, Math.max(n, 5));
    const bx = n >= 3 ? c[2] + (n >= 5 ? 3 * c[4] : 0) : 0;
    const by = n >= 4 ? c[3] : 0;
    const extra = n >= 5 ? c[4] * gap : 0;
    const x = x0 + bx * (3 * cell + gap) + extra + (c[0] + 0.5) * cell;
    const y = y0 + by * (3 * cell + gap) + (2 - (n >= 2 ? c[1] : 1) + 0.5) * cell;
    return [x, y, cell];
  };
}

export function CapSets() {
  const [n, setN] = useState(3);
  const [seed, setSeed] = useState(1);
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const exact = useRef<ExactCapSearch | null>(null);
  const heur = useRef<CapLocalSearch | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const isExact = n <= MAX_EXACT_CAP_N;
  if (isExact && (!exact.current || exact.current.n !== n)) exact.current = new ExactCapSearch(n);
  if (!isExact && (!heur.current || heur.current.n !== n)) heur.current = new CapLocalSearch(n, seed);

  useChunkedLoop(
    (budget) => {
      if (isExact) {
        const more = exact.current!.step(budget);
        setTick((t) => (t + 1) % 1_000_000);
        if (!more) setRunning(false);
        return more;
      }
      heur.current!.step(budget);
      setElapsed((e) => e + budget);
      return true;
    },
    running,
    { budgetMs: 10 }
  );

  const best = isExact ? exact.current!.best : heur.current!.best;
  const known = KNOWN_MAX_CAPS[n];
  const done = isExact && exact.current!.done;

  const ref = useCanvas(
    (ctx, width, height) => {
      const pos = capLayout(width, height, n);
      const set = new Set(best);
      for (let p = 0; p < 3 ** n; p++) {
        const [x, y, cell] = pos(p);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(x - cell / 2, y - cell / 2, cell, cell);
        if (set.has(p)) disc(ctx, x, y, Math.max(2.5, cell * 0.32), INK.field);
      }
    },
    [n, best.length, best]
  );

  const chart = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.5, 6.5], [0, 3], { left: 44, right: 12, top: 12, bottom: 34 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6], [0, 1, 2, 3], { xLabel: 'n', fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`) });
      const lg = (v: number) => Math.log10(Math.max(1, v));
      drawCurve(ctx, plot, [1, 2, 3, 4, 5, 6].map((k) => [k, lg(3 ** k)]), INK.muted, 1.5, [5, 4]);
      drawCurve(ctx, plot, [1, 2, 3, 4, 5, 6].map((k) => [k, lg(ellenbergGijswijtBound(k))]), INK.proved, 2);
      const w = plot.width / 6 / 3;
      for (let k = 1; k <= 6; k++) {
        const x = plot.x(k);
        ctx.fillStyle = INK.data;
        ctx.fillRect(x - w - 1, plot.y(lg(KNOWN_MAX_CAPS[k])), w, plot.y(0) - plot.y(lg(KNOWN_MAX_CAPS[k])));
        if (k === n && best.length) {
          ctx.fillStyle = INK.field;
          ctx.fillRect(x + 1, plot.y(lg(best.length)), w, plot.y(0) - plot.y(lg(best.length)));
        }
        // The value sits inside its bar, clear of the curves that pass just above.
        ctx.save();
        ctx.font = FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = INK.background;
        ctx.fillText(String(KNOWN_MAX_CAPS[k]), x - w / 2 - 1, (plot.y(lg(KNOWN_MAX_CAPS[k])) + plot.y(0)) / 2);
        ctx.restore();
      }
      label(ctx, '3ⁿ', plot.x(6) - 4, plot.y(lg(729)) - 10, INK.dim, 'right');
      label(ctx, 'Ellenberg–Gijswijt', plot.x(1.6), plot.y(lg(ellenbergGijswijtBound(2))) - 26, INK.proved, 'left');
    },
    [n, best.length]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas ref={ref} className="h-[240px] w-full rounded" role="img" aria-label={`The ${3 ** n} points of F_3^${n} with the largest cap found so far, ${best.length} points, filled`} />
        <canvas ref={chart} className="h-[220px] w-full rounded" role="img" aria-label="Largest cap sizes on a log scale for n from 1 to 6, the Ellenberg–Gijswijt bound and 3 to the n" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={best.length} label={isExact ? (done ? 'largest cap (exact)' : 'largest so far') : 'largest found (a lower bound)'} tone="teal" />
          <DemoStat value={known} label="published maximum" tone="orange" />
          <DemoStat value={grouped(ellenbergGijswijtBound(n))} label="Ellenberg–Gijswijt bound" tone="emerald" />
          <DemoStat value={grouped(3 ** n)} label={`points in F_3^${n}`} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">n =</span>
          <OptionGroup
            aria-label="Dimension"
            options={NS.map((v) => ({ value: v, label: String(v) }))}
            value={n}
            onValueChange={(v) => {
              setN(v);
              setElapsed(0);
              setRunning(true);
            }}
          />
          {!isExact && (
            <>
              <ActionButton primary onClick={() => setRunning((r) => !r)}>
                {running ? 'Pause' : 'Search'}
              </ActionButton>
              <ActionButton
                onClick={() => {
                  heur.current = new CapLocalSearch(n, seed + 1);
                  setSeed((s) => s + 1);
                  setElapsed(0);
                }}
              >
                New start
              </ActionButton>
            </>
          )}
        </div>
        <Legend>
          <Key colour={INK.field}>cap found here</Key>
          <Key colour={INK.data}>published maximum</Key>
          <Key colour={INK.proved}>Ellenberg–Gijswijt bound</Key>
          <Key colour={INK.muted} dashed>
            all of 𝔽₃ⁿ
          </Key>
        </Legend>
        <CapCallout n={n} size={best.length} known={known} exact={isExact} done={done} seconds={elapsed / 1000} />
        <DemoNote>
          In 𝔽₃ⁿ three distinct points are on a line exactly when they add up to 0, so each pair in a cap rules out one third point. For n ≤ 3 a depth-first search
          over points in order, assuming (by symmetry) that the cap contains two given points and pruning when too few points remain, proves the maximum. For n = 4
          and 5 the search grows a cap greedily, then repeatedly removes a few points and regrows; anything it finds is a genuine cap, so it is a lower bound. The
          bound shown is 3 times the number of monomials with exponents in {'{'}0, 1, 2{'}'} and total degree at most 2n/3. Points of 𝔽₃ⁿ are drawn as nested 3 × 3
          grids, two coordinates per level.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function CapCallout({ n, size, known, exact, done, seconds }: { n: number; size: number; known: number; exact: boolean; done: boolean; seconds: number }) {
  if (exact && done)
    return (
      <DemoCallout tone="emerald">
        Searched to the end: the largest cap in 𝔽₃{superscript(n)} has {size} points, as published. {n === 3 ? 'Nine of 27 points, a third of the space.' : ''} The
        fraction a cap can occupy falls as n grows, and the Ellenberg–Gijswijt bound says it falls exponentially: at most about 2.756ⁿ of the 3ⁿ points.
      </DemoCallout>
    );
  if (exact) return <DemoCallout>Searching…</DemoCallout>;
  return (
    <DemoCallout tone={size >= known ? 'emerald' : 'violet'}>
      After {seconds.toFixed(1)} s the search has a cap of {size} points in 𝔽₃{superscript(n)}; the published maximum is {known}.{' '}
      {size >= known
        ? 'It has reached the maximum, but the search alone cannot tell: proving that nothing larger exists took a separate argument.'
        : 'Local search finds caps, but only an exhaustive search or a proof can show that none is larger.'}
    </DemoCallout>
  );
}
