'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pendulumPeriodRatio, rk4, type State } from '@/lib/waves/oscillators';
import { CanvasBox, DEG, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, label, line, makePlot, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A pendulum (θ'' = −(g/L) sin θ, with g/L = 1) released from any angle, simulated with RK4 and
 * timed, beside its phase portrait: closed loops are swings, the eye-shaped separatrix through
 * ±180° divides swinging from going over the top. The timings are plotted against the exact
 * period from the arithmetic–geometric mean.
 */

const H = 1 / 400;
const SPEED = 2.5; // simulated seconds per real second

export function PendulumPortraitDemo() {
  const [release, setRelease] = useState(40);
  const [running, setRunning] = useState(true);
  const [timings, setTimings] = useState<{ deg: number; ratio: number }[]>([]);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef({ s: [40 * DEG, 0] as State, t: 0, turns: [] as number[] });
  const trail = useRef<[number, number][]>([]);
  const carry = useRef(0);

  const restart = (deg: number) => {
    sim.current = { s: [deg * DEG, 0], t: 0, turns: [] };
    trail.current = [];
    redraw();
  };

  useSimLoop(
    (dt) => {
      carry.current += dt * SPEED;
      const s = sim.current;
      while (carry.current >= H) {
        carry.current -= H;
        const before = s.s[1];
        s.s = rk4((x) => -Math.sin(x), s.s, s.t, H);
        s.t += H;
        // A turning point: the angular velocity changes sign from positive to negative.
        if (before > 0 && s.s[1] <= 0) {
          const tc = s.t - (H * s.s[1]) / (s.s[1] - before);
          if (s.turns.length < 2) s.turns.push(tc);
          else continue;
          if (s.turns.length === 2) {
            const period = s.turns[1] - s.turns[0];
            const deg = release;
            setTimings((list) => [...list.filter((p) => Math.abs(p.deg - deg) > 0.5).slice(-24), { deg, ratio: period / (2 * Math.PI) }]);
          }
        }
      }
      trail.current.push([s.s[0], s.s[1]]);
      if (trail.current.length > 500) trail.current.shift();
      redraw();
    },
    running,
    box,
  );

  const [theta, omega] = sim.current.s;
  const exact = pendulumPeriodRatio(release * DEG);
  const timed = sim.current.turns.length >= 2 ? (sim.current.turns[1] - sim.current.turns[0]) / (2 * Math.PI) : NaN;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const wide = width >= 560;
      const sw = wide ? width * 0.36 : width;
      const sh = wide ? height : 170;
      // The pendulum.
      const px = sw / 2;
      const py = 24;
      const L = Math.min(sw * 0.38, sh * 0.62);
      const bx = px + L * Math.sin(theta);
      const by = py + L * Math.cos(theta);
      line(ctx, px - 30, py, px + 30, py, INK.matter, 2);
      line(ctx, px, py, px, py + L + 10, INK.muted, 1, [3, 4]);
      line(ctx, px, py, bx, by, INK.text, 1.5);
      disc(ctx, bx, by, 10, INK.wave);
      label(ctx, `θ = ${fmt(theta / DEG, 1)}°`, 10, sh - 14, INK.wave);
      // The phase portrait: θ across (−π to π), ω up (−2.4 to 2.4).
      const plot = wide
        ? makePlot(width, height, [-Math.PI, Math.PI], [-2.4, 2.4], { left: sw + 40, right: 20, top: 12, bottom: 42 })
        : makePlot(width, height, [-Math.PI, Math.PI], [-2.4, 2.4], { left: 40, right: 20, top: sh + 8, bottom: 42 });
      drawAxes(ctx, plot, [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI], [-2, -1, 0, 1, 2], {
        xLabel: 'angle θ',
        fmtX: (v) => `${Math.round(v / DEG)}°`,
      });
      label(ctx, 'ω', plot.left - 30, plot.top + 8, INK.dim);
      // Energy contours E = ω²/2 + 1 − cos θ, the separatrix (E = 2) highlighted.
      for (const E of [0.1, 0.4, 0.8, 1.3, 1.7, 2, 2.4, 3]) {
        const upper: [number, number][] = [];
        const lower: [number, number][] = [];
        // Below the separatrix the orbit turns back where cos θ = 1 − E, so the curves run exactly that far and close up.
        const turn = E < 2 ? Math.acos(1 - E) : Math.PI;
        for (let j = 0; j <= 200; j++) {
          const th = -turn * Math.cos((Math.PI * j) / 200);
          const w = Math.sqrt(Math.max(0, 2 * (E - 1 + Math.cos(th))));
          upper.push([th, w]);
          lower.push([th, -w]);
        }
        const colour = E === 2 ? INK.drive : INK.grid;
        drawCurve(ctx, plot, upper, colour, E === 2 ? 1.5 : 1);
        drawCurve(ctx, plot, lower, colour, E === 2 ? 1.5 : 1);
      }
      polyline(
        ctx,
        trail.current.map(([a, b]) => [plot.x(a), plot.y(b)] as [number, number]),
        INK.waveSoft,
        2,
      );
      disc(ctx, plot.x(theta), plot.y(omega), 5, INK.wave);
    },
    [tick],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 180], [0.9, 3.2], { left: 44, right: 20, top: 10, bottom: 42 });
      drawAxes(ctx, plot, [0, 30, 60, 90, 120, 150, 180], [1, 1.5, 2, 2.5, 3], {
        xLabel: 'release angle',
        fmtX: (v) => `${v}°`,
        fmtY: (v) => fmt(v, 1),
      });
      label(ctx, 'period ÷ 2π√(L/g)', plot.left + 6, plot.top + 8, INK.dim);
      const curve: [number, number][] = [];
      for (let d = 0; d <= 179.5; d += 0.5) curve.push([d, pendulumPeriodRatio(d * DEG)]);
      drawCurve(ctx, plot, curve, INK.exact, 2);
      drawCurve(ctx, plot, [[0, 1], [180, 1]], INK.muted, 1, [4, 4]);
      for (const p of timings) disc(ctx, plot.x(p.deg), plot.y(Math.min(3.2, p.ratio)), 4, INK.measured);
      line(ctx, plot.x(release), plot.top, plot.x(release), plot.top + plot.height, INK.wave, 1, [3, 3]);
    },
    [timings, release],
  );

  const percent = (exact - 1) * 100;
  return (
    <DemoFrame embedId="pendulum-phase-portrait">
      <div ref={box}>
        <CanvasBox>
          <canvas
            ref={sceneRef}
            className="h-[440px] w-full sm:h-[290px]"
            role="img"
            aria-label={`A pendulum swinging from ${release} degrees, and its path in the phase plane of angle and angular velocity`}
          />
          <canvas ref={chartRef} className="h-[200px] w-full" role="img" aria-label="Exact period against release angle, with each timed swing marked" />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => restart(release)} resetLabel="Release again" />
        <LabeledSlider
          label="Release angle"
          value={release}
          displayValue={`${release}°`}
          min={2}
          max={178}
          step={1}
          onValueChange={(v) => {
            setRelease(v);
            restart(v);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fmt(timed, 4)} label="timed period ÷ small-swing period" tone="amber" />
          <DemoStat value={fmt(exact, 4)} label="exact: 1 / AGM(1, cos(θ_0/2))" tone="teal" />
          <DemoStat value={`${fmt(2 * Math.PI * exact * Math.sqrt(1 / 9.81), 3)} s`} label="for a 1 m pendulum on Earth" />
        </div>
        <DemoCallout>
          {release <= 15 ? (
            <>
              From {release}° the swing is only {fmt(percent, 2)}% slower than the small-angle rule T = 2π√(L/g). This is why a pendulum keeps good time: small changes in
              its swing barely change its period. Try 90°.
            </>
          ) : release < 150 ? (
            <>
              From {release}° the period is {fmt(exact, 3)} times the small-angle value. The restoring force is proportional to sin θ, not θ, and at large angles it falls
              short, so the bob takes longer to come back.
            </>
          ) : (
            <>
              From {release}° the bob nearly balances upside down and lingers there: the period is {fmt(exact, 2)} times the small-angle value and grows without limit
              as the release approaches 180°, where the loop in the phase portrait meets the red separatrix.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>the pendulum and its state</Key>
          <Key colour={INK.drive}>separatrix: just enough energy to reach the top</Key>
          <Key colour={INK.exact}>exact period</Key>
          <Key colour={INK.measured} dot>
            your timings
          </Key>
        </Legend>
        <DemoNote>
          Units with g/L = 1, stepped with fourth-order Runge–Kutta at 400 steps per unit time, shown 2.5 times faster than that. The period is timed between two turning points
          and compared with the exact formula T = 2π√(L/g) / AGM(1, cos(θ<sub>0</sub>/2)), the arithmetic–geometric mean form of the complete elliptic integral that Gauss found.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
