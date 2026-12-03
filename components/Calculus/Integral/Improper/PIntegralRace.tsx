'use client';

import React, { useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { pIntegralNearZero, pIntegralTail, pNearZeroLimit, pTailLimit } from '@/lib/calculus/improper';
import { MathText } from '@/components/shared/MathText';

/**
 * The p-integrals, the yardstick for every improper integral. Push the right
 * end R out to 10⁸ and watch the area under x⁻ᵖ from 1 to R: it levels off
 * at 1/(p − 1) when p > 1 and climbs for ever when p ≤ 1 (at p = 1 like
 * ln R). Switch to the region between 0 and 1 and the verdict flips: the
 * spike at 0 has finite area exactly when p < 1.
 */

const HEIGHT = 460;
const MAX_EXP = 8;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow10 = (e: number) => `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map((d) => SUP[+d]).join('')}`;

type Mode = 'tail' | 'spike';

function big(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  if (Math.abs(v) < 1e5) return v.toFixed(4);
  const e = Math.floor(Math.log10(v));
  return `${(v / 10 ** e).toFixed(2)}×${pow10(e)}`;
}

export function PIntegralRace() {
  const [p, setP] = useState(2);
  const [k, setK] = useState(2); // log₁₀ R, or log₁₀(1/ε)
  const [mode, setMode] = useState<Mode>('tail');
  const [playing, setPlaying] = useState(false);

  const R = 10 ** k;
  const eps = 10 ** -k;
  const area = mode === 'tail' ? pIntegralTail(p, R) : pIntegralNearZero(p, eps);
  const limit = mode === 'tail' ? pTailLimit(p) : pNearZeroLimit(p);
  const converges = Number.isFinite(limit);
  const f = (x: number) => x ** -p;

  useAnimationFrame((dt) => {
    setK((v) => {
      const next = Math.min(MAX_EXP, v + dt * 1.1);
      if (next >= MAX_EXP) setPlaying(false);
      return next;
    });
  }, playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const topH = Math.round(height * 0.5);
      const botH = height - topH;
      clear(ctx, { width, height });

      // ---- top: the region itself
      const box = mode === 'tail'
        ? { xMin: -0.3, xMax: 10.5, yMin: -0.12, yMax: 1.55 }
        : { xMin: -0.08, xMax: 1.6, yMin: -0.6, yMax: 9 };
      const view = makeView(box, width, topH);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, topH);
      ctx.clip();
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'x⁻ᵖ' });
      const from = mode === 'tail' ? 1 : Math.max(eps, 1e-6);
      const to = mode === 'tail' ? Math.min(R, box.xMax) : 1;
      // gradient: fade toward the infinite end
      const grad = mode === 'tail'
        ? ctx.createLinearGradient(view.sx(1), 0, view.sx(box.xMax), 0)
        : ctx.createLinearGradient(0, view.sy(1), 0, 0);
      grad.addColorStop(0, 'rgba(129, 140, 248, 0.55)');
      grad.addColorStop(1, 'rgba(129, 140, 248, 0.04)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(view.sx(from), view.sy(0));
      const steps = 300;
      for (let i = 0; i <= steps; i++) {
        // log spacing near the spike, linear in the tail
        const x = mode === 'tail' ? from + ((to - from) * i) / steps : from * (to / from) ** (i / steps);
        ctx.lineTo(view.sx(x), clamp(view.sy(f(x)), -10, topH));
      }
      ctx.lineTo(view.sx(to), view.sy(0));
      ctx.closePath();
      ctx.fill();
      drawFunction(ctx, view, f, { from: 0.004, color: INK.f, width: 2.4 });
      if (mode === 'tail') {
        if (R <= box.xMax) {
          drawSegment(ctx, view, R, 0, R, f(R), { color: INK.white, width: 1.5 });
          drawScreenText(ctx, `R = ${R.toFixed(2)}`, view.sx(R) + 4, view.sy(f(R)) - 18, { color: INK.white });
        } else {
          drawScreenText(ctx, `→ R = ${k >= 5 ? pow10(Math.round(k)) : Math.round(R).toLocaleString('en-US')}`, width - 8, view.sy(0) - 22, { color: INK.white, align: 'right' });
        }
      } else {
        if (eps * view.scaleX > 2) {
          drawSegment(ctx, view, eps, 0, eps, Math.min(f(eps), box.yMax), { color: INK.white, width: 1.5 });
        }
        drawScreenText(ctx, `ε = ${eps >= 0.01 ? eps.toFixed(3) : pow10(-Math.round(k))}`, view.sx(1) + 8, 8, { color: INK.white });
      }
      ctx.restore();

      // ---- bottom: area so far against log R
      ctx.save();
      ctx.translate(0, topH);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, 0, width, botH);
      const yMax = converges ? clamp(limit * 1.35, 3, 14) : 10;
      const chart = makeView({ xMin: -0.3, xMax: MAX_EXP + 0.3, yMin: -yMax * 0.08, yMax }, width, botH);
      ctx.beginPath();
      ctx.rect(0, 0, width, botH);
      ctx.clip();
      drawAxes(ctx, chart, { labels: false });
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let e = 0; e <= MAX_EXP; e++) {
        ctx.fillText(mode === 'tail' ? pow10(e) : pow10(-e), chart.sx(e), chart.sy(0) + 4);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let y = 2; y < yMax; y += yMax > 8 ? 4 : 2) ctx.fillText(String(y), chart.sx(0) + 4, chart.sy(y));
      if (converges) {
        drawSegment(ctx, chart, chart.xMin, limit, chart.xMax, limit, { color: INK.good, dash: [6, 4], width: 1.5 });
        drawScreenText(ctx, `limit ${limit.toFixed(3)}`, width - 8, chart.sy(limit) - 16, { color: INK.good, align: 'right' });
      }
      const A = (e: number) => (mode === 'tail' ? pIntegralTail(p, 10 ** e) : pIntegralNearZero(p, 10 ** -e));
      drawFunction(ctx, chart, A, { from: 0, to: MAX_EXP, color: 'rgba(129, 140, 248, 0.35)', width: 1.5 });
      drawFunction(ctx, chart, A, { from: 0, to: k, color: INK.areaStrong, width: 3 });
      const ay = chart.sy(Math.min(area, yMax * 1.2));
      ctx.beginPath();
      ctx.arc(chart.sx(k), clamp(ay, 4, botH), 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = INK.white;
      ctx.fill();
      drawScreenText(ctx, mode === 'tail' ? 'area from 1 to R, against R (log scale)' : 'area from ε to 1, against ε (log scale)', 10, 8, { color: INK.areaStrong });
      ctx.restore();
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, topH + 0.5);
      ctx.lineTo(width, topH + 0.5);
      ctx.stroke();
    },
    [p, k, mode]
  );

  const verdict = (() => {
    if (mode === 'tail') {
      if (p > 1) return `p = ${p.toFixed(2)} > 1: the tail thins out fast enough. The area creeps up to 1/(p − 1) = ${limit.toFixed(3)} and never passes it.`;
      if (Math.abs(p - 1) < 1e-9) return `p = 1: the area is ln R, which passes every bound, but slowly. Even R = 10⁸ gives only ${Math.log(1e8).toFixed(1)}.`;
      return `p = ${p.toFixed(2)} < 1: the curve thins out too slowly. The area grows like R^(1 − p)/(1 − p) without bound.`;
    }
    if (p < 1) return `p = ${p.toFixed(2)} < 1: the spike at 0 is infinitely tall but thin enough. The area tends to 1/(1 − p) = ${limit.toFixed(3)}.`;
    if (Math.abs(p - 1) < 1e-9) return 'p = 1: the area from ε to 1 is ln(1/ε), unbounded. The same curve diverges at both ends.';
    return `p = ${p.toFixed(2)} > 1: the spike is too fat. The area from ε to 1 grows like ε^(1 − p)/(p − 1) without bound.`;
  })();

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Top: the region under x to the minus ${p.toFixed(2)}. Bottom: its area as the limit is pushed out.`}
        className="block w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <OptionGroup<Mode>
          aria-label="Which end is infinite"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 'tail', label: '∫ from 1 to ∞ (a long tail)' },
            { value: 'spike', label: '∫ from 0 to 1 (a tall spike)' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={big(area)} label={mode === 'tail' ? `∫ from 1 to R of x⁻ᵖ dx` : '∫ from ε to 1 of x⁻ᵖ dx'} />
          <DemoStat value={converges ? limit.toFixed(4) : '∞'} label="the limit" />
          <DemoStat value={converges ? 'converges' : 'diverges'} label="verdict" alarming={!converges} />
          <DemoStat value={converges ? big(limit - area) : '∞'} label="still missing" />
        </div>
        <DemoCallout><MathText>{verdict}</MathText></DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="p" value={p} min={0.1} max={3} step={0.05} onValueChange={(v) => setP(Math.round(v * 100) / 100)} displayValue={p.toFixed(2)} />
          <LabeledSlider
            label={mode === 'tail' ? 'R (log scale)' : 'ε (log scale)'}
            value={k}
            min={0}
            max={MAX_EXP}
            step={0.01}
            onValueChange={(v) => {
              setPlaying(false);
              setK(v);
            }}
            displayValue={mode === 'tail' ? big(R) : eps >= 0.001 ? eps.toFixed(4) : `${(eps / 10 ** Math.floor(Math.log10(eps))).toFixed(2)}×${pow10(Math.floor(Math.log10(eps)))}`}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && k >= MAX_EXP) setK(0);
              setPlaying((v) => !v);
            }}
          >
            {playing ? 'Pause' : mode === 'tail' ? 'Push R to 10⁸' : 'Shrink ε to 10⁻⁸'}
          </ActionButton>
          <ActionButton onClick={() => setP(1)}>p = 1</ActionButton>
        </div>
        <DemoNote>
          Areas come from the antiderivative: (R<sup>1 − p</sup> − 1)/(1 − p) and (1 − ε<sup>1 − p</sup>)/(1 − p), or ln R and
          ln(1/ε) at p = 1. The upper plot shows only the first stretch of the region; the shading fades toward the
          infinite end, which never fits on any screen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
