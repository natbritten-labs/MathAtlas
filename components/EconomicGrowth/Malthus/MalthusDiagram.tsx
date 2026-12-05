'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import {
  DEFAULT_MALTHUS,
  birthRate,
  deathRate,
  equilibriumIncome,
  equilibriumPopulation,
  REFERENCE_INCOME,
  type MalthusParams,
} from '@/lib/economic-growth/malthus';
import { ECON, PART, TINY_FONT, dot, drawScreenText, frame, line, money } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * Gregory Clark's two-panel picture of the Malthusian economy. Above,
 * birth and death rates against income: where they cross is the only income
 * at which population is steady. Below, the technology schedule: the income
 * each size of population can earn from the land. Faint dashed curves show
 * the starting position, so every change can be compared with it.
 */

const HEIGHT = 440;
const Y_MIN = 400;
const Y_MAX = 3200;

export function MalthusDiagram() {
  const [tech, setTech] = useState(1);
  const [deathScale, setDeathScale] = useState(1);
  const [birthScale, setBirthScale] = useState(1);
  const p: MalthusParams = { ...DEFAULT_MALTHUS, tech, deathScale, birthScale };
  const base = DEFAULT_MALTHUS;
  const yStar = equilibriumIncome(p);
  const nStar = equilibriumPopulation(p);
  const y0 = equilibriumIncome(base);
  const n0 = equilibriumPopulation(base);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const half = height / 2;
      const xs = Array.from({ length: 200 }, (_, i) => Y_MIN + (i / 199) * (Y_MAX - Y_MIN));
      const top = frame(ctx, width, height, {
        xMin: Y_MIN,
        xMax: Y_MAX,
        yMin: 0,
        yMax: 80,
        size: [width, half],
        xFormat: () => '',
        yFormat: (v) => String(v),
        yLabel: 'births and deaths per 1,000 a year',
        pad: [28, 14, 10, 46],
      });
      line(ctx, top, xs.map((y) => [y, birthRate(base, y)]), PART.births, { width: 1, dash: [3, 4], alpha: 0.5 });
      line(ctx, top, xs.map((y) => [y, deathRate(base, y)]), PART.deaths, { width: 1, dash: [3, 4], alpha: 0.5 });
      line(ctx, top, xs.map((y) => [y, birthRate(p, y)]), PART.births, { width: 2.4 });
      line(ctx, top, xs.map((y) => [y, deathRate(p, y)]), PART.deaths, { width: 2.4 });
      drawScreenText(ctx, 'birth rate', top.right - 4, top.Y(birthRate(p, Y_MAX)) - 4, { color: PART.births, align: 'right', baseline: 'bottom', font: TINY_FONT });
      drawScreenText(ctx, 'death rate', top.right - 4, top.Y(deathRate(p, Y_MAX)) + 4, { color: PART.deaths, align: 'right', baseline: 'top', font: TINY_FONT });
      const rStar = birthRate(p, yStar);

      const nMax = Math.max(3, nStar * 1.3, n0 * 1.3);
      const bottom = frame(ctx, width, height, {
        xMin: Y_MIN,
        xMax: Y_MAX,
        yMin: 0,
        yMax: nMax,
        origin: [0, half],
        size: [width, half],
        noClear: true,
        xFormat: money,
        yFormat: (v) => v.toFixed(1),
        xLabel: 'income per person, $ a year',
        yLabel: 'population (millions, illustrative)',
        pad: [26, 14, 34, 46],
      });
      const popAt = (q: MalthusParams, y: number) => Math.pow((REFERENCE_INCOME * q.tech) / y, 1 / q.landShare);
      line(ctx, bottom, xs.map((y) => [y, popAt(base, y)]), PART.population, { width: 1, dash: [3, 4], alpha: 0.5 });
      line(ctx, bottom, xs.map((y) => [y, popAt(p, y)]), PART.population, { width: 2.4 });
      drawScreenText(ctx, 'technology: income the land gives each population', bottom.left + 6, bottom.top + 2, { color: PART.population, font: TINY_FONT });

      // the equilibrium income links the panels
      ctx.save();
      ctx.strokeStyle = ECON.price;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(top.X(yStar), top.Y(rStar));
      ctx.lineTo(bottom.X(yStar), bottom.Y(nStar));
      ctx.lineTo(bottom.left, bottom.Y(nStar));
      ctx.stroke();
      ctx.restore();
      dot(ctx, top.X(yStar), top.Y(rStar), 5, ECON.price, ECON.background);
      dot(ctx, bottom.X(yStar), bottom.Y(nStar), 5, ECON.price, ECON.background);
      drawScreenText(ctx, `y* = ${money(yStar)}`, top.X(yStar) + 8, top.Y(rStar) - 6, { color: ECON.price, baseline: 'bottom', font: TINY_FONT });
      drawScreenText(ctx, `N* = ${nStar.toFixed(2)}`, bottom.left + 4, bottom.Y(nStar) - 3, { color: ECON.price, baseline: 'bottom', font: TINY_FONT });
    },
    [tech, deathScale, birthScale]
  );

  const changed = [tech !== 1 && 'tech', deathScale !== 1 && 'death', birthScale !== 1 && 'birth'].filter(Boolean);
  let verdict: React.ReactNode;
  if (changed.length === 0) {
    verdict = <>Births and deaths balance at {money(yStar)} a year. Above that income people marry earlier and fewer die, so population grows and pushes income back down; below it, the reverse. Move a slider.</>;
  } else if (changed.length === 1 && changed[0] === 'tech') {
    verdict = (
      <>
        Productivity is {tech > 1 ? 'up' : 'down'} {Math.round(Math.abs(tech - 1) * 100)}%, yet the income where births equal deaths has not moved: it is
        still {money(yStar)}. The only lasting effect is on numbers: the land now supports {(nStar / n0).toFixed(2)} times as many people. In a
        Malthusian world, better technology means more people, not richer ones.
      </>
    );
  } else if (changed.length === 1 && changed[0] === 'death') {
    verdict = deathScale > 1 ? (
      <>
        A deadlier world, with more disease, war or poorer hygiene, raises the death rate at every income. Population falls until survivors are rich
        enough for births to match the higher deaths: income rises to {money(yStar)}. This is Clark’s grim paradox: in the Malthusian era, whatever
        killed people made the living better off.
      </>
    ) : (
      <>Better hygiene lowers deaths at every income, so population grows until income falls to {money(yStar)}. Health improvements made people poorer.</>
    );
  } else if (changed.length === 1 && changed[0] === 'birth') {
    verdict = birthScale < 1 ? (
      <>
        Fewer births at every income, as with the late marriage of northwestern Europe, lets the economy settle at a higher income: {money(yStar)}{' '}
        instead of {money(y0)}. Restraint, Malthus’s “preventive check”, was the one way to be richer without being deadlier.
      </>
    ) : (
      <>More births at every income push equilibrium income down to {money(yStar)}: early, universal marriage meant a poorer society.</>
    );
  } else {
    verdict = (
      <>
        Income settles at {money(yStar)} ({yStar > y0 ? 'up' : 'down'} {Math.round(Math.abs(yStar / y0 - 1) * 100)}% on the start) and population at{' '}
        {(nStar / n0).toFixed(2)} times its starting level. Only the birth and death schedules set income; technology sets numbers.
      </>
    );
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Malthusian diagram: equilibrium income ${money(yStar)}, population ${nStar.toFixed(2)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(yStar)} label="equilibrium income" tone="amber" />
          <DemoStat value={`${((yStar / y0 - 1) * 100).toFixed(0)}%`} label="income vs start" />
          <DemoStat value={nStar.toFixed(2)} label="equilibrium population" tone="cyan" />
          <DemoStat value={`${((nStar / n0 - 1) * 100).toFixed(0)}%`} label="population vs start" />
        </div>
        <DemoCallout>{verdict}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Productivity of the land" value={tech} displayValue={`${tech.toFixed(2)}×`} min={0.5} max={2} step={0.05} onValueChange={setTech} />
          <LabeledSlider label="Death schedule" value={deathScale} displayValue={`${deathScale.toFixed(2)}×`} min={0.6} max={1.6} step={0.05} onValueChange={setDeathScale} />
          <LabeledSlider label="Birth schedule" value={birthScale} displayValue={`${birthScale.toFixed(2)}×`} min={0.6} max={1.6} step={0.05} onValueChange={setBirthScale} />
        </div>
        <ActionButton onClick={() => { setTech(1); setDeathScale(1); setBirthScale(1); }}>Reset</ActionButton>
        <DemoNote>
          Model: income <MathText>{'y = A·(land / N)^0.4'}</MathText>; births <MathText>{'30·(y/$1,200)^0.6'}</MathText> and deaths <MathText>{'30·(y/$1,200)^−1'}</MathText> per thousand, multiplied by the schedule sliders.
          The numbers are illustrative, scaled so that income starts near England’s level before the Black Death.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
