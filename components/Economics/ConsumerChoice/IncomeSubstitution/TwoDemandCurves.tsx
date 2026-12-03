'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { drawArrow, drawAxes, drawLabel, drawScreenText, drawSegment, makeView, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { bestBundle, cheapestBundle, indirectUtility } from '@/lib/economics/consumer-choice/choice';
import { compensatedDemandCurve, demandCurve, linspace } from '@/lib/economics/consumer-choice/paths';
import type { Preference } from '@/lib/economics/consumer-choice/utility';
import { INCOME, SUBSTITUTION, fmt, glowPoint, money, strokePath } from '../shared/chart';

/**
 * Ordinary (Marshallian) demand holds money income fixed; compensated
 * (Hicksian) demand holds utility fixed by adjusting income as the price
 * moves. The compensated curve is the substitution effect alone, so it always
 * slopes down; the horizontal gap between the curves at any price is the
 * income effect.
 */

const HEIGHT = 400;
const PY = 3;
const BUDGET_INCOME = 20;
const P_MIN = 0.5;
const P_MAX = 2.2;
const X_MAX = 22;

type Preset = 'normal' | 'inferior' | 'giffen';

const PRESETS: Record<Preset, { label: string; pref: Preference }> = {
  normal: { label: 'Normal', pref: { kind: 'cobb-douglas', a: 0.5 } },
  inferior: { label: 'Inferior', pref: { kind: 'subsistence', calories: 10, strength: 0.3 } },
  giffen: { label: 'Giffen', pref: { kind: 'subsistence', calories: 10, strength: 2 } },
};

export function TwoDemandCurves() {
  const [preset, setPreset] = useState<Preset>('normal');
  const [p0, setP0] = useState(1);
  const [p1, setP1] = useState(1.6);

  const { pref } = PRESETS[preset];
  const base = { px: p0, py: PY, income: BUDGET_INCOME };
  const u0 = indirectUtility(pref, base);
  const prices = useMemo(() => linspace(P_MIN, P_MAX, 120), []);
  const ordinary = useMemo(() => demandCurve(pref, { px: 1, py: PY, income: BUDGET_INCOME }, prices), [pref, prices]);
  const compensated = useMemo(() => compensatedDemandCurve(pref, PY, u0, prices), [pref, u0, prices]);
  const xA = bestBundle(pref, base).x;
  const xB = cheapestBundle(pref, { px: p1, py: PY }, u0).x;
  const xC = bestBundle(pref, { ...base, px: p1 }).x;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -X_MAX * 0.07, xMax: X_MAX, yMin: -P_MAX * 0.09, yMax: P_MAX * 1.05 }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: 'rice (kg per month)', yLabel: 'price of rice ($ per kg)' });
      strokePath(ctx, view, compensated.map(([p, x]) => [x, p]), { color: SUBSTITUTION, width: 2.25, dash: [7, 5] });
      strokePath(ctx, view, ordinary.map(([p, x]) => [x, p]), { color: ECON.demand, width: 3 });
      drawSegment(ctx, view, xA, p0, xA, p1, { color: 'rgba(226, 232, 240, 0.35)', width: 1, dash: [3, 4] });
      drawSegment(ctx, view, 0, p1, X_MAX, p1, { color: 'rgba(253, 230, 138, 0.25)', width: 1 });
      const lane = (P_MAX - P_MIN) * 0.03;
      if (Math.abs(xB - xA) > 0.05) drawArrow(ctx, view, xA, p1 + lane, xB, p1 + lane, { color: SUBSTITUTION, width: 2.5 });
      if (Math.abs(xC - xB) > 0.05) drawArrow(ctx, view, xB, p1 - lane, xC, p1 - lane, { color: INCOME, width: 2.5 });
      glowPoint(ctx, view, xA, p0, ECON.text, 5);
      drawLabel(ctx, view, 'A', xA, p0, { dx: 8, dy: 4, baseline: 'top' });
      glowPoint(ctx, view, xB, p1, SUBSTITUTION, 5);
      drawLabel(ctx, view, 'B', xB, p1, { dx: -8, dy: -6, align: 'right', color: SUBSTITUTION });
      glowPoint(ctx, view, xC, p1, ECON.demand, 6);
      drawLabel(ctx, view, 'C', xC, p1, { dx: 8, dy: -6, color: ECON.demand });
      drawScreenText(ctx, 'ordinary demand (income fixed)', width - 10, 10, { color: ECON.demand, align: 'right' });
      drawScreenText(ctx, 'compensated demand (utility fixed)', width - 10, 28, { color: SUBSTITUTION, align: 'right' });
    },
    [preset, p0, p1, u0]
  );

  const story: Record<Preset, React.ReactNode> = {
    normal: (
      <>
        For a normal good the income effect adds to the substitution effect, so the ordinary demand curve is{' '}
        <strong>flatter</strong> than the compensated one through A: quantity responds more to price when income is not
        topped up.
      </>
    ),
    inferior: (
      <>
        For an inferior good the income effect works against the substitution effect, so the ordinary curve is{' '}
        <strong>steeper</strong> than the compensated one. It still slopes down: the substitution effect is bigger.
      </>
    ),
    giffen: (
      <>
        For a Giffen good the income effect overwhelms the substitution effect and the ordinary curve{' '}
        <strong>slopes up</strong>. The compensated curve still slopes down, as it must: holding satisfaction fixed, a
        dearer good is always bought less.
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
        aria-label={`Ordinary and compensated demand curves for rice through the point at ${money(p0)}. At ${money(p1)} the compensated quantity is ${fmt(xB, 2)} kg and the ordinary quantity ${fmt(xC, 2)} kg.`}
      />
      <DemoControls>
        <OptionGroup aria-label="Kind of good" options={(Object.keys(PRESETS) as Preset[]).map((p) => ({ value: p, label: PRESETS[p].label }))} value={preset} onValueChange={setPreset} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${xB - xA >= 0 ? '+' : '−'}${fmt(Math.abs(xB - xA), 2)}`} label="substitution effect (A → B), kg" tone="teal" />
          <DemoStat value={`${xC - xB >= 0 ? '+' : '−'}${fmt(Math.abs(xC - xB), 2)}`} label="income effect (B → C), kg" tone="amber" />
          <DemoStat value={`${xC - xA >= 0 ? '+' : '−'}${fmt(Math.abs(xC - xA), 2)}`} label="move along ordinary demand, kg" tone="cyan" />
        </div>
        <DemoCallout>{story[preset]}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Starting price (A)" value={p0} displayValue={money(p0)} min={0.7} max={1.8} step={0.05} onValueChange={setP0} />
          <LabeledSlider label="New price" value={p1} displayValue={money(p1)} min={P_MIN} max={P_MAX} step={0.05} tone="amber" onValueChange={setP1} />
        </div>
        <DemoNote>
          Same rice-and-meat buyer as above: meat {money(PY)} a kg, {money(BUDGET_INCOME, 0)} a month. The compensated
          curve is the Hicksian demand curve; its slope at A is the pure substitution effect that appears in the Slutsky
          equation.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
