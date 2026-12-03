'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { TINY, panel, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import {
  COBWEB_DEFAULTS,
  LAMBDA_RANGE,
  attractor,
  demand,
  detectPeriod,
  simulateMarket,
  steadyPrice,
  supply,
} from '@/lib/economics/cycles-and-chaos/chaotic-cobweb';
import { FUCHSIA, withAlpha } from '../shared/colors';

/**
 * The cobweb with a bend in it. Supply is S-shaped: farmers barely respond
 * to very low or very high expected prices, and respond strongly in between.
 * Each year they plant for the price they expect (a point on the supply
 * curve), the harvest sells at whatever price clears the market (straight
 * down or up to the demand curve), and they revise their expectation a
 * fifth of the way toward that price. Raise the steepness and the web that
 * once wound inward settles into a two-year cycle, then four, then never
 * repeats at all.
 */

const YEARS_SHOWN = 40;
const P_MAX = 8.4;
const Q_MAX = 2.15;
const PRESETS = [
  { lambda: 1.5, label: 'Gentle' },
  { lambda: 3, label: '2-year cycle' },
  { lambda: 4.6, label: '4-year cycle' },
  { lambda: 12, label: 'Chaos' },
];

export function CurvedCobweb() {
  const [lambda, setLambda] = useState(3);
  const [playing, setPlaying] = useState(true);
  const yearRef = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const [, setVersion] = useState(0);
  const params = { ...COBWEB_DEFAULTS, lambda };
  const market = useMemo(() => simulateMarket({ ...COBWEB_DEFAULTS, lambda }, 400, 3.6), [lambda]);
  const period = useMemo(() => detectPeriod(attractor({ ...COBWEB_DEFAULTS, lambda })), [lambda]);
  const pStar = steadyPrice(params);

  useAnimationFrame((dt) => {
    const before = Math.floor(yearRef.current);
    yearRef.current = Math.min(market.length - 1, yearRef.current + dt * 2.2);
    if (Math.floor(yearRef.current) !== before) setVersion((x) => x + 1);
    if (yearRef.current >= market.length - 1) setPlaying(false);
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 620;
      const left: Box = narrow ? { x: 8, y: 8, w: width - 16, h: height * 0.56 } : { x: 8, y: 8, w: width * 0.5, h: height - 16 };
      const right: Box = narrow ? { x: 8, y: height * 0.56 + 16, w: width - 16, h: height * 0.44 - 24 } : { x: width * 0.5 + 16, y: 8, w: width * 0.5 - 24, h: height - 16 };
      const year = yearRef.current;
      const t = Math.floor(year);
      const frac = year - t;
      // supply and demand
      const b = panel(ctx, left, 'The market', { padLeft: 30, padBottom: 22 });
      const qx = (q: number) => b.x + (q / Q_MAX) * b.w;
      const py = (p: number) => b.y + b.h - (p / P_MAX) * b.h;
      for (const p of [0, 2, 4, 6, 8]) drawScreenText(ctx, String(p), b.x - 4, py(p), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      for (const q of [0, 1, 2]) drawScreenText(ctx, String(q), qx(q), b.y + b.h + 3, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'quantity →', b.x + b.w, b.y + b.h + 12, { color: ECON.muted, align: 'right', font: TINY });
      drawScreenText(ctx, '↑ price', b.x + 4, b.y + 2, { color: ECON.muted, font: TINY });
      ctx.lineWidth = 2.25;
      ctx.strokeStyle = ECON.demand;
      ctx.beginPath();
      ctx.moveTo(qx(demand(0, params)), py(0));
      ctx.lineTo(qx(demand(P_MAX, params) < 0 ? 0 : demand(P_MAX, params)), py(Math.min(P_MAX, params.a / params.b)));
      ctx.stroke();
      ctx.strokeStyle = ECON.supply;
      ctx.beginPath();
      for (let i = 0; i <= 300; i++) {
        const p = (i / 300) * P_MAX;
        const q = supply(p, params);
        if (i) ctx.lineTo(qx(q), py(p));
        else ctx.moveTo(qx(q), py(p));
      }
      ctx.stroke();
      drawScreenText(ctx, 'demand', qx(0.15), py(params.a / params.b - 0.6 / params.b) - 4, { color: ECON.demand, font: TINY });
      drawScreenText(ctx, 'supply (planted for the expected price)', qx(supply(7.6, params)) - 4, py(7.8), { color: ECON.supply, align: 'right', font: TINY });
      // the web over the recent years, fading with age
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      const from = Math.max(0, t - 14);
      for (let k = from; k <= t; k++) {
        const m = market[k];
        const next = market[k + 1];
        const age = (t - k) / 15;
        ctx.strokeStyle = withAlpha(FUCHSIA, 0.9 * (1 - age));
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(qx(m.quantity), py(m.expected));
        ctx.lineTo(qx(m.quantity), py(m.price));
        ctx.stroke();
        if (next && k < t) {
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(qx(m.quantity), py(m.price));
          ctx.lineTo(qx(m.quantity), py(next.expected));
          ctx.lineTo(qx(next.quantity), py(next.expected));
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
      const m = market[t];
      // the dot travels from the planting point down (or up) to the market price
      const dotP = m.expected + (m.price - m.expected) * Math.min(1, frac * 2);
      ctx.save();
      ctx.shadowColor = FUCHSIA;
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(qx(m.quantity), py(dotP), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = withAlpha(ECON.equilibrium, 0.6);
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(b.x, py(pStar));
      ctx.lineTo(b.x + b.w, py(pStar));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'steady price', b.x + b.w - 2, py(pStar) - 2, { color: ECON.equilibrium, align: 'right', baseline: 'bottom', font: TINY });
      // prices over time
      const r = panel(ctx, right, 'Market price, year by year', { padLeft: 30, padBottom: 16 });
      const ry = (p: number) => r.y + r.h - (p / P_MAX) * r.h;
      for (const p of [0, 4, 8]) drawScreenText(ctx, String(p), r.x - 4, ry(p), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      const start = Math.max(0, t - YEARS_SHOWN + 1);
      const colW = r.w / YEARS_SHOWN;
      for (let k = start; k <= t; k++) {
        const x = r.x + (k - start + 0.5) * colW;
        const top = ry(market[k].price);
        ctx.fillStyle = withAlpha(FUCHSIA, k === t ? 0.95 : 0.5);
        ctx.fillRect(x - colW * 0.32, top, colW * 0.64, r.y + r.h - top);
      }
      ctx.beginPath();
      for (let k = start; k <= t; k++) {
        const x = r.x + (k - start + 0.5) * colW;
        if (k > start) ctx.lineTo(x, ry(market[k].expected));
        else ctx.moveTo(x, ry(market[k].expected));
      }
      ctx.strokeStyle = ECON.supply;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawScreenText(ctx, 'expected price', r.x + r.w - 2, r.y + 2, { color: ECON.supply, align: 'right', font: TINY });
      drawScreenText(ctx, `year ${t + 1}`, r.x + r.w, r.y + r.h + 3, { color: ECON.muted, align: 'right', font: TINY });
    },
    [lambda, market]
  );

  const t = Math.floor(yearRef.current);
  const restart = () => {
    yearRef.current = 0;
    setPlaying(true);
  };

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[600px] w-full min-[620px]:h-[360px]"
          role="img"
          aria-label={`A cobweb market with S-shaped supply of steepness ${lambda.toFixed(1)}. Year ${t + 1}: price ${market[t].price.toFixed(2)}. ${period === 1 ? 'Prices settle down.' : period ? `Prices repeat every ${period} years.` : 'Prices never repeat.'}`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={market[t].price.toFixed(2)} label={`market price, year ${t + 1}`} tone="fuchsia" />
          <DemoStat value={market[t].quantity.toFixed(2)} label="quantity harvested" tone="orange" />
          <DemoStat value={period === 1 ? 'settles' : period ? `${period} years` : 'never repeats'} label="long-run pattern" alarming={period === 0} />
        </div>
        <DemoCallout>
          {period === 1
            ? 'The web winds inward: each mistake is smaller than the last and the price settles where expectations come true.'
            : period === 0
              ? 'No pattern ever repeats. The rule is simple and nothing random happens, yet the price jumps about erratically: deterministic chaos.'
              : `The price now alternates in a ${period}-year cycle. Farmers never learn it: a high price brings a big planting and a glut, a low price a small one and a shortage.`}
        </DemoCallout>
        <LabeledSlider
          label="How sharply supply responds to price (λ)"
          value={lambda}
          min={LAMBDA_RANGE[0]}
          max={LAMBDA_RANGE[1]}
          step={0.1}
          displayValue={lambda.toFixed(1)}
          onValueChange={(l) => {
            setLambda(l);
            restart();
          }}
        />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                setLambda(p.lambda);
                restart();
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <Playback
          playing={playing}
          onPlayingChange={(p) => {
            if (p && yearRef.current >= market.length - 1) yearRef.current = 0;
            setPlaying(p);
          }}
          onReset={restart}
          resetLabel="Restart"
        />
        <DemoNote>
          Illustrative units. Supply is 1 + tanh(λ(pᵉ − 3)), demand is 2.05 − 0.25p, and expectations move 20% of the way to
          each year’s price. The orange line on the right is the price farmers expected when they planted.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
