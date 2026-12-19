'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { crossingTime, fastestCrossing } from '@/lib/waves/rays';
import { CanvasBox, DEG, INK, Key, Legend, clamp, cssPoint, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas } from '../shared/kit';

/**
 * The lifeguard problem. The reader drags the point where the guard enters the water; the curve shows
 * the total time for every entry point. The least time is found by searching, and at it the two
 * angles obey sin θ₁ / v₁ = sin θ₂ / v₂, which is Snell's law.
 */

const GUARD = 20; // m up the beach
const SWIMMER = 20; // m out to sea
const ALONG = 50; // m along the shore

export function LifeguardDemo() {
  const [x, setX] = useState(25);
  const [run, setRun] = useState(6);
  const [swim, setSwim] = useState(1.5);

  const best = fastestCrossing(GUARD, SWIMMER, ALONG, run, swim);
  const bestTime = crossingTime(best, GUARD, SWIMMER, ALONG, run, swim);
  const time = crossingTime(x, GUARD, SWIMMER, ALONG, run, swim);
  const s1 = x / Math.hypot(x, GUARD);
  const s2 = (ALONG - x) / Math.hypot(ALONG - x, SWIMMER);

  const scene = (width: number) => ({ left: 22, right: width - 22, top: 16, bottom: 226 });
  const ref = useCanvas(
    (ctx, width, height) => {
      const g = scene(width);
      const X = (m: number) => g.left + (m / ALONG) * (g.right - g.left);
      const shore = (g.top + g.bottom) / 2;
      const sy = (g.bottom - g.top - 24) / (GUARD + SWIMMER);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.13)';
      ctx.fillRect(0, 0, width, shore);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(0, shore, width, g.bottom + 8 - shore);
      label(ctx, 'sand', width - 12, 14, INK.measured, 'right');
      label(ctx, 'sea', 12, g.bottom - 4, INK.other, 'left');
      const G: [number, number] = [X(0), shore - GUARD * sy];
      const S: [number, number] = [X(ALONG), shore + SWIMMER * sy];
      line(ctx, ...G, ...S, INK.muted, 1.2, [3, 5]);
      line(ctx, ...G, X(best), shore, INK.exact, 2, [6, 4]);
      line(ctx, X(best), shore, ...S, INK.exact, 2, [6, 4]);
      line(ctx, ...G, X(x), shore, INK.wave, 3);
      line(ctx, X(x), shore, ...S, INK.wave, 3);
      line(ctx, X(x), shore - 42, X(x), shore + 42, INK.axis, 1, [2, 3]);
      disc(ctx, ...G, 7, INK.drive);
      disc(ctx, ...S, 7, INK.other);
      disc(ctx, X(x), shore, 8, INK.wave);
      label(ctx, 'lifeguard', G[0] + 12, G[1], INK.drive);
      label(ctx, 'swimmer', S[0] - 12, S[1], INK.other, 'right');
      // The curve has a single dip, so its highest point is at one end.
      const slowest = Math.max(...[0, ALONG].map((p) => crossingTime(p, GUARD, SWIMMER, ALONG, run, swim)));
      const plot = makePlot(width, height, [0, ALONG], [0, slowest > 45 ? Math.ceil(slowest / 10) * 10 : 45], { left: 40, right: 22, top: g.bottom + 32, bottom: 40 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50], slowest > 45 ? [0, 40, 80] : [0, 20, 40], { xLabel: 'where you enter the water (m along the shore)' });
      const pts: [number, number][] = [];
      for (let j = 0; j <= 200; j++) pts.push([(ALONG * j) / 200, crossingTime((ALONG * j) / 200, GUARD, SWIMMER, ALONG, run, swim)]);
      drawCurve(ctx, plot, pts, INK.measured, 2);
      disc(ctx, plot.x(best), plot.y(bestTime), 5, INK.exact);
      disc(ctx, plot.x(x), plot.y(time), 6, INK.wave);
      label(ctx, 'total time (s)', plot.left, plot.top - 10, INK.measured);
    },
    [x, run, swim],
  );
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = scene(e.currentTarget.clientWidth);
    setX(clamp(((cssPoint(e)[0] - g.left) / (g.right - g.left)) * ALONG, 0, ALONG));
  };
  const drag = useSinglePointerDrag<boolean>({ onStart: (e) => { move(e); return true; }, onMove: move });

  const close = time - bestTime < 0.03;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} {...drag} className="h-[430px] w-full cursor-ew-resize touch-pinch-zoom" role="img" aria-label={`A lifeguard's path entering the water ${fmt(x, 1)} metres along the shore, taking ${fmt(time, 2)} seconds`} />
      </CanvasBox>
      <DemoControls>
        <LabeledSlider label="Where you enter the water" value={x} displayValue={`${fmt(x, 1)} m along`} min={0} max={ALONG} step={0.1} onValueChange={setX} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Running speed" value={run} displayValue={`${fmt(run, 1)} m/s`} min={1.5} max={8} step={0.1} onValueChange={setRun} />
          <LabeledSlider label="Swimming speed" value={swim} displayValue={`${fmt(swim, 1)} m/s`} min={0.8} max={4} step={0.1} onValueChange={setSwim} />
        </div>
        <ActionButton onClick={() => setX(best)}>Take the fastest path</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(time, 2)} s`} label="your time" />
          <DemoStat value={`${fmt(bestTime, 2)} s`} label="least time, by search" tone="teal" />
          <DemoStat value={fmt(s1 / run, 4)} label="sin θ_1 ÷ running speed" tone="amber" />
          <DemoStat value={fmt(s2 / swim, 4)} label="sin θ_2 ÷ swimming speed" tone="amber" />
        </div>
        <DemoCallout>
          {close ? (
            <>
              The fastest path. The two yellow numbers now agree: sin θ<sub>1</sub>/v<sub>1</sub> = sin θ<sub>2</sub>/v<sub>2</sub>, with angles of {fmt(Math.asin(s1) / DEG, 1)}° and {fmt(Math.asin(s2) / DEG, 1)}° from the line straight across the shore. That is Snell’s law.
            </>
          ) : x < best ? (
            <>{fmt(time - bestTime, 2)} s slower than the best. You are swimming too far: running further along the sand first would save time.</>
          ) : (
            <>{fmt(time - bestTime, 2)} s slower than the best. You have run past the best point, and the extra running costs more than it saves in the water.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>your path</Key>
          <Key colour={INK.exact} dashed>
            fastest path
          </Key>
          <Key colour={INK.muted} dashed>
            shortest path
          </Key>
        </Legend>
        <DemoNote>
          The lifeguard starts {GUARD} m up the beach; the swimmer is {SWIMMER} m out and {ALONG} m along. The least time is found by golden-section search, which does not use Snell’s law.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
