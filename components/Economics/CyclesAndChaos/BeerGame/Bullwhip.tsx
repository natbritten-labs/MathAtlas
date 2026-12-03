'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, panel, useOnScreen, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import {
  CLASSIC_CONFIG,
  STAGES,
  bullwhipRatios,
  noisyDemand,
  runBeerGame,
  stepDemand,
  totalCost,
  type BeerGameConfig,
} from '@/lib/economics/cycles-and-chaos/beer-game';
import { STAGE_COLORS, withAlpha } from '../shared/colors';
import { drawOrderRidges } from './ridges';

/**
 * Four computer players and the bullwhip. The ridgeline fills in week by
 * week; the bars on the right compare each stage's order variance with the
 * customers' on a log scale, with the classic game as an outline. Sharing
 * point-of-sale data and shortening delays are the two cures supply-chain
 * managers reach for, and both can be switched on here.
 */

const WEEKS = 52;
type Pattern = 'step' | 'noisy';
const PATTERNS = [
  { value: 'step' as const, label: 'One step up' },
  { value: 'noisy' as const, label: 'Random wobble' },
];

export function Bullwhip() {
  const [pattern, setPattern] = useState<Pattern>('step');
  const [share, setShare] = useState(false);
  const [fast, setFast] = useState(false);
  const [playing, setPlaying] = useState(true);
  const shownRef = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);

  const demand = useMemo(() => (pattern === 'step' ? stepDemand(WEEKS) : noisyDemand(WEEKS, 8, 3, 4)), [pattern]);
  const config: BeerGameConfig = { ...CLASSIC_CONFIG, shareInformation: share, shipDelay: fast ? 1 : 2, orderDelay: fast ? 1 : 2 };
  const game = useMemo(() => runBeerGame(config, demand), [demand, share, fast]); // eslint-disable-line react-hooks/exhaustive-deps
  const classic = useMemo(() => runBeerGame(CLASSIC_CONFIG, demand), [demand]);
  const ratios = bullwhipRatios(game);
  const classicRatios = bullwhipRatios(classic);
  const scale = Math.max(8, ...classic.orders.flat());

  useAnimationFrame((dt) => {
    shownRef.current = Math.min(WEEKS, shownRef.current + dt * 9);
    if (shownRef.current >= WEEKS) setPlaying(false);
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 600;
      const barsW = narrow ? width - 20 : Math.min(240, width * 0.3);
      const ridgeBox: Box = narrow ? { x: 10, y: 10, w: width - 20, h: height - 160 } : { x: 10, y: 10, w: width - barsW - 30, h: height - 20 };
      const barsBox: Box = narrow ? { x: 10, y: height - 140, w: barsW, h: 130 } : { x: width - barsW - 10, y: 10, w: barsW, h: height - 20 };
      drawOrderRidges(ctx, ridgeBox, game, { slots: WEEKS, shown: Math.floor(shownRef.current), scale });
      drawRatios(ctx, barsBox, ratios, classicRatios, shownRef.current >= WEEKS);
    },
    [game, classic]
  );

  const done = shownRef.current >= WEEKS;
  const cost = totalCost(game);
  const classicCost = totalCost(classic);
  const changed = share || fast;

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[520px] w-full min-[600px]:h-[400px]"
          role="img"
          aria-label={`Orders up a four-stage supply chain over ${WEEKS} weeks. Order variance relative to customers: ${STAGES.map((s, k) => `${s} ${ratios[k].toFixed(1)}`).join(', ')}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${ratios[0].toFixed(1)}×`} label="retailer order variance ÷ customers’" tone="cyan" />
          <DemoStat value={`${ratios[3].toFixed(0)}×`} label="factory order variance ÷ customers’" tone="orange" alarming={ratios[3] > 20} />
          <DemoStat value={`$${Math.round(cost)}`} label="total chain cost" tone="amber" />
          <DemoStat value={changed ? `${Math.round((1 - cost / classicCost) * 100)}%` : '–'} label="saved against the classic game" tone="emerald" />
        </div>
        <DemoCallout>
          {!done
            ? 'Watch the ridges rise as the orders travel up the chain. Each stage sees only the orders arriving from the one below it.'
            : !changed
              ? `A modest change in what customers buy becomes a flood at the factory: its orders vary ${ratios[3].toFixed(0)} times as much. Players see their stock fall, order to make it up, forget the beer already on the way, and then drown in it.`
              : share && fast
                ? 'With sales data shared and delays halved the chain barely flinches. The stages still face the same customers; they just stop amplifying each other’s reactions.'
                : share
                  ? 'Every stage now forecasts from what customers actually buy and counts all the beer on its way. The swings almost vanish, though the delays are as long as before.'
                  : 'With one-week delays there is less beer in the pipeline to forget about, so the overshoot is smaller. But the stages still magnify each other’s orders.'}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Customer demand"
            options={PATTERNS}
            value={pattern}
            onValueChange={(p) => {
              setPattern(p);
              shownRef.current = 0;
              setPlaying(true);
            }}
          />
          <ToggleButton
            pressed={share}
            onPressedChange={(p) => {
              setShare(p);
              shownRef.current = 0;
              setPlaying(true);
            }}
          >
            Share sales data
          </ToggleButton>
          <ToggleButton
            pressed={fast}
            onPressedChange={(p) => {
              setFast(p);
              shownRef.current = 0;
              setPlaying(true);
            }}
          >
            Shorten delays to 1 week
          </ToggleButton>
        </div>
        <Playback
          playing={playing}
          onPlayingChange={(p) => {
            if (p && shownRef.current >= WEEKS) shownRef.current = 0;
            setPlaying(p);
          }}
          onReset={() => {
            shownRef.current = 0;
            setPlaying(true);
          }}
          resetLabel="Replay"
        />
        <DemoNote>
          All four stages are computer players using Sterman’s estimated rule. “Share sales data” means every stage forecasts
          from customer demand and counts its whole supply line. Variances are taken over all {WEEKS} weeks; the outlined bars
          show the classic game for comparison.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function drawRatios(ctx: CanvasRenderingContext2D, box: Box, ratios: number[], classic: number[], done: boolean) {
  const b = panel(ctx, box, 'Order variance ÷ customers’', { padLeft: 74, padBottom: 18 });
  const lo = 0.5;
  const hi = 400;
  const map = (v: number) => b.x + (Math.log(Math.max(lo, v) / lo) / Math.log(hi / lo)) * b.w;
  const rowH = b.h / 4;
  for (const t of [1, 10, 100]) {
    const x = Math.round(map(t)) + 0.5;
    ctx.strokeStyle = t === 1 ? 'rgba(226, 232, 240, 0.35)' : 'rgba(148, 163, 184, 0.12)';
    ctx.beginPath();
    ctx.moveTo(x, b.y);
    ctx.lineTo(x, b.y + b.h);
    ctx.stroke();
    drawScreenText(ctx, `${t}×`, x, b.y + b.h + 3, { color: ECON.muted, align: 'center', font: TINY });
  }
  for (let k = 0; k < 4; k++) {
    // factory at the top, as in the ridgeline
    const y = b.y + (3 - k) * rowH + rowH * 0.25;
    const h = rowH * 0.5;
    drawScreenText(ctx, STAGES[k], b.x - 8, y + h / 2, { color: STAGE_COLORS[k], align: 'right', baseline: 'middle', font: TINY });
    ctx.strokeStyle = withAlpha(STAGE_COLORS[k], 0.55);
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(b.x + 0.5, y + 0.5, map(classic[k]) - b.x, h);
    ctx.setLineDash([]);
    if (!done) continue;
    ctx.fillStyle = withAlpha(STAGE_COLORS[k], 0.8);
    ctx.fillRect(b.x, y + 3, Math.max(1, map(ratios[k]) - b.x), h - 6);
    drawScreenText(ctx, ratios[k] < 10 ? ratios[k].toFixed(1) : ratios[k].toFixed(0), Math.min(b.x + b.w - 2, map(ratios[k]) + 4), y + h / 2, {
      color: ECON.text,
      baseline: 'middle',
      font: TINY,
    });
  }
}
