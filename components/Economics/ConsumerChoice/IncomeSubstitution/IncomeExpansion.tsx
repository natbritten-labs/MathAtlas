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
import { drawAxes, drawScreenText, makeView, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { bestBundle, classifyGood } from '@/lib/economics/consumer-choice/choice';
import { engelCurve, incomeConsumptionPath, linspace } from '@/lib/economics/consumer-choice/paths';
import type { Preference } from '@/lib/economics/consumer-choice/utility';
import {
  CHOSEN,
  GOODS,
  axisLabel,
  drawBudgetLine,
  drawGoodsAxes,
  drawIndifference,
  fmt,
  glowPoint,
  goodsView,
  inQuadrant,
  money,
  strokePath,
} from '../shared/chart';

/**
 * Raise income at fixed prices: the budget line slides out, the best bundle
 * traces the income-consumption path, and plotting the quantity of x against
 * income draws the Engel curve. Three tastes give three shapes: a ray
 * (normal), a vertical line (no income effect), and a curve that bends back
 * (inferior).
 */

const HEIGHT = 360;

type Preset = 'normal' | 'neutral' | 'inferior';

const PRESETS: Record<Preset, { label: string; pref: Preference; px: number; py: number; incomes: [number, number]; start: number; xMax: number; yMax: number }> = {
  normal: { label: 'Coffee & books', pref: { kind: 'cobb-douglas', a: 0.4 }, px: 3, py: 6, incomes: [6, 90], start: 45, xMax: 14, yMax: 10 },
  neutral: { label: 'Coffee & everything else', pref: { kind: 'quasilinear', a: 8 }, px: 2, py: 1, incomes: [2, 60], start: 30, xMax: 10, yMax: 60 },
  inferior: { label: 'Rice & meat', pref: { kind: 'subsistence', calories: 10, strength: 0.3 }, px: 1.25, py: 3, incomes: [6, 40], start: 20, xMax: 14, yMax: 14 },
};

export function IncomeExpansion() {
  const [preset, setPreset] = useState<Preset>('normal');
  const [income, setIncome] = useState(PRESETS.normal.start);
  const [playing, setPlaying] = useState(false);

  const { pref, px, py, incomes, xMax, yMax } = PRESETS[preset];
  const goods = GOODS[pref.kind];
  const best = bestBundle(pref, { px, py, income });
  const sweep = useMemo(() => linspace(incomes[0], incomes[1], 240), [incomes]);
  const path = useMemo(() => incomeConsumptionPath(pref, { px, py }, sweep), [pref, px, py, sweep]);
  const engel = useMemo(() => engelCurve(pref, { px, py }, sweep), [pref, px, py, sweep]);
  const type = best.x < 1e-9 ? 'none' : classifyGood(pref, { px, py, income });

  useAnimationFrame((dt) => {
    const next = Math.min(incomes[1], income + ((incomes[1] - incomes[0]) * dt) / 5);
    setIncome(next);
    if (next >= incomes[1]) setPlaying(false);
  }, playing);

  const { canvasRef: goodsRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, xMax, yMax);
      drawGoodsAxes(ctx, view, axisLabel(goods.x), axisLabel(goods.y));
      inQuadrant(ctx, view, () => {
        for (const I of linspace(incomes[0], incomes[1], 6)) drawBudgetLine(ctx, view, { px, py, income: I }, { color: 'rgba(192, 132, 252, 0.18)', width: 1 });
        drawBudgetLine(ctx, view, { px, py, income });
        drawIndifference(ctx, view, pref, best.utility, { width: 1.75 });
        strokePath(ctx, view, path.map((b) => [b.x, b.y]), { color: 'rgba(253, 230, 138, 0.35)', width: 2, dash: [5, 4] });
        strokePath(ctx, view, path.filter((_, i) => sweep[i] <= income).map((b) => [b.x, b.y]), { color: CHOSEN, width: 2.75 });
      });
      glowPoint(ctx, view, best.x, best.y, CHOSEN, 6);
      drawScreenText(ctx, 'income-consumption path', width - 10, 10, { color: CHOSEN, align: 'right' });
    },
    [preset, income]
  );

  const { canvasRef: engelRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -xMax * 0.08, xMax, yMin: -incomes[1] * 0.08, yMax: incomes[1] * 1.05 }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: axisLabel(goods.x), yLabel: 'income ($)' });
      strokePath(ctx, view, engel.map(([I, x]) => [x, I]), { color: 'rgba(253, 230, 138, 0.35)', width: 2, dash: [5, 4] });
      strokePath(ctx, view, engel.filter(([I]) => I <= income).map(([I, x]) => [x, I]), { color: CHOSEN, width: 2.75 });
      strokePath(ctx, view, [[0, income], [best.x, income]], { color: 'rgba(192, 132, 252, 0.6)', width: 1, dash: [3, 4] });
      glowPoint(ctx, view, best.x, income, CHOSEN, 6);
      drawScreenText(ctx, `Engel curve for ${goods.x.name.toLowerCase()}`, width - 10, 10, { color: CHOSEN, align: 'right' });
    },
    [preset, income]
  );

  const story: Record<string, React.ReactNode> = {
    normal: (
      <>
        {goods.x.name} is a <strong>normal good</strong> here: more income, more {goods.x.name.toLowerCase()}.
        {preset === 'normal'
          ? ' With Cobb-Douglas tastes the buyer always spends the same 40% share on coffee, so the path is a straight ray from the origin and the Engel curve a straight line.'
          : preset === 'neutral'
            ? ' Below the threshold all money goes on coffee; above it coffee stops responding to income at all.'
            : ' So poor that rice is all they can afford, the buyer spends every extra dollar on more rice.'}
      </>
    ),
    inferior: (
      <>
        Rice is an <strong>inferior good</strong> at this income: a raise means <em>less</em> rice, because once the buyer
        is fed they swap the cheap staple for meat. The Engel curve bends back to the left.
      </>
    ),
    none: <>The buyer is now rich enough to eat meat only, and buys no rice at all.</>,
  };

  const neutralFlat = preset === 'neutral' && best.solution === 'interior';

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={goodsRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Income-consumption path for ${goods.x.name.toLowerCase()} and ${goods.y.name.toLowerCase()}. At ${money(income, 0)} the best bundle is ${fmt(best.x, 2)} ${goods.x.unit} and ${fmt(best.y, 2)} ${goods.y.unit}.`}
        />
        <canvas
          ref={engelRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Engel curve: quantity of ${goods.x.name.toLowerCase()} bought at each income.`}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Pair of goods"
          options={(Object.keys(PRESETS) as Preset[]).map((p) => ({ value: p, label: PRESETS[p].label }))}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            setIncome(PRESETS[p].start);
            setPlaying(false);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(income, 0)} label="income" />
          <DemoStat value={fmt(best.x, 2)} label={`${goods.x.name.toLowerCase()} (${goods.x.unit})`} tone="amber" />
          <DemoStat value={fmt(best.y, 2)} label={`${goods.y.name.toLowerCase()} (${goods.y.unit})`} tone="amber" />
          <DemoStat value={`${Math.round((100 * px * best.x) / income)}%`} label={`of income on ${goods.x.name.toLowerCase()}`} />
        </div>
        <DemoCallout tone="amber">
          {neutralFlat ? (
            <>
              With quasilinear tastes the buyer settles on {fmt(best.x, 2)} cups as soon as they can afford it, and every
              further dollar goes on everything else. The Engel curve for coffee is <strong>vertical</strong>: no income
              effect at all, which makes quasilinear utility the standard tool for measuring consumer surplus.
            </>
          ) : (
            story[type === 'giffen' ? 'inferior' : type]
          )}
        </DemoCallout>
        <LabeledSlider label="Income" value={income} displayValue={money(income, 0)} min={incomes[0]} max={incomes[1]} step={0.5} onValueChange={(v) => { setPlaying(false); setIncome(v); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { setIncome(incomes[0]); setPlaying(true); }}>
            Sweep income
          </ActionButton>
        </div>
        <DemoNote>
          Prices stay fixed: {goods.x.name.toLowerCase()} {money(px)}, {goods.y.name.toLowerCase()} {money(py)}.
          {preset === 'inferior' &&
            ' The rice buyer needs 10 kg of food a month and prefers meat; going hungry is costly, so the poorest buyers eat rice only, the middle swap rice for meat as income grows, and the richest eat meat only.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
