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
  OptionGroup,
} from '@/components/shared/DemoControls';
import { INK, clear, drawScreenText, makeView, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { formatNumber } from '@/lib/calculus/expr';

/**
 * The product rule as area. A rectangle has width f(x) and height g(x), so
 * its area is f(x)g(x). Nudge x by Δx and it grows by a strip g·Δf on the
 * right, a strip f·Δg on top and a corner Δf·Δg. Divide by Δx: the strips
 * tend to g·f′ and f·g′, while the corner, a product of two small changes,
 * vanishes. The bar chart shows the three pieces of Δ(fg)/Δx shrinking to
 * f′g + fg′.
 */

const X_MIN = 0.5;
const X_MAX = 1.6;
const DX_MAX = 0.6;

type PairId = 'xx2' | 'x2sqrt' | 'expx';

const PAIRS: Record<PairId, { label: string; f: string; g: string; F: (x: number) => number; G: (x: number) => number; dF: (x: number) => number; dG: (x: number) => number }> = {
  xx2: {
    label: 'x · x²', f: 'x', g: 'x²',
    F: (x) => x, G: (x) => x * x, dF: () => 1, dG: (x) => 2 * x,
  },
  x2sqrt: {
    label: 'x² · √x', f: 'x²', g: '√x',
    F: (x) => x * x, G: Math.sqrt, dF: (x) => 2 * x, dG: (x) => 1 / (2 * Math.sqrt(x)),
  },
  expx: {
    label: 'eˣ/2 · (1 + x/2)', f: 'eˣ/2', g: '1 + x/2',
    F: (x) => Math.exp(x) / 2, G: (x) => 1 + x / 2, dF: (x) => Math.exp(x) / 2, dG: () => 0.5,
  },
};

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');
const STRIP_G = 'rgba(244, 114, 182, 0.55)';
const STRIP_F = 'rgba(167, 139, 250, 0.6)';
const CORNER = 'rgba(253, 230, 138, 0.9)';

export function ProductRuleArea() {
  const [pairId, setPairId] = useState<PairId>('xx2');
  const [x, setX] = useState(1);
  const [dx, setDx] = useState(0.45);
  const [shrinking, setShrinking] = useState(false);

  const p = PAIRS[pairId];
  const f = p.F(x);
  const g = p.G(x);
  const df = p.F(x + dx) - f;
  const dg = p.G(x + dx) - g;
  const stripG = g * df;
  const stripF = f * dg;
  const corner = df * dg;
  const exact = p.dF(x) * g + f * p.dG(x);
  const quotient = (stripG + stripF + corner) / dx;

  // a fixed frame per pair so the rectangle never jumps as x and Δx move
  const frame = useMemo(() => {
    const top = X_MAX + DX_MAX;
    return { w: p.F(top), h: p.G(top) };
  }, [p]);
  // the bar scale: the largest quotient this x can produce
  const barMax = Math.max(exact, (p.F(x + DX_MAX) * p.G(x + DX_MAX) - f * g) / DX_MAX) * 1.08;

  useAnimationFrame((dt) => {
    const next = dx * Math.exp(-0.9 * dt);
    if (next < 0.002) {
      setDx(0.002);
      setShrinking(false);
    } else setDx(next);
  }, shrinking);

  const { canvasRef: rectRef } = useCanvas(
    (ctx, width, height) => {
      const pad = 34;
      const view = makeView({ xMin: 0, xMax: frame.w, yMin: 0, yMax: frame.h }, width - pad * 2, height - pad * 2, { equal: true });
      clear(ctx, { width, height });
      ctx.save();
      // centre the equal-aspect frame
      const ox = pad + (width - 2 * pad - (view.sx(frame.w) - view.sx(0))) / 2;
      ctx.translate(ox - view.sx(0), pad + (height - 2 * pad) - view.sy(0));
      const rect = (x0: number, y0: number, x1: number, y1: number, fill: string, stroke?: string) => {
        const px = view.sx(x0);
        const py = view.sy(y1);
        const w = view.sx(x1) - px;
        const h = view.sy(y0) - py;
        ctx.fillStyle = fill;
        ctx.fillRect(px, py, w, h);
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px, py, w, h);
        }
      };
      // the grown rectangle's outline
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(view.sx(0), view.sy(g + dg), view.sx(f + df) - view.sx(0), view.sy(0) - view.sy(g + dg));
      ctx.setLineDash([]);
      rect(0, 0, f, g, INK.fSoft, INK.f);
      rect(f, 0, f + df, g, STRIP_G, INK.df);
      rect(0, g, f, g + dg, STRIP_F, INK.violet);
      ctx.save();
      ctx.shadowColor = INK.highlight;
      ctx.shadowBlur = 10;
      rect(f, g, f + df, g + dg, CORNER);
      ctx.restore();

      const label = (text: string, wx: number, wy: number, color: string, align: CanvasTextAlign = 'center', baseline: CanvasTextBaseline = 'middle') =>
        drawScreenText(ctx, text, view.sx(wx), view.sy(wy), { color, align, baseline, font: 'italic 13px ui-serif, Georgia, serif' });
      label(`f(x) = ${fmt(f, 3)}`, f / 2, 0, INK.f, 'center', 'top');
      ctx.save();
      ctx.translate(view.sx(0) - 6, view.sy(g / 2));
      ctx.rotate(-Math.PI / 2);
      drawScreenText(ctx, `g(x) = ${fmt(g, 3)}`, 0, 0, { color: INK.f, align: 'center', baseline: 'bottom', font: 'italic 13px ui-serif, Georgia, serif' });
      ctx.restore();
      label('f·g', f / 2, g / 2, INK.white);
      if (view.sx(f + df) - view.sx(f) > 34) label('g·Δf', f + df / 2, g / 2, INK.white);
      if (view.sy(g) - view.sy(g + dg) > 16) label('f·Δg', f / 2, g + dg / 2, INK.white);
      if (view.sx(f + df) - view.sx(f) > 16) label('Δf', f + df / 2, 0, INK.df, 'center', 'top');
      ctx.restore();
    },
    [frame, f, g, df, dg]
  );

  const { canvasRef: barRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const left = 14;
      const right = width - 14;
      const scale = (right - left) / barMax;
      const rows: { title: string; parts: [number, string, string][]; y: number }[] = [
        {
          title: `Δ(fg)/Δx = ${fmt(quotient)}`,
          parts: [
            [stripG / dx, STRIP_G, 'g·Δf/Δx'],
            [stripF / dx, STRIP_F, 'f·Δg/Δx'],
            [corner / dx, CORNER, 'Δf·Δg/Δx'],
          ],
          y: height * 0.22,
        },
        {
          title: `f′g + fg′ = ${fmt(exact)}`,
          parts: [
            [p.dF(x) * g, STRIP_G, 'f′g'],
            [f * p.dG(x), STRIP_F, 'fg′'],
          ],
          y: height * 0.62,
        },
      ];
      const barH = Math.min(46, height * 0.16);
      for (const row of rows) {
        drawScreenText(ctx, row.title, left, row.y - barH / 2 - 8, { baseline: 'bottom', color: INK.text, font: '13px ui-sans-serif, system-ui, sans-serif' });
        let cx = left;
        for (const [v, color, name] of row.parts) {
          const w = Math.max(0, v * scale);
          ctx.fillStyle = color;
          ctx.fillRect(cx, row.y - barH / 2, w, barH);
          if (w > 52) drawScreenText(ctx, name, cx + w / 2, row.y, { align: 'center', baseline: 'middle', color: INK.background, font: '11px ui-sans-serif, system-ui, sans-serif' });
          cx += w;
        }
      }
      // the limit, marked across both rows
      const ex = left + exact * scale;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(ex, rows[0].y - barH);
      ctx.lineTo(ex, rows[1].y + barH);
      ctx.stroke();
      ctx.setLineDash([]);
      const cornerPx = (corner / dx) * scale;
      drawScreenText(
        ctx,
        cornerPx > 2 ? `corner piece: ${fmt((corner / dx) * 100 / quotient, 3)}% of the total` : 'corner piece: invisible',
        left,
        height - 12,
        { baseline: 'bottom', color: INK.highlight, font: '12px ui-sans-serif, system-ui, sans-serif' }
      );
    },
    [stripG, stripF, corner, dx, quotient, exact, f, g, x, p, barMax]
  );

  const share = corner / (stripG + stripF);

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <canvas
          ref={rectRef}
          className="block h-[340px] w-full md:h-[400px]"
          role="img"
          aria-label={`A rectangle of width f(x) = ${fmt(f, 3)} and height g(x) = ${fmt(g, 3)} growing by two strips and a corner when x increases by ${fmt(dx, 3)}`}
        />
        <canvas
          ref={barRef}
          className="block h-[220px] w-full border-t border-white/10 md:h-[400px] md:border-l md:border-t-0"
          role="img"
          aria-label="Bars comparing the three pieces of the difference quotient with f′g + fg′"
        />
      </div>
      <DemoControls>
        <OptionGroup<PairId>
          aria-label="Choose f and g"
          value={pairId}
          onValueChange={setPairId}
          options={(Object.keys(PAIRS) as PairId[]).map((k) => ({ value: k, label: PAIRS[k].label }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="x" value={x} min={X_MIN} max={X_MAX} step={0.01} onValueChange={setX} displayValue={fmt(x, 3)} />
          <LabeledSlider
            label="Δx"
            value={dx}
            min={0.002}
            max={DX_MAX}
            step={0.002}
            onValueChange={(v) => {
              setShrinking(false);
              setDx(v);
            }}
            displayValue={fmt(dx, 3)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(stripG)} label="right strip g·Δf" tone="rose" />
          <DemoStat value={fmt(stripF)} label="top strip f·Δg" tone="violet" />
          <DemoStat value={fmt(corner)} label="corner Δf·Δg" tone="amber" />
          <DemoStat value={`${fmt(share * 100, 3)}%`} label="corner ÷ strips" tone="amber" />
        </div>
        <DemoCallout>
          <p>
            Area grows by Δ(fg) = g·Δf + f·Δg + Δf·Δg. Divided by Δx = {fmt(dx, 3)}:{' '}
            <strong>{fmt(stripG / dx)} + {fmt(stripF / dx)} + {fmt(corner / dx)} = {fmt(quotient)}</strong>, against{' '}
            f′g + fg′ = <strong>{fmt(exact)}</strong>. The corner is a product of two small changes, so each time Δx halves
            the strips halve but the corner quarters: it vanishes from the limit, leaving (fg)′ = f′g + fg′.
          </p>
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (dx < 0.01) setDx(0.45);
              setShrinking((s) => !s);
            }}
          >
            {shrinking ? 'Pause' : 'Shrink Δx → 0'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setShrinking(false);
              setDx(0.45);
            }}
          >
            Reset Δx
          </ActionButton>
        </div>
        <DemoNote>
          The functions here are positive and increasing on the range shown, so every piece is a real area. The rule holds
          for any differentiable f and g; with a decreasing factor a strip simply counts negatively.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
