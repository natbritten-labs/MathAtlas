'use client';

import React, { useState } from 'react';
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
import { drawArrow, drawAxes, drawLabel, drawScreenText, drawSegment, makeView, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { bestBundle, cheapestBundle, decomposePriceChange, expenditure, type Compensation } from '@/lib/economics/consumer-choice/choice';
import type { Preference } from '@/lib/economics/consumer-choice/utility';
import {
  CHOSEN,
  INCOME,
  SUBSTITUTION,
  drawBudgetLine,
  drawIndifference,
  fmt,
  glowPoint,
  inQuadrant,
  money,
} from '../shared/chart';

/**
 * The price of rice changes. Step 1 rolls the budget line along the original
 * indifference curve to the new price ratio (Hicks) or pivots it about the
 * original bundle (Slutsky): the substitution effect, A → B. Step 2 slides
 * it parallel to the true new budget: the income effect, B → C. Three tastes
 * show the three signs the income effect can take.
 */

const HEIGHT = 440;
const X_MAX = 20;
const Y_MAX = 8;
const PY = 3;
const BUDGET_INCOME = 20;
const OLD_PX = 1;

type Preset = 'normal' | 'inferior' | 'giffen';

const PRESETS: Record<Preset, { label: string; pref: Preference }> = {
  normal: { label: 'Normal', pref: { kind: 'cobb-douglas', a: 0.5 } },
  inferior: { label: 'Inferior', pref: { kind: 'subsistence', calories: 10, strength: 0.3 } },
  giffen: { label: 'Giffen', pref: { kind: 'subsistence', calories: 10, strength: 2 } },
};

export function SplitThePriceChange() {
  const [preset, setPreset] = useState<Preset>('normal');
  const [method, setMethod] = useState<Compensation>('hicks');
  const [newPx, setNewPx] = useState(1.5);
  const [stage, setStage] = useState(2);
  const [playing, setPlaying] = useState(false);

  const { pref } = PRESETS[preset];
  const budget = { px: OLD_PX, py: PY, income: BUDGET_INCOME };
  const d = decomposePriceChange(pref, budget, newPx, method);
  const A = d.before;
  const B = d.compensated;
  const C = d.after;

  // the budget line and bundle partway through the animation
  const s1 = Math.min(1, stage);
  const s2 = Math.max(0, stage - 1);
  const pNow = OLD_PX + s1 * (newPx - OLD_PX);
  let incomeNow: number;
  let point: { x: number; y: number };
  if (stage <= 1) {
    if (method === 'hicks') {
      incomeNow = expenditure(pref, { px: pNow, py: PY }, A.utility);
      point = cheapestBundle(pref, { px: pNow, py: PY }, A.utility);
    } else {
      incomeNow = BUDGET_INCOME + (pNow - OLD_PX) * A.x;
      point = bestBundle(pref, { px: pNow, py: PY, income: incomeNow });
    }
  } else {
    incomeNow = d.compensatingIncome + s2 * (BUDGET_INCOME - d.compensatingIncome);
    point = bestBundle(pref, { px: newPx, py: PY, income: incomeNow });
  }

  useAnimationFrame((dt) => {
    const next = Math.min(2, stage + dt / 1.8);
    setStage(next);
    if (next >= 2) setPlaying(false);
  }, playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -X_MAX * 0.07, xMax: X_MAX, yMin: -Y_MAX * 0.42, yMax: Y_MAX }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: 'rice (kg)', yLabel: 'meat (kg)', yStep: 1 });
      // cover the strip below the axis, where the arrows go
      const stripTop = view.sy(0) + 18;
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, stripTop, width, height - stripTop);

      inQuadrant(ctx, view, () => {
        drawBudgetLine(ctx, view, budget, { color: 'rgba(192, 132, 252, 0.45)', width: 1.5, dash: [6, 5] });
        drawBudgetLine(ctx, view, { px: newPx, py: PY, income: BUDGET_INCOME }, { color: 'rgba(192, 132, 252, 0.4)', width: 1.5 });
        drawIndifference(ctx, view, pref, A.utility, { width: 2.25 });
        if (stage > 1) drawIndifference(ctx, view, pref, C.utility, { width: 1.75, color: 'rgba(240, 171, 252, 0.6)', dash: [6, 4] });
        drawBudgetLine(ctx, view, { px: pNow, py: PY, income: incomeNow }, { width: 3 });
        for (const [b, show] of [[A, true], [B, stage >= 1], [C, stage >= 2]] as const) {
          if (show) drawSegment(ctx, view, b.x, 0, b.x, b.y, { color: 'rgba(226, 232, 240, 0.3)', width: 1, dash: [3, 4] });
        }
      });
      glowPoint(ctx, view, A.x, A.y, ECON.text, 5);
      drawLabel(ctx, view, 'A', A.x, A.y, { dx: -8, dy: -8, align: 'right', color: ECON.text });
      if (stage >= 1) {
        glowPoint(ctx, view, B.x, B.y, SUBSTITUTION, 5);
        drawLabel(ctx, view, 'B', B.x, B.y, { dx: 8, dy: -8, color: SUBSTITUTION });
      }
      if (stage >= 2) {
        glowPoint(ctx, view, C.x, C.y, CHOSEN, 6);
        drawLabel(ctx, view, 'C', C.x, C.y, { dx: 8, dy: 8, baseline: 'top', color: CHOSEN });
      }
      glowPoint(ctx, view, point.x, point.y, ECON.budget, 4);

      // effect arrows along the rice axis
      const rows: [string, number, number, string, boolean][] = [
        ['substitution', A.x, A.x + s1 * d.substitution, SUBSTITUTION, stage > 0],
        ['income', B.x, B.x + s2 * d.income, INCOME, stage > 1],
        ['total', A.x, A.x + (stage >= 2 ? d.total : 0), ECON.text, stage >= 2],
      ];
      rows.forEach(([name, from, to, color, show], i) => {
        const y = -Y_MAX * (0.17 + 0.09 * i);
        drawScreenText(ctx, name, 6, view.sy(y), { color, baseline: 'middle', font: '11px ui-sans-serif, system-ui, sans-serif' });
        if (!show) return;
        if (Math.abs(to - from) > 0.02) drawArrow(ctx, view, from, y, to, y, { color, width: 2.5, head: 9 });
        else drawSegment(ctx, view, from, y - 0.08, from, y + 0.08, { color, width: 2.5 });
        drawLabel(ctx, view, `${to >= from ? '+' : '−'}${fmt(Math.abs(to - from), 2)} kg`, Math.max(from, to), y, { dx: 10, dy: 0, baseline: 'middle', color, font: '11px ui-sans-serif, system-ui, sans-serif' });
      });
      const step = stage < 1 ? '1. substitution: same satisfaction, new relative price' : stage < 2 ? '2. income: same relative price, compensation removed' : 'done: A → B → C';
      drawScreenText(ctx, step, width - 10, 10, { color: ECON.text, align: 'right' });
      drawScreenText(ctx, `rice ${money(OLD_PX)} → ${money(newPx)} a kg`, width - 10, 28, { color: ECON.budget, align: 'right' });
    },
    [preset, method, newPx, stage]
  );

  const play = () => {
    setStage(0);
    setPlaying(true);
  };

  const rise = newPx > OLD_PX;
  const story: Record<Preset, React.ReactNode> = {
    normal: (
      <>
        With Cobb-Douglas tastes rice is a <strong>normal good</strong>. The substitution effect and the income effect
        point the same way: when rice gets {rise ? 'dearer' : 'cheaper'}, the buyer both swaps {rise ? 'away from' : 'toward'}{' '}
        it and, feeling {rise ? 'poorer' : 'richer'}, buys {rise ? 'less' : 'more'} of everything. Demand slopes down
        steeply for both reasons.
      </>
    ),
    inferior: (
      <>
        Now rice is <strong>inferior</strong>: the income effect points the other way. Feeling {rise ? 'poorer' : 'richer'}{' '}
        makes the buyer want {rise ? 'more' : 'less'} rice, which offsets part of the substitution effect. The substitution
        effect still wins, so demand still slopes down, just less.
      </>
    ),
    giffen: (
      <>
        A <strong>Giffen good</strong>. Rice is so central to this poor buyer&apos;s diet that a {rise ? 'rise' : 'fall'} in
        its price {rise ? 'makes them poorer' : 'frees up'} enough money to {rise ? 'force them to give up meat and buy more rice' : 'let them swap rice for meat'}.
        The income effect outweighs the substitution effect, and rice demand moves <em>with</em> its price.
      </>
    ),
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Rice price change from ${money(OLD_PX)} to ${money(newPx)}. Substitution effect ${fmt(d.substitution, 2)} kg, income effect ${fmt(d.income, 2)} kg, total ${fmt(d.total, 2)} kg.`}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-3">
          <OptionGroup
            aria-label="Kind of good"
            options={(Object.keys(PRESETS) as Preset[]).map((p) => ({ value: p, label: PRESETS[p].label }))}
            value={preset}
            onValueChange={(p) => {
              setPreset(p);
              play();
            }}
          />
          <OptionGroup
            aria-label="Compensation"
            options={[
              { value: 'hicks', label: 'Hicks: same curve' },
              { value: 'slutsky', label: 'Slutsky: same bundle' },
            ]}
            value={method}
            onValueChange={(m) => {
              setMethod(m);
              play();
            }}
          />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${d.substitution >= 0 ? '+' : '−'}${fmt(Math.abs(d.substitution), 2)}`} label="substitution effect, kg rice" tone="teal" />
          <DemoStat value={`${d.income >= 0 ? '+' : '−'}${fmt(Math.abs(d.income), 2)}`} label="income effect, kg rice" tone="amber" />
          <DemoStat value={`${d.total >= 0 ? '+' : '−'}${fmt(Math.abs(d.total), 2)}`} label="total change, kg rice" />
        </div>
        <DemoCallout>{story[preset]}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="New price of rice" value={newPx} displayValue={money(newPx)} min={0.6} max={2} step={0.05} onValueChange={(v) => { setNewPx(v); setStage(2); setPlaying(false); }} />
          <LabeledSlider label="Animation step" value={stage} displayValue={stage < 1 ? 'substitution' : stage < 2 ? 'income' : 'done'} min={0} max={2} step={0.01} onValueChange={(v) => { setPlaying(false); setStage(v); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={play}>
            Play the decomposition
          </ActionButton>
        </div>
        <DemoNote>
          Rice starts at {money(OLD_PX)} a kg, meat costs {money(PY)} a kg, and the buyer has {money(BUDGET_INCOME, 0)} a month for
          food. The compensated line (B) {method === 'hicks' ? `costs ${money(d.compensatingIncome)}: just enough to stay on the original curve at the new price` : `costs ${money(d.compensatingIncome)}: just enough to buy the original bundle A at the new price`}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
