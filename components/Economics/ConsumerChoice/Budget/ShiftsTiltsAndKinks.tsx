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
import { drawLabel, drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { areaUnder, giftCardFrontier, quantityDiscountFrontier } from '@/lib/economics/consumer-choice/budget';
import { drawGoodsAxes, fillPolygon, fmt, goodsView, inQuadrant, money, strokePath } from '../shared/chart';

/**
 * Six things that can happen to a budget, morphing from before to after.
 * Every frontier is stored as three points (the second is the kink, if
 * any), so before and after can be blended point by point.
 */

const HEIGHT = 380;
const X_MAX = 34;
const Y_MAX = 16;
const BASE = { px: 3, py: 6, income: 60 };

type Event = 'raise' | 'coffee-up' | 'inflation' | 'gift-card' | 'loyalty' | 'ration';
type Frontier = [number, number][];

const line = (px: number, py: number, income: number, atX = income / px / 2): Frontier => [
  [0, income / py],
  [atX, (income - px * atX) / py],
  [income / px, 0],
];

const EVENTS: Record<Event, { label: string; before: Frontier; after: Frontier; story: React.ReactNode }> = {
  raise: {
    label: 'Pay rise',
    before: line(BASE.px, BASE.py, BASE.income),
    after: line(BASE.px, BASE.py, 90),
    story: (
      <>
        Income rises from $60 to $90 at the same prices. The line moves out <strong>parallel</strong> to itself: the slope
        is the price ratio, and that has not changed. Every bundle on the old line now leaves $30 over.
      </>
    ),
  },
  'coffee-up': {
    label: 'Coffee doubles',
    before: line(BASE.px, BASE.py, BASE.income),
    after: line(6, BASE.py, BASE.income),
    story: (
      <>
        Coffee goes from $3 to $6. The line <strong>pivots</strong> about the books end, because if you buy no coffee the
        price of coffee cannot hurt you. It is now twice as steep: a cup costs a whole book instead of half of one.
      </>
    ),
  },
  inflation: {
    label: 'Everything doubles',
    before: line(BASE.px, BASE.py, BASE.income),
    after: line(2 * BASE.px, 2 * BASE.py, 2 * BASE.income),
    story: (
      <>
        Both prices and income double. Nothing moves. The budget set depends only on <strong>relative</strong> prices and
        on income measured in goods; doubling every number in px·x + py·y = I leaves the same bundles affordable.
      </>
    ),
  },
  'gift-card': {
    label: '$24 book gift card',
    before: line(BASE.px, BASE.py, BASE.income, BASE.income / BASE.px),
    after: giftCardFrontier(BASE, 24),
    story: (
      <>
        A $24 gift card that only works at the bookshop. The book end moves out by 4 books, but the coffee end cannot: the
        card buys no coffee. The frontier gains a <strong>kink</strong> and a vertical drop. Cash worth $24 would have
        moved the whole line; whether the card is worth less than cash depends on whether you wanted more than 4 books
        anyway.
      </>
    ),
  },
  loyalty: {
    label: 'Loyalty card',
    before: line(BASE.px, BASE.py, BASE.income, 10),
    after: quantityDiscountFrontier(BASE, 10, 0.5),
    story: (
      <>
        Coffee is half price after your tenth cup. Past 10 cups the line is flatter, so the frontier bends{' '}
        <strong>outward</strong>. The budget set is no longer convex: the average of two affordable bundles can be
        unaffordable. Firms design deals like this to pull heavy users further along.
      </>
    ),
  },
  ration: {
    label: 'Ration: 12 cups',
    before: line(BASE.px, BASE.py, BASE.income, 12),
    after: [
      [0, BASE.income / BASE.py],
      [12, (BASE.income - 12 * BASE.px) / BASE.py],
      [12, 0],
    ],
    story: (
      <>
        Coffee is rationed at 12 cups a month. Prices and income are unchanged, but the budget set is cut off by a
        vertical wall at 12 cups. Money no longer limits coffee beyond that point, the rule does.
      </>
    ),
  },
};

const blend = (a: Frontier, b: Frontier, t: number): Frontier => a.map(([x, y], i) => [x + t * (b[i][0] - x), y + t * (b[i][1] - y)]);
const close = (f: Frontier): Frontier => [[0, 0], ...f];

export function ShiftsTiltsAndKinks() {
  const [event, setEvent] = useState<Event>('raise');
  const [t, setT] = useState(1);
  const [playing, setPlaying] = useState(false);

  const { before, after, story } = EVENTS[event];
  const now = blend(before, after, t);
  const areaBefore = areaUnder(before);
  const areaNow = areaUnder(now);

  useAnimationFrame((dt) => {
    const next = Math.min(1, t + dt / 1.6);
    setT(next);
    if (next >= 1) setPlaying(false);
  }, playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = goodsView(width, height, X_MAX, Y_MAX);
      drawGoodsAxes(ctx, view, 'coffee (cups)', 'books');
      inQuadrant(ctx, view, () => {
        fillPolygon(ctx, view, close(now), 'rgba(192, 132, 252, 0.18)');
        strokePath(ctx, view, before, { color: 'rgba(192, 132, 252, 0.55)', width: 1.5, dash: [6, 5] });
        strokePath(ctx, view, now, { color: ECON.budget, width: 2.75 });
      });
      drawLabel(ctx, view, 'before', before[0][0], before[0][1], { dx: 8, dy: 4, baseline: 'top', color: ECON.muted });
      drawLabel(ctx, view, `${fmt(now[0][1], 1)} books`, 0, now[0][1], { dx: 8, dy: -4, color: ECON.budget });
      const end = now[now.length - 1];
      drawLabel(ctx, view, `${fmt(end[0], 1)} cups`, end[0], 0, { dx: 0, dy: -12, align: 'center', color: ECON.budget });
      drawScreenText(ctx, EVENTS[event].label, width - 10, 10, { color: ECON.text, align: 'right' });
    },
    [event, t]
  );

  const play = () => {
    setT(0);
    setPlaying(true);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Budget set before and after: ${EVENTS[event].label}. The affordable area changes from ${fmt(areaBefore, 0)} to ${fmt(areaUnder(after), 0)}.`}
      />
      <DemoControls>
        <OptionGroup
          aria-label="What happens to the budget"
          options={(Object.keys(EVENTS) as Event[]).map((e) => ({ value: e, label: EVENTS[e].label }))}
          value={event}
          onValueChange={(e) => {
            setEvent(e);
            play();
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(now[0][1], 1)} label="most books" />
          <DemoStat value={fmt(now[2][0], 1)} label="most coffee (cups)" />
          <DemoStat value={fmt(areaNow, 0)} label="affordable area" />
          <DemoStat value={`${areaNow >= areaBefore ? '+' : '−'}${fmt(Math.abs(100 * (areaNow / areaBefore - 1)), 0)}%`} label="area change" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <LabeledSlider
          label="Before → after"
          value={t}
          displayValue={`${Math.round(100 * t)}%`}
          min={0}
          max={1}
          step={0.01}
          onValueChange={(v) => {
            setPlaying(false);
            setT(v);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={play}>
            Play the change
          </ActionButton>
        </div>
        <DemoNote>
          Starting point in every case: {money(BASE.income, 0)} a month, coffee {money(BASE.px)} a cup, books {money(BASE.py)}{' '}
          each. The dashed line is the budget before the change.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
