'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { costLadder, inventionsMade, surplusPerPerson } from '@/lib/economic-growth/ideas';
import { ECON, PART, TINY_FONT, drawScreenText, frame, line, vMarker } from '../shared/chart';

/**
 * Why market size matters. Sixty possible inventions each cost a fixed sum to
 * create; once made, each can be sold to every consumer. An inventor goes
 * ahead only if monopoly profit across the market covers the cost, so a
 * bigger market makes more inventions worthwhile, and everyone in it is
 * better off.
 */

const HEIGHT = 320;
const COUNT = 60;
const COSTS = costLadder(COUNT, 1, 10000);

export function MarketSize() {
  const [logL, setLogL] = useState(2);
  const [cost, setCost] = useState(0.2);
  const [expired, setExpired] = useState(false);
  const L = Math.pow(10, logL);
  const made = inventionsMade(L, cost, COSTS);
  const surplus = surplusPerPerson(made, cost, expired);
  const curve = useMemo(() => Array.from({ length: 161 }, (_, i) => {
    const x = (5 * i) / 160;
    return [x, inventionsMade(Math.pow(10, x), cost, COSTS)] as [number, number];
  }), [cost]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: 0,
        xMax: 5,
        yMin: 0,
        yMax: COUNT,
        xFormat: (v) => (v === 0 ? '1' : `10${'⁰¹²³⁴⁵'[Math.round(v)]}`),
        xTicks: [0, 1, 2, 3, 4, 5],
        xLabel: 'number of consumers (log scale)',
        yLabel: 'inventions worth making',
        pad: [30, 14, 34, 40],
      });
      line(ctx, f, curve, PART.tfp, { width: 2.4 });
      vMarker(ctx, f, logL, `${made} of ${COUNT} invented`, ECON.price);
      const perConsumer = ((1 - cost) * (1 - cost)) / 4;
      drawScreenText(ctx, `profit per consumer ${perConsumer.toFixed(3)}`, f.right - 4, f.bottom - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [logL, cost, curve],
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`With ${Math.round(L)} consumers, ${made} of ${COUNT} inventions are worth making.`} />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={L >= 1000 ? `${(L / 1000).toFixed(L >= 10000 ? 0 : 1)}k` : String(Math.round(L))} label="consumers" />
          <DemoStat value={String(made)} label="inventions made" tone="emerald" />
          <DemoStat value={surplus.toFixed(2)} label="consumer surplus per person" tone="amber" />
        </div>
        <DemoCallout>
          {made === 0 ? (
            <>No invention pays in a market this small: each would cost more to create than its inventor could ever earn from so few buyers.</>
          ) : made === COUNT ? (
            <>Every invention is worth making. A market this large covers even the most expensive fixed cost, and each person enjoys the whole catalogue.</>
          ) : (
            <>
              With {Math.round(L).toLocaleString()} consumers, {made} inventions cover their fixed costs. Multiply the market by ten and more become
              worthwhile, so each person gets more goods. Because an idea is nonrival, a bigger population means more ideas per person, not fewer:
              the opposite of Malthus’s land.{' '}
              {expired ? 'With patents expired, goods sell at marginal cost and surplus rises, but now nobody would have paid to invent them.' : ''}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Number of consumers" value={logL} displayValue={Math.round(L).toLocaleString()} min={0} max={5} step={0.05} onValueChange={setLogL} />
          <LabeledSlider label="Marginal cost of making each unit" value={cost} displayValue={cost.toFixed(2)} min={0} max={0.9} step={0.01} onValueChange={setCost} />
        </div>
        <ToggleButton pressed={expired} onPressedChange={setExpired}>
          Patents expired (price falls to marginal cost)
        </ToggleButton>
        <DemoNote>
          Each consumer buys q = 1 − p of each good. A monopolist charges (1 + c)/2 and earns (1 − c)²/4 per consumer, so invention i is made if
          L(1 − c)²/4 covers its fixed cost; fixed costs run evenly on a log scale from 1 to 10,000. A stylised version of the market-size logic in
          Romer (1990).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
