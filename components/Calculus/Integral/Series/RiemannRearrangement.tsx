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
} from '@/components/shared/DemoControls';
import {
  INK,
  clamp,
  clear,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { rearrange, rearrangeSquares, rearrangementRatio } from '@/lib/calculus/series';

/**
 * Riemann’s rearrangement theorem, live. The alternating harmonic series
 * 1 − 1/2 + 1/3 − 1/4 + … converges to ln 2, but only conditionally: its
 * positive terms alone sum to ∞ and so do its negative terms. So pick any
 * target T and greedily add unused positive terms 1, 1/3, 1/5, … while the
 * sum is at most T, and unused negative terms −1/2, −1/4, … while it is
 * above. The sum zig-zags across T with ever smaller swings and converges to
 * it, and every term is used exactly once. The strip below applies the same
 * order of signs to 1 − 1/4 + 1/9 − …, which converges absolutely: its sum
 * stays π²/12 whatever the order.
 */

const HEIGHT = 460;
const MAX_STEPS = 20_000;
const SQ_SUM = Math.PI ** 2 / 12;

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow10 = (e: number) => (e === 0 ? '1' : e === 1 ? '10' : `10${String(e).split('').map((d) => SUP[+d]).join('')}`);

/** A log-scale step axis: x = log₁₀(step). */
function stepTicks(ctx: CanvasRenderingContext2D, view: PlotView, y: number) {
  ctx.fillStyle = INK.muted;
  ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (let e = 0; e <= view.xMax; e++) {
    const px = view.sx(e);
    ctx.fillRect(px, y - 3, 1, 3);
    ctx.fillText(pow10(e), px, y - 4);
  }
}

export function RiemannRearrangement() {
  const [target, setTarget] = useState(1.5);
  const [count, setCount] = useState(60);
  const [playing, setPlaying] = useState(false);

  const plan = useMemo(() => rearrange(target, MAX_STEPS), [target]);
  const squares = useMemo(() => rearrangeSquares(plan.signs), [plan]);
  const natural = useMemo(() => {
    const out = new Float64Array(MAX_STEPS);
    let s = 0;
    for (let i = 0; i < MAX_STEPS; i++) {
      s += (i % 2 ? -1 : 1) / (i + 1);
      out[i] = s;
    }
    return out;
  }, []);

  const steps = Math.max(1, Math.min(MAX_STEPS, Math.round(count)));
  let pos = 0;
  let neg = 0;
  for (let i = 0; i < steps; i++) {
    if (plan.signs[i] > 0) pos++;
    else neg++;
  }
  const sum = plan.sums[steps - 1];
  const sqSum = squares[steps - 1];

  useAnimationFrame((dt) => {
    setCount((c) => {
      const next = Math.max(c + 1, c * (1 + dt * 1.4));
      if (next >= MAX_STEPS) {
        setPlaying(false);
        return MAX_STEPS;
      }
      return next;
    });
  }, playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const topH = Math.round(height * 0.56);
      const stripH = Math.round(height * 0.18);
      const botH = height - topH - stripH;
      const xMax = Math.max(1, Math.log10(steps));
      const lx = (i: number) => Math.log10(i + 1); // step index i (0-based) → log₁₀(step number)

      // ---- the zig-zag
      const lo = Math.min(target, Math.LN2, 0) - 0.35;
      const hi = Math.max(target, Math.LN2, 1) + 0.35;
      const view = makeView({ xMin: -0.08 * xMax, xMax: xMax * 1.04, yMin: lo, yMax: hi }, width, topH);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, topH);
      ctx.clip();
      // y grid
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let y = Math.ceil(lo * 2) / 2; y <= hi; y += 0.5) {
        const py = Math.round(view.sy(y)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
        ctx.stroke();
        ctx.fillText(String(y).replace('-', '−'), 4, py - 7);
      }
      stepTicks(ctx, view, topH);
      drawSegment(ctx, view, view.xMin, Math.LN2, view.xMax, Math.LN2, { color: 'rgba(52, 211, 153, 0.55)', width: 1.25, dash: [4, 4] });
      drawSegment(ctx, view, view.xMin, target, view.xMax, target, { color: INK.highlight, width: 1.5, dash: [7, 4] });
      drawScreenText(ctx, `T = ${target.toFixed(3)}`, width - 8, view.sy(target) - 18, { color: INK.highlight, align: 'right' });
      drawScreenText(ctx, 'ln 2, the usual order', width - 8, view.sy(Math.LN2) + (target > Math.LN2 ? 4 : -18), {
        color: INK.good, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif',
      });
      // the usual order, faint
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let i = 0; i < steps; i++) {
        const px = view.sx(lx(i));
        const py = view.sy(natural[i]);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      // the rearranged sums, glowing, coloured by the sign of the step
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineWidth = 2;
      let prevX = view.sx(0);
      let prevY = view.sy(0);
      const stride = Math.max(1, Math.floor(steps / 4000));
      for (let i = 0; i < steps; i += stride) {
        const j = Math.min(steps - 1, i + stride - 1);
        const px = view.sx(lx(j));
        const py = clamp(view.sy(plan.sums[j]), -10, topH + 10);
        ctx.strokeStyle = plan.signs[j] > 0 ? 'rgba(56, 189, 248, 0.9)' : 'rgba(244, 114, 182, 0.9)';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(px, py);
        ctx.stroke();
        prevX = px;
        prevY = py;
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      ctx.arc(prevX, prevY, 4.5, 0, 2 * Math.PI);
      ctx.fillStyle = INK.white;
      ctx.fill();
      drawScreenText(ctx, 'rearranged partial sums (step number on a log scale)', 10, 8, { color: INK.text });
      drawScreenText(ctx, '+ odd terms 1/(2k − 1)', 10, 26, { color: INK.f, font: '11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, '− even terms 1/(2k)', 150, 26, { color: INK.df, font: '11px ui-sans-serif, system-ui, sans-serif' });
      ctx.restore();

      // ---- which terms have been used
      ctx.save();
      ctx.translate(0, topH);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, 0, width, stripH);
      const cells = Math.max(20, Math.min(100, Math.floor((width - 70) / 6)));
      const cw = (width - 70) / cells;
      const rowH = (stripH - 16) / 2;
      for (const [row, used, color, label] of [
        [0, pos, INK.f, '+1/(2k−1)'],
        [1, neg, INK.df, '−1/(2k)'],
      ] as const) {
        const y = 8 + row * rowH;
        drawScreenText(ctx, label, 6, y + rowH / 2, { color, baseline: 'middle', font: '10px ui-sans-serif, system-ui, sans-serif' });
        for (let c = 0; c < cells; c++) {
          ctx.fillStyle = c < used ? color : 'rgba(148, 163, 184, 0.14)';
          ctx.globalAlpha = c < used ? 0.85 : 1;
          ctx.fillRect(64 + c * cw, y + 2, Math.max(1, cw - 1), rowH - 4);
        }
        ctx.globalAlpha = 1;
        if (used > cells) {
          drawScreenText(ctx, `+${used - cells}`, width - 4, y + rowH / 2, { align: 'right', baseline: 'middle', color, font: '10px ui-sans-serif, system-ui, sans-serif' });
        }
      }
      ctx.restore();

      // ---- the absolutely convergent contrast
      ctx.save();
      ctx.translate(0, topH + stripH);
      let lo2 = 0.6;
      let hi2 = 1.05;
      for (let i = 0; i < steps; i++) {
        lo2 = Math.min(lo2, squares[i]);
        hi2 = Math.max(hi2, squares[i]);
      }
      const v2 = makeView({ xMin: view.xMin, xMax: view.xMax, yMin: lo2 - 0.05, yMax: hi2 + 0.12 }, width, botH);
      ctx.beginPath();
      ctx.rect(0, 0, width, botH);
      ctx.clip();
      drawSegment(ctx, v2, v2.xMin, SQ_SUM, v2.xMax, SQ_SUM, { color: INK.good, width: 1.25, dash: [5, 4] });
      ctx.strokeStyle = INK.ddf;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      for (let i = 0; i < steps; i += stride) {
        const px = v2.sx(lx(i));
        const py = clamp(v2.sy(squares[i]), -5, botH + 5);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.stroke();
      drawScreenText(ctx, 'same order of signs for 1 − 1/4 + 1/9 − …: always π²/12', 10, 6, { color: INK.ddf, font: '11px ui-sans-serif, system-ui, sans-serif' });
      ctx.restore();
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, topH + 0.5);
      ctx.lineTo(width, topH + 0.5);
      ctx.moveTo(0, topH + stripH + 0.5);
      ctx.lineTo(width, topH + stripH + 0.5);
      ctx.stroke();
    },
    [plan, squares, natural, steps, target, pos, neg]
  );

  const ratio = neg > 0 ? pos / neg : Infinity;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`The alternating harmonic series rearranged to approach ${target.toFixed(3)}: after ${steps} terms the sum is ${sum.toFixed(5)}`}
        className="block w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${pos} + ${neg}`} label="positive + negative terms used" />
          <DemoStat value={sum.toFixed(6)} label="current sum" />
          <DemoStat value={Math.abs(sum - target).toExponential(2)} label="distance to T" />
          <DemoStat value={sqSum.toFixed(6)} label={`absolutely convergent: π²/12 = ${SQ_SUM.toFixed(6)}`} tone="amber" />
        </div>
        <DemoCallout>
          {`After ${steps.toLocaleString('en-US')} terms the sum is within ${Math.abs(sum - target).toPrecision(2)} of ${target.toFixed(3)}. `}
          It never runs out of terms in either direction because 1 + 1/3 + 1/5 + … and 1/2 + 1/4 + … both diverge, and
          each crossing of T overshoots by at most the last term used, which shrinks to 0. The first {pos} odd and first{' '}
          {neg} even denominators are all used, none twice. Positives are taken {Number.isFinite(ratio) ? ratio.toFixed(2) : '∞'} times
          as often as negatives, heading for e<sup>2T</sup>/4 = {rearrangementRatio(target).toFixed(2)}.
        </DemoCallout>
        <LabeledSlider
          label="Target sum T"
          value={target}
          min={-2}
          max={3.2}
          step={0.01}
          onValueChange={(v) => {
            setTarget(v);
          }}
          displayValue={target.toFixed(3)}
        />
        <LabeledSlider
          label="Terms used (log scale)"
          value={Math.log10(steps)}
          min={0}
          max={Math.log10(MAX_STEPS)}
          step={0.01}
          onValueChange={(v) => {
            setPlaying(false);
            setCount(10 ** v);
          }}
          displayValue={steps.toLocaleString('en-US')}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (playing) {
                setPlaying(false);
                return;
              }
              setCount(1);
              setPlaying(true);
            }}
          >
            {playing ? 'Pause' : 'Rearrange from the start'}
          </ActionButton>
          <ActionButton onClick={() => setTarget(Math.PI)}>T = π</ActionButton>
          <ActionButton onClick={() => setTarget(Math.LN2)}>T = ln 2</ActionButton>
          <ActionButton onClick={() => setTarget(0)}>T = 0</ActionButton>
          <ActionButton onClick={() => setTarget(-1)}>T = −1</ActionButton>
        </div>
        <DemoNote>
          The greedy rule takes a positive term when the sum is at most T and a negative term when it is above. With
          positives and negatives in the fixed ratio p : q, the rearranged sum is ln 2 + ½ ln(p/q), which is where
          e<sup>2T</sup>/4 comes from. Sums are plotted at most 4000 points at a time.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
