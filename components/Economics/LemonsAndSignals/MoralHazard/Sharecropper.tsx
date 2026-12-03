'use client';

import { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  effort,
  expectedCrop,
  optimalShare,
  riskPremium,
  seasonOutcome,
  landlordProfit,
  weatherShocks,
  type AgencyModel,
  type Season,
} from '@/lib/economics/lemons-and-signals/moral-hazard';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { FONT, TINY, panel, series, useOnScreen, yTicks } from '@/components/Economics/EmergentEconomies/shared/sim';
import { GOOD_TYPE, MONEY } from '../shared/colors';

/**
 * A landlord and a farmer split the crop. The farmer’s effort is invisible;
 * only the harvest is seen, and the weather blurs it. Choose the farmer’s
 * share: a wage (0%) leaves him nothing to work for, a fixed rent (100%)
 * makes him work hard but bear all the weather’s risk. Watch the seasons,
 * the farmer hoeing at the pace his share rewards, and each side’s income.
 */

export const FARM: AgencyModel = { productivity: 20, effortCost: 20, noise: 8, riskAversion: 0.1, base: 40, outside: 20 };
const HEIGHT = 450;
const SEASON_SECONDS = 1.6;
const ROWS = 7;
const SHOCKS = weatherShocks(400, 21);

type Preset = 'wage' | 'share' | 'rent' | 'best';

export function Sharecropper() {
  const [share, setShare] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [, setVersion] = useState(0);
  const historyRef = useRef<Season[]>([]);
  const indexRef = useRef(0);
  const clockRef = useRef(0);
  const walkRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const best = optimalShare(FARM);
  const e = effort(FARM, share);

  useEffect(() => {
    historyRef.current = [];
  }, [share]);

  function season() {
    const z = SHOCKS[indexRef.current % SHOCKS.length];
    indexRef.current++;
    historyRef.current.push(seasonOutcome(FARM, share, z));
    if (historyRef.current.length > 30) historyRef.current.shift();
    setVersion((v) => v + 1);
  }

  useAnimationFrame((dt) => {
    clockRef.current += dt;
    walkRef.current += dt * (0.15 + 1.6 * e);
    if (clockRef.current >= SEASON_SECONDS) {
      clockRef.current = 0;
      season();
    }
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const fieldH = 220;
      const last = historyRef.current.at(-1);
      const z = SHOCKS[(indexRef.current + SHOCKS.length - 1) % SHOCKS.length];
      const grow = playing ? Math.min(1, clockRef.current / (SEASON_SECONDS * 0.8)) : 1;
      // sky tinted by this season’s weather
      const sky = ctx.createLinearGradient(0, 0, 0, fieldH);
      const good = last ? Math.max(-1, Math.min(1, z / 2)) : 0;
      sky.addColorStop(0, good >= 0 ? `rgba(56, 189, 248, ${0.05 + 0.12 * good})` : `rgba(100, 116, 139, ${0.08 - 0.1 * good})`);
      sky.addColorStop(1, 'rgba(10, 10, 26, 0)');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, fieldH);
      const sunX = width - 50;
      if (!last || good >= -0.2) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.beginPath();
        ctx.arc(sunX, 34, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      if (last && good < 0.3) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
        for (const [dx, dy, r] of [[-12, 6, 11], [2, 0, 14], [16, 7, 10]]) {
          ctx.beginPath();
          ctx.arc(sunX + dx - 8, 40 + dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (good < -0.3) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
          ctx.lineWidth = 1.2;
          for (let k = 0; k < 6; k++) {
            const rx = sunX - 30 + k * 8;
            ctx.beginPath();
            ctx.moveTo(rx, 58);
            ctx.lineTo(rx - 4, 70);
            ctx.stroke();
          }
        }
      }
      // wheat rows, as tall as this season’s crop
      const crop = last ? last.crop : expectedCrop(FARM, share);
      const heightFrac = Math.max(0.08, Math.min(1, (crop - 15) / 60)) * grow;
      const rowY = (r: number) => 90 + r * ((fieldH - 100) / (ROWS - 1));
      for (let r = 0; r < ROWS; r++) {
        const y = rowY(r);
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(30, y);
        ctx.lineTo(width - 30, y);
        ctx.stroke();
        for (let x = 36; x < width - 30; x += 9) {
          const h = (10 + 18 * heightFrac) * (0.85 + 0.3 * Math.abs(Math.sin(x * 1.7 + r)));
          const sway = Math.sin(performance.now() / 700 + x * 0.05) * 1.5;
          ctx.strokeStyle = `rgba(250, 204, 21, ${0.35 + 0.5 * heightFrac})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + sway, y - h);
          ctx.stroke();
        }
      }
      // the farmer works along the rows at a pace set by his effort
      const span = width - 80;
      const pos = (walkRef.current * 120) % (2 * span * ROWS);
      const row = Math.floor(pos / (2 * span)) % ROWS;
      const along = pos % (2 * span);
      const fx = 40 + (along < span ? along : 2 * span - along);
      const fy = rowY(row) - 4;
      const swing = Math.sin(walkRef.current * 18) * (0.2 + e);
      ctx.fillStyle = GOOD_TYPE;
      ctx.beginPath();
      ctx.arc(fx, fy - 22, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(fx - 3, fy - 17, 6, 12);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx + 2, fy - 13);
      ctx.lineTo(fx + 12 * Math.cos(swing - 0.6), fy - 13 + 12 * Math.sin(swing + 0.6));
      ctx.stroke();
      drawScreenText(ctx, last ? `Harvest: $${last.crop.toFixed(1)}k` : 'Press Play to farm', 14, 12, { color: MONEY, font: 'bold 14px ui-sans-serif, system-ui, sans-serif' });
      if (last) drawScreenText(ctx, `farmer $${last.farmer.toFixed(1)}k · landlord $${last.landlord.toFixed(1)}k`, 14, 32, { color: ECON.text, font: FONT });
      // incomes over the seasons
      const b = panel(ctx, { x: 10, y: fieldH + 8, w: width - 20, h: height - fieldH - 18 }, 'Income each season: farmer (cyan), landlord (gold)', { padLeft: 34 });
      const lo = 0;
      const hi = 70;
      yTicks(ctx, b, [0, 30, 60], lo, hi, (v) => `$${v}k`);
      series(ctx, b, historyRef.current.map((s) => s.landlord), lo, hi, { color: MONEY, width: 2, slots: 30 });
      series(ctx, b, historyRef.current.map((s) => s.farmer), lo, hi, { color: GOOD_TYPE, width: 2, slots: 30 });
      drawScreenText(ctx, `${historyRef.current.length} seasons`, b.x + 4, b.y + b.h - 14, { color: ECON.muted, font: TINY });
    },
    [share, playing]
  );

  const preset: Preset | null = share === 0 ? 'wage' : share === 0.5 ? 'share' : share === 1 ? 'rent' : Math.abs(share - best) < 0.005 ? 'best' : null;
  const spread = share * FARM.noise;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Farmer keeps ${Math.round(share * 100)}% of the crop, works at ${Math.round(e * 100)}% effort; expected crop $${expectedCrop(FARM, share).toFixed(1)}k.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(e * 100)}%`} label="farmer’s effort" tone="cyan" />
          <DemoStat value={`±$${spread.toFixed(1)}k`} label="swing in the farmer’s pay (one s.d.)" alarming={spread > 6} />
          <DemoStat value={`$${landlordProfit(FARM, share).toFixed(1)}k`} label="landlord’s expected profit" tone="amber" />
        </div>
        <DemoCallout>
          {share === 0 ? (
            <>
              On a fixed wage the farmer is fully insured against the weather, but his pay doesn’t depend on the harvest, so he puts
              in no effort at all. The landlord gets the ${FARM.base}k the land yields on its own, less the ${FARM.outside}k wage.
            </>
          ) : share === 1 ? (
            <>
              Renting the land for a fixed fee, the farmer keeps every extra bushel and works flat out, but bears all the weather’s
              risk. To get him to sign, the landlord must lower the rent to compensate, by ${riskPremium(FARM, 1).toFixed(1)}k a year.
            </>
          ) : (
            <>
              Keeping {Math.round(share * 100)}% of the crop, the farmer works at {Math.round(e * 100)}% effort and carries
              {` ${Math.round(share * 100)}%`} of the weather’s risk, which costs him the equivalent of ${riskPremium(FARM, share).toFixed(2)}k.
              {preset === 'best' ? ' This is the best share: more incentive would cost more in risk than it gains in effort.' : ' Find the share that maximises the landlord’s profit.'}
            </>
          )}
        </DemoCallout>
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <LabeledSlider label="Farmer’s share of the crop" value={share} displayValue={`${Math.round(share * 100)}%`} min={0} max={1} step={0.01} onValueChange={setShare} tone="cyan" />
          <OptionGroup
            aria-label="Contract"
            options={[
              { value: 'wage' as const, label: 'wage' },
              { value: 'share' as const, label: 'half and half' },
              { value: 'rent' as const, label: 'fixed rent' },
              { value: 'best' as const, label: 'best share' },
            ]}
            value={preset ?? ('none' as Preset)}
            onValueChange={(p) => setShare(p === 'wage' ? 0 : p === 'share' ? 0.5 : p === 'rent' ? 1 : best)}
          />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={season}
          stepLabel="One season"
          onReset={() => {
            setPlaying(false);
            historyRef.current = [];
            setVersion((v) => v + 1);
            redraw();
          }}
        />
        <DemoNote>
          The land yields $40k with no effort; full effort adds $20k; the weather adds or subtracts about $8k (normally distributed).
          Effort costs the farmer $10k at full effort, rising with its square. He could earn a sure $20k elsewhere, and the fixed
          part of his pay is set so that he is just willing to sign, so the landlord keeps the rest of the surplus. The farmer is risk-averse (absolute risk aversion 0.1 per $1k).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
