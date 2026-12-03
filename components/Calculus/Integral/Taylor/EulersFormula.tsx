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
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  INK,
  clear,
  drawArrow,
  drawAxes,
  drawFunction,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { eulerPartialSums } from '@/lib/calculus/taylor';
import { MathText } from '@/components/shared/MathText';

/**
 * Euler’s formula built term by term. The series eᶻ = ∑ zᵏ/k! with z = iθ
 * gives terms (iθ)ᵏ/k!: each is the previous one turned a quarter turn
 * anticlockwise and scaled by θ/k. Laid head to tail they make a squared-off
 * spiral that closes in on the point (cos θ, sin θ) of the unit circle. The
 * even terms are real and add up the cosine series; the odd terms are
 * imaginary and add up the sine series, compared on the right.
 */

const N_MAX = 40;
const HEIGHT = 440;
const REAL = '#34d399'; // even terms: the cosine series
const IMAG = '#a78bfa'; // odd terms: the sine series

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n: number) => String(n).split('').map((d) => SUB[+d]).join('');

function fmt(v: number, d = 4): string {
  if (!Number.isFinite(v)) return '∞';
  if (v !== 0 && Math.abs(v) < 1e-4) return v.toExponential(1).replace('-', '−');
  return v.toFixed(d).replace('-', '−');
}

function complexText(re: number, im: number): string {
  const r = Math.abs(re) < 5e-5 ? 0 : re;
  const i = Math.abs(im) < 5e-5 ? 0 : im;
  return `${fmt(r, 3)} ${i < 0 ? '−' : '+'} ${fmt(Math.abs(i), 3)}i`;
}

const TERM_LABELS = ['1', 'iθ', '−θ²/2!', '−iθ³/3!', 'θ⁴/4!', 'iθ⁵/5!', '−θ⁶/6!'];

export function EulersFormula() {
  const [theta, setTheta] = useState(Math.PI);
  const [m, setM] = useState(4); // terms shown; the fractional part grows the next vector
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(false);

  const n = Math.floor(m);
  const frac = m - n;
  const sums = useMemo(() => eulerPartialSums(theta, N_MAX), [theta]);
  const [sr, si] = sums[n];
  const target: [number, number] = [Math.cos(theta), Math.sin(theta)];
  const err = Math.hypot(sr - target[0], si - target[1]);
  let nextTerm = 1;
  for (let k = 1; k <= n + 1; k++) nextTerm *= Math.abs(theta) / k;

  useAnimationFrame((dt) => {
    setM((v) => {
      const speed = v < 8 ? 1.2 : 3;
      const next = Math.min(N_MAX, v + dt * speed);
      if (next >= N_MAX) setPlaying(false);
      return next;
    });
  }, playing);

  // a box holding every partial sum for this θ, so the view stays still while terms are added
  const box = useMemo(() => {
    if (zoom) return { xMin: -1.6, xMax: 1.6, yMin: -1.4, yMax: 1.4 };
    let [x0, x1, y0, y1] = [-1.15, 1.15, -1.15, 1.15];
    for (const [x, y] of sums) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    const pad = 0.08 * Math.max(x1 - x0, y1 - y0);
    return { xMin: x0 - pad, xMax: x1 + pad, yMin: y0 - pad, yMax: y1 + pad };
  }, [sums, zoom]);

  const plane = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const view = makeView(box, width, height, { equal: true, pad: 6 });
      drawAxes(ctx, view, { xLabel: 'Re', yLabel: 'Im' });
      // unit circle and the angle θ
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(view.sx(0), view.sy(0), view.scaleX, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(view.sx(0), view.sy(0), Math.min(28, view.scaleX * 0.3), 0, -theta, theta > 0);
      ctx.stroke();
      drawSegment(ctx, view, 0, 0, target[0], target[1], { color: 'rgba(253, 230, 138, 0.5)', width: 1.25, dash: [4, 3] });

      // the chain of terms, glowing
      const pts = sums;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.12)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(view.sx(0), view.sy(0));
      for (let k = 0; k <= n; k++) ctx.lineTo(view.sx(pts[k][0]), view.sy(pts[k][1]));
      ctx.stroke();
      ctx.restore();
      const drawTerm = (k: number, scale: number) => {
        const [x0, y0] = k === 0 ? [0, 0] : pts[k - 1];
        const [x1, y1] = pts[k];
        const ex = x0 + (x1 - x0) * scale;
        const ey = y0 + (y1 - y0) * scale;
        drawArrow(ctx, view, x0, y0, ex, ey, { color: k % 2 === 0 ? REAL : IMAG, width: k < 8 ? 2.4 : 1.6, head: k < 8 ? 9 : 6 });
        const len = Math.hypot(ex - x0, ey - y0) * view.scaleX;
        if (k < TERM_LABELS.length && len > 34) {
          const mx = view.sx((x0 + ex) / 2);
          const my = view.sy((y0 + ey) / 2);
          // put the label on the outside of the turn
          const nx = -(ey - y0);
          const ny = ex - x0;
          const l = Math.hypot(nx, ny) || 1;
          drawScreenText(ctx, TERM_LABELS[k], mx - (nx / l) * 14, my + (ny / l) * 14, {
            color: k % 2 === 0 ? REAL : IMAG,
            align: 'center',
            baseline: 'middle',
            font: '12px ui-serif, Georgia, serif',
          });
        }
      };
      for (let k = 0; k <= n; k++) drawTerm(k, 1);
      if (frac > 0.01 && n < N_MAX) drawTerm(n + 1, frac);

      drawPoint(ctx, view, target[0], target[1], { color: INK.highlight, r: 6, hollow: true });
      drawPoint(ctx, view, sr, si, { color: INK.white, r: 4.5 });
      drawScreenText(ctx, `e^(iθ) = cos θ + i sin θ`, 10, 8, { color: INK.highlight });
      drawScreenText(ctx, `S${sub(n)} = ${complexText(sr, si)}`, 10, 26, { color: INK.white });
      drawScreenText(ctx, 'real terms (cos series)', width - 10, 8, { color: REAL, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, 'imaginary terms (sin series)', width - 10, 24, { color: IMAG, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [sums, n, frac, theta, box, sr, si]
  );

  const series = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const half = Math.floor(height / 2);
      const panels: { y0: number; label: string; target: (t: number) => number; part: 0 | 1; color: string }[] = [
        { y0: 0, label: `Re S${sub(n)} = 1 − θ²/2! + θ⁴/4! − …   vs   cos θ`, target: Math.cos, part: 0, color: REAL },
        { y0: half, label: `Im S${sub(n)} = θ − θ³/3! + θ⁵/5! − …   vs   sin θ`, target: Math.sin, part: 1, color: IMAG },
      ];
      for (const p of panels) {
        ctx.save();
        ctx.translate(0, p.y0);
        ctx.beginPath();
        ctx.rect(0, 0, width, half);
        ctx.clip();
        const view = makeView({ xMin: -0.3, xMax: 2 * Math.PI + 0.3, yMin: -2.4, yMax: 2.4 }, width, half);
        drawAxes(ctx, view, { piTicks: true, xLabel: 'θ' });
        drawFunction(ctx, view, p.target, { color: 'rgba(248, 250, 252, 0.7)', width: 1.6, dash: [5, 4] });
        const partial = (t: number) => {
          let tr = 1;
          let ti = 0;
          let s = 0;
          for (let k = 0; k <= n; k++) {
            if (k > 0) {
              const r = (-ti * t) / k;
              ti = (tr * t) / k;
              tr = r;
            }
            s += p.part === 0 ? tr : ti;
          }
          return s;
        };
        drawFunction(ctx, view, partial, { color: p.color, width: 2.4, samples: 400 });
        drawSegment(ctx, view, theta, view.yMin, theta, view.yMax, { color: INK.highlight, width: 1, dash: [3, 3] });
        drawPoint(ctx, view, theta, p.target(theta), { color: INK.highlight, r: 4.5, hollow: true });
        const v = p.part === 0 ? sr : si;
        if (Math.abs(v) < 2.4) drawPoint(ctx, view, theta, v, { color: p.color, r: 4 });
        drawScreenText(ctx, p.label, 10, 6, { color: p.color, font: '11px ui-sans-serif, system-ui, sans-serif' });
        ctx.restore();
      }
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, half + 0.5);
      ctx.lineTo(width, half + 0.5);
      ctx.stroke();
    },
    [n, theta, sr, si]
  );

  const converged = err < 1e-6;
  const callout = (() => {
    if (converged && Math.abs(theta - Math.PI) < 1e-9)
      return `The spiral has closed in on −1: e^(iπ) = −1, or e^(iπ) + 1 = 0, tying together e, i, π, 1 and 0.`;
    if (converged) return `After ${n + 1} terms the partial sum sits within ${err.toExponential(1)} of (cos θ, sin θ). Each new term is a quarter turn from the last and shrinks by θ/k.`;
    if (nextTerm > 1) return `The terms are still growing: the next has length θ^${n + 1}/${n + 1}! = ${fmt(nextTerm, 3)}. Once k passes θ they shrink, and the spiral starts to close.`;
    return `The next term has length ${fmt(nextTerm, 4)}, and the partial sum is ${fmt(err, 4)} from the target. Keep adding terms.`;
  })();

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={plane.canvasRef}
          role="img"
          aria-label={`The first ${n + 1} terms of the series for e to the i theta laid head to tail, spiralling toward cos theta plus i sin theta for theta = ${theta.toFixed(2)}`}
          className="block w-full"
          style={{ height: HEIGHT }}
        />
        <canvas
          ref={series.canvasRef}
          role="img"
          aria-label="The real part of the partial sum against cos theta, and the imaginary part against sin theta"
          className="block h-[340px] w-full border-t md:h-[440px] md:border-l md:border-t-0"
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={complexText(sr, si)} label={`S${sub(n)}, the sum of ${n + 1} terms`} />
          <DemoStat value={complexText(target[0], target[1])} label={<MathText>{'e^(iθ) = cos θ + i sin θ'}</MathText>} />
          <DemoStat value={fmt(err, 6)} label={<MathText>{'distance |Sₙ − e^(iθ)|'}</MathText>} />
          <DemoStat value={fmt(nextTerm, 6)} label={`next term |θ|ⁿ⁺¹/(n + 1)!`} />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="θ" value={theta} min={0} max={2 * Math.PI} step={0.01} onValueChange={setTheta} displayValue={`${theta.toFixed(2)} = ${(theta / Math.PI).toFixed(2)}π`} />
          <LabeledSlider label="last term n" value={n} min={0} max={N_MAX} step={1} onValueChange={(v) => { setPlaying(false); setM(v); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && m >= N_MAX) setM(0);
              setPlaying((v) => !v);
            }}
          >
            {playing ? 'Pause' : 'Add terms'}
          </ActionButton>
          <ActionButton onClick={() => { setTheta(Math.PI); setM(0); setPlaying(true); }}>θ = π</ActionButton>
          <ActionButton onClick={() => setTheta(Math.PI / 2)}>θ = π/2</ActionButton>
          <ActionButton onClick={() => setTheta(1)}>θ = 1</ActionButton>
          <ActionButton onClick={() => setTheta(2 * Math.PI)}>θ = 2π</ActionButton>
          <ToggleButton pressed={zoom} onPressedChange={setZoom}>Zoom to the circle</ToggleButton>
        </div>
        <DemoNote>
          Multiplying by i turns a complex number a quarter turn anticlockwise, so iθ·(previous term)/k is the previous
          arrow rotated 90° and scaled by θ/k. For large θ the early terms grow before they shrink (the biggest is near
          k = θ), which is why the spiral for θ = 2π swings far out before it comes home.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
