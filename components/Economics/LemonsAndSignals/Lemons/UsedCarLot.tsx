'use client';

import { useEffect, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { mulberry32 } from '@/lib/economics/supply-and-demand/markets';
import { lotRound, type CarFate } from '@/lib/economics/lemons-and-signals/lemons';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { FONT, TINY, panel, series, useOnScreen, yTicks, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { CERTIFIED, MONEY, qualityColor } from '../shared/colors';
import { drawCar, kdollars } from './carArt';

/**
 * A used-car lot of 48 cars whose quality only the sellers know. Buyers
 * offer what the average car still on the lot is worth to them; every owner
 * whose car is worth more than that drives it home. Round by round the price
 * falls and the best remaining cars leave, until only lemons are left. With
 * inspection switched on, good cars can buy a certificate and sell at what
 * they are really worth.
 */

const N = 48;
const HI = 10;
const HEIGHT = 470;
const ROUND_SECONDS = 1.4;

interface LotState {
  fates: CarFate[];
  /** seconds since each car’s fate last changed, for the drive-away animation */
  since: number[];
  prices: number[];
  settled: boolean;
}

function freshLot(): LotState {
  return { fates: Array(N).fill('lot'), since: Array(N).fill(99), prices: [], settled: false };
}

export function UsedCarLot() {
  const [premium, setPremium] = useState(1.5);
  const [lo, setLo] = useState(0);
  const [inspection, setInspection] = useState(false);
  const [cost, setCost] = useState(1);
  const [showQuality, setShowQuality] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [, setVersion] = useState(0);
  const lotRef = useRef<LotState>(freshLot());
  const clockRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  // evenly spread qualities, shuffled into lot positions with a fixed seed
  const qualitiesRef = useRef<number[]>([]);
  const orderRef = useRef<number[]>([]);
  if (orderRef.current.length === 0) {
    const rand = mulberry32(11);
    const order = Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    orderRef.current = order;
  }
  qualitiesRef.current = orderRef.current.map((r) => lo + ((r + 0.5) / N) * (HI - lo));

  function step() {
    const lot = lotRef.current;
    if (lot.settled) return;
    const { price, fates } = lotRound(qualitiesRef.current, lot.fates, premium, inspection ? cost : null);
    let changed = false;
    fates.forEach((f, i) => {
      if (f !== lot.fates[i]) {
        lot.since[i] = 0;
        changed = true;
      }
    });
    lot.fates = fates;
    lot.prices.push(price);
    if (!changed) {
      lot.settled = true;
      setPlaying(false);
    }
    setVersion((v) => v + 1);
  }

  function reset() {
    lotRef.current = freshLot();
    clockRef.current = 0;
    setVersion((v) => v + 1);
  }

  // new market conditions start a new day on the lot
  useEffect(() => {
    lotRef.current = freshLot();
    clockRef.current = 0;
    setVersion((v) => v + 1);
  }, [premium, lo, inspection, cost]);

  useAnimationFrame((dt) => {
    const lot = lotRef.current;
    for (let i = 0; i < N; i++) lot.since[i] += dt;
    if (playing) {
      clockRef.current += dt;
      if (clockRef.current >= ROUND_SECONDS) {
        clockRef.current = 0;
        step();
      }
    } else if (lot.since.every((s) => s >= 1.2)) {
      // the last car has driven off: re-render so the loop can stop
      setVersion((v) => v + 1);
    }
    redraw();
  }, visible && (playing || lotRef.current.since.some((s) => s < 1.2)));

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const lot = lotRef.current;
      const q = qualitiesRef.current;
      const lotBox: Box = { x: 10, y: 10, w: width - 20, h: 290 };
      // asphalt and painted bays
      ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.beginPath();
      ctx.roundRect(lotBox.x, lotBox.y, lotBox.w, lotBox.h, 10);
      ctx.fill();
      const cols = width < 520 ? 6 : 8;
      const rows = Math.ceil(N / cols);
      const top = lotBox.y + 56;
      const cw = lotBox.w / cols;
      const rh = (lotBox.h - 66) / rows;
      const carW = Math.min(cw * 0.72, rh * 1.6, 70);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.10)';
      ctx.lineWidth = 1;
      for (let r = 0; r <= rows; r++) {
        ctx.beginPath();
        ctx.moveTo(lotBox.x + 8, top + r * rh);
        ctx.lineTo(lotBox.x + lotBox.w - 8, top + r * rh);
        ctx.stroke();
      }
      for (let i = 0; i < N; i++) {
        const cx = lotBox.x + (i % cols + 0.5) * cw;
        const cy = top + (Math.floor(i / cols) + 0.55) * rh;
        const hidden = !showQuality && lot.fates[i] !== 'certified';
        const color = hidden ? 'rgba(148, 163, 184, 0.75)' : qualityColor(q[i] / HI);
        const s = Math.min(1, lot.since[i] / 1.1);
        const ease = s * s * (3 - 2 * s);
        if (lot.fates[i] === 'withdrawn') {
          drawCar(ctx, cx, cy, carW, color, { outline: true, alpha: 0.35 });
          if (ease < 1) drawCar(ctx, cx - ease * cw * 0.9, cy, carW, color, { alpha: 1 - ease });
        } else if (lot.fates[i] === 'certified') {
          drawCar(ctx, cx, cy - ease * 4, carW, color, { badge: true });
        } else {
          drawCar(ctx, cx, cy, carW, color, { alpha: lot.settled ? 0.9 : 1 });
          if (hidden) drawScreenText(ctx, '?', cx, cy - carW * 0.12, { color: '#0a0a1a', align: 'center', baseline: 'middle', font: 'bold 11px ui-sans-serif, system-ui, sans-serif' });
        }
        if (showQuality && carW > 44 && lot.fates[i] !== 'withdrawn') {
          drawScreenText(ctx, kdollars(q[i]), cx, cy + carW * 0.3, { color: ECON.muted, align: 'center', font: TINY });
        }
      }
      // the price board
      const price = lot.prices.at(-1);
      const onLot = lot.fates.filter((f) => f === 'lot').length;
      drawScreenText(ctx, price === undefined ? 'Buyers will offer what an average car is worth to them' : `Buyers offer ${kdollars(price)}`, lotBox.x + 14, lotBox.y + 12, {
        color: MONEY,
        font: 'bold 16px ui-sans-serif, system-ui, sans-serif',
      });
      drawScreenText(
        ctx,
        `${onLot} cars for sale${inspection ? ` · ${lot.fates.filter((f) => f === 'certified').length} certified` : ''} · ${lot.fates.filter((f) => f === 'withdrawn').length} driven home`,
        lotBox.x + 14,
        lotBox.y + 34,
        { color: ECON.text, font: FONT }
      );
      // price history
      const chart = panel(ctx, { x: 10, y: 310, w: width - 20, h: height - 320 }, 'Price offered, round by round', { padLeft: 46 });
      const maxP = Math.ceil(premium * (lo + HI) * 0.55);
      yTicks(ctx, chart, [0, Math.round(maxP / 2), Math.round(maxP)], 0, maxP, (v) => kdollars(v));
      series(ctx, chart, lot.prices, 0, maxP, { color: MONEY, width: 2.25, slots: 14 });
      lot.prices.forEach((p, i) => {
        const x = chart.x + (i / 13) * chart.w;
        const y = chart.y + chart.h - (Math.min(p, maxP) / maxP) * chart.h;
        if (x > chart.x + chart.w) return;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = MONEY;
        ctx.fill();
      });
      if (inspection) drawScreenText(ctx, 'gold badge: inspected and sold at its true value', chart.x + chart.w, chart.y - 18, { color: CERTIFIED, align: 'right', font: TINY });
    },
    [premium, lo, inspection, cost, showQuality]
  );

  const lot = lotRef.current;
  const onLot = lot.fates.filter((f) => f === 'lot').length;
  const certified = lot.fates.filter((f) => f === 'certified').length;
  const price = lot.prices.at(-1);
  const sold = onLot + certified;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`A used-car lot after ${lot.prices.length} rounds: ${onLot} cars still for sale${price !== undefined ? ` at ${kdollars(price)}` : ''}, ${certified} certified, ${N - sold} driven home.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={price === undefined ? '—' : kdollars(price)} label="price buyers offer" tone="amber" />
          <DemoStat value={lot.prices.length} label="rounds of haggling" />
          <DemoStat value={`${sold} of ${N}`} label="cars that will sell" alarming={lot.settled && sold < N / 4} />
        </div>
        <DemoCallout>
          {lot.prices.length === 0 ? (
            <>
              Each car’s colour shows its true quality, from sour yellow lemons worth almost nothing to green cars worth $10,000.
              Buyers can’t see the colours. Press Play.
            </>
          ) : lot.settled ? (
            certified > 0 ? (
              <>
                The market has settled. {certified} owners paid for an inspection and sold at full value; {onLot} uncertified cars
                sell at {kdollars(price ?? 0)}. Inspection brought the good cars back.
              </>
            ) : onLot <= 3 ? (
              <>Only lemons remain. Every buyer valued every car above its owner, yet almost nothing changes hands.</>
            ) : (
              <>
                The price has stopped falling: buyers pay {kdollars(price ?? 0)} and get exactly the average car worth that to them.
                Because even the worst car is worth something, the market survives, but only for the bottom part of the lot.
              </>
            )
          ) : (
            <>
              At {kdollars(price ?? 0)}, owners of cars worth more drive them home. The average quality on the lot falls, so buyers
              lower their offer next round, and the next-best cars leave.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="A buyer values a car at this multiple of its worth to the seller"
            value={premium}
            displayValue={`${premium.toFixed(2)}×`}
            min={1.1}
            max={2}
            step={0.05}
            onValueChange={setPremium}
          />
          <LabeledSlider label="Worth of the worst car" value={lo} displayValue={kdollars(lo)} min={0} max={4} step={0.5} onValueChange={setLo} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton pressed={inspection} onPressedChange={setInspection} tone="amber">
            Inspections available
          </ToggleButton>
          <LabeledSlider
            className="min-w-48 flex-1"
            label="Cost of an inspection"
            value={cost}
            displayValue={kdollars(cost)}
            min={0}
            max={3}
            step={0.25}
            disabled={!inspection}
            onValueChange={setCost}
          />
          <ToggleButton pressed={showQuality} onPressedChange={setShowQuality}>
            Show hidden quality
          </ToggleButton>
        </div>
        <Playback playing={playing} onPlayingChange={setPlaying} onStep={step} stepLabel="One round" onReset={() => { setPlaying(false); reset(); }} />
        <DemoNote>
          Qualities are spread evenly between the worst car and $10,000. Each round buyers offer the multiple times the average
          quality of the uncertified cars still for sale; an owner keeps her car if it is worth more to her than the offer, or
          certifies it if the multiple times its quality, minus the inspection fee, beats both.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
