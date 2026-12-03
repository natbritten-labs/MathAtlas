'use client';

import { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { mulberry32 } from '@/lib/economics/supply-and-demand/markets';
import { breakEvenPremium, careShare, fireRate, socialCost, type FireModel } from '@/lib/economics/lemons-and-signals/moral-hazard';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { FONT, TINY, panel, refLine, series, useOnScreen, yTicks } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, FIRE, GOOD_TYPE } from '../shared/colors';

/**
 * A town of 48 houses. Each owner can take care (clear the gutters, fit a
 * smoke alarm) at a cost only she knows; careful houses are marked with a
 * cyan shield. Each year some houses catch fire. Raise the share of the loss
 * the insurer pays and owners stop bothering, fires become more common, and
 * the premium needed to break even climbs.
 */

const N = 48;
const HEIGHT = 460;
const YEAR_SECONDS = 1.3;
const FIRE_MODEL: FireModel = { pCareless: 0.2, pCareful: 0.05, loss: 100, careCostMax: 20 };

export function FireTown() {
  const [cover, setCover] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [, setVersion] = useState(0);
  const burningRef = useRef<boolean[]>(Array(N).fill(false));
  const historyRef = useRef<number[]>([]);
  const clockRef = useRef(0);
  const randRef = useRef(mulberry32(5));
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  // private care costs spread evenly over [0, careCostMax], scattered around town
  const costsRef = useRef<number[]>([]);
  if (costsRef.current.length === 0) {
    const rand = mulberry32(17);
    const c = Array.from({ length: N }, (_, i) => ((i + 0.5) / N) * FIRE_MODEL.careCostMax);
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [c[i], c[j]] = [c[j], c[i]];
    }
    costsRef.current = c;
  }
  const benefit = (FIRE_MODEL.pCareless - FIRE_MODEL.pCareful) * (1 - cover) * FIRE_MODEL.loss;
  const careful = costsRef.current.map((k) => k <= benefit);

  useEffect(() => {
    historyRef.current = [];
    burningRef.current = Array(N).fill(false);
  }, [cover]);

  function year() {
    const rand = randRef.current;
    burningRef.current = careful.map((c) => rand() < (c ? FIRE_MODEL.pCareful : FIRE_MODEL.pCareless));
    historyRef.current.push(burningRef.current.filter(Boolean).length);
    if (historyRef.current.length > 40) historyRef.current.shift();
    setVersion((v) => v + 1);
  }

  useAnimationFrame((dt) => {
    clockRef.current += dt;
    if (clockRef.current >= YEAR_SECONDS) {
      clockRef.current = 0;
      year();
    }
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const t = performance.now() / 1000;
      const cols = width < 520 ? 8 : 12;
      const rows = N / cols;
      const townH = 270;
      const cw = (width - 20) / cols;
      const rh = (townH - 20) / rows;
      const s = Math.min(cw, rh) * 0.5;
      // a fire this year fades out over the year
      const glow = Math.max(0, 1 - clockRef.current / YEAR_SECONDS);
      for (let i = 0; i < N; i++) {
        const x = 10 + (i % cols + 0.5) * cw;
        const y = 10 + (Math.floor(i / cols) + 0.62) * rh;
        const burning = burningRef.current[i];
        // house
        ctx.fillStyle = burning ? '#3f1d1d' : 'rgba(148, 163, 184, 0.35)';
        ctx.fillRect(x - s * 0.55, y - s * 0.2, s * 1.1, s * 0.75);
        ctx.beginPath();
        ctx.moveTo(x - s * 0.72, y - s * 0.18);
        ctx.lineTo(x, y - s * 0.8);
        ctx.lineTo(x + s * 0.72, y - s * 0.18);
        ctx.closePath();
        ctx.fillStyle = burning ? '#7f1d1d' : 'rgba(148, 163, 184, 0.55)';
        ctx.fill();
        ctx.fillStyle = burning ? 'rgba(251, 191, 36, 0.8)' : 'rgba(253, 230, 138, 0.35)';
        ctx.fillRect(x - s * 0.15, y + s * 0.15, s * 0.3, s * 0.4);
        if (careful[i]) {
          // a small shield: the owner takes care
          const sx = x + s * 0.62;
          const sy = y - s * 0.62;
          ctx.fillStyle = GOOD_TYPE;
          ctx.beginPath();
          ctx.moveTo(sx, sy - s * 0.22);
          ctx.lineTo(sx + s * 0.18, sy - s * 0.14);
          ctx.lineTo(sx + s * 0.14, sy + s * 0.1);
          ctx.lineTo(sx, sy + s * 0.22);
          ctx.lineTo(sx - s * 0.14, sy + s * 0.1);
          ctx.lineTo(sx - s * 0.18, sy - s * 0.14);
          ctx.closePath();
          ctx.fill();
        }
        if (burning && playing) {
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.65 * glow;
          for (let f = 0; f < 3; f++) {
            const fx = x + (f - 1) * s * 0.35;
            const h = s * (0.7 + 0.35 * Math.sin(t * 9 + i + f * 2));
            ctx.fillStyle = f === 1 ? '#fde047' : FIRE;
            ctx.beginPath();
            ctx.moveTo(fx - s * 0.2, y - s * 0.3);
            ctx.quadraticCurveTo(fx - s * 0.1, y - s * 0.3 - h * 0.6, fx + Math.sin(t * 7 + f) * s * 0.08, y - s * 0.3 - h);
            ctx.quadraticCurveTo(fx + s * 0.1, y - s * 0.3 - h * 0.6, fx + s * 0.2, y - s * 0.3);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        } else if (burning) {
          ctx.fillStyle = FIRE;
          ctx.beginPath();
          ctx.arc(x, y - s * 0.95, s * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const fires = historyRef.current.at(-1);
      drawScreenText(ctx, fires === undefined ? 'Press Play to run the years' : `This year: ${fires} fire${fires === 1 ? '' : 's'}`, 14, townH - 6, {
        color: fires ? FIRE : ECON.muted,
        baseline: 'bottom',
        font: FONT,
      });
      const b = panel(ctx, { x: 10, y: townH + 6, w: width - 20, h: height - townH - 16 }, 'Fires per year', { padLeft: 30 });
      const top = 14;
      yTicks(ctx, b, [0, 5, 10], 0, top, (v) => `${v}`);
      refLine(ctx, b, N * fireRate(FIRE_MODEL, cover), 0, top, BAD_TYPE, `expected: ${(N * fireRate(FIRE_MODEL, cover)).toFixed(1)}`);
      series(ctx, b, historyRef.current, 0, top, { color: FIRE, width: 2, slots: 40, fill: 'rgba(249, 115, 22, 0.12)' });
      drawScreenText(ctx, `${historyRef.current.length} years`, b.x + 4, b.y + b.h - 14, { color: ECON.muted, font: TINY });
    },
    [cover, playing]
  );

  const share = careShare(FIRE_MODEL, cover);
  const rate = fireRate(FIRE_MODEL, cover);
  const premium = breakEvenPremium(FIRE_MODEL, cover);
  const naive = fireRate(FIRE_MODEL, 0) * cover * FIRE_MODEL.loss;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`With ${Math.round(cover * 100)}% of the loss insured, ${Math.round(share * 100)}% of owners take care and ${(rate * 100).toFixed(1)}% of houses burn each year.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.round(share * 100)}%`} label="owners who take care" tone="cyan" />
          <DemoStat value={`${(rate * 100).toFixed(1)}%`} label="chance a house burns this year" alarming={rate > 0.15} />
          <DemoStat value={`$${(premium * 1000).toLocaleString('en-US', { maximumFractionDigits: 0 })}`} label="premium that breaks even" />
        </div>
        <DemoCallout>
          {cover === 0 ? (
            <>
              Uninsured, an owner bears the whole $100k loss, so care that cuts the fire risk from 20% to 5% is worth up to $15k a
              year to her. Three quarters of owners find it worth it.
            </>
          ) : cover >= 1 ? (
            <>
              Fully insured, nobody has a reason to take care: one house in five burns every year, and the premium has to be
              $20,000. The insurance itself has made the risk it covers worse.
            </>
          ) : (
            <>
              With {Math.round(cover * 100)}% covered, care is worth only ${(benefit * 1000).toLocaleString('en-US', { maximumFractionDigits: 0 })} to an owner,
              so only {Math.round(share * 100)}% bother. An insurer who priced the policy for the uninsured town’s fire rate would
              charge ${(naive * 1000).toLocaleString('en-US', { maximumFractionDigits: 0 })} and lose money. Keeping a share of the
              loss uninsured (a deductible) preserves the incentive.
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Share of the loss the insurer pays" value={cover} displayValue={`${Math.round(cover * 100)}%`} min={0} max={1} step={0.05} onValueChange={setCover} />
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={year}
          stepLabel="One year"
          onReset={() => {
            setPlaying(false);
            historyRef.current = [];
            burningRef.current = Array(N).fill(false);
            setVersion((v) => v + 1);
            redraw();
          }}
        />
        <DemoNote>
          A fire destroys $100k. Care cuts the yearly fire risk from 20% to 5%; what it costs varies from owner to owner, evenly
          between $0 and $20k a year. An owner takes care when the expected saving on her own uninsured share is at least her cost.
          Expected cost to the town per house, fires plus care: ${(socialCost(FIRE_MODEL, cover) * 1000).toLocaleString('en-US', { maximumFractionDigits: 0 })}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
