'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { gravityFlow } from '@/lib/economics/economic-geography/gravity';
import { SMALL_FONT, TINY_FONT, num } from '../shared/map';
import { logLogFrame } from '../Zipf/logLog';

/**
 * Newton's law, with economies for planets. Two countries sit on a line;
 * drag either one, or change their sizes, and watch the stream of cargo
 * ships between them swell and thin. On the right, trade against distance on
 * log–log axes is a straight line of slope −θ, and the current pair is the
 * glowing dot sliding along it. Doubling either economy doubles trade;
 * doubling the distance divides it by 2^θ.
 */

const HEIGHT = 330;
const D_MIN = 300;
const D_MAX = 20000;
const BASE = gravityFlow(1, 1, 1, 1);

export function PullApart() {
  const [gdpA, setGdpA] = useState(4);
  const [gdpB, setGdpB] = useState(2);
  const [distance, setDistance] = useState(1500);
  const [theta, setTheta] = useState(1);
  const time = useRef(0);
  const layout = useRef<{ x0: number; x1: number } | null>(null);
  const drag = useRef(false);

  const trade = gravityFlow(gdpA, gdpB, distance / 1000, theta);
  const rel = trade / BASE;
  // map distance to separation on screen, log scale so both short and long distances fit
  const sep = (d: number) => (Math.log(d) - Math.log(D_MIN)) / (Math.log(D_MAX) - Math.log(D_MIN));

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = '#060612';
      ctx.fillRect(0, 0, width, height);
      // a starfield
      for (let k = 0; k < 70; k++) {
        const x = ((k * 97.13) % 1) * width;
        const y = ((k * 57.71) % 1) * height;
        ctx.fillStyle = `rgba(226, 232, 240, ${0.15 + ((k * 13) % 7) / 20})`;
        ctx.fillRect(x, y, 1.2, 1.2);
      }
      const cy = height / 2;
      const xA = 70;
      const xMax = width - 70;
      const xB = xA + 40 + sep(distance) * (xMax - xA - 40);
      layout.current = { x0: xA + 40, x1: xMax };
      const rA = 10 + Math.sqrt(gdpA) * 10;
      const rB = 10 + Math.sqrt(gdpB) * 10;
      // ships both ways: count and brightness rise with the flow
      const n = Math.round(clamp(4 + Math.log2(rel + 1) * 5, 2, 48));
      for (let k = 0; k < n; k++) {
        const dir = k % 2;
        const u = (time.current * 0.25 + k / n) % 1;
        const x = dir ? xB - rB - (xB - rB - xA - rA) * u : xA + rA + (xB - rB - xA - rA) * u;
        const lane = dir ? -8 : 8;
        const y = cy + lane + Math.sin(u * Math.PI) * lane * 3;
        ctx.fillStyle = dir ? 'rgba(244, 114, 182, 0.85)' : 'rgba(253, 230, 138, 0.9)';
        ctx.beginPath();
        ctx.moveTo(x + (dir ? -4 : 4), y);
        ctx.lineTo(x + (dir ? 3 : -3), y - 2.5);
        ctx.lineTo(x + (dir ? 3 : -3), y + 2.5);
        ctx.closePath();
        ctx.fill();
      }
      const planet = (x: number, r: number, color: string, label: string) => {
        const g = ctx.createRadialGradient(x - r * 0.35, cy - r * 0.35, r * 0.1, x, cy, r);
        g.addColorStop(0, '#f8fafc');
        g.addColorStop(0.35, color);
        g.addColorStop(1, 'rgba(10, 10, 26, 0.9)');
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(x, cy, r, 0, 2 * Math.PI);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        drawScreenText(ctx, label, x, cy + r + 8, { color, align: 'center', font: SMALL_FONT });
      };
      planet(xA, rA, '#fbbf24', `A: $${num(gdpA, 1)}T`);
      planet(xB, rB, '#f472b6', `B: $${num(gdpB, 1)}T`);
      drawScreenText(ctx, `${Math.round(distance).toLocaleString('en-US')} km`, (xA + xB) / 2, cy - 44, { color: ECON.text, align: 'center', font: SMALL_FONT });
      drawScreenText(ctx, 'drag B', width - 10, height - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [gdpA, gdpB, distance, theta]
  );

  useAnimationFrame((dt) => {
    time.current += dt;
    redraw();
  }, true);

  const { canvasRef: plotRef } = useCanvas(
    (ctx, width, height) => {
      // x: distance in km; y: trade relative to two $1T economies 1,000 km apart
      const f = logLogFrame(ctx, width, height, { maxRank: D_MAX / D_MIN, minSize: 1e-3, maxSize: 1e3, sizeLabel: (v) => (v >= 1 ? String(v) : v.toString()) });
      const X = (d: number) => f.X(d / D_MIN);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(f.left - 1, f.bottom + 1, width, height - f.bottom);
      drawScreenText(ctx, 'distance (log scale)', f.right, f.bottom + 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
      for (const d of [300, 1000, 3000, 10000]) drawScreenText(ctx, d >= 1000 ? `${d / 1000}k km` : `${d} km`, X(d), f.bottom + 4, { color: ECON.muted, align: 'center', font: TINY_FONT });
      // the gravity line for these two economies, and lines for other θ
      for (const t of [0, 0.5, 1, 1.5, 2]) {
        if (Math.abs(t - theta) < 1e-6) continue;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(X(D_MIN), f.Y(clamp(gravityFlow(gdpA, gdpB, D_MIN / 1000, t) / BASE, 1e-3, 1e3)));
        ctx.lineTo(X(D_MAX), f.Y(clamp(gravityFlow(gdpA, gdpB, D_MAX / 1000, t) / BASE, 1e-3, 1e3)));
        ctx.stroke();
      }
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k <= 60; k++) {
        const d = D_MIN * Math.pow(D_MAX / D_MIN, k / 60);
        const y = f.Y(clamp(gravityFlow(gdpA, gdpB, d / 1000, theta) / BASE, 1e-3, 1e3));
        if (k) ctx.lineTo(X(d), y);
        else ctx.moveTo(X(d), y);
      }
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = '#f8fafc';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(X(distance), f.Y(clamp(rel, 1e-3, 1e3)), 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.restore();
      drawScreenText(ctx, `trade (log scale), slope −θ = −${num(theta, 2)}`, f.left + 4, f.top - 18, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'grey: θ = 0, ½, 1, 1½, 2', f.right, f.top - 4, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [gdpA, gdpB, distance, theta]
  );

  const pointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const l = layout.current;
    if (!l) return;
    const r = e.currentTarget.getBoundingClientRect();
    const u = clamp((e.clientX - r.left - l.x0) / (l.x1 - l.x0), 0, 1);
    setDistance(Math.round(D_MIN * Math.pow(D_MAX / D_MIN, u)));
  };

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={canvasRef}
          className="block w-full cursor-ew-resize touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Two economies of $${gdpA} trillion and $${gdpB} trillion, ${Math.round(distance)} km apart, with ships between them.`}
          onPointerDown={(e) => {
            drag.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer(e);
          }}
          onPointerMove={(e) => drag.current && pointer(e)}
          onPointerUp={() => (drag.current = false)}
          onPointerCancel={() => (drag.current = false)}
        />
        <canvas ref={plotRef} className="block w-full border-t md:border-l md:border-t-0" style={{ height: HEIGHT }} role="img" aria-label={`Trade against distance on log–log axes: a straight line with slope minus ${num(theta, 2)}.`} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={rel >= 10 ? num(rel, 0) : num(rel, 2)} label="trade, relative to two $1T economies 1,000 km apart" tone="amber" />
          <DemoStat value={`× ${num(Math.pow(2, -theta), 2)}`} label="trade if the distance doubles" tone="rose" />
          <DemoStat value="× 2" label="trade if either economy doubles" tone="emerald" />
          <DemoStat value={`${Math.round(distance).toLocaleString('en-US')} km`} label="apart" />
        </div>
        <DemoCallout>
          {theta === 0 ? (
            <>With θ = 0 distance does not matter at all, and the line on the right is flat. That is the world before transport costs, and not one we have ever seen.</>
          ) : (
            <>
              Trade ∝ GDP<sub>A</sub> × GDP<sub>B</sub> ÷ distance<sup>{num(theta, 2)}</sup>. On log–log axes that is a straight line, which is how the
              relationship was spotted: plot real trade flows this way and they line up, with a slope near −1. That is the
              pattern Jan Tinbergen found in 1962.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="GDP of A ($ trillion)" value={gdpA} displayValue={`$${num(gdpA, 1)}T`} min={0.2} max={20} step={0.1} tone="amber" onValueChange={setGdpA} />
          <LabeledSlider label="GDP of B ($ trillion)" value={gdpB} displayValue={`$${num(gdpB, 1)}T`} min={0.2} max={20} step={0.1} tone="fuchsia" onValueChange={setGdpB} />
          <LabeledSlider label="Distance (km)" value={Math.round(sep(distance) * 1000)} displayValue={`${Math.round(distance).toLocaleString('en-US')} km`} min={0} max={1000} step={1} onValueChange={(v) => setDistance(Math.round(D_MIN * Math.pow(D_MAX / D_MIN, v / 1000)))} />
          <LabeledSlider label="Distance elasticity θ" value={theta} displayValue={num(theta, 2)} min={0} max={2} step={0.05} onValueChange={setTheta} />
        </div>
        <DemoNote>
          Illustrative economies. The distance slider moves on a log scale, like the gap between the planets, so short and
          intercontinental distances both fit. The grey lines show the same pair under other values of θ.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
