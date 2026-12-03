'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, panel, pct, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { GOODWIN_DEFAULTS, equilibrium, orbitPeriod, trajectory, type GoodwinParams } from '@/lib/economics/cycles-and-chaos/goodwin';
import { EMPLOYMENT, FUCHSIA, WAGES, withAlpha } from '../shared/colors';

/**
 * Who sets the centre of the cycle? On the left, the wage Phillips curve:
 * how fast wages rise at each employment rate. On the right, the cycle it
 * produces, with a ghost of the default economy. Goodwin's surprise is that
 * the two sides of the labour market control different coordinates: wage
 * bargaining (the Phillips curve) moves only the average employment rate,
 * while technology and thrift (productivity growth, the capital–output
 * ratio) move only the average wage share. Over a full cycle the averages
 * equal the centre, a property of all Lotka–Volterra orbits.
 */

const V_RANGE: [number, number] = [0.55, 1.05];
const U_RANGE: [number, number] = [0.6, 1.02];

function orbitFor(p: GoodwinParams) {
  const e = equilibrium(p);
  const start = { u: e.u - 0.06, v: e.v };
  const T = orbitPeriod(start, p, 0.01);
  return { e, T, points: trajectory(start, p, T, 0.02) };
}

export function BargainingPower() {
  /** wage growth when everyone is employed: the height of the Phillips curve */
  const [push, setPush] = useState(GOODWIN_DEFAULTS.rho - GOODWIN_DEFAULTS.gamma);
  const [alpha, setAlpha] = useState(GOODWIN_DEFAULTS.alpha);
  const [sigma, setSigma] = useState(GOODWIN_DEFAULTS.sigma);
  // stronger bargaining lifts the whole curve: wages grow faster at every employment rate
  const p: GoodwinParams = { ...GOODWIN_DEFAULTS, gamma: GOODWIN_DEFAULTS.rho - push, alpha, sigma };
  const base = useMemo(() => orbitFor(GOODWIN_DEFAULTS), []);
  const now = orbitFor(p);
  const mean = (key: 'u' | 'v') => now.points.slice(1).reduce((a, s) => a + s[key], 0) / (now.points.length - 1);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 620;
      const leftW = narrow ? width - 16 : Math.round(width * 0.4);
      const curveBox: Box = narrow ? { x: 8, y: 8, w: leftW, h: 190 } : { x: 8, y: 8, w: leftW, h: height - 16 };
      const planeBox: Box = narrow ? { x: 8, y: 206, w: width - 16, h: height - 214 } : { x: leftW + 16, y: 8, w: width - leftW - 24, h: height - 16 };
      // Phillips curve
      const c = panel(ctx, curveBox, 'Wage growth at each employment rate', { padLeft: 36, padBottom: 22 });
      const vx = (v: number) => c.x + ((v - V_RANGE[0]) / (V_RANGE[1] - V_RANGE[0])) * c.w;
      const gLo = -0.1;
      const gHi = 0.12;
      const gy = (g: number) => c.y + c.h - ((g - gLo) / (gHi - gLo)) * c.h;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.moveTo(c.x, gy(0));
      ctx.lineTo(c.x + c.w, gy(0));
      ctx.stroke();
      for (const g of [-0.05, 0, 0.05, 0.1]) drawScreenText(ctx, `${(g * 100).toFixed(0)}%`, c.x - 4, gy(g), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      for (const v of [0.6, 0.8, 1]) drawScreenText(ctx, pct(v), vx(v), c.y + c.h + 3, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'employment rate →', c.x + c.w, c.y + c.h + 12, { color: EMPLOYMENT, align: 'right', font: TINY });
      const line = (pp: GoodwinParams, color: string, width: number, dash: number[] = []) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(c.x, c.y, c.w, c.h);
        ctx.clip();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(vx(V_RANGE[0]), gy(-pp.gamma + pp.rho * V_RANGE[0]));
        ctx.lineTo(vx(V_RANGE[1]), gy(-pp.gamma + pp.rho * V_RANGE[1]));
        ctx.stroke();
        ctx.restore();
      };
      line(GOODWIN_DEFAULTS, 'rgba(226, 232, 240, 0.3)', 1.25, [4, 4]);
      line(p, FUCHSIA, 2.25);
      // productivity growth: real wages rise at the same pace as output per worker at the centre
      ctx.strokeStyle = withAlpha(WAGES, 0.7);
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(c.x, gy(alpha));
      ctx.lineTo(c.x + c.w, gy(alpha));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'productivity growth', c.x + 4, gy(alpha) - 2, { color: WAGES, baseline: 'bottom', font: TINY });
      ctx.fillStyle = ECON.equilibrium;
      ctx.beginPath();
      ctx.arc(vx(now.e.v), gy(alpha), 4, 0, Math.PI * 2);
      ctx.fill();
      drawScreenText(ctx, 'centre', vx(now.e.v) + 6, gy(alpha) + 4, { color: ECON.equilibrium, font: TINY });
      // phase plane
      const b = panel(ctx, planeBox, 'The cycle', { padLeft: 36, padBottom: 22 });
      const sx = (v: number) => b.x + ((v - V_RANGE[0]) / (V_RANGE[1] - V_RANGE[0])) * b.w;
      const sy = (u: number) => b.y + b.h - ((u - U_RANGE[0]) / (U_RANGE[1] - U_RANGE[0])) * b.h;
      for (const v of [0.6, 0.7, 0.8, 0.9, 1]) drawScreenText(ctx, pct(v), sx(v), b.y + b.h + 3, { color: ECON.muted, align: 'center', font: TINY });
      for (const u of [0.7, 0.8, 0.9, 1]) drawScreenText(ctx, pct(u), b.x - 4, sy(u), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      drawScreenText(ctx, 'employment rate →', b.x + b.w, b.y + b.h + 12, { color: EMPLOYMENT, align: 'right', font: TINY });
      drawScreenText(ctx, '↑ wage share', b.x + 4, b.y + 2, { color: WAGES, font: TINY });
      const loop = (pts: { u: number; v: number }[], color: string, w: number, dash: number[] = []) => {
        ctx.save();
        ctx.beginPath();
        ctx.rect(b.x, b.y, b.w, b.h);
        ctx.clip();
        ctx.beginPath();
        pts.forEach((s, i) => (i ? ctx.lineTo(sx(s.v), sy(s.u)) : ctx.moveTo(sx(s.v), sy(s.u))));
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.setLineDash(dash);
        ctx.stroke();
        ctx.restore();
      };
      loop(base.points, 'rgba(226, 232, 240, 0.3)', 1.25, [4, 4]);
      loop(now.points, FUCHSIA, 2.25);
      for (const [e, color] of [
        [base.e, 'rgba(226, 232, 240, 0.5)'],
        [now.e, ECON.equilibrium],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx(e.v) - 5, sy(e.u));
        ctx.lineTo(sx(e.v) + 5, sy(e.u));
        ctx.moveTo(sx(e.v), sy(e.u) - 5);
        ctx.lineTo(sx(e.v), sy(e.u) + 5);
        ctx.stroke();
      }
      drawScreenText(ctx, 'dashed: the default economy', b.x + b.w - 4, b.y + 2, { color: ECON.muted, align: 'right', font: TINY });
    },
    [push, alpha, sigma]
  );

  const shift = now.e.v - base.e.v;
  const uShift = now.e.u - base.e.u;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block h-[560px] w-full min-[620px]:h-[340px]"
        role="img"
        aria-label={`Phillips curve with wages growing ${pct(push)} a year at full employment, and the resulting Goodwin cycle, centred at ${pct(now.e.v, 1)} employment and a ${pct(now.e.u, 1)} wage share.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={pct(mean('v'), 1)} label="average employment over a cycle" tone="cyan" />
          <DemoStat value={pct(mean('u'), 1)} label="average wage share over a cycle" tone="orange" />
          <DemoStat value={`${now.T.toFixed(1)} years`} label="length of one cycle" />
          <DemoStat value={pct(now.e.v, 1)} label="centre’s employment rate" tone="amber" />
        </div>
        <DemoCallout>
          {Math.abs(shift) > 0.005 && Math.abs(uShift) < 0.002
            ? `Bargaining changed average employment by ${(shift * 100).toFixed(1)} points and left the average wage share exactly where it was. When wages rise faster at every employment rate the profit squeeze arrives sooner, so the economy cycles round a lower employment rate, and the reverse when workers are weaker.`
            : Math.abs(uShift) > 0.002
              ? `The average wage share moved by ${(uShift * 100).toFixed(1)} points. It is fixed by technology and growth, 1 − σ(α + β): the economy must save and invest enough to equip a growing, ever more productive workforce, and profits are its only source of saving.`
              : 'Raise the Phillips curve, as if workers bargained harder, and watch which way the centre moves. Then change productivity growth or the capital–output ratio.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Bargaining: wage growth at full employment" value={push} min={0.05} max={0.25} step={0.005} displayValue={pct(push, 1)} onValueChange={setPush} tone="fuchsia" />
          <LabeledSlider label="Productivity growth, α" value={alpha} min={0.01} max={0.05} step={0.001} displayValue={pct(alpha, 1)} onValueChange={setAlpha} tone="orange" />
          <LabeledSlider label="Capital–output ratio, σ" value={sigma} min={2} max={4} step={0.05} displayValue={sigma.toFixed(2)} onValueChange={setSigma} tone="orange" />
        </div>
        <DemoNote>
          Bargaining shifts the Phillips curve up or down without changing its slope, so wages grow faster or slower at every
          employment rate. Averages are taken over one full orbit, started 6 points of wage share below the
          centre. Labour-force growth stays at 2%.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
