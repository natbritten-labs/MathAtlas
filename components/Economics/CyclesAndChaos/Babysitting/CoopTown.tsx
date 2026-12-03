'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { FONT, GOLD, TINY, panel, series, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { COOP_DEFAULTS, coopWeek, createCoop, setCouponSupply, totalCoupons, type Coop, type CoopWeek } from '@/lib/economics/cycles-and-chaos/babysitting';
import { FUCHSIA, withAlpha } from '../shared/colors';

/**
 * The co-op, week by week. Households sit in a ring around the town centre,
 * each with its coupon wallet. Every week those with spare coupons want a
 * night out (sky blue) and those short of coupons offer to sit (amber).
 * Each matched couple heads into town while their sitter walks over, and a
 * coupon floats from one house to the other. Slide the coupon supply down
 * and the ring fills with amber: everyone wants to earn and nobody spends.
 */

const HOUSEHOLDS = 24;
const SCENE = 330;
const HISTORY = 60;
const OUT = '#38bdf8';
const SIT = '#fbbf24';
type Speed = 'slow' | 'normal' | 'fast';
const RATE: Record<Speed, number> = { slow: 0.35, normal: 0.8, fast: 6 };
const SPEEDS = [
  { value: 'slow' as const, label: 'Slow' },
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

export function CoopTown() {
  const [supply, setSupply] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const coopRef = useRef<Coop>(createCoop(HOUSEHOLDS, 4, 11));
  const weekRef = useRef<CoopWeek | null>(null);
  const phaseRef = useRef(1);
  const seedRef = useRef(11);
  const [, setVersion] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);

  function nextWeek() {
    weekRef.current = coopWeek(coopRef.current, COOP_DEFAULTS);
    setVersion((v) => v + 1);
  }

  useAnimationFrame((dt) => {
    let phase = phaseRef.current + dt * RATE[speed];
    if (phase >= 1) {
      phase -= Math.floor(phase);
      nextWeek();
    }
    phaseRef.current = phase;
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const coop = coopRef.current;
      const week = weekRef.current;
      const phase = phaseRef.current;
      const fast = RATE[speed] > 3;
      const cx = width / 2;
      const cy = SCENE / 2 + 4;
      const R = Math.min(width / 2 - 34, SCENE / 2 - 34);
      const home = (i: number): [number, number] => {
        const a = (i / HOUSEHOLDS) * Math.PI * 2 - Math.PI / 2;
        return [cx + Math.cos(a) * R, cy + Math.sin(a) * R];
      };
      // the town centre
      const glow = week ? week.outings / (HOUSEHOLDS * 0.45) : 0.5;
      ctx.save();
      ctx.shadowColor = FUCHSIA;
      ctx.shadowBlur = 8 + 24 * Math.min(1, glow);
      ctx.strokeStyle = withAlpha(FUCHSIA, 0.4 + 0.6 * Math.min(1, glow));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 46, cy - 22, 92, 44, 10);
      ctx.stroke();
      ctx.restore();
      drawScreenText(ctx, 'NIGHT OUT', cx, cy - 8, { color: FUCHSIA, align: 'center', font: 'bold 12px ui-sans-serif, system-ui, sans-serif' });
      drawScreenText(ctx, week ? `${week.outings} couples` : 'restaurants, cinema', cx, cy + 7, { color: ECON.muted, align: 'center', font: TINY });
      const goers = new Set<number>();
      const sitterOf = new Map<number, number>();
      if (week)
        for (const [g, s] of week.pairs) {
          goers.add(g);
          sitterOf.set(s, g);
        }
      const wantsOut = new Set(week?.goers);
      const offers = new Set(week?.sitters);
      // walking: 0.25–0.45 out, 0.45–0.75 there, 0.75–0.95 back
      const away = fast ? (week ? 1 : 0) : smooth(clamp01((phase - 0.25) / 0.2)) * (1 - smooth(clamp01((phase - 0.75) / 0.2)));
      const showIntent = fast || phase < 0.95;
      for (let i = 0; i < HOUSEHOLDS; i++) {
        const [hx, hy] = home(i);
        const wallet = coop.wallets[i];
        const out = goers.has(i);
        const sits = sitterOf.has(i);
        // intention ring: wants out (sky) or offers to sit (amber), dashed if nobody matched them
        let ring: string | null = null;
        if (week && showIntent) {
          if (wantsOut.has(i)) ring = OUT;
          else if (offers.has(i)) ring = SIT;
        }
        house(ctx, hx, hy, out && away > 0.5 ? 'dark' : 'lit', ring, out || sits);
        // coins under the house
        const shown = Math.min(8, Math.floor(wallet + 1e-9));
        const dir = Math.atan2(hy - cy, hx - cx);
        const bx = hx + Math.cos(dir) * 20;
        const by = hy + Math.sin(dir) * 20;
        for (let k = 0; k < shown; k++) {
          ctx.fillStyle = GOLD;
          ctx.beginPath();
          ctx.arc(bx - 10.5 + (k % 4) * 7, by - 3 + Math.floor(k / 4) * 6, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        if (wallet > 8) drawScreenText(ctx, `+${Math.round(wallet - 8)}`, bx + 17, by, { color: GOLD, baseline: 'middle', font: TINY });
        if (wallet < 1) drawScreenText(ctx, 'broke', bx, by, { color: 'rgba(244, 63, 94, 0.75)', align: 'center', baseline: 'middle', font: TINY });
      }
      // people moving
      if (week)
        for (const [g, s] of week.pairs) {
          const [gx, gy] = home(g);
          const [sx, sy] = home(s);
          // the couple heads into town
          const tx = cx + (gx - cx) * 0.3;
          const ty = cy + (gy - cy) * 0.3;
          person(ctx, gx + (tx - gx) * away - 3, gy + (ty - gy) * away, OUT);
          person(ctx, gx + (tx - gx) * away + 3, gy + (ty - gy) * away, OUT);
          // the sitter walks to their house, along a slight arc
          const mx = (sx + gx) / 2 + (cx - (sx + gx) / 2) * 0.25;
          const my = (sy + gy) / 2 + (cy - (sy + gy) / 2) * 0.25;
          const [px, py] = bezier(sx, sy, mx, my, gx, gy, away);
          person(ctx, px, py, SIT);
          // the coupon floats from goer to sitter during the evening
          if (!fast && phase > 0.5 && phase < 0.8) {
            const t = smooth((phase - 0.5) / 0.3);
            const [qx, qy] = bezier(gx, gy, mx, my - 20, sx, sy, t);
            ctx.save();
            ctx.shadowColor = GOLD;
            ctx.shadowBlur = 8;
            ctx.fillStyle = GOLD;
            ctx.beginPath();
            ctx.arc(qx, qy, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      // legend
      drawScreenText(ctx, '○ wants a night out', 12, 10, { color: OUT, font: TINY });
      drawScreenText(ctx, '○ offers to sit', 12, 24, { color: SIT, font: TINY });
      drawScreenText(ctx, 'dashed: no match this week', 12, 38, { color: ECON.muted, font: TINY });
      drawScreenText(ctx, '● coupons', 12, 52, { color: GOLD, font: TINY });
      drawScreenText(ctx, `week ${coop.week}`, width - 12, 10, { color: ECON.muted, align: 'right', font: FONT });
      // outings over time
      const box: Box = { x: 10, y: SCENE + 4, w: width - 20, h: height - SCENE - 14 };
      const b = panel(ctx, box, 'Evenings out per week', { padLeft: 26, padBottom: 10 });
      const hist = coop.history.slice(-HISTORY).map((w) => w.outings);
      const top = HOUSEHOLDS / 2;
      drawScreenText(ctx, String(top), b.x - 4, b.y, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      drawScreenText(ctx, '0', b.x - 4, b.y + b.h, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      series(ctx, b, hist, 0, top, { color: FUCHSIA, slots: HISTORY, fill: withAlpha(FUCHSIA, 0.18) });
    },
    [speed]
  );

  const coop = coopRef.current;
  const week = weekRef.current;
  const recent = coop.history.slice(-20);
  const avg = recent.length ? recent.reduce((a, w) => a + w.outings, 0) / recent.length : 0;
  const perHousehold = totalCoupons(coop) / HOUSEHOLDS;

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: SCENE + 120 }}
          role="img"
          aria-label={`A babysitting co-op of ${HOUSEHOLDS} households holding ${perHousehold.toFixed(1)} coupons each on average, against a wish to hold ${COOP_DEFAULTS.target}. ${week ? `This week ${week.wantOut} wanted a night out, ${week.wantSit} offered to sit, and ${week.outings} evenings out happened.` : ''}`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={week ? week.outings : '–'} label="evenings out this week" tone="fuchsia" />
          <DemoStat value={week ? week.wantOut : '–'} label="wanted a night out" tone="cyan" />
          <DemoStat value={week ? week.wantSit : '–'} label="offered to sit" tone="amber" />
          <DemoStat value={recent.length ? avg.toFixed(1) : '–'} label="average over the last 20 weeks" />
        </div>
        <DemoCallout>
          {perHousehold < 2.5
            ? 'Coupons are scarce. Nearly everyone is trying to earn some by sitting, so nearly nobody goes out, and with nobody going out nobody can earn. A recession, with every babysitter idle and willing.'
            : perHousehold > 5.5
              ? 'Coupons are plentiful. Everyone wants a night out and few bother to sit, so couples wait in vain for a sitter. Too much money chasing too few sitters.'
              : 'With about as many coupons as people want to keep in reserve, those with spare coupons go out and those running low sit. The co-op hums.'}
        </DemoCallout>
        <LabeledSlider
          label="Coupons per household (people would like to hold 4)"
          value={supply}
          min={0.5}
          max={8}
          step={0.5}
          displayValue={supply.toFixed(1)}
          tone="amber"
          onValueChange={(s) => {
            setSupply(s);
            setCouponSupply(coopRef.current, s);
            setVersion((v) => v + 1);
            redraw();
          }}
        />
        <Playback
          playing={playing}
          onPlayingChange={(p) => {
            if (!p) phaseRef.current = 1;
            setPlaying(p);
          }}
          onStep={() => {
            nextWeek();
            phaseRef.current = 0.5;
            redraw();
          }}
          stepLabel="One week"
          onReset={() => {
            setPlaying(false);
            seedRef.current++;
            coopRef.current = createCoop(HOUSEHOLDS, supply, seedRef.current);
            weekRef.current = null;
            phaseRef.current = 1;
            setVersion((v) => v + 1);
          }}
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          A stylised model, not the real co-op’s records. A coupon buys one evening. A household at its reserve of 4 coupons
          is equally likely to want to go out or to offer to sit (40% each); each coupon short of the reserve tilts it 10
          points toward sitting, each spare coupon 10 points toward going out. Evenings out need both a goer and a sitter.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function clamp01(t: number) {
  return Math.max(0, Math.min(1, t));
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function bezier(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, t: number): [number, number] {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
}

function house(ctx: CanvasRenderingContext2D, x: number, y: number, light: 'lit' | 'dark', ring: string | null, matched: boolean) {
  if (ring) {
    ctx.save();
    ctx.shadowColor = ring;
    ctx.shadowBlur = matched ? 10 : 0;
    ctx.strokeStyle = matched ? ring : withAlpha(ring, 0.6);
    ctx.setLineDash(matched ? [] : [3, 3]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 2, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 3);
  ctx.lineTo(x, y - 11);
  ctx.lineTo(x + 9, y - 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 7, y - 3, 14, 10);
  ctx.fillStyle = light === 'lit' ? '#fde68a' : '#1e1b3a';
  ctx.fillRect(x - 3, y - 1, 6, 5);
}

function person(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 4, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - 2.2, y - 0.8, 4.4, 6, 2);
  ctx.fill();
}
