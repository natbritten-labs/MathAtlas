'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  equilibriumPrice,
  fullInformationGains,
  gainsUpTo,
  inspectionEquilibrium,
} from '@/lib/economics/lemons-and-signals/lemons';
import { FONT, TINY, panel, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { CERTIFIED, MONEY, qualityColor } from '../shared/colors';
import { drawCar, kdollars } from './carArt';

/**
 * The market in equilibrium once inspection is possible. Cars are lined up
 * by quality; each drives into one of three lanes: kept at home, sold
 * as-is at the uncertified price, or inspected and sold at its true value.
 * Cheaper inspection pulls more cars into the market, and the bars compare
 * the gains from trade with and without it.
 */

const HI = 10;
const CARS = 26;
const HEIGHT = 430;
type Lane = 0 | 1 | 2;
const LANES = ['kept at home', 'sold as-is', 'inspected and sold'] as const;

export function InspectionStation() {
  const [cost, setCost] = useState(1);
  const [premium, setPremium] = useState(1.5);
  const [lo, setLo] = useState(0);
  const laneRef = useRef<number[]>(Array(CARS).fill(1));
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const m = { lo, hi: HI, premium };
  const r = inspectionEquilibrium(m, cost);
  const qualities = Array.from({ length: CARS }, (_, i) => lo + ((i + 0.5) / CARS) * (HI - lo));
  const targets: Lane[] = qualities.map((q) => (q >= r.certifiedFrom - 1e-9 ? 2 : q <= r.uncertifiedTop + 1e-9 ? 1 : 0));
  const settling = laneRef.current.some((v, i) => Math.abs(v - targets[i]) > 0.002);

  useAnimationFrame((dt) => {
    const lanes = laneRef.current;
    let moving = false;
    for (let i = 0; i < CARS; i++) {
      lanes[i] += (targets[i] - lanes[i]) * Math.min(1, dt * 6);
      if (Math.abs(lanes[i] - targets[i]) > 0.002) moving = true;
      else lanes[i] = targets[i];
    }
    redraw();
    if (!moving) setVersion((v) => v + 1);
  }, settling && visible);

  const plain = equilibriumPrice(m);
  const gainsPlain = gainsUpTo(m, plain);
  const full = fullInformationGains(m);
  const fees = cost * r.shareCertified;

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const left = 118;
      const right = width - 16;
      const laneY = (l: number) => 34 + l * 70;
      ctx.font = FONT;
      for (let l = 0; l < 3; l++) {
        ctx.fillStyle = l === 2 ? 'rgba(253, 230, 138, 0.06)' : l === 1 ? 'rgba(251, 191, 36, 0.04)' : 'rgba(148, 163, 184, 0.04)';
        ctx.fillRect(left - 8, laneY(l) - 30, right - left + 8, 60);
        const label = l === 1 ? `${LANES[1]} at ${kdollars(r.price)}` : LANES[l];
        drawScreenText(ctx, label, 10, laneY(l) - 6, { color: l === 2 ? CERTIFIED : l === 1 ? MONEY : ECON.muted, font: FONT });
      }
      const sx = (q: number) => left + ((q - lo) / (HI - lo)) * (right - left - 10) + 5;
      const carW = Math.min(30, ((right - left) / CARS) * 1.25);
      for (let i = 0; i < CARS; i++) {
        const v = laneRef.current[i];
        const lane = Math.round(v);
        drawCar(ctx, sx(qualities[i]), laneY(v) + 4, carW, qualityColor(qualities[i] / HI, lane === 0 ? 0.45 : 1), { badge: lane === 2 && carW > 18 });
      }
      // quality axis
      const axisY = laneY(2) + 40;
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
      ctx.beginPath();
      ctx.moveTo(left, axisY);
      ctx.lineTo(right, axisY);
      ctx.stroke();
      for (let q = Math.ceil(lo); q <= HI; q += 2) drawScreenText(ctx, kdollars(q), sx(q), axisY + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'quality →', right, axisY + 18, { color: ECON.muted, align: 'right', font: TINY });
      // gains from trade bars
      const box = panel(ctx, { x: 10, y: axisY + 34, w: width - 20, h: height - axisY - 44 }, 'Gains from trade per car', { padLeft: 150, padBottom: 8 });
      const rows: [string, number, string, number][] = [
        ['no inspection', gainsPlain, MONEY, 0],
        ['with inspection', r.gains, CERTIFIED, fees],
        ['full information', full, ECON.glut, 0],
      ];
      const bh = Math.min(18, box.h / 3 - 6);
      rows.forEach(([label, v, color, fee], i) => {
        const y = box.y + i * (box.h / 3) + (box.h / 3 - bh) / 2;
        const w = (v / full) * box.w * 0.82;
        drawScreenText(ctx, label, box.x - 8, y + bh / 2, { color: ECON.text, align: 'right', baseline: 'middle', font: FONT });
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(box.x, y, Math.max(1, w), bh);
        ctx.globalAlpha = 1;
        if (fee > 0) {
          const fw = (fee / full) * box.w * 0.82;
          ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
          ctx.fillRect(box.x + w, y, fw, bh);
        }
        const tail = fee > 0 ? `${kdollars(v)} (+ ${kdollars(fee)} spent on inspections)` : kdollars(v);
        drawScreenText(ctx, tail, box.x + w + (fee > 0 ? (fee / full) * box.w * 0.82 : 0) + 6, y + bh / 2, { color: ECON.muted, baseline: 'middle', font: TINY });
      });
    },
    [cost, premium, lo]
  );

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`With inspection at ${kdollars(cost)}: ${Math.round(r.shareCertified * 100)}% of cars are inspected, ${Math.round(r.shareUncertified * 100)}% sold as-is at ${kdollars(r.price)}, ${Math.round(r.shareKept * 100)}% kept.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(r.shareCertified * 100)}%`} label="of cars inspected" tone="amber" />
          <DemoStat value={`${Math.round(r.shareKept * 100)}%`} label="kept off the market" alarming={r.shareKept > 0.5} />
          <DemoStat value={`${Math.round((r.gains / full) * 100)}%`} label="of the full-information gains" />
        </div>
        <DemoCallout>
          {r.shareCertified === 0 ? (
            <>Inspection costs more than any car gains by being sold, so nobody bothers and the market is as before.</>
          ) : r.shareKept > 0.005 ? (
            <>
              Cars worth more than {kdollars(r.certifiedFrom)} are inspected and sold. Below that the fee isn’t worth paying, and
              the as-is market {r.shareUncertified < 0.01 ? 'has collapsed completely' : `only works up to ${kdollars(r.uncertifiedTop)}`}, so
              the cars in between stay at home.
            </>
          ) : (
            <>
              Every car now trades. The best cars carry certificates; the rest sell as-is at {kdollars(r.price)}, and buyers know
              exactly what “uncertified” means: a car not worth inspecting.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Cost of an inspection" value={cost} displayValue={kdollars(cost)} min={0} max={4} step={0.1} onValueChange={setCost} />
          <LabeledSlider label="Buyer’s multiple" value={premium} displayValue={`${premium.toFixed(2)}×`} min={1.1} max={1.9} step={0.05} onValueChange={setPremium} />
          <LabeledSlider label="Worth of the worst car" value={lo} displayValue={kdollars(lo)} min={0} max={4} step={0.25} onValueChange={setLo} />
        </div>
        <DemoNote>
          A seller can keep her car (worth its quality to her), sell it uncertified at the going price, or pay for an inspection
          and sell at the buyer’s multiple times its true quality. The uncertified price equals the multiple times the average
          quality of the cars sold uncertified. Gains from trade are what buyers value the traded cars at minus what sellers do,
          less the fees.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
