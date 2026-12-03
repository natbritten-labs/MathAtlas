'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { INK, clear, drawScreenText, makeView, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { DOUBLINGS, empiricalOrder, errorSeries, type QuadratureRule } from '@/lib/calculus/quadrature';
import type { Fn1 } from '@/lib/calculus/numeric';
import { MathText } from '@/components/shared/MathText';

/**
 * The race between rules as n doubles from 2 to 1024, on log–log axes where
 * an error C·n⁻ᵖ is a straight line of slope −p. Left sums crawl down at
 * slope −1, midpoint and trapezoid at −2, Simpson at −4, until rounding
 * error stops everyone near 10⁻¹⁶. A kink or a square root spoils Simpson’s
 * lead; a periodic function over a full period makes the trapezoid rule
 * astonishingly good.
 */

const HEIGHT = 420;
const FLOOR = 1e-16;

interface Case {
  id: string;
  label: string;
  f: Fn1;
  a: number;
  b: number;
  exact: number;
  note: string;
}

const CASES: Case[] = [
  {
    id: 'exp', label: 'eˣ on [0, 1]', f: Math.exp, a: 0, b: 1, exact: Math.E - 1,
    note: 'Smooth: every rule runs at its textbook rate, Simpson twice as steep as the trapezoid, until it reaches the rounding floor.',
  },
  {
    id: 'runge', label: '1/(1 + 25x²) on [−1, 1]', f: (x) => 1 / (1 + 25 * x * x), a: -1, b: 1, exact: (2 * Math.atan(5)) / 5,
    note: 'Smooth but sharply peaked. Until the panels resolve the peak, around n = 32, Simpson is actually worse than the trapezoid; then it races ahead. The fitted slopes mix both phases, a reminder that convergence rates are promises about small h only. Left and trapezoid coincide here because f(−1) = f(1).',
  },
  {
    id: 'sqrt', label: '√x on [0, 1]', f: Math.sqrt, a: 0, b: 1, exact: 2 / 3,
    note: 'The derivative of √x is infinite at 0. The first panel dominates the error and every rule except the left sum ends up at slope about −1.5: Simpson’s extra smoothness assumptions are simply false here.',
  },
  {
    id: 'kink', label: '|x − 0.3| on [0, 1]', f: (x) => Math.abs(x - 0.3), a: 0, b: 1, exact: 0.29,
    note: 'A corner at x = 0.3 that no grid point hits. Midpoint, trapezoid and Simpson are exact on the straight pieces, so all their error comes from the one panel containing the corner, and that limits Simpson to second order, like the trapezoid.',
  },
  {
    id: 'periodic', label: 'e^(sin x) on [0, 2π]', f: (x) => Math.exp(Math.sin(x)), a: 0, b: 2 * Math.PI, exact: 2 * Math.PI * 1.2660658777520082,
    note: 'Periodic and smooth over a whole period: the trapezoid rule (here identical to the left sum) converges faster than any power of n and hits the floor by n = 16. Simpson, which weights points unevenly, is slower.',
  },
];

const RACERS: { rule: QuadratureRule; label: string; color: string }[] = [
  { rule: 'left', label: 'Left', color: '#fb7185' },
  { rule: 'midpoint', label: 'Midpoint', color: '#34d399' },
  { rule: 'trapezoid', label: 'Trapezoid', color: '#a78bfa' },
  { rule: 'simpson', label: 'Simpson', color: '#fde68a' },
];

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow10 = (e: number) => `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map((d) => SUP[+d]).join('')}`;

export function ErrorRace() {
  const [caseId, setCaseId] = useState('exp');
  const [shown, setShown] = useState(DOUBLINGS.length);
  const [racing, setRacing] = useState(false);
  const clock = useRef(0);
  const c = CASES.find((q) => q.id === caseId)!;

  const errors = useMemo(
    () => RACERS.map((r) => errorSeries(c.f, c.a, c.b, c.exact, r.rule)),
    [c]
  );
  const ns = DOUBLINGS.slice(0, shown);
  const orders = errors.map((e) => empiricalOrder(ns, e.slice(0, shown)));

  useAnimationFrame((dt) => {
    clock.current += dt;
    if (clock.current > 0.55) {
      clock.current = 0;
      setShown((k) => {
        if (k + 1 >= DOUBLINGS.length) setRacing(false);
        return Math.min(DOUBLINGS.length, k + 1);
      });
    }
  }, racing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const left = 48;
      const bottom = 28;
      const plotW = width - left - 12;
      const plotH = height - bottom - 10;
      const box = { xMin: Math.log10(2) - 0.08, xMax: Math.log10(1024) + 0.08, yMin: -16.6, yMax: 0.6 };
      const view = makeView(box, plotW, plotH);
      clear(ctx, { width, height });
      ctx.save();
      ctx.translate(left, 10);
      // grid: n = 2ᵏ and decades
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.lineWidth = 1;
      for (const n of DOUBLINGS) {
        const px = view.sx(Math.log10(n));
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, plotH);
        ctx.stroke();
        ctx.fillStyle = INK.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(String(n), px, plotH + 6);
      }
      for (let e = -16; e <= 0; e += 2) {
        const py = view.sy(e);
        ctx.strokeStyle = e === -16 ? INK.gridStrong : INK.grid;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(plotW, py);
        ctx.stroke();
        ctx.fillStyle = INK.muted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(pow10(e), -6, py);
      }
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(0, view.sy(-15), plotW, plotH - view.sy(-15));
      drawScreenText(ctx, 'rounding floor', plotW - 6, view.sy(-15) + 4, { color: INK.muted, align: 'right' });

      // reference slopes −1, −2, −4 from a common anchor
      const x0 = Math.log10(2);
      const yAnchor = -0.3;
      for (const p of [1, 2, 4]) {
        const x1 = Math.min(box.xMax, x0 + (yAnchor - box.yMin) / p);
        const y1 = yAnchor - p * (x1 - x0);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(view.sx(x0), view.sy(yAnchor));
        ctx.lineTo(view.sx(x1), view.sy(y1));
        ctx.stroke();
        ctx.setLineDash([]);
        const lx = x0 + (p === 1 ? 2.5 : p === 2 ? 1.6 : 0.95);
        drawScreenText(ctx, `n⁻${SUP[p]}`, view.sx(lx) + 4, view.sy(yAnchor - p * (lx - x0)) - 4, {
          color: 'rgba(226, 232, 240, 0.55)', baseline: 'bottom',
        });
      }

      // the racers
      RACERS.forEach((r, ri) => {
        const pts = errors[ri].slice(0, shown).map((e, i) => [view.sx(Math.log10(DOUBLINGS[i])), view.sy(Math.log10(Math.max(e, FLOOR)))]);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 6;
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 2;
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.stroke();
        pts.forEach(([px, py], i) => {
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, 2 * Math.PI);
          if (errors[ri][i] < FLOOR) {
            ctx.strokeStyle = r.color;
            ctx.stroke();
          } else {
            ctx.fillStyle = r.color;
            ctx.fill();
          }
        });
      });
      // legend
      RACERS.forEach((r, i) => {
        drawScreenText(ctx, `● ${r.label}`, plotW - 8, 6 + i * 15, { color: r.color, align: 'right' });
      });
      ctx.restore();
      drawScreenText(ctx, '|error|', 6, 2, { color: INK.text, font: 'italic 12px ui-serif, Georgia, serif' });
      drawScreenText(ctx, 'n', width - 10, height - 16, { color: INK.text, align: 'right', font: 'italic 12px ui-serif, Georgia, serif' });
    },
    [errors, shown]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Log–log plot of the error of four rules against n for ${c.label}`}
        className="block w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Function"
          value={caseId}
          onValueChange={(id) => {
            setCaseId(id);
            setShown(1);
            setRacing(true);
          }}
          options={CASES.map((q) => ({ value: q.id, label: <MathText>{q.label}</MathText> }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {RACERS.map((r, i) => (
            <DemoStat
              key={r.rule}
              value={<span style={{ color: r.color }}>{Number.isFinite(orders[i]) ? orders[i].toFixed(2) : '—'}</span>}
              label={`${r.label}: fitted order p`}
            />
          ))}
        </div>
        <DemoCallout>{c.note}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setShown(1);
              clock.current = 0;
              setRacing(true);
            }}
          >
            Run the race
          </ActionButton>
          <ActionButton onClick={() => { setRacing(false); setShown(DOUBLINGS.length); }}>Show all</ActionButton>
        </div>
        <DemoNote>
          The fitted order is minus the least-squares slope of log |error| against log n, using only the points shown
          that are above 10⁻¹³; it is blank when fewer than two points qualify. Hollow markers have hit exactly zero
          error in floating point and are drawn at 10⁻¹⁶. The dashed guides have slopes −1, −2 and −4.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
