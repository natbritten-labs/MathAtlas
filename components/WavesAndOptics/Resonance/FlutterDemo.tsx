'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { flutterAcceleration, flutterAmplitude, flutterCriticalSpeed, forcedDeckAcceleration, rk4, type FlutterParams, type State } from '@/lib/waves/oscillators';
import { CanvasBox, DEG, INK, Key, Legend, PlayButtons, drawCurve, fmt, label, line, makePlot, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A toy model of a bridge deck twisting in the wind, set beside ordinary forced resonance. In the
 * wind the aerodynamic force depends on the deck's own motion, so above a critical speed it acts as
 * negative damping: the twist grows from any small disturbance at the deck's own frequency,
 * whatever the wind is doing, until a nonlinear term limits it.
 */

const P: FlutterParams = { omega0: 1, gamma: 0.04, alpha: 0.005, beta: 2 };
const H = 1 / 60;
const SPEED = 10;

type Mode = 'wind' | 'push';

export function FlutterDemo() {
  const [mode, setMode] = useState<Mode>('wind');
  const [wind, setWind] = useState(12);
  const [pushFreq, setPushFreq] = useState(0.6);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef({ s: [0.02, 0] as State, t: 0, trace: [] as [number, number][], recentMax: 0 });
  const carry = useRef(0);

  const restart = () => {
    sim.current = { s: [0.02, 0], t: 0, trace: [], recentMax: 0 };
    redraw();
  };

  /** A deck that has come to rest needs a fresh nudge, or a stronger wind has nothing to feed. */
  const changeWind = (v: number) => {
    setWind(v);
    if (sim.current.recentMax < 0.01) restart();
  };

  useSimLoop(
    (dt) => {
      carry.current += dt * SPEED;
      const s = sim.current;
      const a = mode === 'wind' ? flutterAcceleration(P, wind) : forcedDeckAcceleration(P, 0.02, pushFreq);
      while (carry.current >= H) {
        carry.current -= H;
        s.s = rk4(a, s.s, s.t, H);
        s.t += H;
        s.trace.push([s.t, s.s[0]]);
      }
      if (s.trace.length > 3600) s.trace.splice(0, s.trace.length - 3600);
      let m = 0;
      for (let i = Math.max(0, s.trace.length - 400); i < s.trace.length; i++) m = Math.max(m, Math.abs(s.trace[i][1]));
      s.recentMax = m;
      redraw();
    },
    running,
    box,
  );

  const theta = sim.current.s[0];
  const crit = flutterCriticalSpeed(P);
  const predicted = flutterAmplitude(P, wind);

  const ref = useCanvas(
    (ctx, width, height) => {
      // The deck in cross-section, twisting about its centre, with wind streaks.
      const cx = Math.min(130, width * 0.25);
      const cy = height / 2;
      if (mode === 'wind') {
        const phase = (sim.current.t * 0.8) % 1;
        for (let k = 0; k < 6; k++) {
          const y = 20 + ((height - 40) * k) / 5;
          const x0 = ((phase + k * 0.37) % 1) * (cx * 2) - 40;
          line(ctx, x0, y, x0 + Math.min(40, wind * 2), y, INK.other, 1.2);
        }
      }
      const shown = Math.max(-1.2, Math.min(1.2, theta));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-shown);
      ctx.fillStyle = INK.wave;
      ctx.fillRect(-70, -6, 140, 12);
      ctx.fillStyle = INK.background;
      ctx.fillRect(-60, -2, 120, 4);
      ctx.restore();
      label(ctx, `twist ${fmt(theta / DEG, 1)}°`, cx, height - 12, INK.wave, 'center');
      // The trace of the twist.
      const tr = sim.current.trace;
      const t1 = tr.length ? tr[tr.length - 1][0] : 0;
      const plot = makePlot(width, height, [t1 - 60, t1], [-0.8, 0.8], { left: cx * 2 + 10, right: 10, top: 14, bottom: 14 });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.grid);
      if (mode === 'wind' && predicted > 0) {
        for (const sgn of [1, -1]) line(ctx, plot.left, plot.y(sgn * Math.min(0.8, predicted)), plot.left + plot.width, plot.y(sgn * Math.min(0.8, predicted)), INK.exact, 1, [5, 4]);
      }
      drawCurve(ctx, plot, tr, INK.wave, 1.8);
      label(ctx, 'twist against time', plot.left + 4, plot.top + 2, INK.dim);
    },
    [tick, mode, wind],
  );

  const net = P.gamma - P.alpha * wind;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas
            ref={ref}
            className="h-[220px] w-full"
            role="img"
            aria-label={mode === 'wind' ? `A bridge deck in a wind of ${wind} units, twisting by ${fmt(theta / DEG, 0)} degrees` : `A bridge deck pushed at ${fmt(pushFreq, 2)} times its natural frequency`}
          />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'wind', label: 'Steady wind (self-excited)' },
            { value: 'push', label: 'Periodic push (forced resonance)' },
          ]}
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            restart();
          }}
          aria-label="What moves the deck"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={restart} resetLabel="Nudge from rest" />
        {mode === 'wind' ? (
          <LabeledSlider label="Wind speed" value={wind} displayValue={fmt(wind, 1)} min={0} max={20} step={0.5} onValueChange={changeWind} />
        ) : (
          <LabeledSlider label="Push frequency ÷ the deck’s own" value={pushFreq} displayValue={fmt(pushFreq, 2)} min={0.2} max={2} step={0.01} onValueChange={(v) => { setPushFreq(v); restart(); }} />
        )}
        <div className="grid grid-cols-3 gap-3">
          {mode === 'wind' ? (
            <>
              <DemoStat value={fmt(net, 3)} label="net damping γ − αU" alarming={net < 0} />
              <DemoStat value={fmt(crit, 1)} label="critical wind speed γ/α" tone="teal" />
              <DemoStat value={`${fmt((sim.current.recentMax * 180) / Math.PI, 1)}°`} label={`twist now (predicted limit ${fmt((predicted * 180) / Math.PI, 1)}°)`} tone="amber" />
            </>
          ) : (
            <>
              <DemoStat value={`${fmt((sim.current.recentMax * 180) / Math.PI, 1)}°`} label="largest recent twist" tone="amber" />
              <DemoStat value="1.00" label="frequency it must match" tone="teal" />
              <DemoStat value={fmt(P.omega0 / P.gamma, 0)} label="quality factor" />
            </>
          )}
        </div>
        <DemoCallout>
          {mode === 'push' ? (
            <>
              A periodic push builds a large twist only when its frequency is close to the deck’s own, within about 1/Q. Off resonance it does little. The wind at Tacoma was not
              a periodic push at the deck’s frequency: switch to steady wind.
            </>
          ) : wind < crit ? (
            <>
              Below {fmt(crit, 1)} the wind’s push is outweighed by the deck’s own damping (net {fmt(net, 3)} &gt; 0) and a disturbance dies away. Raise the wind past the
              critical speed.
            </>
          ) : predicted === 0 ? (
            <>
              Exactly at the critical speed the wind feeds in just what the damping takes out, and a small twist neither grows nor fades by much. Raise the wind a little and the
              twist builds up.
            </>
          ) : (
            <>
              Above the critical speed the net damping is negative: the wind’s force follows the twisting and feeds it on every cycle, at the deck’s own frequency. The twist
              grows from a nudge to {fmt((predicted * 180) / Math.PI, 0)}°, where the nonlinear term balances it. Nothing in the wind had to match any frequency.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>twist of the deck</Key>
          <Key colour={INK.exact} dashed>
            predicted limit-cycle amplitude
          </Key>
        </Legend>
        <DemoNote>
          A caricature, not a model of the real bridge: θ″ + (γ − αU + βθ²)θ′ + ω<sub>0</sub>²θ = 0 with ω<sub>0</sub> = 1, γ = 0.04, α = 0.005 and β = 2 in arbitrary units. The limit amplitude
          2√((αU − γ)/β) comes from averaging over a cycle and is accurate when the net damping is small. Real flutter analysis uses measured aerodynamic derivatives of the deck
          section, as Robert Scanlan developed in the 1970s.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
