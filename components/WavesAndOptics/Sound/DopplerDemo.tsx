'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { playSamples } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { dopplerShift, emissionTimes, heardRatio, machAngle, wavefronts } from '@/lib/waves/sound';
import { CanvasBox, DEG, INK, Key, Legend, PlayButtons, clamp, cssPoint, disc, fmt, label, line, useCanvas, useDemoSound, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A siren driving past a listener. Each crest is a circle growing at the speed of sound from where
 * the siren was when it left. What the listener hears comes from solving for the moment each sound
 * set out: t = τ + r(τ)/c. Beyond the speed of sound the circles pile up into a Mach cone.
 */

const C = 343; // m/s, air at 20 °C
const SIREN = 700; // Hz, for the numbers and the sound
// Picture units: one wavelength at rest is 1 unit, sound runs at 2 units a second.
const PC = 2;
const PF = 2;
const HISTORY = 14; // seconds of emission before the siren passes the middle
const LOUDEST_MACH = 0.9; // above this the pitch coming in is too high for the played recording

export function DopplerDemo() {
  const [mach, setMach] = useState(0.6);
  const [listener, setListener] = useState<[number, number]>([2, 2.4]);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const time = useRef(-2);
  const halfWidth = useRef(6);
  const sound = useDemoSound(box);

  const v = mach * PC;
  const changeMach = (m: number) => {
    sound.stop(); // what is playing was made for the old speed
    setMach(m);
  };
  const limit = () => (v > 0.3 ? Math.min(8, (halfWidth.current + 1.5) / v) : 5);
  useSimLoop(
    (dt) => {
      time.current += dt;
      if (time.current > limit() + (mach > 1 ? 2.5 : 1)) time.current = -limit();
      redraw();
    },
    running,
    box,
  );

  const t = time.current;
  const heard = emissionTimes(t, v, listener[0], listener[1], PC).map((tau) => heardRatio(tau, v, listener[0], listener[1], PC));
  const alpha = machAngle(mach);

  const unitFor = (width: number) => clamp(width / 12, 26, 46);
  const ref = useCanvas(
    (ctx, width, height) => {
      const u = unitFor(width);
      halfWidth.current = width / u / 2;
      const cx = width / 2;
      const cy = height * 0.42;
      const X = (x: number) => cx + x * u;
      const Y = (y: number) => cy + y * u;
      line(ctx, 0, cy, width, cy, INK.grid, 1, [4, 4]);
      // wavefronts() starts its source from the origin at time 0; shift it to pass x = 0 at t = 0.
      const start = -HISTORY;
      for (const w of wavefronts(v, PC, PF, t - start, 60)) {
        const r = w.r * u;
        if (r > width * 1.6) continue;
        ctx.strokeStyle = INK.wave;
        ctx.globalAlpha = clamp(1.1 - w.r / 14, 0.12, 0.85);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(X(w.x + v * start), cy, r, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const sx = v * t;
      if (mach > 1) {
        const len = 30;
        for (const s of [1, -1]) line(ctx, X(sx), cy, X(sx - len * Math.cos(alpha)), Y(s * len * Math.sin(alpha)), INK.exact, 2, [6, 4]);
      }
      disc(ctx, X(sx), cy, 7, INK.drive);
      label(ctx, 'siren', X(sx), cy - 16, INK.drive, 'center');
      const [lx, ly] = listener;
      disc(ctx, X(lx), Y(ly), 8, INK.measured);
      label(ctx, 'listener (drag)', X(lx), Y(ly) + 18, INK.measured, 'center');
    },
    [tick, mach, listener],
  );

  const toUnits = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [px, py] = cssPoint(e);
    const w = e.currentTarget.clientWidth;
    const h = e.currentTarget.clientHeight;
    const u = unitFor(w);
    return [clamp((px - w / 2) / u, -w / u / 2 + 0.5, w / u / 2 - 0.5), clamp((py - h * 0.42) / u, -h / u * 0.42 + 0.3, (h / u) * 0.58 - 0.9)];
  };
  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      setListener(toUnits(e));
      return true;
    },
    onMove: (e) => setListener(toUnits(e)),
  });

  const speed = mach * C;
  const ahead = mach < 1 ? dopplerShift(SIREN, C, speed) : NaN;
  const behind = dopplerShift(SIREN, C, -speed);

  // The sound of a pass at this speed, 10 m from the listener, with 1/r loudness.
  const playPass = () =>
    sound.play((ctx, out) => {
      const rate = 22050;
      const seconds = 4;
      const n = rate * seconds;
      const data = new Float32Array(n);
      const side = 10;
      for (let i = 0; i < n; i++) {
        const ti = i / rate - seconds / 2;
        const tau = emissionTimes(ti, speed, 0, side, C)[0];
        if (tau === undefined) continue;
        const r = Math.hypot(speed * tau, side);
        // The siren's phase is that of the moment the sound left.
        data[i] = 0.9 * Math.min(1, (side * 1.5) / r) * Math.sin(2 * Math.PI * SIREN * tau);
      }
      // Through a gain of its own, so that stopping half way fades out instead of clicking.
      const gain = ctx.createGain();
      gain.connect(out);
      const stop = playSamples(ctx, gain, data, rate, { onEnded: sound.ended });
      return () => {
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
        setTimeout(() => {
          stop();
          gain.disconnect();
        }, 50);
      };
    });

  const heardText = heard.length === 0 ? 'silence' : heard.map((r) => (r > 20 ? 'boom' : `${fmt(SIREN * r, 0)} Hz`)).join(' and ');
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas
            ref={ref}
            {...drag}
            className="h-[320px] w-full cursor-pointer touch-pinch-zoom"
            role="img"
            aria-label={`Wavefronts from a siren moving at ${fmt(mach, 2)} times the speed of sound past a listener`}
          />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onReset={() => {
            time.current = -limit();
            redraw();
          }}
          resetLabel="Drive past again"
        />
        <LabeledSlider label="Siren’s Mach number" value={mach} displayValue={`${fmt(mach, 2)} (${fmt(speed, 0)} m/s)`} min={0} max={2.5} step={0.01} onValueChange={changeMach} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => changeMach(0)}>Parked</ActionButton>
          <ActionButton onClick={() => changeMach(0.09)}>Ambulance, 31 m/s</ActionButton>
          <ActionButton onClick={() => changeMach(1)}>Speed of sound</ActionButton>
          <ActionButton onClick={() => changeMach(2)}>Mach 2</ActionButton>
        </div>
        <LabeledSlider
          label="Listener’s position along the road"
          value={listener[0]}
          displayValue={fmt(listener[0], 1)}
          min={-5}
          max={5}
          step={0.1}
          onValueChange={(x) => setListener(([, y]) => [x, y])}
        />
        {mach <= LOUDEST_MACH ? (
          <SoundControls playing={sound.playing} supported={sound.supported} onPlay={playPass} onStop={sound.stop} playLabel="Hear it go past" />
        ) : (
          <p className="text-xs text-muted-foreground">Set the siren to Mach {LOUDEST_MACH} or slower to hear it go past.</p>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={mach < 1 ? `${fmt(ahead, 0)} Hz` : 'none'} label="heard straight ahead" tone="teal" />
          <DemoStat value={`${fmt(behind, 0)} Hz`} label="heard straight behind" tone="teal" />
          <DemoStat value={heardText} label="reaching the listener now" tone="amber" />
          <DemoStat value={mach > 1 ? `${fmt(alpha / DEG, 1)}°` : '—'} label="half-angle of the Mach cone" />
        </div>
        <DemoCallout>
          {mach < 0.005 ? (
            <>Parked, the siren sends out evenly spaced circles and every listener hears {SIREN} Hz. Set it moving.</>
          ) : mach < 0.97 ? (
            <>
              The siren chases its own sound, so the crests ahead are squeezed to {fmt(1 - mach, 2)} of their spacing and those behind are stretched to {fmt(1 + mach, 2)}. The {SIREN} Hz siren sounds like {fmt(ahead, 0)}{' '}
              Hz coming and {fmt(behind, 0)} Hz going.
            </>
          ) : mach <= 1.03 ? (
            <>At the speed of sound the siren keeps up with its own crests. They pile into one wall of pressure in front of it.</>
          ) : (
            <>
              The siren outruns its sound. The crests share a common tangent, a cone with half-angle arcsin(1/{fmt(mach, 2)}) = {fmt(alpha / DEG, 1)}°. The listener hears nothing until the cone sweeps past with a
              boom, then hears two sounds at once, one from before the pass and one from after it.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>crests, each a circle from where it left</Key>
          <Key colour={INK.exact} dashed>
            Mach cone from sin α = 1/M
          </Key>
        </Legend>
        <DemoNote>
          Numbers are for a {SIREN} Hz siren in air at 20 °C ({C} m/s); the picture is slowed down and its crests are spaced for the eye. The played pass is computed from the exact travel time
          of each sample for a listener 10 m from the road.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
