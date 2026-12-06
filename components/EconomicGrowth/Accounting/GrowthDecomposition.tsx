'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { growthAccount, growthStory, pwtTfpGrowth, type GrowthAccount } from '@/lib/economic-growth/accounting';
import { PWT_YEARS, pwtCodes, pwtName, type PwtYear } from '@/lib/economic-growth/pwt';
import { ECON, PART, TINY_FONT, drawScreenText, frame, legend, pct } from '../shared/chart';

/**
 * Growth accounting for a country and period the reader picks: growth of
 * output per worker split into capital deepening, schooling and the Solow
 * residual, for the whole period and decade by decade.
 */

const HEIGHT = 340;
const STARTS: PwtYear[] = [1960, 1970, 1980, 1990, 2000, 2010];
const ENDS: PwtYear[] = [1970, 1980, 1990, 2000, 2010, 2019, 2023];
const FEATURED = ['USA', 'KOR', 'CHN', 'IND', 'DEU', 'JPN', 'SGP', 'BRA', 'MEX', 'NGA'];

export function GrowthDecomposition() {
  const codes = useMemo(
    () =>
      pwtCodes()
        .filter((c) => growthAccount(c, 1990, 2019) != null)
        .sort((a, b) => pwtName(a).localeCompare(pwtName(b))),
    [],
  );
  const [code, setCode] = useState('KOR');
  const [t0, setT0] = useState<PwtYear>(1970);
  const [t1, setT1] = useState<PwtYear>(2019);
  const end = t1 > t0 ? t1 : (ENDS.find((e) => e > t0) as PwtYear);
  const whole = growthAccount(code, t0, end);
  const decades: GrowthAccount[] = [];
  for (let i = 0; i < PWT_YEARS.length - 1; i++) {
    const a = PWT_YEARS[i];
    const b = PWT_YEARS[i + 1];
    if (a < t0 || b > end) continue;
    const g = growthAccount(code, a, b);
    if (g) decades.push(g);
  }
  const pwtTfp = pwtTfpGrowth(code, t0, end);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const bars = [...(whole ? [{ label: `${t0}–${end}`, g: whole }] : []), ...decades.map((g) => ({ label: `${g.t0}–${String(g.t1).slice(2)}`, g }))];
      const all = bars.flatMap(({ g }) => [g.fromCapital, g.fromHuman, g.tfp, g.output]);
      let lo = 0;
      let hi = 0.02;
      for (const { g } of bars) {
        const pos = Math.max(0, g.fromCapital) + Math.max(0, g.fromHuman) + Math.max(0, g.tfp);
        const neg = Math.min(0, g.fromCapital) + Math.min(0, g.fromHuman) + Math.min(0, g.tfp);
        hi = Math.max(hi, pos, ...all);
        lo = Math.min(lo, neg, ...all);
      }
      const f = frame(ctx, width, height, {
        xMin: 0,
        xMax: Math.max(1, bars.length),
        yMin: lo * 1.15,
        yMax: hi * 1.15,
        xTicks: [],
        yFormat: (v) => pct(v, 1),
        yLabel: 'growth of output per worker, per year',
        pad: [width < 500 ? 56 : 44, 12, 34, 50],
      });
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.5)';
      ctx.beginPath();
      ctx.moveTo(f.left, f.Y(0));
      ctx.lineTo(f.right, f.Y(0));
      ctx.stroke();
      bars.forEach(({ label, g }, i) => {
        const x0 = f.X(i + 0.2);
        const w = f.X(i + 0.8) - x0;
        let up = 0;
        let down = 0;
        for (const [v, color] of [
          [g.fromCapital, PART.capital],
          [g.fromHuman, PART.human],
          [g.tfp, PART.tfp],
        ] as const) {
          const base = v >= 0 ? up : down;
          const top = base + v;
          ctx.fillStyle = color;
          ctx.globalAlpha = i === 0 ? 0.95 : 0.7;
          ctx.fillRect(x0, Math.min(f.Y(base), f.Y(top)), w, Math.abs(f.Y(top) - f.Y(base)));
          ctx.globalAlpha = 1;
          if (v >= 0) up = top;
          else down = top;
        }
        // output marker
        ctx.fillStyle = PART.output;
        ctx.fillRect(x0 - 3, f.Y(g.output) - 1.5, w + 6, 3);
        drawScreenText(ctx, label, x0 + w / 2, f.bottom + 6, { color: i === 0 ? ECON.text : ECON.muted, align: 'center', font: TINY_FONT });
      });
      legend(
        ctx,
        [
          { label: 'capital per worker', color: PART.capital },
          { label: 'schooling', color: PART.human },
          { label: 'TFP (residual)', color: PART.tfp },
          { label: 'total', color: PART.output },
        ],
        f.left + 4,
        4,
        width - 8,
      );
    },
    [code, t0, end],
  );

  const tfpShare = whole && whole.output > 0 ? whole.tfp / whole.output : null;
  let callout: React.ReactNode = 'This country has no complete data for the period.';
  if (whole) {
    const story = growthStory(whole);
    if (story === 'decline-residual') {
      callout = (
        <>
          Output per worker fell by {pct(-whole.output, 1)} a year. Capital and schooling still grew, so the residual is negative: the economy got
          less out of its inputs, the signature of a crisis, a war or a collapse in how resources were used.
        </>
      );
    } else if (story === 'decline') {
      callout = (
        <>
          Output per worker fell by {pct(-whole.output, 1)} a year: capital deepening contributed {pct(whole.fromCapital, 1)}, schooling{' '}
          {pct(whole.fromHuman, 1)} and the residual {pct(whole.tfp, 1)}.
        </>
      );
    } else if (story === 'accumulation') {
      callout = (
        <>
          Accumulation dominates: of {pct(whole.output, 1)} a year, capital deepening supplied {pct(whole.fromCapital, 1)} and schooling{' '}
          {pct(whole.fromHuman, 1)}, leaving only {pct(whole.tfp, 1)} for productivity. This is the pattern Alwyn Young found for the East Asian tigers:
          growth by perspiration rather than inspiration, which slows once the saving and schooling run out.
        </>
      );
    } else {
      callout = (
        <>
          {tfpShare != null && tfpShare > 1 ? (
            <>
              The residual, {pct(whole.tfp, 1)} a year, is more than the whole {pct(whole.output, 1)} growth of output per worker, because capital
              deepening or schooling subtracted from growth. It is growth that more machines and more schooling do not explain.
            </>
          ) : (
            <>
              Of {pct(whole.output, 1)} a year, about {Math.round(100 * (tfpShare ?? 0))}% is the residual: growth that more machines and more schooling
              do not explain.
            </>
          )} Robert Solow called it technical change; Moses Abramovitz called it “a measure of our ignorance”.
        </>
      );
    }
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Growth accounting for ${pwtName(code)}, ${t0} to ${end}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={whole ? pct(whole.output, 2) : '—'} label="output per worker, a year" />
          <DemoStat value={whole ? pct(whole.fromCapital, 2) : '—'} label={whole ? `from capital (α = ${whole.alpha.toFixed(2)})` : 'from capital'} tone="orange" />
          <DemoStat value={whole ? pct(whole.fromHuman, 2) : '—'} label="from schooling" tone="violet" />
          <DemoStat value={whole ? pct(whole.tfp, 2) : '—'} label={pwtTfp != null ? `TFP (PWT’s own: ${pct(pwtTfp, 2)})` : 'TFP residual'} tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <label className="flex items-center gap-2">
            Country
            <select className="rounded border bg-background px-2 py-1 text-foreground" value={code} onChange={(e) => setCode(e.target.value)}>
              {codes.map((c) => (
                <option key={c} value={c}>
                  {pwtName(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            From
            <select className="rounded border bg-background px-2 py-1 text-foreground" value={t0} onChange={(e) => setT0(Number(e.target.value) as PwtYear)}>
              {STARTS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            To
            <select className="rounded border bg-background px-2 py-1 text-foreground" value={end} onChange={(e) => setT1(Number(e.target.value) as PwtYear)}>
              {ENDS.filter((y) => y > t0).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>
        <OptionGroup
          aria-label="Quick pick"
          options={FEATURED.filter((c) => codes.includes(c)).map((c) => ({ value: c, label: pwtName(c) }))}
          value={FEATURED.includes(code) ? code : ''}
          onValueChange={setCode}
        />
        <DemoNote>
          Penn World Table 11.0 (Feenstra, Inklaar and Timmer 2015), CC BY 4.0. Output and capital at constant national prices per person engaged;
          schooling is PWT’s human-capital index; α is one minus the country’s average labour share. PWT’s own TFP uses capital services rather than
          the capital stock, so it differs by a few tenths of a point. The wide bar is the whole period; the narrow ones are its decades.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
