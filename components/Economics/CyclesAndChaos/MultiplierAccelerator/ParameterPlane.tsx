'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, pointerPos, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FONT, TINY, panel, refLine, scaler, yTicks, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import {
  REGION_LABEL,
  characteristicRoots,
  classify,
  cyclePeriod,
  dominantModulus,
  oscillationBoundary,
  simulate,
  steadyState,
  type MARegion,
} from '@/lib/economics/cycles-and-chaos/multiplier-accelerator';
import { REGION_COLORS, withAlpha } from '../shared/colors';

/**
 * Samuelson's map. The plane of the accelerator v (across) and the
 * propensity to consume c (up) splits into four regions along two curves:
 * c = 4v/(1 + v)², where the roots turn complex and income starts to cycle,
 * and cv = 1, where deviations stop dying away. Drag the point and the
 * output path on the right redraws: government spending rises from 1 to 2
 * and income sets off for its new multiplier level, smoothly, in damped
 * waves, in growing waves, or straight up.
 */

const V_MAX = 5;
const PERIODS = 40;
const PRESETS: { c: number; v: number; label: string }[] = [
  { c: 0.5, v: 0, label: 'c 0.5, v 0' },
  { c: 0.5, v: 2, label: 'c 0.5, v 2' },
  { c: 0.6, v: 2, label: 'c 0.6, v 2' },
  { c: 0.8, v: 4, label: 'c 0.8, v 4' },
];

const CALLOUT: Record<MARegion, string> = {
  monotone:
    'Income climbs smoothly to its new level. Investment responds to rising consumption, but too weakly to overshoot.',
  damped:
    'Income overshoots, falls back, and overshoots again by less each time: a business cycle that dies away unless something keeps knocking the economy.',
  'explosive-oscillation':
    'Each boom is bigger than the last and each bust deeper. Firms invest heavily when consumption is rising and cut back hard when it slows, and the swings feed themselves.',
  explosive:
    'Income races away from equilibrium without ever turning round. In reality capacity limits and the floor of zero gross investment would stop it, as John Hicks argued in 1950.',
};

export function ParameterPlane() {
  const [c, setC] = useState(0.5);
  const [v, setV] = useState(1);
  const dragging = useRef(false);
  const planeBox = useRef<Box>({ x: 0, y: 0, w: 1, h: 1 });
  const shownRef = useRef(PERIODS);
  const [animating, setAnimating] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const region = classify(c, v);
  const path = simulate(c, v, PERIODS, { G: 2, initialIncome: steadyState(c, 1) });

  function set(nc: number, nv: number) {
    setC(Math.round(clamp(nc, 0.02, 0.98) * 100) / 100);
    setV(Math.round(clamp(nv, 0, V_MAX) * 20) / 20);
    shownRef.current = 0;
    setAnimating(true);
  }

  const plane = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const b = { x: 40, y: 12, w: width - 52, h: height - 46 };
      const sx = (vv: number) => b.x + (vv / V_MAX) * b.w;
      const sy = (cc: number) => b.y + b.h - cc * b.h;
      const cell = 4;
      for (let px = 0; px < b.w; px += cell)
        for (let py = 0; py < b.h; py += cell) {
          const vv = ((px + cell / 2) / b.w) * V_MAX;
          const cc = 1 - (py + cell / 2) / b.h;
          ctx.fillStyle = withAlpha(REGION_COLORS[classify(cc, vv)], 0.32);
          ctx.fillRect(b.x + px, b.y + py, cell, cell);
        }
      // boundary curves
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const vv = (i / 200) * V_MAX;
        const y = sy(oscillationBoundary(vv));
        if (i) ctx.lineTo(sx(vv), y);
        else ctx.moveTo(sx(vv), y);
      }
      ctx.stroke();
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const vv = 1 + (i / 200) * (V_MAX - 1);
        const y = sy(1 / vv);
        if (i) ctx.lineTo(sx(vv), y);
        else ctx.moveTo(sx(vv), y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      // labels
      const lab = (text: string, vv: number, cc: number, r: MARegion) => drawScreenText(ctx, text, sx(vv), sy(cc), { color: REGION_COLORS[r], align: 'center', baseline: 'middle', font: FONT });
      lab('smooth', 0.35, 0.82, 'monotone');
      lab('damped cycles', 1.6, 0.28, 'damped');
      lab('explosive cycles', 3.6, 0.42, 'explosive-oscillation');
      lab('runaway', 3.8, 0.88, 'explosive');
      drawScreenText(ctx, 'cv = 1', sx(4.6), sy(1 / 4.6) - 4, { color: ECON.text, align: 'center', baseline: 'bottom', font: TINY });
      // axes
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w, b.h);
      for (let t = 0; t <= V_MAX; t++) drawScreenText(ctx, String(t), sx(t), b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      for (const t of [0, 0.25, 0.5, 0.75, 1]) drawScreenText(ctx, String(t), b.x - 5, sy(t), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      drawScreenText(ctx, 'accelerator v →', b.x + b.w, b.y + b.h + 18, { color: ECON.text, align: 'right', font: TINY });
      ctx.save();
      ctx.translate(12, b.y + b.h / 2);
      ctx.rotate(-Math.PI / 2);
      drawScreenText(ctx, 'propensity to consume c →', 0, 0, { color: ECON.text, align: 'center', baseline: 'middle', font: TINY });
      ctx.restore();
      // the point
      ctx.save();
      ctx.shadowColor = REGION_COLORS[region];
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(sx(v), sy(c), 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = REGION_COLORS[region];
      ctx.lineWidth = 3;
      ctx.stroke();
      planeBox.current = b;
    },
    [c, v, region]
  );

  const pathCanvas = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const target = steadyState(c, 2);
      const old = steadyState(c, 1);
      const lo = 0;
      const hi = Math.max(target * 1.8, 4);
      const b = panel(ctx, { x: 6, y: 6, w: width - 12, h: height - 12 }, 'Income after government spending doubles', { padLeft: 34, padBottom: 18 });
      const step = hi > 40 ? 20 : hi > 16 ? 5 : hi > 8 ? 2 : 1;
      const ticks: number[] = [];
      for (let t = 0; t <= hi; t += step) ticks.push(t);
      yTicks(ctx, b, ticks, lo, hi, (x) => String(x));
      refLine(ctx, b, target, lo, hi, ECON.equilibrium, `new level ${target.toFixed(1)}`);
      refLine(ctx, b, old, lo, hi, ECON.muted, `old ${old.toFixed(1)}`);
      const map = scaler(b, lo, hi);
      const n = Math.floor(shownRef.current);
      const px = (t: number) => b.x + (t / PERIODS) * b.w;
      const color = REGION_COLORS[region];
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(px(0), map(old));
      for (let t = 0; t < n; t++) ctx.lineTo(px(t + 1), map(path[t].Y));
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.25;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.fillStyle = color;
      for (let t = 0; t < n; t++) {
        ctx.beginPath();
        ctx.arc(px(t + 1), map(path[t].Y), 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      const escaped = path.findIndex((p) => p.Y > hi || p.Y < lo);
      if (escaped >= 0 && escaped < n)
        drawScreenText(ctx, `off the chart from period ${escaped + 1}`, b.x + 8, b.y + 4, { color, font: TINY });
      drawScreenText(ctx, `${PERIODS} periods`, b.x + b.w, b.y + b.h + 3, { color: ECON.muted, align: 'right', font: TINY });
    },
    [c, v, region]
  );

  useAnimationFrame((dt) => {
    shownRef.current = Math.min(PERIODS, shownRef.current + dt * 30);
    if (shownRef.current >= PERIODS) setAnimating(false);
    pathCanvas.redraw();
  }, animating && visible);

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const b = planeBox.current;
    set(1 - (py - b.y) / b.h, ((px - b.x) / b.w) * V_MAX);
  };

  const roots = characteristicRoots(c, v);
  const period = cyclePeriod(c, v);
  const fmtRoot = (r: { re: number; im: number }) => (r.im === 0 ? r.re.toFixed(2) : `${r.re.toFixed(2)} ${r.im < 0 ? '−' : '+'} ${Math.abs(r.im).toFixed(2)}i`);

  return (
    <DemoFrame>
      <div ref={wrapRef} className="grid gap-px bg-border sm:grid-cols-2">
        <canvas
          ref={plane.canvasRef}
          tabIndex={0}
          className="block h-[300px] w-full cursor-crosshair touch-none bg-[#0a0a1a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-[320px]"
          role="img"
          aria-label={`The parameter plane with the point at accelerator ${v.toFixed(2)} and propensity to consume ${c.toFixed(2)}: ${REGION_LABEL[region]}. Arrow keys move the point.`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setFromPointer(e);
          }}
          onPointerMove={(e) => dragging.current && setFromPointer(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          onKeyDown={(e) => {
            const dv = e.key === 'ArrowLeft' ? -0.05 : e.key === 'ArrowRight' ? 0.05 : 0;
            const dc = e.key === 'ArrowDown' ? -0.01 : e.key === 'ArrowUp' ? 0.01 : 0;
            if (!dv && !dc) return;
            e.preventDefault();
            set(c + dc, v + dv);
          }}
        />
        <canvas
          ref={pathCanvas.canvasRef}
          className="block h-[260px] w-full bg-[#0a0a1a] sm:h-[320px]"
          role="img"
          aria-label={`Income path over ${PERIODS} periods after government spending rises from 1 to 2: ${REGION_LABEL[region].toLowerCase()}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={REGION_LABEL[region]} label="region" tone={region === 'monotone' ? 'emerald' : region === 'damped' ? 'cyan' : region === 'explosive' ? 'rose' : 'fuchsia'} />
          <DemoStat value={`${fmtRoot(roots[0])}${roots[0].im === 0 ? `, ${fmtRoot(roots[1])}` : ''}`} label={roots[0].im === 0 ? 'characteristic roots' : 'characteristic roots (± pair)'} />
          <DemoStat value={dominantModulus(c, v).toFixed(2)} label="size of the largest root (above 1 grows)" alarming={dominantModulus(c, v) > 1} />
          <DemoStat value={Number.isFinite(period) ? `${period.toFixed(1)} periods` : 'no cycle'} label="length of one cycle" />
        </div>
        <DemoCallout>{CALLOUT[region]}</DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Samuelson’s 1939 examples</span>
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => set(p.c, p.v)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          Drag the point or focus the map and use the arrow keys. Income starts at rest at its old multiplier level, G/(1 − c)
          with G = 1, and government spending doubles in period 1. Samuelson’s second example sits exactly on the line cv = 1,
          where the cycles neither grow nor shrink.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
