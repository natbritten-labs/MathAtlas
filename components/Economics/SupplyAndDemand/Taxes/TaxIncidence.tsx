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
} from '@/components/shared/DemoControls';
import { drawPoint, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { demandThrough, supplyThrough } from '@/lib/economics/supply-and-demand/curves';
import { buyerShareOfTax, perUnitTax } from '@/lib/economics/supply-and-demand/policy';
import {
  BOLD_FONT,
  SMALL_FONT,
  clearChart,
  drawDemandCurve,
  drawMarketAxes,
  drawPriceLine,
  drawSupplyCurve,
  fillPolygon,
  marketView,
  money,
  num,
  percent,
} from '../shared/marketChart';

/**
 * Who really pays a tax? Not whoever the law says. Rotate demand and supply
 * through the same equilibrium and keep the tax fixed: the burden always
 * falls more heavily on the side of the market that is less able to walk
 * away, in the ratio Es : |Ed|.
 */

const HEIGHT = 400;
const Q_MAX = 200;
const P_MAX = 6;
const Q0 = 100;
const P0 = 3;

const PRESETS = [
  { label: 'Cigarettes', ed: 0.4, es: 2, note: 'Smokers respond little to price while tobacco firms could sell elsewhere, so smokers bear most of a cigarette tax.' },
  { label: 'Luxury boats, 1991', ed: 2.5, es: 0.5, note: 'The US luxury tax of 1991 hit yacht buyers, who could buy abroad, buy used or spend on something else. The burden fell on boatyards and their workers, and the tax was repealed in 1993.' },
  { label: 'Land', ed: 1, es: 0.1, note: 'The supply of land is almost fixed, so a tax on land values falls almost entirely on landowners: Henry George’s argument for a land tax.' },
  { label: 'Equally elastic', ed: 1, es: 1, note: 'With equal elasticities the burden is shared half and half.' },
];

export function TaxIncidence() {
  const [ed, setEd] = useState(0.4);
  const [es, setEs] = useState(2);
  const [tax, setTax] = useState(1);
  const D = demandThrough(Q0, P0, ed);
  const S = supplyThrough(Q0, P0, es);
  const out = perUnitTax(D, S, tax);
  const share = buyerShareOfTax(D, S);
  const preset = PRESETS.find((p) => p.ed === ed && p.es === es);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = marketView(width, height, Q_MAX, P_MAX);
      clearChart(ctx, width, height);
      drawMarketAxes(ctx, view, { xLabel: 'Quantity (thousands)', yLabel: 'Price ($)' });
      const { q, buyerPrice: pb, sellerPrice: ps } = out;
      // the burden, split at the old price
      fillPolygon(ctx, view, [[0, P0], [q, P0], [q, pb], [0, pb]], 'rgba(56, 189, 248, 0.40)');
      fillPolygon(ctx, view, [[0, ps], [q, ps], [q, P0], [0, P0]], 'rgba(251, 146, 60, 0.40)');
      fillPolygon(ctx, view, [[q, pb], [Q0, P0], [q, ps]], ECON.deadweightLoss);
      drawDemandCurve(ctx, view, D);
      drawSupplyCurve(ctx, view, S);
      drawPriceLine(ctx, view, P0, { color: 'rgba(253, 230, 138, 0.5)', width: 1, label: `before ${money(P0)}` });
      drawPoint(ctx, view, Q0, P0, { color: ECON.equilibrium, r: 4, hollow: true });
      if (q > 4) {
        drawScreenText(ctx, `buyers ${percent(share)}`, view.sx(q / 2), view.sy((pb + P0) / 2), {
          color: ECON.text, align: 'center', baseline: 'middle', font: BOLD_FONT,
        });
        drawScreenText(ctx, `sellers ${percent(1 - share)}`, view.sx(q / 2), view.sy((ps + P0) / 2), {
          color: ECON.text, align: 'center', baseline: 'middle', font: BOLD_FONT,
        });
      }
      drawScreenText(ctx, `buyers pay ${money(pb)}`, view.sx(q) + 8, view.sy(pb), { color: ECON.demand, baseline: 'middle', font: SMALL_FONT });
      drawScreenText(ctx, `sellers keep ${money(ps)}`, view.sx(q) + 8, view.sy(ps), { color: ECON.supply, baseline: 'middle', font: SMALL_FONT });
    },
    [ed, es, tax]
  );

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A ${money(tax)} tax with demand elasticity ${num(ed, 2)} and supply elasticity ${num(es, 2)}: buyers bear ${percent(share)} and sellers ${percent(1 - share)}.`}
      />
      <DemoControls>
        <div className="flex h-8 w-full overflow-hidden rounded-md text-xs font-medium" aria-hidden>
          <div className="flex items-center justify-center bg-sky-400/70 text-slate-950" style={{ width: `${share * 100}%` }}>
            {share > 0.12 && `buyers ${percent(share)}`}
          </div>
          <div className="flex items-center justify-center bg-orange-400/70 text-slate-950" style={{ width: `${(1 - share) * 100}%` }}>
            {share < 0.88 && `sellers ${percent(1 - share)}`}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`+${money(out.buyerPrice - P0)}`} label="rise in what buyers pay" tone="cyan" />
          <DemoStat value={`−${money(P0 - out.sellerPrice)}`} label="fall in what sellers keep" tone="orange" />
          <DemoStat value={`${num(es, 2)} : ${num(ed, 2)}`} label="buyers’ share : sellers’ share = Es : |Ed|" />
          <DemoStat value={money(out.deadweightLoss, 1) + 'k'} label="deadweight loss" alarming={out.deadweightLoss > 0.5} />
        </div>
        <DemoCallout>
          {preset ? (
            <>
              <strong>{preset.label}.</strong> {preset.note}
            </>
          ) : share > 0.55 ? (
            'Demand is the less elastic side: buyers have fewer ways to avoid the tax, so they bear more of it.'
          ) : share < 0.45 ? (
            'Supply is the less elastic side: sellers have fewer ways to avoid the tax, so they bear more of it.'
          ) : (
            'The two sides are about equally elastic, so they share the tax roughly equally.'
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Demand elasticity (size)" value={ed} displayValue={num(ed, 2)} min={0.1} max={3} step={0.05} onValueChange={setEd} tone="cyan" />
          <LabeledSlider label="Supply elasticity" value={es} displayValue={num(es, 2)} min={0.1} max={3} step={0.05} onValueChange={setEs} tone="orange" />
          <LabeledSlider label="Tax per unit" value={tax} displayValue={money(tax)} min={0.1} max={2} step={0.05} onValueChange={setTax} tone="violet" />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} primary={preset === p} onClick={() => { setEd(p.ed); setEs(p.es); }}>
              {p.label}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          Both curves are straight lines turned about the same starting point (100 thousand units at $3) to the chosen elasticities there.
          The preset elasticities are illustrative, chosen to show the direction of each real case.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
