'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, verticalMarker } from '@/components/QFT/Vacuum/plot';
import { bestPowerAt, bestWorkingTemperatures, carnotEfficiency, curzonAhlborn, finiteTimeEngine } from '@/lib/thermo/cycles';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { flow, line, useFrames, useRedraw } from './shared';

/**
 * Power against efficiency for a Carnot engine whose heat has to cross two
 * temperature gaps. The reader drags the working temperatures.
 */

/** Drops across the two contacts, as fractions of the whole difference between the reservoirs. */
interface Gaps {
  hot: number;
  cold: number;
}

export function PowerPanel() {
  const [hot, setHot] = useState(800);
  const [cold, setCold] = useState(300);
  const [kHot, setKHot] = useState(1);
  const [kCold, setKCold] = useState(1);
  const [gaps, setGaps] = useState<Gaps>({ hot: 0.06, cold: 0.05 });
  const [tick, redraw] = useRedraw();
  const phase = useRef(0);
  useFrames((dt) => {
    phase.current = (phase.current + dt) % 1000;
    redraw();
  }, true);

  const span = hot - cold;
  const set = useMemo(() => ({ hot, cold, kHot, kCold }), [hot, cold, kHot, kCold]);
  const warm = hot - gaps.hot * span;
  const cool = cold + gaps.cold * span;
  const run = finiteTimeEngine(set, warm, cool);
  const best = bestWorkingTemperatures(set);
  const bestRun = finiteTimeEngine(set, best.warm, best.cool);
  const limit = carnotEfficiency(hot, cold);
  const ca = curzonAhlborn(hot, cold);
  const cloud = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < 26; i++) {
      for (let j = 0; i + j < 26; j++) {
        const r = finiteTimeEngine(set, set.hot - ((i + 0.3) / 26) * (set.hot - set.cold), set.cold + ((j + 0.3) / 26) * (set.hot - set.cold));
        if (r.efficiency > 0) out.push([r.efficiency, r.power]);
      }
    }
    return out;
  }, [set]);

  const change = (next: Partial<Gaps>) => {
    const g = { ...gaps, ...next };
    // The warm side must stay above the cool one.
    if (next.hot !== undefined) g.hot = clamp(g.hot, 0, 1 - g.cold);
    if (next.cold !== undefined) g.cold = clamp(g.cold, 0, 1 - g.hot);
    setGaps(g);
  };

  const ladder = (height: number) => {
    const top = 26;
    const bottom = height - 26;
    const lo = cold - 0.06 * span;
    const hi = hot + 0.06 * span;
    return {
      y: (T: number) => bottom - ((T - lo) / (hi - lo)) * (bottom - top),
      inverse: (py: number) => lo + ((bottom - py) / (bottom - top)) * (hi - lo),
    };
  };
  const ladderRef = useCanvas(
    (ctx, width, height) => {
      const { y } = ladder(height);
      const x0 = 14;
      const x1 = width - 14;
      const cx = width * 0.4;
      const scale = 60 / Math.max(1e-6, bestRun.heatIn * 1.6);
      const thick = (q: number) => clamp(q * scale, 0, 60);
      const p = phase.current;
      flow(ctx, cx, y(hot), cx, y(warm), thick(run.heatIn), INK.hot, p);
      flow(ctx, cx, y(cool), cx, y(cold), thick(run.heatOut), INK.cold, p);
      const mid = (y(warm) + y(cool)) / 2;
      flow(ctx, cx, mid, x1 - 30, mid, thick(run.power), INK.work, p);
      const h = Math.max(6, y(cool) - y(warm));
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.fillRect(cx - 34, y(warm), 68, h);
      if (h > 22) label(ctx, 'engine', cx, mid, INK.text, 'center');
      line(ctx, x0, y(hot), x1, y(hot), INK.hot, 3);
      line(ctx, x0, y(cold), x1, y(cold), INK.cold, 3);
      line(ctx, x0, y(warm), x1, y(warm), INK.hot, 1.5, [6, 4]);
      line(ctx, x0, y(cool), x1, y(cool), INK.cold, 1.5, [6, 4]);
      label(ctx, `hot reservoir ${fixed(hot, 0)} K`, x0, y(hot) - 12, INK.hot);
      label(ctx, `cold reservoir ${fixed(cold, 0)} K`, x0, y(cold) + 12, INK.cold);
      disc(ctx, x1 - 8, y(warm), 8, INK.hot);
      disc(ctx, x1 - 8, y(cool), 8, INK.cold);
      label(ctx, `${fixed(warm, 0)} K`, x1 - 22, y(warm) + (h > 40 ? 11 : -11), INK.hot, 'right');
      label(ctx, `${fixed(cool, 0)} K`, x1 - 22, y(cool) + (h > 40 ? -11 : 11), INK.cold, 'right');
      label(ctx, `${fixed(run.power, 1)} kW`, x1 - 34, mid - 12 - thick(run.power) / 2, INK.work, 'right');
    },
    [tick, set, gaps],
  );

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const top = 1.15 * bestRun.power;
      const plot = makePlot(width, height, [0, 1.06 * limit], [0, top], { left: 48, right: 12, top: 16, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, limit, 4), niceTicks(0, top, 4), {
        xLabel: 'efficiency',
        yLabel: 'power (kW)',
        fmtX: (v) => `${Math.round(100 * v)}%`,
      });
      ctx.globalAlpha = 0.3;
      for (const [e, w] of cloud) disc(ctx, plot.x(e), plot.y(w), 1.6, INK.work);
      ctx.globalAlpha = 1;
      const pts: [number, number][] = Array.from({ length: 121 }, (_, i) => [(limit * i) / 120, bestPowerAt(set, (limit * i) / 120)]);
      drawCurve(ctx, plot, pts, INK.exact, 2, [6, 4]);
      verticalMarker(ctx, plot, limit, INK.exact);
      verticalMarker(ctx, plot, ca, INK.other);
      label(ctx, `Carnot ${fixed(100 * limit, 0)}%`, plot.x(limit) - 5, plot.top + 12, INK.exact, 'right');
      label(ctx, `1 − √(T_c/T_h) = ${fixed(100 * ca, 0)}%`, plot.x(ca) - 5, plot.y(0) - 14, INK.other, 'right');
      disc(ctx, plot.x(run.efficiency), plot.y(run.power), 7, INK.accent);
    },
    [set, cloud, gaps],
  );

  const grabbed = useRef<'hot' | 'cold' | null>(null);
  const drag = (e: React.PointerEvent<HTMLCanvasElement>, begin: boolean) => {
    const [, py] = pointerPos(e);
    const { y, inverse } = ladder(e.currentTarget.clientHeight);
    if (begin) grabbed.current = Math.abs(py - y(warm)) < Math.abs(py - y(cool)) ? 'hot' : 'cold';
    const T = inverse(py);
    if (grabbed.current === 'hot') change({ hot: (hot - T) / span });
    if (grabbed.current === 'cold') change({ cold: (T - cold) / span });
  };

  return (
    <div>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={ladderRef}
          className="h-[300px] w-full cursor-ns-resize touch-none"
          role="img"
          aria-label={`A ladder of temperatures: hot reservoir ${fixed(hot, 0)}, engine ${fixed(warm, 0)} to ${fixed(cool, 0)}, cold reservoir ${fixed(cold, 0)} kelvin. Drag the two engine temperatures.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(e, true);
          }}
          onPointerMove={(e) => {
            if (grabbed.current) drag(e, false);
          }}
          onPointerUp={() => {
            grabbed.current = null;
          }}
          onPointerCancel={() => {
            grabbed.current = null;
          }}
        />
        <canvas ref={curveRef} className="h-[300px] w-full" role="img" aria-label="Power against efficiency: zero at zero efficiency and at Carnot’s, with a peak between" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setGaps({ hot: (hot - best.warm) / span, cold: (best.cool - cold) / span })}>
            Greatest power
          </ActionButton>
          <ActionButton onClick={() => setGaps({ hot: 0, cold: 0 })}>Reversible</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Gas while taking heat in" value={gaps.hot} displayValue={`${fixed(warm, 0)} K, ${fixed(gaps.hot * span, 0)} K below hot`} min={0} max={1} step={0.005} tone="rose" onValueChange={(v) => change({ hot: v })} />
          <LabeledSlider label="Gas while giving heat out" value={gaps.cold} displayValue={`${fixed(cool, 0)} K, ${fixed(gaps.cold * span, 0)} K above cold`} min={0} max={1} step={0.005} tone="blue" onValueChange={(v) => change({ cold: v })} />
          <LabeledSlider label="Hot reservoir" value={hot} displayValue={`${hot} K`} min={450} max={1500} step={10} tone="rose" onValueChange={setHot} />
          <LabeledSlider label="Cold reservoir" value={cold} displayValue={`${cold} K`} min={250} max={400} step={5} tone="blue" onValueChange={setCold} />
          <LabeledSlider label="Hot contact conducts" value={kHot} displayValue={`${fixed(kHot, 1)} kW/K`} min={0.2} max={5} step={0.1} onValueChange={setKHot} />
          <LabeledSlider label="Cold contact conducts" value={kCold} displayValue={`${fixed(kCold, 1)} kW/K`} min={0.2} max={5} step={0.1} onValueChange={setKCold} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(run.power, 1)} kW`} label={`power (the most possible is ${fixed(bestRun.power, 1)} kW)`} tone="amber" />
          <DemoStat value={`${fixed(100 * run.efficiency, 1)}%`} label="efficiency" />
          <DemoStat value={`${fixed(100 * ca, 1)}%`} label="efficiency at greatest power, 1 − √(T_c/T_h)" tone="emerald" />
          <DemoStat value={`${fixed(100 * run.hotShare, 0)}%`} label="of the time spent touching hot, the rest touching cold" />
        </div>
        <DemoCallout>
          {run.power < 1e-9
            ? run.efficiency > 1e-9
              ? 'With no gap at one of the contacts no heat flows through it. The engine is as efficient as these temperatures allow and it delivers no power at all.'
              : 'All the drop in temperature is used up at the contacts. Plenty of heat flows, and none of it becomes work.'
            : 'Widen the gaps and more heat flows, but the engine is left with a smaller drop to work with. The peak lies between, and how well the contacts conduct changes its height but not its efficiency.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            most power possible at each efficiency
          </Key>
          <Key colour={INK.work}>other choices of the two temperatures</Key>
          <Key colour={INK.other} dashed>
            Curzon and Ahlborn
          </Key>
          <Key colour={INK.accent}>your engine</Key>
        </Legend>
        <DemoNote>
          Assumed: heat flow proportional to the temperature gap, a Carnot cycle inside, adiabatic strokes that take no time, no friction and
          no leaks. The contact times are shared out so that the gas returns to its starting entropy each cycle.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
