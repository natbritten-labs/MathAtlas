'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { pointerPos, useCanvas } from '@/components/Calculus/shared/plot';
import { WDI_REGIONS, WDI_YEARS } from '@/lib/economic-growth/data/wdi';
import { fertilityElasticity, fertilitySnapshot } from '@/lib/economic-growth/demography';
import { ols } from '@/lib/economic-growth/regression';
import { legendSpace } from '../Compounding/legendSpace';
import { ECON, TINY_FONT, WDI_REGION_COLORS, drawScreenText, frame, legend, line, money, num, type Frame } from '../shared/chart';

/**
 * Births per woman, or life expectancy, against income per person for every
 * country in the World Bank data, year by year. Bubble area is population.
 */

const HEIGHT = 380;
type Y = 'tfr' | 'le';

export function FertilityAndIncome() {
  const [yi, setYi] = useState(WDI_YEARS.length - 1);
  const [mode, setMode] = useState<Y>('tfr');
  const [hover, setHover] = useState<string | null>(null);
  const fr = useRef<Frame | null>(null);
  const year = WDI_YEARS[yi];
  const pts = useMemo(() => fertilitySnapshot(year).filter((p) => mode === 'tfr' || p.le != null), [year, mode]);
  const el = useMemo(() => fertilityElasticity(pts), [pts]);
  const leFit = useMemo(() => ols(pts.map((p) => p.le ?? 0), [pts.map((p) => Math.log(p.gdp))]), [pts]);
  const yv = (p: (typeof pts)[number]) => (mode === 'tfr' ? p.tfr : (p.le as number));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 500, xMax: 150000, xLog: true, yMin: mode === 'tfr' ? 0 : 35, yMax: mode === 'tfr' ? 8 : 90,
        xFormat: money, xLabel: 'GDP per person, PPP, 2021 $ (log scale)', yLabel: mode === 'tfr' ? 'births per woman' : 'life expectancy at birth, years',
        pad: [legendSpace(ctx, WDI_REGIONS, 40 + 4, width - 10), 14, 34, 40],
      });
      fr.current = f;
      if (mode === 'tfr') {
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(f.left, f.Y(2.1));
        ctx.lineTo(f.right, f.Y(2.1));
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, 'replacement, 2.1', f.right - 4, f.Y(2.1) - 14, { color: ECON.price, align: 'right', font: TINY_FONT });
      }
      const sorted = [...pts].sort((a, b) => (b.pop ?? 0) - (a.pop ?? 0));
      for (const p of sorted) {
        const r = Math.max(2.5, Math.min(22, Math.sqrt(p.pop ?? 1) * 0.9));
        const sel = p.code === hover;
        ctx.beginPath();
        ctx.arc(f.X(p.gdp), f.Y(yv(p)), r, 0, 2 * Math.PI);
        ctx.fillStyle = WDI_REGION_COLORS[p.region];
        ctx.globalAlpha = sel ? 0.95 : 0.6;
        ctx.fill();
        ctx.globalAlpha = 1;
        if (sel) {
          ctx.strokeStyle = ECON.text;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      if (mode === 'tfr' && el) {
        const fit = ols(pts.map((p) => Math.log(p.tfr)), [pts.map((p) => Math.log(p.gdp))]);
        if (fit) line(ctx, f, Array.from({ length: 30 }, (_, i) => { const x = 500 * Math.pow(300, i / 29); return [x, Math.exp(fit.coef[0] + fit.coef[1] * Math.log(x))]; }), ECON.text, { width: 1.6, dash: [6, 4] });
      } else if (leFit) {
        line(ctx, f, [[500, leFit.coef[0] + leFit.coef[1] * Math.log(500)], [150000, leFit.coef[0] + leFit.coef[1] * Math.log(150000)]], ECON.text, { width: 1.6, dash: [6, 4] });
      }
      const h = pts.find((p) => p.code === hover);
      if (h) drawScreenText(ctx, `${h.name}: ${money(h.gdp)}, ${mode === 'tfr' ? `${num(h.tfr, 1)} births` : `${num(h.le ?? 0, 0)} years`}`, f.X(h.gdp), f.Y(yv(h)) - 14, { color: ECON.text, align: f.X(h.gdp) > width - 140 ? 'right' : f.X(h.gdp) < 140 ? 'left' : 'center', baseline: 'bottom', font: TINY_FONT });
      legend(ctx, WDI_REGIONS.map((r, i) => ({ label: r, color: WDI_REGION_COLORS[i] })), f.left + 4, 6, width - 10);
    },
    [pts, hover, mode, el, leFit]
  );

  const below = pts.filter((p) => p.tfr < 2.1).length;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`${mode === 'tfr' ? 'Fertility' : 'Life expectancy'} against income for ${pts.length} countries in ${year}.`}
        onPointerMove={(e) => {
          const f = fr.current;
          if (!f) return;
          const [px, py] = pointerPos(e);
          let best: string | null = null;
          let bd = 144;
          for (const p of pts) {
            const d = (f.X(p.gdp) - px) ** 2 + (f.Y(yv(p)) - py) ** 2;
            if (d < bd) {
              bd = d;
              best = p.code;
            }
          }
          setHover(best);
        }}
        onPointerLeave={() => setHover(null)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={String(pts.length)} label={`countries, ${year}`} />
          <DemoStat value={mode === 'tfr' ? num(el?.slope ?? 0) : num(leFit ? leFit.coef[1] * Math.log(2) : 0, 1)} label={mode === 'tfr' ? 'elasticity of fertility to income' : 'years of life per doubling of income'} tone="emerald" />
          <DemoStat value={num(mode === 'tfr' ? el?.r2 ?? 0 : leFit?.r2 ?? 0)} label="R²" />
          <DemoStat value={`${below} of ${pts.length}`} label="below replacement fertility" />
        </div>
        <DemoCallout>
          {mode === 'tfr' ? (
            <>
              In {year}, a country with 10% higher income had on average about {num(Math.abs((el?.slope ?? 0) * 10), 1)}% fewer births per woman, and
              income alone accounts for {Math.round((el?.r2 ?? 0) * 100)}% of the variation. {below} countries were below the replacement rate of 2.1.
              {yi > 0 ? ' Slide back to 1990 and forward again: the whole cloud drifts down over time, because fertility fell at every level of income.' : ' Slide forward and watch the whole cloud sink.'}
            </>
          ) : (
            <>
              This is the Preston curve (Samuel Preston, 1975): life expectancy rises steeply with income among poor countries and flattens among rich
              ones, about {num(leFit ? leFit.coef[1] * Math.log(2) : 0, 1)} extra years per doubling of income in {year}. Over time the curve shifts up: the same income buys a longer life as
              medical knowledge spreads.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Vertical axis"
            options={[
              { value: 'tfr' as Y, label: 'Births per woman' },
              { value: 'le' as Y, label: 'Life expectancy' },
            ]}
            value={mode}
            onValueChange={setMode}
          />
        </div>
        <LabeledSlider label="Year" value={yi} displayValue={year} min={0} max={WDI_YEARS.length - 1} onValueChange={setYi} />
        <DemoNote>
          World Bank WDI (SP.DYN.TFRT.IN, SP.DYN.LE00.IN, NY.GDP.PCAP.PP.KD, SP.POP.TOTL), CC BY 4.0: countries with at least 1.5 million people.
          Bubble area shows population. The dashed line is the least-squares fit (log–log for fertility). Hover a bubble to name it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
