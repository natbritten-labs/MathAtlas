'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend, SimButtons } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { ELKIES_HALL, hallPair, hallSearch, type HallPair } from '@/lib/abc/powers';
import { INK, drawAxes, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Cubes near squares: for every x up to X, the square y² nearest x³, scored by √x / |x³ − y²|.
 * Hall's conjecture (weak form) says the score grows more slowly than any power of x. The search
 * runs in slices, and Elkies's record from lattice reduction is plotted for scale.
 */

const MIN_RATIO = 0.25;
const EXP_MAX = 7;
const SLICE = 20_000;
const ELKIES = hallPair(BigInt(ELKIES_HALL.x), BigInt(ELKIES_HALL.y));

export function HallSearch() {
  const [exp, setExp] = useState(6);
  const X = Math.round(10 ** exp);
  const [found, setFound] = useState<HallPair[]>([]);
  const [reached, setReached] = useState(2);
  const [running, setRunning] = useState(false);
  const reachedRef = useRef(2);

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const batch: HallPair[] = [];
      let r = reachedRef.current;
      while (r < X && performance.now() - start < budgetMs) {
        const to = Math.min(X, r + SLICE);
        batch.push(...hallSearch(r, to, MIN_RATIO));
        r = to;
      }
      reachedRef.current = r;
      setReached(r);
      if (batch.length) setFound((f) => [...f, ...batch]);
      if (r >= X) setRunning(false);
      return r < X;
    },
    running,
    { budgetMs: 12 },
  );

  const reset = () => {
    setRunning(false);
    reachedRef.current = 2;
    setReached(2);
    setFound([]);
  };

  const top = useMemo(() => [...found].sort((u, v) => v.ratio - u.ratio).slice(0, 6), [found]);
  const best = top[0];

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 16.5], [-0.7, 1.9], { left: 44, right: 12, top: 12, bottom: 38 });
      drawAxes(ctx, plot, [0, 2, 4, 6, 8, 10, 12, 14, 16], [-0.5, 0, 0.5, 1, 1.5], {
        xLabel: 'log₁₀ x',
        fmtY: (v) => (Math.round(10 ** v * 10) / 10).toString(),
      });
      // y-axis is log scale: ratio 1 line.
      ctx.strokeStyle = INK.conjecture;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(0));
      ctx.lineTo(plot.left + plot.width, plot.y(0));
      ctx.stroke();
      ctx.setLineDash([]);
      // searched range
      ctx.fillStyle = INK.cSoft;
      ctx.fillRect(plot.left, plot.top, plot.x(Math.log10(Math.max(2, reached))) - plot.left, plot.height);
      for (const p of found) {
        const lx = Math.log10(Number(p.x));
        const ly = Math.log10(p.ratio);
        if (ly < -0.7) continue;
        ctx.fillStyle = p.ratio >= 1 ? INK.hit : INK.c;
        ctx.beginPath();
        ctx.arc(plot.x(lx), plot.y(ly), p.ratio >= 1 ? 4 : 2.2, 0, 2 * Math.PI);
        ctx.fill();
      }
      const ex = plot.x(Math.log10(Number(ELKIES.x)));
      const ey = plot.y(Math.log10(ELKIES.ratio));
      ctx.fillStyle = INK.data;
      ctx.beginPath();
      ctx.arc(ex, ey, 5.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Elkies', ex - 8, ey + 4);
    },
    [found, reached],
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="w-full" style={{ height: 260 }} aria-label="Score √x / |x³ − y²| against x" />
      <DemoControls>
        <LabeledSlider
          label="Search x up to X"
          value={exp}
          min={3}
          max={EXP_MAX}
          step={1}
          onValueChange={(v) => {
            setExp(Math.round(v));
            reset();
          }}
          displayValue={`X = 10^${exp}`}
        />
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && reachedRef.current >= X) reset();
            setRunning((r) => !r);
          }}
          onStep={() => {
            const to = Math.min(X, reachedRef.current + SLICE);
            const batch = hallSearch(reachedRef.current, to, MIN_RATIO);
            reachedRef.current = to;
            setReached(to);
            if (batch.length) setFound((f) => [...f, ...batch]);
          }}
          onReset={reset}
          resetLabel="Clear"
        />
        <Legend>
          <Key colour={INK.c}>score at least 0.25</Key>
          <Key colour={INK.hit}>score above 1</Key>
          <Key colour={INK.data}>Elkies’s record (score 46.6)</Key>
          <Key colour={INK.conjecture} dashed>
            score 1
          </Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={grouped(Math.max(0, reached - 2))} label="values of x searched" />
          <DemoStat value={found.filter((p) => p.ratio >= 1).length} label="with score above 1" tone="emerald" />
          <DemoStat value={best ? best.ratio.toFixed(3) : '—'} label="best score so far" />
        </div>
        {top.length > 0 && (
          <div className="overflow-x-auto rounded-lg border p-2 font-mono text-xs">
            {top.map((p) => (
              <div key={String(p.x)} className="whitespace-nowrap">
                {grouped(p.x)}³ − {grouped(p.y)}² = {p.k.toString().replace('-', '−')}{' '}
                <span className="text-muted-foreground">score {p.ratio.toFixed(3)}</span>
              </div>
            ))}
          </div>
        )}
        <HallCallout best={best} reached={reached} X={X} />
        <DemoNote>
          For each x the nearest square to x³ is found exactly with BigInt arithmetic; perfect squares x, where x³ is itself a square, are
          skipped. The vertical axis is logarithmic. Elkies’s point, x ≈ 5.85 × 10¹⁵, is far beyond what a browser can search one x at a
          time: he found it with lattice reduction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function HallCallout({ best, reached, X }: { best: HallPair | undefined; reached: number; X: number }) {
  if (!best) return <DemoCallout>Press Play to look for cubes that sit unusually close to squares.</DemoCallout>;
  const done = reached >= X;
  return (
    <DemoCallout tone={best.ratio >= 1 ? 'emerald' : 'violet'}>
      Best so far: {grouped(best.x)}³ and {grouped(best.y)}² differ by only {best.k.toString().replace('-', '')}, where √x is about{' '}
      {Math.round(Math.sqrt(Number(best.x)))}, so the score is {best.ratio.toFixed(3)}.
{' '}
      {done
        ? 'Scores above 1 are rare and the best ones creep up very slowly, consistent with the weak Hall conjecture, which abc implies: |x³ − y²| is at least x^(1/2 − ε) for large x.'
        : 'The search is still running.'}
    </DemoCallout>
  );
}
