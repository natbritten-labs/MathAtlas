'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { LOGISTIC, cobweb, cycleLength, orbit1D } from '@/lib/fractals/maps1d';
import { CanvasBox, DemoCallout, INK, PlayButtons, disc, drawAxes, drawCurve, line, makePlot, polyline, tick, useCanvas, useSimLoop } from '../shared/kit';

const MOST = 60;
const NUDGE = 0.001;
const EXAMPLES = [
  { r: 2.8, name: 'Steady' },
  { r: 3.2, name: 'Two values' },
  { r: 3.5, name: 'Four values' },
  { r: 3.84, name: 'Three values' },
  { r: 4, name: 'Chaos' },
];

/** The logistic map followed by hand: up to the curve, across to the diagonal, again. */
export function CobwebPlot() {
  const [r, setR] = useState(3.5);
  const [x0, setX0] = useState(0.12);
  const [steps, setSteps] = useState(24);
  const [twin, setTwin] = useState(false);
  const [running, setRunning] = useState(false);
  const wait = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    wait.current += dt;
    if (wait.current < 0.28) return;
    wait.current = 0;
    if (steps >= MOST) setRunning(false);
    else setSteps(steps + 1);
  }, running, box);

  const web = useMemo(() => cobweb(LOGISTIC, r, x0, steps), [r, x0, steps]);
  const orbit = useMemo(() => orbit1D(LOGISTIC, r, x0, MOST), [r, x0]);
  const other = useMemo(() => orbit1D(LOGISTIC, r, Math.min(1, x0 + NUDGE), MOST), [r, x0]);
  const period = useMemo(() => cycleLength(LOGISTIC, r, 64), [r]);

  const ref = useCanvas((ctx, w, h) => {
    const narrow = w < 560;
    const size = narrow ? { w, h: h * 0.62 } : { w: Math.min(w * 0.46, h), h };
    const left = makePlot(size.w, size.h, [0, 1], [0, 1], { left: 36, right: 10, top: 24, bottom: 24 });
    drawAxes(ctx, left, [0, 0.5, 1], [0, 0.5, 1], { fmtX: tick, fmtY: tick });
    ctx.fillStyle = INK.dim;
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('next value', 8, 15);
    line(ctx, left.x(0), left.y(0), left.x(1), left.y(1), INK.muted, 1.5, [5, 4]);
    drawCurve(ctx, left, Array.from({ length: 101 }, (_, k) => [k / 100, LOGISTIC.f(k / 100, r)]), INK.shape, 2.5);
    polyline(ctx, web.map(([x, y]) => [left.x(x), left.y(y)]), INK.point, 1.4);
    const end = web[web.length - 1];
    disc(ctx, left.x(end[0]), left.y(end[1]), 4, INK.point);

    ctx.save();
    ctx.translate(narrow ? 0 : size.w, narrow ? size.h : 0);
    const right = makePlot(narrow ? w : w - size.w, narrow ? h - size.h : h, [0, MOST], [0, 1], { left: 36, right: 14, top: 24, bottom: 24 });
    drawAxes(ctx, right, [0, 20, 40, 60], [0, 0.5, 1], { fmtX: tick, fmtY: tick });
    ctx.fillStyle = INK.dim;
    ctx.fillText('value after each step', 8, 15);
    const dots = (values: number[], colour: string) => {
      const pts = values.slice(0, steps + 1).map((v, k): [number, number] => [right.x(k), right.y(v)]);
      polyline(ctx, pts, colour, 1.4);
      pts.forEach(([x, y]) => disc(ctx, x, y, 2.2, colour));
    };
    if (twin) dots(other, INK.other);
    dots(orbit, INK.point);
    ctx.restore();
  }, [web, orbit, other, twin, steps, r]);

  const parted = other.findIndex((v, k) => Math.abs(v - orbit[k]) > 0.1);
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="block h-[34rem] w-full sm:h-96" role="img" aria-label={`Cobweb and values of the logistic map for r = ${r.toFixed(2)}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Examples">
          {EXAMPLES.map((e) => <ActionButton key={e.r} primary={r === e.r} onClick={() => setR(e.r)}>{e.name}</ActionButton>)}
        </div>
        <LabeledSlider label="r, the growth rate" displayValue={r.toFixed(2)} value={r} min={1} max={4} step={0.01} onValueChange={setR} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Starting value" displayValue={x0.toFixed(3)} value={x0} min={0.01} max={0.99} step={0.001} onValueChange={setX0} />
          <LabeledSlider label="Steps" value={steps} min={1} max={MOST} onValueChange={(v) => (setRunning(false), setSteps(v))} />
        </div>
        <PlayButtons running={running} onToggle={() => (steps >= MOST && setSteps(1), setRunning(!running))}>
          <ToggleButton pressed={twin} onPressedChange={setTwin}>Second start, {NUDGE} higher (sky)</ToggleButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={period ?? 'none up to 64'} label="length of the cycle it settles to" tone="amber" />
          <DemoStat value={parted < 0 ? `not in ${MOST}` : `step ${parted}`} label="when the two starts are 0.1 apart" />
        </div>
        <DemoCallout>
          {period === 1
            ? 'The path spirals or climbs to the point where the curve meets the diagonal. There the next value equals this one.'
            : period
              ? `After a while the path runs round one closed loop and the values repeat every ${period} steps. Nearly every other starting value ends in the same loop.`
              : twin && parted > 0
                ? `Two starts that differ by ${NUDGE} are far apart after ${parted} steps. Nothing here is random. Each value fixes the next one exactly, and small differences grow.`
                : 'No repeating pattern shows up. Turn on a second start, a thousandth higher, and see how long the two agree.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
