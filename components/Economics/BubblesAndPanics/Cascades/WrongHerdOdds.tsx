'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { useCanvasDrag } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import { TINY, panel, scaler, series, useOnScreen, yTicks, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { cascadeOdds, majorityCorrect, simulateLines } from '@/lib/economics/bubbles-and-panics/cascades';
import { STATE } from '../shared/colors';

/**
 * How often does a herd go wrong, and how soon does it form? The left
 * panel plots the exact chance of a wrong cascade against the accuracy of
 * private signals, with simulated lines dropping in as dots to confirm it,
 * beside the much lower chance that a majority vote of twenty people's
 * signals would be wrong. Drag across it to pick an accuracy; the right
 * panel shows how quickly lines lock in at that accuracy.
 */

const HEIGHT = 340;
const GRID = Array.from({ length: 19 }, (_, i) => 0.525 + i * 0.025);
const POOL = 20;
const Q_MIN = 0.5;
const Q_MAX = 1;

export function WrongHerdOdds() {
  const [q, setQ] = useState(0.6);
  const [dots, setDots] = useState<{ q: number; wrong: number }[]>([]);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const boxRef = useRef<Box | null>(null);
  const odds = useMemo(() => cascadeOdds(q), [q]);

  const curves = useMemo(() => {
    const qs = Array.from({ length: 101 }, (_, i) => Q_MIN + 0.0005 + (i / 100) * (Q_MAX - Q_MIN - 0.001));
    return { wrong: qs.map((v) => cascadeOdds(v).wrong), pooled: qs.map((v) => 1 - majorityCorrect(v, POOL)) };
  }, []);

  // simulated dots arrive one accuracy at a time
  useAnimationFrame(() => {
    const i = dots.length;
    if (i >= GRID.length) return;
    const s = simulateLines(GRID[i], 600, 40, i + 1);
    setDots((d) => [...d, { q: GRID[i], wrong: s.wrong / 600 }]);
  }, visible && dots.length < GRID.length);

  const drag = useCanvasDrag((px) => {
    const b = boxRef.current;
    if (!b) return;
    const v = Q_MIN + ((px - b.x) / b.w) * (Q_MAX - Q_MIN);
    setQ(Math.round(Math.max(0.51, Math.min(0.99, v)) * 100) / 100);
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 560;
      const leftBox: Box = wide ? { x: 10, y: 10, w: width * 0.6 - 15, h: height - 20 } : { x: 10, y: 10, w: width - 20, h: height * 0.58 - 15 };
      const rightBox: Box = wide ? { x: width * 0.6 + 5, y: 10, w: width * 0.4 - 15, h: height - 20 } : { x: 10, y: height * 0.58, w: width - 20, h: height * 0.42 - 10 };
      const b = panel(ctx, leftBox, 'Chance a line herds on the wrong answer', { padLeft: 34, padBottom: 30 });
      boxRef.current = b;
      yTicks(ctx, b, [0, 0.25, 0.5], 0, 0.5, (v) => `${Math.round(v * 100)}%`);
      for (const v of [0.5, 0.6, 0.7, 0.8, 0.9, 1]) drawScreenText(ctx, `${Math.round(v * 100)}%`, b.x + ((v - Q_MIN) / (Q_MAX - Q_MIN)) * b.w, b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'accuracy of each private signal (q) →', b.x + b.w, b.y + b.h + 16, { color: ECON.muted, align: 'right', font: TINY });
      series(ctx, b, curves.pooled, 0, 0.5, { color: 'rgba(203, 213, 225, 0.7)', dash: [5, 4], width: 1.5 });
      series(ctx, b, curves.wrong, 0, 0.5, { color: STATE.B, width: 2.25, fill: 'rgba(244, 114, 182, 0.12)' });
      const sy = scaler(b, 0, 0.5);
      const sx = (v: number) => b.x + ((v - Q_MIN) / (Q_MAX - Q_MIN)) * b.w;
      for (const d of dots) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(sx(d.q), sy(d.wrong), 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      // current q
      const x = sx(q);
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(x, b.y);
      ctx.lineTo(x, b.y + b.h);
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = STATE.B;
      ctx.shadowBlur = 10;
      ctx.fillStyle = STATE.B;
      ctx.beginPath();
      ctx.arc(x, sy(odds.wrong), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawScreenText(ctx, 'cascade', b.x + b.w * 0.16, sy(cascadeOdds(0.58).wrong) - 16, { color: STATE.B, font: TINY });
      drawScreenText(ctx, `majority vote of ${POOL}`, b.x + b.w * 0.22, sy(1 - majorityCorrect(0.61, POOL)) + 4, { color: 'rgba(203, 213, 225, 0.8)', font: TINY });
      drawScreenText(ctx, '○ simulated', b.x + b.w, b.y - 14, { color: ECON.muted, align: 'right', font: TINY });
      // waiting time for a cascade
      const r = panel(ctx, rightBox, 'Chance no cascade has started yet', { padLeft: 34, padBottom: 26 });
      yTicks(ctx, r, [0, 0.5, 1], 0, 1, (v) => `${Math.round(v * 100)}%`);
      const n = 13;
      const bw = r.w / n;
      for (let k = 0; k < n; k++) {
        const v = odds.noneAfter(k);
        const h = v * r.h;
        ctx.fillStyle = k % 2 ? 'rgba(148, 163, 184, 0.35)' : 'rgba(253, 230, 138, 0.75)';
        ctx.fillRect(r.x + k * bw + 1, r.y + r.h - h, bw - 2, h);
        if (k % 2 === 0) drawScreenText(ctx, String(k), r.x + (k + 0.5) * bw, r.y + r.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      }
      drawScreenText(ctx, 'people so far →', r.x + r.w, r.y + r.h + 14, { color: ECON.muted, align: 'right', font: TINY });
    },
    [q, dots, curves, odds]
  );

  const pooled = 1 - majorityCorrect(q, POOL);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`With private signals right ${Math.round(q * 100)}% of the time, a line herds on the wrong answer with probability ${Math.round(
            odds.wrong * 100
          )}%, against ${(pooled * 100).toFixed(1)}% for a majority vote of ${POOL} signals.`}
          {...drag}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(odds.wrong * 100)}%`} label="lines that herd wrong" alarming />
          <DemoStat value={`${(pooled * 100).toFixed(1)}%`} label={`majority vote of ${POOL} wrong`} />
          <DemoStat value={`${Math.round(odds.noneAfter(6) * 100)}%`} label="still no cascade after 6 people" tone="amber" />
        </div>
        <DemoCallout>
          {q < 0.7 ? (
            <>
              With weak signals, {Math.round(odds.wrong * 100)}% of herds are wrong. The waste is the gap between the two curves: the
              information was there, spread across the line, but after the first few people nobody revealed theirs.
            </>
          ) : (
            <>
              Sharper signals make wrong herds rarer, but cascades form just as fast: two more guesses on one side than the
              other is always enough. Look at the bars: the chance of still learning halves, or faster, with every pair.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Accuracy of each private signal (q)" value={q} displayValue={`${Math.round(q * 100)}%`} min={0.51} max={0.99} step={0.01} onValueChange={setQ} />
        <DemoNote>
          Curve: q² ÷ (q² + (1 − q)²) subtracted from 1. Dots: 600 simulated lines of 40 people at each accuracy. A cascade
          can only start after an even number of people, so the odd bars repeat the even ones. Drag across the chart to change q.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
