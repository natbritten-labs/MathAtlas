'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { GOLD, TINY, panel, series, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { coopWeek, createCoop, setCouponSupply, totalCoupons, type Coop } from '@/lib/economics/cycles-and-chaos/babysitting';
import { FUCHSIA, withAlpha } from '../shared/colors';

/**
 * The co-op's story as a timeline. A bigger co-op runs on its own, a few
 * weeks a second. The reader plays the board: make everyone decide to save
 * up coupons for the summer, and the evenings out collapse though nobody's
 * wish to go out has changed; issue more coupons and they come back. The
 * upper chart is activity, the lower one the coupons per household against
 * the reserve people want to hold.
 */

const HOUSEHOLDS = 80;
const HISTORY = 160;
const WEEKS_PER_SECOND = 6;

interface Event {
  week: number;
  label: string;
}

export function SavingForSummer() {
  const [target, setTarget] = useState(4);
  const [playing, setPlaying] = useState(true);
  const coopRef = useRef<Coop>(createCoop(HOUSEHOLDS, 4, 3));
  const targets = useRef<number[]>([]);
  const supplies = useRef<number[]>([]);
  const events = useRef<Event[]>([]);
  const acc = useRef(0);
  const [, setVersion] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);

  useAnimationFrame((dt) => {
    acc.current += dt * WEEKS_PER_SECOND;
    let stepped = false;
    while (acc.current >= 1) {
      acc.current -= 1;
      coopWeek(coopRef.current, { target, floatPrice: false });
      targets.current.push(target);
      supplies.current.push(totalCoupons(coopRef.current) / HOUSEHOLDS);
      stepped = true;
    }
    if (stepped) {
      redraw();
      setVersion((v) => v + 1);
    }
  }, playing && visible);

  const mark = (label: string) => events.current.push({ week: coopRef.current.week, label });

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const coop = coopRef.current;
      const first = Math.max(0, coop.week - HISTORY);
      const topBox: Box = { x: 8, y: 8, w: width - 16, h: height * 0.6 - 12 };
      const botBox: Box = { x: 8, y: height * 0.6 + 4, w: width - 16, h: height * 0.4 - 12 };
      const a = panel(ctx, topBox, 'Evenings out per week, share of households', { padLeft: 34, padBottom: 12 });
      const out = coop.history.slice(first).map((w) => w.outings / HOUSEHOLDS);
      for (const v of [0, 0.2, 0.4]) drawScreenText(ctx, `${v * 100}%`, a.x - 4, a.y + a.h - (v / 0.45) * a.h, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      series(ctx, a, out, 0, 0.45, { color: FUCHSIA, width: 2, slots: HISTORY, fill: withAlpha(FUCHSIA, 0.16) });
      const b = panel(ctx, botBox, 'Coupons per household, and the reserve people want', { padLeft: 34, padBottom: 12 });
      const hi = Math.max(8, ...supplies.current.slice(first), ...targets.current.slice(first)) + 1;
      for (const v of [0, 4, 8]) drawScreenText(ctx, String(v), b.x - 4, b.y + b.h - (v / hi) * b.h, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      series(ctx, b, supplies.current.slice(first), 0, hi, { color: GOLD, width: 2, slots: HISTORY });
      series(ctx, b, targets.current.slice(first), 0, hi, { color: '#e2e8f0', width: 1.5, slots: HISTORY, dash: [5, 4] });
      drawScreenText(ctx, 'coupons held', b.x + 6, b.y + 2, { color: GOLD, font: TINY });
      drawScreenText(ctx, 'reserve wanted', b.x + 82, b.y + 2, { color: '#e2e8f0', font: TINY });
      // event markers across both charts
      for (const e of events.current) {
        if (e.week < first) continue;
        const x = a.x + ((e.week - first) / (HISTORY - 1)) * a.w;
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.5)';
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(x, a.y);
        ctx.lineTo(x, b.y + b.h);
        ctx.stroke();
        ctx.setLineDash([]);
        drawScreenText(ctx, e.label, x + 3, a.y + 2, { color: ECON.equilibrium, font: TINY });
      }
    },
    []
  );

  const coop = coopRef.current;
  const recent = coop.history.slice(-12);
  const rate = recent.length ? recent.reduce((s, w) => s + w.outings, 0) / recent.length / HOUSEHOLDS : 0;
  const supply = totalCoupons(coop) / HOUSEHOLDS;
  const sitters = recent.length ? recent.reduce((s, w) => s + w.wantSit, 0) / recent.length : 0;

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[360px] w-full"
          role="img"
          aria-label={`Timeline of a babysitting co-op: ${(rate * 100).toFixed(0)}% of households going out each week recently, holding ${supply.toFixed(1)} coupons each against a desired reserve of ${target}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(rate * 100).toFixed(0)}%`} label="going out each week (recent)" tone="fuchsia" />
          <DemoStat value={supply.toFixed(1)} label="coupons per household" tone="amber" />
          <DemoStat value={sitters.toFixed(0)} label={`offering to sit each week, of ${HOUSEHOLDS}`} />
        </div>
        <DemoCallout>
          {target > supply + 0.5
            ? 'Everyone wants a bigger reserve than the co-op has coupons. Each couple tries to save by sitting more and going out less, but one couple’s saving is another’s lost earnings: the co-op as a whole cannot add a single coupon. Activity slumps.'
            : supply > target + 1.5
              ? 'Now there are far more coupons than anyone wants to hold. Couples are keen to spend them, sitters are scarce, and many evenings out never happen.'
              : 'The coupons in circulation match the reserves people want, so spending and earning balance and the co-op is busy.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setTarget(7);
              mark('saving for summer');
            }}
            disabled={target === 7}
          >
            Everyone saves up for summer
          </ActionButton>
          <ActionButton
            onClick={() => {
              setCouponSupply(coopRef.current, supply + 3);
              mark('+3 coupons each');
            }}
          >
            Issue 3 more coupons each
          </ActionButton>
          <ActionButton
            onClick={() => {
              setCouponSupply(coopRef.current, Math.max(0, supply - 3));
              mark('−3 coupons each');
            }}
          >
            Withdraw 3 coupons each
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTarget(4);
              mark('back to normal');
            }}
            disabled={target === 4}
          >
            Reserves back to 4
          </ActionButton>
          <ActionButton onClick={() => setPlaying((p) => !p)}>{playing ? 'Pause' : 'Play'}</ActionButton>
        </div>
        <DemoNote>
          Same stylised rules as above, with {HOUSEHOLDS} households and the price fixed at one coupon an evening, as in the
          real co-op. Six weeks pass each second.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
