'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, ramp, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { fitZipf, growStep, seededRandom, steadyStateExponent } from '@/lib/economics/economic-geography/zipf';
import { SMALL_FONT, TINY_FONT, num } from '../shared/map';
import { logLogFrame } from './logLog';

/**
 * A country of 500 towns, all the same size at the start. Every year each
 * grows or shrinks by a random percentage, the same lottery for big and
 * small (Gibrat's law), with a floor that stops any town falling far below
 * the average. On the map, towns swell and fade; on the log–log rank–size
 * plot, the cloud of points tilts and straightens into a line whose slope,
 * after a few hundred years, is close to −1: Zipf's law, from pure chance.
 */

const HEIGHT = 360;
const N = 500;
const FIT_TOP = 100;
const YEARS_PER_SECOND = 60;

export function CitiesGrowAtRandom() {
  const [seed, setSeed] = useState(1949);
  const [year, setYear] = useState(0);
  const [running, setRunning] = useState(false);
  const [volatility, setVolatility] = useState(0.15);
  const [floorOn, setFloorOn] = useState(true);
  const [floor, setFloor] = useState(0.1);
  const sizes = useRef<number[]>(new Array(N).fill(1));
  const rand = useRef(seededRandom(seed));
  const carry = useRef(0);

  const places = useMemo(() => {
    const r = seededRandom(seed * 7 + 1);
    return Array.from({ length: N }, () => [r(), r()] as const);
  }, [seed]);

  useAnimationFrame((dt) => {
    carry.current += dt * YEARS_PER_SECOND;
    const steps = Math.floor(carry.current);
    if (!steps) return;
    carry.current -= steps;
    for (let s = 0; s < steps; s++) growStep(sizes.current, floorOn ? 'floor' : 'proportional', rand.current, volatility, floor);
    setYear((y) => y + steps);
  }, running);

  const reset = (s = seed) => {
    sizes.current = new Array(N).fill(1);
    rand.current = seededRandom(s);
    setYear(0);
  };

  const fit = year > 0 ? fitZipf(sizes.current, FIT_TOP) : { zeta: NaN, intercept: NaN };
  const sorted = [...sizes.current].sort((a, b) => b - a);
  const biggest = sorted[0];

  const { canvasRef: mapRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const order = sizes.current.map((s, i) => [s, i] as const).sort((a, b) => a[0] - b[0]);
      const rankOf = new Map<number, number>();
      order.forEach(([, i], k) => rankOf.set(i, N - k));
      const scale = Math.min(width, height) / 70;
      // smallest first so big cities draw on top
      for (const [s, i] of order) {
        const [u, v] = places[i];
        const x = 14 + u * (width - 28);
        const y = 30 + v * (height - 44);
        const r = Math.max(0.8, Math.sqrt(s) * scale);
        const rank = rankOf.get(i)!;
        const [cr, cg, cb] = ramp(0.25 + 0.75 * Math.max(0, 1 - Math.log10(rank) / Math.log10(N)));
        if (rank <= 10) {
          ctx.save();
          ctx.shadowColor = `rgb(${cr}, ${cg}, ${cb})`;
          ctx.shadowBlur = 14;
        }
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${rank <= 50 ? 0.9 : 0.55})`;
        ctx.fill();
        if (rank <= 10) ctx.restore();
        if (rank <= 5 && year > 0) drawScreenText(ctx, String(rank), x, y - r - 2, { color: ECON.text, align: 'center', baseline: 'bottom', font: TINY_FONT });
      }
      drawScreenText(ctx, `year ${year}`, 10, 8, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'area ∝ population; numbers are ranks', width - 10, 8, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [year, places]
  );

  const { canvasRef: plotRef } = useCanvas(
    (ctx, width, height) => {
      const f = logLogFrame(ctx, width, height, { maxRank: N, minSize: 0.05, maxSize: 200, sizeLabel: (v) => `${v}×` });
      // points, coloured like the map
      sorted.forEach((s, k) => {
        const rank = k + 1;
        const [cr, cg, cb] = ramp(0.25 + 0.75 * Math.max(0, 1 - Math.log10(rank) / Math.log10(N)));
        ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
        ctx.beginPath();
        ctx.arc(f.X(rank), f.Y(Math.max(0.05, s)), 2.2, 0, 2 * Math.PI);
        ctx.fill();
      });
      // Zipf's law through the largest city: size ∝ 1/rank
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(f.X(1), f.Y(biggest));
      ctx.lineTo(f.X(N), f.Y(biggest / N));
      ctx.stroke();
      ctx.setLineDash([]);
      if (Number.isFinite(fit.zeta) && year > 20) {
        // fitted: log(rank − ½) = c − ζ log(size)  ⇒  size = exp((c − log(rank − ½))/ζ)
        const sizeAt = (r: number) => Math.exp((fit.intercept - Math.log(r - 0.5)) / fit.zeta);
        ctx.strokeStyle = ECON.price;
        ctx.lineWidth = 2.25;
        ctx.beginPath();
        ctx.moveTo(f.X(1), f.Y(sizeAt(1)));
        ctx.lineTo(f.X(FIT_TOP), f.Y(sizeAt(FIT_TOP)));
        ctx.stroke();
        drawScreenText(ctx, `fitted to the top ${FIT_TOP}: slope −1/${num(fit.zeta, 2)}`, f.right, f.top - 18, { color: ECON.price, align: 'right', font: SMALL_FONT });
      }
      drawScreenText(ctx, 'dashed: Zipf, size ∝ 1/rank', f.left + 6, f.bottom - 16, { color: ECON.muted, font: TINY_FONT });
      drawScreenText(ctx, 'size ÷ average', f.left + 4, f.top - 18, { color: ECON.text, font: SMALL_FONT });
    },
    [year, fit.zeta]
  );

  const theory = steadyStateExponent(floor);

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas ref={mapRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Map of ${N} towns after ${year} years of random growth; the largest is ${num(biggest, 1)} times the average.`} />
        <canvas ref={plotRef} className="block w-full border-t md:border-l md:border-t-0" style={{ height: HEIGHT }} role="img" aria-label={`Rank–size plot on log–log axes${Number.isFinite(fit.zeta) ? `, fitted Zipf exponent ${num(fit.zeta, 2)}` : ''}.`} />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={year} label="years of growth" />
          <DemoStat value={Number.isFinite(fit.zeta) ? num(fit.zeta, 2) : '—'} label="fitted Zipf exponent ζ (1 is Zipf’s law)" tone="amber" />
          <DemoStat value={`${num(biggest, 1)}×`} label="largest town ÷ average" />
          <DemoStat value={floorOn ? num(theory, 2) : 'none'} label="Gabaix’s steady-state ζ" tone="teal" />
        </div>
        <DemoCallout>
          {year === 0 ? (
            <>Every town starts the same size, so the rank–size plot is a flat line. Start the clock: each year, every town draws a random growth rate from the same lottery.</>
          ) : year < 400 ? (
            <>Luck compounds. A town that has a few good years grows from a bigger base, so its gains are bigger too. The flat line is tilting into a slope.</>
          ) : floorOn ? (
            <>
              After {year} years the points lie close to a straight line with slope about −1/{num(fit.zeta, 2)}: the second town is
              roughly half the size of the first, the tenth a tenth. Nothing in the rules mentions ranks or power laws. Proportional
              growth plus a floor is enough.
            </>
          ) : (
            <>Without the floor, the spread keeps widening for ever: the rank–size curve bends, and the fitted exponent keeps falling instead of settling. Turn the floor back on.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Year-to-year volatility of growth" value={volatility} displayValue={`${Math.round(volatility * 100)}%`} min={0.05} max={0.3} step={0.01} onValueChange={setVolatility} />
          <LabeledSlider label="Floor (share of the average size)" value={floor} displayValue={`${Math.round(floor * 100)}%`} min={0.02} max={0.5} step={0.01} disabled={!floorOn} onValueChange={setFloor} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : year ? 'Resume' : 'Start the clock'}</ActionButton>
          <ActionButton onClick={() => reset()}>Back to year 0</ActionButton>
          <ActionButton onClick={() => { setSeed(seed + 1); reset(seed + 1); }}>New country</ActionButton>
          <ToggleButton pressed={floorOn} onPressedChange={setFloorOn}>Floor on small towns</ToggleButton>
        </div>
        <DemoNote>
          Each year every town’s size is multiplied by a random factor with the same distribution for all towns, then sizes are
          scaled so the average stays 1. Gabaix (1999) showed the floor gives a power law with ζ = 1/(1 − floor), close to 1 when
          the floor is low. The fit uses log(rank − ½), after Gabaix and Ibragimov.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
