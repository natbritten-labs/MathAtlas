'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { damped, dampingFromPeaks, dampingRegime, qualityFactor, rk4, type State } from '@/lib/waves/oscillators';
import { CanvasBox, INK, Key, Legend, PlayButtons, disc, drawAxes, drawCurve, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A damped oscillator x'' = −ω₀²x − γx' released from rest, simulated with RK4 and drawn against
 * the exact solution in each regime. The decay rate is measured from the simulated peaks.
 */

const OMEGA0 = 2 * Math.PI; // one swing a second
const H = 1 / 600;
const SPAN = 6;
const REGIME = { none: 'undamped', under: 'underdamped', critical: 'critically damped', over: 'overdamped' } as const;

export function DampingDemo() {
  const [gamma, setGamma] = useState(0.6);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef({ s: [1, 0] as State, t: 0, trace: [] as [number, number][] });
  const carry = useRef(0);

  const restart = () => {
    sim.current = { s: [1, 0], t: 0, trace: [[0, 1]] };
    redraw();
  };

  useSimLoop(
    (dt) => {
      const s = sim.current;
      if (s.t > SPAN) {
        restart();
        return;
      }
      carry.current += dt;
      while (carry.current >= H) {
        carry.current -= H;
        s.s = rk4((x, v) => -OMEGA0 * OMEGA0 * x - gamma * v, s.s, s.t, H);
        s.t += H;
        if (Math.round(s.t / H) % 6 === 0) s.trace.push([s.t, s.s[0]]);
      }
      redraw();
    },
    running,
    box,
  );

  const regime = dampingRegime(OMEGA0, gamma);
  const critical = 2 * OMEGA0;
  // Peaks of the exact solution over the window, for the measured decay rate.
  const measured = useMemo(() => {
    if (regime !== 'under' && regime !== 'none') return NaN;
    const peaks: { t: number; x: number }[] = [];
    let s: State = [1, 0];
    let prev = 0;
    for (let i = 1; i * H < 20; i++) {
      s = rk4((x, v) => -OMEGA0 * OMEGA0 * x - gamma * v, s, (i - 1) * H, H);
      if (prev > 0 && s[1] <= 0 && s[0] > 0) peaks.push({ t: i * H, x: s[0] });
      prev = s[1];
    }
    return gamma === 0 ? 0 : dampingFromPeaks(peaks.slice(0, 12));
  }, [gamma, regime]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const massW = 70;
      // The mass hanging on a spring, on the left.
      const x = sim.current.s[0];
      const cy = height / 2 + x * (height * 0.3);
      line(ctx, massW / 2 - 20, 10, massW / 2 + 20, 10, INK.matter, 2);
      const coils = 10;
      for (let i = 0; i < coils; i++) {
        const y0 = 10 + ((cy - 18 - 10) * i) / coils;
        const y1 = 10 + ((cy - 18 - 10) * (i + 1)) / coils;
        line(ctx, massW / 2 + (i % 2 ? 8 : -8), y0, massW / 2 + (i % 2 ? -8 : 8), y1, INK.dim, 1.2);
      }
      ctx.fillStyle = INK.wave;
      ctx.fillRect(massW / 2 - 14, cy - 18, 28, 28);
      // The graph.
      const plot = makePlot(width, height, [0, SPAN], [-1.1, 1.1], { left: massW + 36, right: 12, top: 10, bottom: 42 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6], [-1, 0, 1], { xLabel: 'time (s)' });
      const exact: [number, number][] = [];
      const env: [number, number][] = [];
      const envNeg: [number, number][] = [];
      for (let j = 0; j <= 600; j++) {
        const t = (SPAN * j) / 600;
        exact.push([t, damped(1, 0, OMEGA0, gamma, t)[0]]);
        if (regime === 'under') {
          env.push([t, Math.exp((-gamma * t) / 2)]);
          envNeg.push([t, -Math.exp((-gamma * t) / 2)]);
        }
      }
      drawCurve(ctx, plot, env, INK.energy, 1, [3, 4]);
      drawCurve(ctx, plot, envNeg, INK.energy, 1, [3, 4]);
      drawCurve(ctx, plot, exact, INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, sim.current.trace, INK.wave, 2);
      disc(ctx, plot.x(Math.min(SPAN, sim.current.t)), plot.y(x), 4, INK.wave);
      label(ctx, REGIME[regime], plot.left + plot.width - 6, plot.top + 10, INK.text, 'right');
    },
    [tick, gamma],
  );

  const Q = qualityFactor(OMEGA0, gamma);
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[260px] w-full" role="img" aria-label={`A mass on a spring with damping rate ${fmt(gamma, 2)} per second, ${REGIME[regime]}, and its displacement against time`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={restart} resetLabel="Release again">
          <ActionButton onClick={() => { setGamma(0.6); restart(); }}>Light</ActionButton>
          <ActionButton onClick={() => { setGamma(critical); restart(); }}>Critical</ActionButton>
          <ActionButton onClick={() => { setGamma(30); restart(); }}>Heavy</ActionButton>
        </PlayButtons>
        <LabeledSlider
          label="Damping rate γ"
          value={gamma}
          displayValue={`${fmt(gamma, 2)} per second`}
          min={0}
          max={30}
          step={0.05}
          onValueChange={(v) => {
            setGamma(v);
            restart();
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(Q) ? fmt(Q, 1) : '∞'} label="quality factor Q = ω_0/γ" tone="teal" />
          <DemoStat value={fmt(measured, 3)} label="γ measured from the peaks" tone="amber" />
          <DemoStat value={fmt(critical, 2)} label="critical damping 2ω_0" />
          <DemoStat value={regime === 'under' || regime === 'none' ? `${fmt((2 * Math.PI) / Math.sqrt(OMEGA0 * OMEGA0 - (gamma * gamma) / 4), 3)} s` : '—'} label="time between swings" />
        </div>
        <DemoCallout>
          {regime === 'none' ? (
            <>No friction: the swing never dies. Every real oscillator loses something, to air, to heat in the spring, to sound.</>
          ) : regime === 'under' ? (
            <>
              Underdamped. The swings shrink by e<sup>−γt/2</sup>, the dotted envelope{Number.isFinite(measured) ? <>, and the peaks of the simulation give γ = {fmt(measured, 3)}</> : null}.{' '}
              {Q / Math.PI >= 1.5 ? (
                <>
                  With Q = {fmt(Q, 1)} it rings for about {fmt(Q / Math.PI, 0)} swings before its amplitude falls to e<sup>−1</sup>. Damping also slows the swing a little: the
                  period is longer than 1 s.
                </>
              ) : (
                <>With Q = {fmt(Q, 1)} the swing has mostly died away before it can repeat, and it is slower too: one swing would take longer than 1 s.</>
              )}
            </>
          ) : regime === 'critical' ? (
            <>
              Critically damped, γ = 2ω<sub>0</sub>: the fastest return to rest without overshooting. Car suspensions and the needle of a meter are designed to be close to this.
            </>
          ) : (
            <>Overdamped: so much friction that the mass creeps back without ever crossing, and more slowly than at critical damping. Think of a door closer, or a spoon in honey.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>simulation</Key>
          <Key colour={INK.exact} dashed>
            exact solution
          </Key>
          <Key colour={INK.energy} dashed>
            envelope e<sup>−γt/2</sup>
          </Key>
        </Legend>
        <DemoNote>
          Natural frequency 1 Hz (ω<sub>0</sub> = 2π per second), released from rest at x = 1. Stepped with fourth-order Runge–Kutta at 600 steps a second. γ is measured by a
          least-squares fit of log(peak height) against time over the first twelve peaks.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
