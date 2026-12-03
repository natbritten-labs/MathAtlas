'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { drawAxes, drawScreenText, makeView, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { bestBundle } from '@/lib/economics/consumer-choice/choice';
import { demandCurve, linspace } from '@/lib/economics/consumer-choice/paths';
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
 * Two linked charts with the same horizontal axis, cups of coffee. Above,
 * the budget line pivots as the price of coffee changes and the best bundle
 * moves along the price-consumption path. Below, each price is plotted
 * against the quantity chosen at it, and the individual demand curve draws
 * itself.
 */

const TOP = 300;
const BOTTOM = 260;
const X_MAX = 20;
const P_MIN = 1.5;
const P_MAX = 8;

type Kind = 'cobb-douglas' | 'complements' | 'substitutes' | 'quasilinear';

const SETUPS: Record<Kind, { label: string; pref: Preference; py: number; income: number; yMax: number }> = {
  'cobb-douglas': { label: 'Coffee & books', pref: { kind: 'cobb-douglas', a: 0.4 }, py: 6, income: 60, yMax: 12 },
  complements: { label: 'Coffee & milk', pref: { kind: 'complements', a: 1, b: 1 }, py: 1, income: 30, yMax: 14 },
  substitutes: { label: 'Coffee & tea', pref: { kind: 'substitutes', a: 1, b: 1 }, py: 3, income: 30, yMax: 12 },
  quasilinear: { label: 'Coffee & everything else', pref: { kind: 'quasilinear', a: 12 }, py: 1, income: 40, yMax: 42 },
};

const snap = (p: number) => Math.round(p * 20) / 20;

export function TraceTheDemandCurve() {
  const [kind, setKind] = useState<Kind>('cobb-douglas');
  const [px, setPx] = useState(6);
  const [trail, setTrail] = useState<number[]>([6]);
  const [reveal, setReveal] = useState(false);
  const [playing, setPlaying] = useState(false);
  // the sweep runs on a continuous price; the chart snaps it to 5-cent steps
  const sweepRef = useRef(P_MAX);

  const { pref, py, income, yMax } = SETUPS[kind];
  const goods = GOODS[kind];
  const budget = { px, py, income };
  const best = bestBundle(pref, budget);
  const full = useMemo(() => demandCurve(pref, { px: 1, py, income }, linspace(P_MIN, P_MAX, 260)), [pref, py, income]);
  const traced = [...new Set(trail)].sort((a, b) => a - b).map((p) => ({ p, b: bestBundle(pref, { px: p, py, income }) }));

  const moveTo = (p: number) => {
    const s = snap(p);
    setPx(s);
    setTrail((t) => (t.includes(s) ? t : [...t, s]));
  };

  useAnimationFrame((dt) => {
    const next = Math.max(P_MIN, sweepRef.current - ((P_MAX - P_MIN) * dt) / 6);
    sweepRef.current = next;
    moveTo(next);
    if (next <= P_MIN) setPlaying(false);
  }, playing);

  const { canvasRef: topRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, X_MAX, yMax);
      drawGoodsAxes(ctx, view, axisLabel(goods.x), axisLabel(goods.y));
      inQuadrant(ctx, view, () => {
        for (const { p } of traced.filter((_, i) => i % 6 === 0)) drawBudgetLine(ctx, view, { px: p, py, income }, { color: 'rgba(192, 132, 252, 0.13)', width: 1 });
        drawBudgetLine(ctx, view, budget);
        drawIndifference(ctx, view, pref, best.utility, { width: 2 });
        strokePath(ctx, view, traced.map(({ b }) => [b.x, b.y]), { color: CHOSEN, width: 2.25 });
        strokePath(ctx, view, [[best.x, best.y], [best.x, 0]], { color: 'rgba(253, 230, 138, 0.5)', width: 1, dash: [3, 4] });
      });
      glowPoint(ctx, view, best.x, Math.min(best.y, yMax), CHOSEN, 6);
      drawScreenText(ctx, 'price-consumption path', width - 10, 10, { color: CHOSEN, align: 'right' });
    },
    [kind, px, trail]
  );

  const { canvasRef: bottomRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -X_MAX * 0.07, xMax: X_MAX, yMin: -P_MAX * 0.1, yMax: P_MAX * 1.06 }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      drawAxes(ctx, view, { xLabel: axisLabel(goods.x), yLabel: 'price of coffee ($)' });
      if (reveal) strokePath(ctx, view, full.map(([p, x]) => [x, p]), { color: 'rgba(56, 189, 248, 0.35)', width: 2, dash: [6, 5] });
      // connect neighbouring traced prices only when they are close, so jumps stay visible
      for (let i = 1; i < traced.length; i++) {
        const a = traced[i - 1];
        const b = traced[i];
        if (b.p - a.p <= 0.051 && Math.abs(b.b.x - a.b.x) < X_MAX * 0.2) strokePath(ctx, view, [[a.b.x, a.p], [b.b.x, b.p]], { color: ECON.demand, width: 3 });
      }
      for (const { p, b } of traced) {
        ctx.beginPath();
        ctx.arc(view.sx(b.x), view.sy(p), 2, 0, 2 * Math.PI);
        ctx.fillStyle = ECON.demand;
        ctx.fill();
      }
      strokePath(ctx, view, [[best.x, P_MAX * 1.06], [best.x, px]], { color: 'rgba(253, 230, 138, 0.5)', width: 1, dash: [3, 4] });
      strokePath(ctx, view, [[0, px], [best.x, px]], { color: 'rgba(253, 230, 138, 0.35)', width: 1, dash: [3, 4] });
      glowPoint(ctx, view, best.x, px, ECON.demand, 6);
      drawScreenText(ctx, 'demand curve for coffee', width - 10, 10, { color: ECON.demand, align: 'right' });
    },
    [kind, px, trail, reveal]
  );

  const story: Record<Kind, React.ReactNode> = {
    'cobb-douglas': (
      <>
        This buyer always spends 40% of {money(income, 0)} on coffee, so quantity × price stays at {money(0.4 * income, 0)}:
        the demand curve is the hyperbola x = 24 / p, and book purchases never change.
      </>
    ),
    complements: (
      <>
        Coffee always comes with milk, so the buyer reacts to the price of the <em>pair</em>: x = {money(income, 0)} / (p +{' '}
        {money(py)}). Demand slopes down, but more gently than you might expect, because milk is part of every cup.
      </>
    ),
    substitutes: (
      <>
        Coffee and tea are interchangeable to this buyer, so above the tea price of {money(py)} they buy no coffee at all,
        and below it they spend everything on coffee. The demand curve is <strong>all or nothing</strong>, with a jump at{' '}
        {money(py)}.
      </>
    ),
    quasilinear: (
      <>
        With quasilinear tastes the buyer keeps buying until the next cup is worth exactly its price: x = (6 / p)². Income
        plays no part, so this demand curve is also the buyer&apos;s marginal value of coffee, cup by cup.
      </>
    ),
  };

  return (
    <DemoFrame>
      <canvas
        ref={topRef}
        className="block w-full"
        style={{ height: TOP }}
        role="img"
        aria-label={`Budget line for ${goods.x.name.toLowerCase()} and ${goods.y.name.toLowerCase()} with coffee at ${money(px)}. The best bundle has ${fmt(best.x, 2)} cups.`}
      />
      <canvas
        ref={bottomRef}
        className="block w-full border-t"
        style={{ height: BOTTOM }}
        role="img"
        aria-label={`Demand curve traced so far: at ${money(px)} the buyer wants ${fmt(best.x, 2)} cups.`}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Pair of goods"
          options={(Object.keys(SETUPS) as Kind[]).map((k) => ({ value: k, label: SETUPS[k].label }))}
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            setTrail([px]);
            setPlaying(false);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={money(px)} label="price of coffee" tone="amber" />
          <DemoStat value={fmt(best.x, 2)} label="cups demanded" tone="cyan" />
          <DemoStat value={money(px * best.x)} label="spent on coffee" />
          <DemoStat value={traced.length} label="prices traced" />
        </div>
        <DemoCallout tone="cyan">{story[kind]}</DemoCallout>
        <LabeledSlider label="Price of coffee" value={px} displayValue={money(px)} min={P_MIN} max={P_MAX} step={0.05} tone="amber" onValueChange={(v) => {
            setPlaying(false);
            moveTo(v);
          }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => {
              sweepRef.current = P_MAX;
              setTrail([]);
              setPx(P_MAX);
              setPlaying(true);
            }}>
            Sweep the price down
          </ActionButton>
          <ActionButton onClick={() => setTrail([px])}>Clear the trace</ActionButton>
          <ToggleButton pressed={reveal} onPressedChange={setReveal}>
            Show the whole curve
          </ToggleButton>
        </div>
        <DemoNote>
          Only the price of coffee changes: income ({money(income, 0)}), the price of {goods.y.name.toLowerCase()} (
          {money(py)}) and tastes stay fixed. Change any of those and the whole demand curve moves instead, which is the
          last demo on this page.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
