'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { ECONOMIES, fitGravity, illustrativeTrade } from '@/lib/economics/economic-geography/gravity';
import { SMALL_FONT, TINY_FONT, num } from '../shared/map';

/**
 * How economists measure θ. Every pair of 22 economies is a point: its
 * distance along the bottom, and its trade divided by the product of the two
 * GDPs up the side, both on log scales. If the gravity equation holds, the
 * points scatter around a line of slope −θ, and least squares recovers it.
 * The trade numbers here are generated from the equation itself, with
 * random noise for everything it leaves out, so you can see how well the
 * fit finds the θ that made them.
 */

const HEIGHT = 400;

export function FitTheGravity() {
  const [theta, setTheta] = useState(1);
  const [noise, setNoise] = useState(0.6);
  const [seed, setSeed] = useState(1962);
  const [hover, setHover] = useState<number | null>(null);
  const mapRef = useRef<{ X: (d: number) => number; Y: (v: number) => number } | null>(null);

  const pairs = useMemo(() => illustrativeTrade(theta, noise, seed), [theta, noise, seed]);
  const fit = useMemo(() => fitGravity(pairs), [pairs]);
  // trade per unit of GDP × GDP, so size drops out and only distance remains
  const points = pairs.map((p) => ({ ...p, y: Math.log10(p.trade / (ECONOMIES[p.i].gdp * ECONOMIES[p.j].gdp)), x: Math.log10(p.distance) }));
  const yMin = Math.min(...points.map((p) => p.y)) - 0.3;
  const yMax = Math.max(...points.map((p) => p.y)) + 0.3;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const left = 50;
      const right = width - 14;
      const top = 30;
      const bottom = height - 32;
      const x0 = Math.log10(250);
      const x1 = Math.log10(20000);
      const X = (lx: number) => left + ((lx - x0) / (x1 - x0)) * (right - left);
      const Y = (ly: number) => bottom - ((ly - yMin) / (yMax - yMin)) * (bottom - top);
      mapRef.current = { X, Y };
      for (const d of [300, 1000, 3000, 10000]) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.moveTo(X(Math.log10(d)), top);
        ctx.lineTo(X(Math.log10(d)), bottom);
        ctx.stroke();
        drawScreenText(ctx, d >= 1000 ? `${d / 1000}k km` : `${d} km`, X(Math.log10(d)), bottom + 4, { color: ECON.muted, align: 'center', font: TINY_FONT });
      }
      for (let v = Math.ceil(yMin); v <= yMax; v++) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.moveTo(left, Y(v));
        ctx.lineTo(right, Y(v));
        ctx.stroke();
        drawScreenText(ctx, `10${v < 0 ? '⁻' : ''}${String(Math.abs(v)).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])}`, left - 4, Y(v), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
      }
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.lineTo(left, bottom);
      ctx.lineTo(right, bottom);
      ctx.stroke();
      // the true line (dashed) and the fitted one (gold); the intercept is in natural logs
      const meanSize = points.reduce((s, p) => s + Math.log(ECONOMIES[p.i].gdp * ECONOMIES[p.j].gdp), 0) / points.length;
      const fitted = (lx: number) => (fit.constant + (fit.size - 1) * meanSize - fit.theta * (lx * Math.LN10 - Math.log(1000))) / Math.LN10;
      const truth = (lx: number) => (-theta * (lx * Math.LN10 - Math.log(1000))) / Math.LN10;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(X(x0), Y(truth(x0)));
      ctx.lineTo(X(x1), Y(truth(x1)));
      ctx.stroke();
      ctx.setLineDash([]);
      points.forEach((p, k) => {
        ctx.beginPath();
        ctx.arc(X(p.x), Y(p.y), k === hover ? 5 : 2.8, 0, 2 * Math.PI);
        ctx.fillStyle = k === hover ? '#f8fafc' : 'rgba(45, 212, 191, 0.75)';
        ctx.fill();
      });
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(X(x0), Y(fitted(x0)));
      ctx.lineTo(X(x1), Y(fitted(x1)));
      ctx.stroke();
      if (hover !== null) {
        const p = points[hover];
        drawScreenText(ctx, `${ECONOMIES[p.i].name} – ${ECONOMIES[p.j].name}, ${Math.round(p.distance).toLocaleString('en-US')} km`, X(p.x) + 8, Y(p.y) - 6, { color: ECON.text, baseline: 'bottom', font: SMALL_FONT });
      }
      drawScreenText(ctx, 'trade ÷ (GDP × GDP), log scale', left + 4, 8, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, `gold: fitted slope −${num(fit.theta, 2)} · dashed: true slope −${num(theta, 2)}`, right, 8, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, 'distance between capitals (log scale)', right, bottom + 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [points, fit, hover, theta]
  );

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const m = mapRef.current;
    if (!m) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    let best: number | null = null;
    let bestD = 14;
    points.forEach((p, k) => {
      const d = Math.hypot(m.X(p.x) - x, m.Y(p.y) - y);
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    setHover(best);
  };

  const err = fit.theta - theta;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Scatter plot of ${points.length} country pairs: trade per unit of GDP against distance, log scales. Fitted distance elasticity ${num(fit.theta, 2)}, true value ${num(theta, 2)}.`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(fit.theta, 2)} label="fitted distance elasticity θ" tone="amber" />
          <DemoStat value={num(fit.size, 2)} label="fitted size elasticity (true: 1)" />
          <DemoStat value={`${Math.round(fit.r2 * 100)}%`} label="of the variation in log trade explained (R²)" tone="teal" />
          <DemoStat value={points.length} label="country pairs" />
        </div>
        <DemoCallout>
          {noise < 0.05 ? (
            <>No noise: every point sits exactly on the line and the fit recovers θ = {num(theta, 2)} perfectly. Real data are never this tidy.</>
          ) : (
            <>
              Through the scatter, least squares estimates θ = {num(fit.theta, 2)}, {Math.abs(err) < 0.1 ? 'close to' : 'some way off'} the
              true {num(theta, 2)}, and explains {Math.round(fit.r2 * 100)}% of the variation in log trade. Real gravity regressions
              typically explain well over half, which is why it is often called the most successful empirical relationship in
              international economics.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="True distance elasticity θ" value={theta} displayValue={num(theta, 2)} min={0.2} max={2} step={0.05} onValueChange={setTheta} />
          <LabeledSlider label="Noise: everything gravity leaves out" value={noise} displayValue={num(noise, 2)} min={0} max={1.5} step={0.05} tone="rose" onValueChange={setNoise} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed(seed + 1)}>Draw new noise</ActionButton>
        </div>
        <DemoNote>
          Illustrative data: trade for each pair is generated as GDP × GDP / distance<sup>θ</sup> times a random lognormal factor (the
          noise slider sets its standard deviation in natural logs), using the same 22 economies as the map. The regression is
          log trade = c + β log(GDP × GDP) − θ log distance. Hover over a point to see the pair.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
