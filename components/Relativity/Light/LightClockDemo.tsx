'use client';

import { useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { gamma } from '@/lib/relativity/minkowski';
import { arrow, Callout, clamp, disc, fmt, Grip, INK, Key, label, LabeledSlider, Legend, line, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

/** Where the pulse is between mirrors one unit apart, for a clock lying across the motion or along it. */
function across(t: number, beta: number) {
  const T = 2 * gamma(beta);
  const p = (t % T) / T;
  return { ticks: Math.floor(t / T + 1e-9), up: p < 0.5 ? 2 * p : 2 - 2 * p };
}
function along(t: number, beta: number, length: number) {
  const f = length / (1 - beta);
  const b = length / (1 + beta);
  const p = t % (f + b);
  return { ticks: Math.floor(t / (f + b) + 1e-9), from: p < f ? (1 - beta) * p : length - (1 + beta) * (p - f) };
}

/** Clocks made of light: one at rest, one flying past held across the motion, one held along it. */
export function LightClockDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [beta, setBeta] = useState(0.7);
  const [length, setLen] = useState(1);
  const [running, setRunning] = useRunning();
  const [t, setT] = useState(3.2);
  useSimLoop((dt) => setT((v) => (v > 90 ? 0 : v + 0.9 * dt)), running, box);
  const g = gamma(beta);
  const home = across(t, 0);
  const a = across(t, beta);
  const l = along(t, beta, length);
  const period = length / (1 - beta) + length / (1 + beta);
  const agree = Math.abs(period / (2 * g) - 1) < 0.004;
  // Close to the length that works, the mirror clicks into place.
  const setLength = (v: number) => setLen(Math.abs(v - 1 / g) < 0.012 ? 1 / g : clamp(v, 0.25, 1.3));
  const geo = (w: number, h: number) => ({ u: Math.min(w / 5.4, (h - 90) / 3.1), cx: w * 0.42, y: h - 46 });
  const periods = [2, 2 * g, period];

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Three light clocks: one at rest and two moving, with the paths of their pulses"
          height={(w) => (w < 560 ? 430 : 400)}
          draw={(ctx, w, h) => {
            const { u, cx } = geo(w, h);
            const lane = [h * 0.27, h * 0.63, h - 46];
            const mirror = (x: number, y: number, vertical: boolean, colour: string) => (vertical ? line(ctx, x, y - 13, x, y + 13, colour, 4) : line(ctx, x - 17, y, x + 17, y, colour, 4));
            // Ground marks slide past: the camera flies with the moving clocks.
            for (let k = Math.floor(beta * t - 4); k < beta * t + 6; k++) {
              const x = cx + (k - beta * t) * u;
              line(ctx, x, lane[0] + 12, x, h, INK.grid, 1);
            }
            // At rest: drawn in the corner, on its own.
            const hx = w - Math.max(44, w * 0.1);
            const pulse = (x: number, y: number) => {
              disc(ctx, x, y, 10, 'rgba(253,224,71,0.25)');
              disc(ctx, x, y, 5, INK.light);
            };
            mirror(hx, lane[0], false, INK.home);
            mirror(hx, lane[0] - u, false, INK.home);
            line(ctx, hx, lane[0], hx, lane[0] - u, 'rgba(253,224,71,0.5)', 1.5);
            pulse(hx, lane[0] - home.up * u);
            label(ctx, 'at rest', hx, lane[0] + 16, INK.home, 'center', SMALL);
            // Across the motion: the pulse's path over the ground is a zigzag.
            const trail = (T0: number, at: (s: number) => [number, number]) => {
              const pts: [number, number][] = [];
              for (let k = 0; k <= 90; k++) {
                const s = Math.max(0, t - T0 + (T0 * k) / 90);
                const [x, y] = at(s);
                pts.push([cx + (x - beta * t) * u, y]);
              }
              polyline(ctx, pts, 'rgba(253,224,71,0.55)', 2);
            };
            trail(2.2 * g, (s) => [beta * s, lane[1] - across(s, beta).up * u]);
            mirror(cx, lane[1], false, INK.mover);
            mirror(cx, lane[1] - u, false, INK.mover);
            pulse(cx, lane[1] - a.up * u);
            label(ctx, 'moving, held across', 10, lane[1] - u - 14, INK.mover, 'left', SMALL);
            // Along the motion.
            const y = lane[2];
            line(ctx, cx, y + 13, cx + length * u, y + 13, INK.mover, 1.5);
            mirror(cx, y, true, INK.mover);
            mirror(cx + length * u, y, true, INK.mover);
            pulse(cx + l.from * u, y);
            label(ctx, 'moving, held along', 10, y - 30, INK.mover, 'left', SMALL);
            if (beta > 0.02) arrow(ctx, cx + 1.3 * u + 26, y, cx + 1.3 * u + 40 + 40 * beta, y, INK.mover, 2);
            [home.ticks, a.ticks, l.ticks].forEach((n, i) => label(ctx, `${n} ${n === 1 ? 'tick' : 'ticks'}`, i === 0 ? hx - 30 : 10, i === 0 ? lane[0] - u / 2 : i === 1 ? lane[1] - u - 30 : y - 10, INK.text, i === 0 ? 'right' : 'left'));
          }}
          overlay={(w, h) => {
            const { u, cx, y } = geo(w, h);
            return <Grip x={cx + length * u} y={y} colour={agree ? INK.exact : INK.data} size={18} name="Front mirror of the clock held along its motion" value={`length ${fmt(length, 2)}`} onMove={(x) => setLength((x - cx) / u)} onNudge={(d, e) => setLen(clamp(length + 0.01 * (d + e), 0.25, 1.3))} />;
          }}
        />
        <Stage
          label="The ticks of the three clocks along one line of time"
          height={() => 118}
          draw={(ctx, w, h) => {
            const from = Math.max(0, t - 11);
            const X = (s: number) => 86 + ((s - from) / 12) * (w - 96);
            label(ctx, 'ticks as they come', 8, 12, INK.dim, 'left', SMALL);
            // Where the two moving clocks tick together, a line joins their ticks.
            for (let k = 1; k * periods[1] <= t; k++) if (k * periods[1] >= from) line(ctx, X(k * periods[1]), 62, X(k * periods[1]), 90, agree ? INK.exact : INK.grid, agree ? 2 : 1, agree ? [] : [3, 3]);
            periods.forEach((T, i) => {
              const y = 34 + 28 * i;
              label(ctx, ['at rest', 'across', 'along'][i], 78, y, i ? INK.mover : INK.home, 'right', SMALL);
              line(ctx, X(from), y, X(t), y, INK.grid);
              for (let k = Math.ceil(from / T); k * T <= t + 1e-9; k++) disc(ctx, X(k * T), y, 5, i ? INK.mover : INK.home);
            });
            line(ctx, X(t), 24, X(t), h - 14, INK.light, 1.2);
            label(ctx, 'time, by the clocks on the ground →', w - 8, h - 7, INK.dim, 'right', SMALL);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light} dot>a pulse of light, always at speed c over the ground</Key>
          <Key colour={INK.home}>clock at rest</Key>
          <Key colour={INK.mover}>moving clocks</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of the moving clocks" value={beta} min={0} max={0.95} step={0.01} displayValue={`${beta.toFixed(2)} c`} onValueChange={setBeta} />
          <LabeledSlider label="Length of the clock held along" value={length} min={0.25} max={1.3} step={0.001} displayValue={fmt(length, 2)} onValueChange={setLength} />
        </div>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setT(0)} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(2, 2)} label="time per tick, at rest" />
          <DemoStat value={fmt(2 * g, 2)} label="time per tick, held across" />
          <DemoStat value={fmt(period, 2)} label="time per tick, held along" alarming={!agree} />
        </div>
        <Callout>
          {beta < 0.02 ? (
            agree ? <>All three keep time together. Now set two of them moving.</> : <>At rest a clock of another length simply keeps another time. Make it 1 long again, then set the clocks moving.</>
          ) : agree ? (
            <>
              With the clock shortened to {fmt(100 / g, 0)}% of its length, the two moving clocks tick together again, each {fmt(g, 2)} times slower than the clock at rest. Slow clocks and short rulers come as a pair.
            </>
          ) : period > 2 * g ? (
            <>
              The zigzag is longer than the straight path, so the clock held across ticks {fmt(g, 2)} times slower than the one at rest. The one held along ticks {fmt(period / 2, 2)} times slower. Yet someone flying with them could turn one clock beside the
              other and see no change. Something has to give: drag its front mirror until the two tick together.
            </>
          ) : (
            <>Now the clock held along is too short, and ticks faster than the one held across. Pull the mirror out again a little.</>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
