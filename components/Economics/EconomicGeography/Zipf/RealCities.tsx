'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { US_CITIES_2020, fitZipf } from '@/lib/economics/economic-geography/zipf';
import { SMALL_FONT, TINY_FONT, num } from '../shared/map';
import { logLogFrame } from './logLog';

/**
 * The twenty largest US cities at the 2020 Census against Zipf's rule. The
 * bars are actual populations; the gold ticks are what the rule predicts,
 * either from New York (the k-th city has 1/k of New York's population)
 * or from the best-fitting power law. On log–log axes the same data fall
 * close to a straight line.
 */

const HEIGHT = 420;
type Anchor = 'new-york' | 'fit';

export function RealCities() {
  const [anchor, setAnchor] = useState<Anchor>('new-york');
  const [focus, setFocus] = useState(1);
  const pops = US_CITIES_2020.map(([, p]) => p);
  const fit = fitZipf(pops, pops.length);
  // predicted size of the k-th city: from New York, or from the fitted line
  const predict = (k: number) => (anchor === 'new-york' ? pops[0] / k : Math.exp((fit.intercept - Math.log(k - 0.5)) / fit.zeta));

  const { canvasRef: barsRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const left = 98;
      const right = width - 46;
      const top = 30;
      const rowH = (height - top - 10) / pops.length;
      const max = 9000;
      const X = (v: number) => left + (v / max) * (right - left);
      for (let v = 2000; v <= max; v += 2000) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.beginPath();
        ctx.moveTo(X(v), top - 4);
        ctx.lineTo(X(v), height - 8);
        ctx.stroke();
        drawScreenText(ctx, `${v / 1000}M`, X(v), top - 16, { color: ECON.muted, align: 'center', font: TINY_FONT });
      }
      US_CITIES_2020.forEach(([name, p], i) => {
        const y = top + i * rowH;
        const sel = i === focus;
        ctx.fillStyle = sel ? 'rgba(45, 212, 191, 0.9)' : 'rgba(45, 212, 191, 0.5)';
        ctx.fillRect(left, y + rowH * 0.15, X(p) - left, rowH * 0.7);
        drawScreenText(ctx, name, left - 6, y + rowH / 2, { color: sel ? ECON.text : ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
        const q = predict(i + 1);
        ctx.fillStyle = ECON.price;
        ctx.fillRect(X(q) - 1.5, y + 1, 3, rowH - 2);
        if (sel) drawScreenText(ctx, `${num(p / 1000, 2)}M (rule: ${num(q / 1000, 2)}M)`, Math.max(X(p), X(q)) + 6, y + rowH / 2, { color: ECON.text, baseline: 'middle', font: TINY_FONT });
      });
      drawScreenText(ctx, 'population, 2020 Census (city limits)', 10, 6, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, '▮ Zipf’s rule', width - 10, 6, { color: ECON.price, align: 'right', font: TINY_FONT });
    },
    [anchor, focus]
  );

  const { canvasRef: logRef } = useCanvas(
    (ctx, width, height) => {
      const f = logLogFrame(ctx, width, height, { maxRank: 25, minSize: 500, maxSize: 12000, sizeLabel: (v) => (v >= 1000 ? `${v / 1000}M` : `${v}k`) });
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(f.X(1), f.Y(predict(1)));
      ctx.lineTo(f.X(25), f.Y(predict(25)));
      ctx.stroke();
      US_CITIES_2020.forEach(([name, p], i) => {
        const sel = i === focus;
        ctx.beginPath();
        ctx.arc(f.X(i + 1), f.Y(p), sel ? 5.5 : 3.5, 0, 2 * Math.PI);
        ctx.fillStyle = sel ? '#5eead4' : 'rgba(45, 212, 191, 0.8)';
        ctx.fill();
        if (sel || i < 3) drawScreenText(ctx, name, f.X(i + 1) + 7, f.Y(p) - 4, { color: sel ? ECON.text : ECON.muted, baseline: 'bottom', font: TINY_FONT });
      });
      drawScreenText(ctx, 'the same data, log–log', f.left + 4, f.top - 18, { color: ECON.text, font: SMALL_FONT });
    },
    [anchor, focus]
  );

  const [name, pop] = US_CITIES_2020[focus];
  const ratio = pop / predict(focus + 1);

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={barsRef}
          className="block w-full cursor-pointer"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Bar chart of the 20 largest US cities in 2020 with Zipf's rule marked. ${name}: ${num(pop / 1000, 2)} million.`}
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.floor(((e.clientY - r.top - 30) / (HEIGHT - 40)) * US_CITIES_2020.length);
            if (i >= 0 && i < US_CITIES_2020.length) setFocus(i);
          }}
        />
        <canvas ref={logRef} className="block w-full border-t md:border-l md:border-t-0" style={{ height: HEIGHT }} role="img" aria-label={`Log–log rank–size plot of the same cities; fitted exponent ${num(fit.zeta, 2)}.`} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={num(fit.zeta, 2)} label="fitted exponent ζ (Zipf: 1)" tone="amber" />
          <DemoStat value={`#${focus + 1} ${name}`} label="selected city" />
          <DemoStat value={`${num(pop / 1000, 2)}M`} label="population, 2020" tone="teal" />
          <DemoStat value={`${Math.round(ratio * 100)}%`} label="of the rule’s prediction" />
        </div>
        <DemoCallout>
          {anchor === 'new-york' ? (
            <>
              Predicting from New York alone: Los Angeles should have half its 8.8 million, about 4.4 million (it has 3.9), Chicago a
              third, about 2.9 million (it has 2.7), Houston a quarter, 2.2 million (it has 2.3). A one-line rule, and it is within
              about 15% for the next three cities.
            </>
          ) : (
            <>
              The best-fitting line has exponent {num(fit.zeta, 2)}: among these twenty, sizes fall off{' '}
              {fit.zeta > 1 ? 'more slowly' : 'faster'} than 1/rank, with a crowd of cities between 0.7 and 1.6 million below a very
              large New York. City limits are lines drawn by history, though: San Antonio and Jacksonville annexed huge areas while Boston and San
              Francisco did not, so the cleanest tests use metropolitan areas, where the exponent comes out very close to 1.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="How to draw Zipf's rule"
            options={[
              { value: 'new-york' as Anchor, label: 'Predict from New York (1/rank)' },
              { value: 'fit' as Anchor, label: 'Best-fitting power law' },
            ]}
            value={anchor}
            onValueChange={setAnchor}
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            City
            <select className="rounded border bg-background px-2 py-1 text-foreground" value={focus} onChange={(e) => setFocus(Number(e.target.value))}>
              {US_CITIES_2020.map(([n], i) => (
                <option key={n} value={i}>
                  {i + 1}. {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <DemoNote>
          US Census Bureau, 2020 Census, populations within city limits, rounded to the nearest thousand. Click a bar or pick a
          city. The fit regresses log(rank − ½) on log(population) over all twenty.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
