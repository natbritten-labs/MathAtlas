'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { type Crossing, crossingSines, crossingTime, quickestCrossing } from '@/lib/mechanics/action';
import { INK, disc, drawAxes, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, SimButtons, clamp, handle, line, plotCurve } from './shared';

/**
 * Fermat's principle: a lifeguard runs on sand and swims in water. The total
 * time, as a function of where they enter the water, is least where Snell's
 * law holds.
 */

const A = 20;
const B = 15;
const D = 50;
const RATE = 5; // seconds of rescue per second on screen

export function LifeguardPanel() {
  const [v1, setV1] = useState(6);
  const [v2, setV2] = useState(2);
  const [x, setX] = useState(20);
  const [reveal, setReveal] = useState(false);
  const [gliding, setGliding] = useState(false);
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState(0);
  const dragging = useRef(false);

  const c: Crossing = { a: A, b: B, d: D, v1, v2 };
  const time = crossingTime(c, x);
  const bestX = quickestCrossing(c);
  const bestTime = crossingTime(c, bestX);
  const [s1, s2] = crossingSines(c, x);
  const straightX = (D * A) / (A + B);
  const straight = crossingTime(c, straightX);
  const longest = Math.max(time, straight);
  const ratio = s1 / s2;
  const matched = Math.abs(ratio / (v1 / v2) - 1) < 0.02;

  useAnimationLoop((dt) => setClock((t) => (t + dt * RATE) % (longest + 6)), running);
  // Roll downhill on the time curve: move against its slope.
  useAnimationLoop((dt) => {
    const slope = s1 / v1 - s2 / v2;
    const next = clamp(x - 260 * slope * dt, 0, D);
    setX(next);
    if (Math.abs(slope) < 2e-5) {
      setX(bestX);
      setGliding(false);
    }
  }, gliding);

  const view = (width: number, height: number) => {
    const scale = Math.min((width - 48) / D, (height - 40) / (A + B));
    return { left: (width - D * scale) / 2, shore: 20 + A * scale, scale };
  };

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const { left, shore, scale } = view(width, height);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
      ctx.fillRect(0, 0, width, shore);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(0, shore, width, height - shore);
      line(ctx, 0, shore, width, shore, INK.axis, 2);
      label(ctx, `sand: ${fixed(v1, 1)} m/s`, 10, 16, INK.kinetic);
      label(ctx, `water: ${fixed(v2, 1)} m/s`, 10, height - 14, INK.velocity);
      const px = (m: number) => left + m * scale;
      const guard: [number, number] = [px(0), shore - A * scale];
      const swimmer: [number, number] = [px(D), shore + B * scale];
      const route = (enter: number, colour: string, width_: number, dash: number[] = []) => {
        line(ctx, ...guard, px(enter), shore, colour, width_, dash);
        line(ctx, px(enter), shore, ...swimmer, colour, width_, dash);
      };
      route(straightX, INK.other, 1.5, [4, 4]);
      if (reveal) route(bestX, INK.exact, 2, [7, 5]);
      route(x, INK.body, 2.5);
      // The perpendicular to the shore, and the two angles measured from it.
      line(ctx, px(x), shore - 52, px(x), shore + 52, INK.muted, 1, [3, 4]);
      const t1 = Math.asin(s1);
      const t2 = Math.asin(s2);
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px(x), shore, 30, Math.min(-Math.PI / 2 - t1, -Math.PI / 2), Math.max(-Math.PI / 2 - t1, -Math.PI / 2));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px(x), shore, 30, Math.min(Math.PI / 2 - t2, Math.PI / 2), Math.max(Math.PI / 2 - t2, Math.PI / 2));
      ctx.stroke();
      label(ctx, `θ_1 = ${fixed(t1 / DEG, 1)}°`, px(x) + 8, shore - 40, INK.text);
      label(ctx, `θ_2 = ${fixed(t2 / DEG, 1)}°`, px(x) - 8, shore + 44, INK.text, 'right');
      const along = (enter: number): [number, number] => {
        const run = Math.hypot(enter, A) / v1;
        const swim = Math.hypot(D - enter, B) / v2;
        if (clock < run) {
          const f = clock / run;
          return [guard[0] + f * (px(enter) - guard[0]), guard[1] + f * (shore - guard[1])];
        }
        const f = clamp((clock - run) / swim, 0, 1);
        return [px(enter) + f * (swimmer[0] - px(enter)), shore + f * (swimmer[1] - shore)];
      };
      disc(ctx, ...along(straightX), 5, INK.other);
      if (reveal) disc(ctx, ...along(bestX), 5, INK.exact);
      disc(ctx, ...along(x), 6, INK.body);
      handle(ctx, px(x), shore);
      disc(ctx, ...guard, 4, INK.text);
      disc(ctx, ...swimmer, 4, INK.force);
      label(ctx, 'lifeguard', guard[0] + 8, guard[1] - 8, INK.text);
      label(ctx, 'swimmer', swimmer[0] - 4, swimmer[1] + 13, INK.force, 'right');
      label(ctx, `${fixed(Math.min(clock, longest), 1)} s`, width - 12, 16, INK.text, 'right');
    },
    [x, v1, v2, reveal, clock],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const points = Array.from({ length: 101 }, (_, i): [number, number] => [(i / 100) * D, crossingTime(c, (i / 100) * D)]);
      const top = Math.max(...points.map((p) => p[1]));
      const low = bestTime - 0.12 * (top - bestTime);
      const plot = makePlot(width, height, [0, D], [low, top + 0.05 * (top - low)], { left: 46, right: 14, top: 10, bottom: 38 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50], niceTicks(low, top, 3), {
        xLabel: 'where they enter the water (m along the shore)',
        yLabel: 'total time (s)',
        fmtY: (v) => fixed(v, 0),
      });
      plotCurve(ctx, plot, points, INK.text, 2);
      if (reveal) line(ctx, plot.x(bestX), plot.top, plot.x(bestX), plot.top + plot.height, INK.exact, 1.5, [5, 4]);
      const slope = s1 / v1 - s2 / v2;
      plotCurve(ctx, plot, [[x - 7, time - 7 * slope], [x + 7, time + 7 * slope]], INK.body, 1.5);
      disc(ctx, plot.x(straightX), plot.y(straight), 4, INK.other);
      disc(ctx, plot.x(x), plot.y(time), 6, INK.body);
    },
    [x, v1, v2, reveal],
  );

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging.current) return;
    const { left, scale } = view(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    setX(clamp((pointerPos(e)[0] - left) / scale, 0, D));
  };
  const stop = () => {
    dragging.current = false;
  };

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[300px] w-full cursor-ew-resize touch-none"
          role="img"
          aria-label={`A lifeguard on sand and a swimmer in the water. The path enters the water ${fixed(x, 1)} metres along the shore and takes ${fixed(time, 2)} seconds. Drag left and right to move the entry point.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            setGliding(false);
            drag(e);
          }}
          onPointerMove={drag}
          onPointerUp={stop}
          onPointerCancel={stop}
        />
        <canvas ref={chartRef} className="h-[190px] w-full" role="img" aria-label="Total time against the point of entry, a curve with a single lowest point" />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => setClock((t) => (t + 0.5) % (longest + 6))}>
          <ActionButton primary onClick={() => setGliding((on) => !on)}>
            {gliding ? 'Stop' : 'Roll to the lowest point'}
          </ActionButton>
          <ToggleButton pressed={reveal} onPressedChange={setReveal} tone="teal">
            Show the quickest route
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Running speed on sand" value={v1} displayValue={`${fixed(v1, 1)} m/s`} min={1} max={9} step={0.1} onValueChange={setV1} />
          <LabeledSlider label="Swimming speed" value={v2} displayValue={`${fixed(v2, 1)} m/s`} min={1} max={9} step={0.1} onValueChange={setV2} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fixed(time, 3)} s`} label="time along your route" tone="orange" />
          <DemoStat value={`${fixed(straight, 3)} s`} label="time along the straight line" tone="emerald" />
          <DemoStat value={reveal ? `${fixed(bestTime, 3)} s` : 'hidden'} label="shortest possible time" tone="teal" />
          <DemoStat value={fixed(ratio, 3)} label="sin θ₁ ÷ sin θ₂ on your route" tone="orange" />
          <DemoStat value={fixed(v1 / v2, 3)} label="running speed ÷ swimming speed" tone="teal" />
          <DemoStat value={`${fixed(x, 2)} m`} label="entry point" />
        </div>
        <DemoCallout>
          {matched ? (
            <>
              The two ratios agree: sin θ<sub>1</sub>/sin θ<sub>2</sub> = v<sub>1</sub>/v<sub>2</sub>. That is Snell’s law, the
              law by which light bends on entering water, and it holds exactly where the time is least.
            </>
          ) : Math.abs(v1 - v2) < 0.05 ? (
            <>With equal speeds there is nothing to gain by bending: the straight line is the quickest.</>
          ) : (
            <>
              Drag the entry point. The straight line wastes time in the slower place; the shortest swim runs too far. Find the
              bottom of the curve, then compare the two ratios.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>your route</Key>
          <Key colour={INK.other} dashed>
            straight line
          </Key>
          <Key colour={INK.exact} dashed>
            quickest route
          </Key>
        </Legend>
        <DemoNote>
          The lifeguard is {A} m back from the water, the swimmer {B} m out and {D} m along. Distances in metres, times in
          seconds, shown {RATE} times faster than life. Angles are measured from the perpendicular to the shore. Light is slower
          in water than in air, and Pierre de Fermat proposed in 1662 that it takes the quickest way.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
