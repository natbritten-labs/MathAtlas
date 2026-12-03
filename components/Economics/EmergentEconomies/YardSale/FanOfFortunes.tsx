'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { fortunePaths, typicalFortune } from '@/lib/economics/emergent-economies/yard-sale';
import { Playback } from '../shared/Playback';
import { FONT, GOLD, GOOD, SERIES, TINY, panel, pct, scaler, useOnScreen, yTicks, type Box } from '../shared/sim';

/**
 * Why fair bets make people poorer. From the poorer trader's side, each
 * yard-sale bet multiplies its money by 1 + f or 1 − f with even odds. Two
 * hundred such fortunes fan out on a log scale. The average stays at $100,
 * but a win and a loss leave you with (1 + f)(1 − f) = 1 − f² of what you
 * had, so the typical path sinks, and most end below where they started.
 */

const PATHS = 200;
const STEPS = 300;
const HEIGHT = 420;
const LO = 1e-3;
const HI = 1e3;
/** flips revealed per second */
const RATE = 60;

export function FanOfFortunes() {
  const [f, setF] = useState(0.2);
  const [seed, setSeed] = useState(1);
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const shownRef = useRef(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  const paths = useMemo(() => fortunePaths(PATHS, STEPS, f, seed), [f, seed]);
  const medians = useMemo(() => {
    const out = new Float64Array(STEPS + 1);
    const col = new Float64Array(PATHS);
    for (let s = 0; s <= STEPS; s++) {
      for (let p = 0; p < PATHS; p++) col[p] = paths[p * (STEPS + 1) + s];
      col.sort();
      out[s] = (col[PATHS / 2 - 1] + col[PATHS / 2]) / 2;
    }
    return out;
  }, [paths]);

  useAnimationFrame((dt) => {
    shownRef.current = Math.min(STEPS, shownRef.current + dt * RATE);
    setShown(Math.floor(shownRef.current));
    if (shownRef.current >= STEPS) setPlaying(false);
  }, playing && visible);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const histW = width >= 520 ? 110 : 70;
      const box: Box = { x: 10, y: 10, w: width - 30 - histW, h: height - 20 };
      const b = panel(ctx, box, 'Two hundred fortunes, each starting with $100', { padLeft: 46, padBottom: 22 });
      const Y = scaler(b, LO, HI, true);
      const X = (s: number) => b.x + (s / STEPS) * b.w;
      yTicks(ctx, b, [1e-3, 1e-2, 1e-1, 1, 10, 100, 1000], LO, HI, (v) => `$${v * 100 >= 1000 ? `${(v * 100) / 1000}k` : +(v * 100).toPrecision(2)}`, true);
      for (const s of [0, 100, 200, 300]) drawScreenText(ctx, String(s), X(s), b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'fair coin flips →', b.x + b.w, b.y + b.h + 4, { color: ECON.muted, align: 'right', font: TINY });
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      // the paths, faint gold, so their density shows where fortunes bunch
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.lineWidth = 1;
      for (let p = 0; p < PATHS; p++) {
        ctx.beginPath();
        const row = p * (STEPS + 1);
        for (let s = 0; s <= shown; s++) {
          const y = Y(paths[row + s]);
          if (s) ctx.lineTo(X(s), y);
          else ctx.moveTo(X(s), y);
        }
        ctx.stroke();
      }
      // the average (exactly flat) and the typical path
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = GOOD;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(X(0), Y(1));
      ctx.lineTo(X(STEPS), Y(1));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
      ctx.beginPath();
      for (let s = 0; s <= STEPS; s += 2) {
        const y = Y(typicalFortune(f, s));
        if (s) ctx.lineTo(X(s), y);
        else ctx.moveTo(X(s), y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = SERIES;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let s = 0; s <= shown; s++) {
        const y = Y(medians[s]);
        if (s) ctx.lineTo(X(s), y);
        else ctx.moveTo(X(s), y);
      }
      ctx.stroke();
      ctx.restore();
      drawScreenText(ctx, 'average fortune: always $100', b.x + 6, Y(1) - 15, { color: GOOD, font: FONT });
      const endY = Math.min(b.y + b.h - 14, Math.max(b.y + 4, Y(typicalFortune(f, STEPS)) + 6));
      drawScreenText(ctx, 'typical (median) fortune', b.x + b.w - 4, endY, { color: SERIES, align: 'right', font: FONT });
      // sideways histogram of where the fortunes are now
      const hb: Box = { x: box.x + box.w + 10, y: b.y, w: histW, h: b.h };
      const bins = 30;
      const counts = new Int32Array(bins);
      const a = Math.log(LO);
      const span = Math.log(HI) - a;
      for (let p = 0; p < PATHS; p++) {
        const v = paths[p * (STEPS + 1) + shown];
        counts[Math.max(0, Math.min(bins - 1, Math.floor(((Math.log(Math.max(v, 1e-12)) - a) / span) * bins)))]++;
      }
      const top = Math.max(1, ...counts);
      const bh = hb.h / bins;
      ctx.fillStyle = GOLD;
      for (let i = 0; i < bins; i++) {
        if (!counts[i]) continue;
        ctx.globalAlpha = 0.8;
        ctx.fillRect(hb.x, hb.y + hb.h - (i + 1) * bh + 0.5, (counts[i] / top) * (hb.w - 6), Math.max(1, bh - 1));
      }
      ctx.globalAlpha = 1;
      drawScreenText(ctx, 'now', hb.x, b.y - 18, { color: ECON.muted, font: TINY });
    },
    [paths, medians, shown, f]
  );

  let below = 0;
  let best = 0;
  for (let p = 0; p < PATHS; p++) {
    const v = paths[p * (STEPS + 1) + shown];
    if (v < 1) below++;
    best = Math.max(best, v);
  }
  const money = (v: number) => (v * 100 >= 100 ? `$${Math.round(v * 100).toLocaleString('en-US')}` : `$${(v * 100).toPrecision(2)}`);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`${PATHS} fortunes after ${shown} fair flips risking ${pct(f)} each: ${below} are below $100, the median is ${money(medians[shown])}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={shown} label="fair flips so far" />
          <DemoStat value={`${below} of ${PATHS}`} label="below the $100 they started with" alarming={below > PATHS * 0.7} />
          <DemoStat value={money(medians[shown])} label="median fortune" />
          <DemoStat value={money(best)} label="luckiest fortune" tone="amber" />
        </div>
        <DemoCallout>
          {shown === 0 ? (
            <>Every flip is fair: win {pct(f)} of what you have, or lose {pct(f)}. Press Play to flip all two hundred coins {STEPS} times.</>
          ) : (
            <>
              A win then a loss leaves {pct(1 - f * f, 1)} of what you had, because the loss is taken from a bigger pile than the
              win was added to. So the typical fortune shrinks steadily, while the average is held up by a few lucky paths
              climbing ever higher. In the yard sale the poorer trader faces exactly this bet every time it trades.
            </>
          )}
        </DemoCallout>
        <LabeledSlider
          label="Share of your money at stake on each flip"
          value={Math.round(f * 100)}
          displayValue={pct(f)}
          min={5}
          max={50}
          step={5}
          onValueChange={(v) => setF(v / 100)}
        />
        <Playback
          playing={playing}
          onPlayingChange={(p) => {
            if (p && shownRef.current >= STEPS) shownRef.current = 0;
            setPlaying(p);
          }}
          onStep={() => {
            shownRef.current = STEPS;
            setShown(STEPS);
          }}
          stepLabel="Show all flips"
          onReset={() => {
            setPlaying(false);
            shownRef.current = 0;
            setShown(0);
            setSeed((s) => s + 1);
          }}
          resetLabel="New coins"
        />
        <DemoNote>
          After n flips with half wins and half losses, a fortune is multiplied by (1 − f²)<sup>n/2</sup>: at a 20% stake that is about
          0.2% of the start after 300 flips. The mean is still exactly $100, carried by a shrinking minority of ever larger
          fortunes, which a sample of two hundred paths soon stops containing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
