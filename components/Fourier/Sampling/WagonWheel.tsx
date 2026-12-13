'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { useLoop } from '@/components/Fourier/shared/kit';
import { wagonWheelRate } from '@/lib/fourier/sampling';

/**
 * The wagon-wheel effect: a wheel filmed at a fixed frame rate. On the left the wheel as it
 * really turns, drawn with motion blur (the angle swept during each screen refresh); on the
 * right the same wheel seen only at the camera's frame instants. Identical spokes make a turn of
 * one spoke gap invisible, so the camera samples the spoke pattern at k × the rotation rate.
 */

const FPS = [
  { value: 12, label: '12 fps' },
  { value: 24, label: '24 fps' },
  { value: 30, label: '30 fps' },
  { value: 60, label: '60 fps' },
];

function Wheel({ angles, spokes, label, colour }: { angles: number[]; spokes: number; label: string; colour: string }) {
  const S = 200;
  const c = S / 2;
  const r = 78;
  return (
    <svg viewBox={`0 0 ${S} ${S + 18}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label={label}>
      <circle cx={c} cy={c} r={r} fill="none" stroke={colour} strokeWidth={5} />
      {angles.map((a, j) =>
        Array.from({ length: spokes }, (_, i) => {
          const th = a + (2 * Math.PI * i) / spokes;
          return <line key={`${j}-${i}`} x1={c} y1={c} x2={c + r * Math.cos(th)} y2={c - r * Math.sin(th)} stroke={colour} strokeWidth={3} strokeOpacity={angles.length > 1 ? 0.25 : 1} strokeLinecap="round" />;
        }),
      )}
      <circle cx={c} cy={c} r={7} fill={colour} />
      <text x={c} y={S + 12} fontSize={11} fill={INK.dim} textAnchor="middle">
        {label}
      </text>
    </svg>
  );
}

export function WagonWheel() {
  const ref = useRef<HTMLDivElement>(null);
  const [speed, setSpeed] = useState(3.6);
  const [fps, setFps] = useState(24);
  const [spokes, setSpokes] = useState(6);
  const [running, setRunning] = useState(true);
  const [clock, setClock] = useState({ t: 0, dt: 0 });

  useLoop(ref, running, (dt) => setClock((c) => ({ t: (c.t + dt) % 3600, dt })));

  const t = clock.t;
  // True wheel: blur over the last screen refresh with a few ghost positions.
  const ghosts = Math.max(1, Math.min(8, Math.ceil(Math.abs(speed) * clock.dt * spokes * 8)));
  const trueAngles = Array.from({ length: ghosts }, (_, i) => -2 * Math.PI * speed * (t - (clock.dt * i) / ghosts));
  // Filmed wheel: the angle at the most recent frame instant.
  const tFrame = Math.floor(t * fps) / fps;
  const filmed = -2 * Math.PI * speed * tFrame;
  const apparent = wagonWheelRate(speed, fps, spokes);

  // Apparent against true speed.
  const maxSpeed = 12;
  const frame = makeFrame(560, 180, [0, maxSpeed], [-fps / (2 * spokes) - 0.2, Math.max(fps / (2 * spokes), 0.5) + 0.2], { left: 40, right: 14, bottom: 34 });
  const xs = Float64Array.from({ length: 1201 }, (_, i) => (i * maxSpeed) / 1200);
  const ys = xs.map((v) => wagonWheelRate(v, fps, spokes));
  // Break the sawtooth at its jumps.
  const ysBroken = ys.map((v, i) => (i > 0 && Math.abs(v - ys[i - 1]) > fps / (4 * spokes) ? NaN : v));

  const gapPerFrame = (speed / fps) * spokes; // spoke gaps moved per frame
  let message: string;
  if (speed === 0) message = 'The wheel is not turning, so both views stand still. Speed it up.';
  else if (Math.abs(apparent) < 1e-6)
    message = `Between frames the wheel turns exactly ${fmt(Math.round(gapPerFrame), 0)} spoke gap${Math.round(gapPerFrame) === 1 ? '' : 's'}, so every frame looks the same: the filmed wheel stands still while the real one spins at ${fmt(speed, 2)} turns a second.`;
  else if (apparent < 0)
    message = `Each frame the wheel turns ${fmt(gapPerFrame, 2)} spoke gaps. The nearest match is ${fmt(Math.round(gapPerFrame) - gapPerFrame, 2)} of a gap, backwards, so on film it creeps backwards at ${fmt(Math.abs(apparent), 2)} turns a second.`;
  else if (Math.abs(apparent - speed) < 1e-9) message = `Less than half a spoke gap per frame: the camera keeps up, and the film shows the true ${fmt(speed, 2)} turns a second.`;
  else message = `${fmt(gapPerFrame, 2)} spoke gaps per frame looks like ${fmt(gapPerFrame - Math.round(gapPerFrame), 2)}: the film shows the wheel turning forwards, but at only ${fmt(apparent, 2)} turns a second.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-3">
          <Wheel angles={trueAngles} spokes={spokes} label="as it turns" colour={INK.signal} />
          <Wheel angles={[filmed]} spokes={spokes} label={`as filmed at ${fps} fps`} colour={INK.approx} />
        </div>
        <svg viewBox={`0 0 ${frame.width} ${frame.height}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Apparent rotation rate against true rotation rate: a sawtooth">
          <Axes frame={frame} yLabel="speed on film" />
          <text x={frame.right} y={frame.bottom + 27} fontSize={10} fill={INK.dim} textAnchor="end">
            true speed (turns per second)
          </text>
          <path d={linePath(xs, ysBroken, frame)} fill="none" stroke={INK.spectrum} strokeWidth={2} />
          <circle cx={frame.x(speed)} cy={frame.y(apparent)} r={5} fill={INK.highlight} />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(speed, 2)} label="true turns per second" />
          <DemoStat value={fmt(apparent, 2)} label="turns per second on film" tone={apparent < 0 ? 'rose' : 'amber'} />
          <DemoStat value={fmt(fps / (2 * spokes), 2)} label="fastest speed film shows faithfully" />
        </div>
        <DemoCallout tone={apparent < 0 ? 'rose' : undefined}>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="wheel speed" value={speed} min={0} max={maxSpeed} step={0.05} displayValue={`${fmt(speed, 2)} turns/s`} onValueChange={setSpeed} />
          <LabeledSlider label="spokes" value={spokes} min={1} max={12} onValueChange={setSpokes} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Frame rate" options={FPS} value={fps} onValueChange={setFps} />
          <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Resume'}</ActionButton>
        </div>
        <DemoNote>
          The spoke pattern repeats every 1/{spokes} of a turn, so it is a wave of {spokes} × (turns per second) cycles a second, sampled at the frame rate.
          Its alias, divided by {spokes}, is the speed on film. Your screen refreshes about 60 times a second, so the left wheel is drawn with motion blur
          over each refresh rather than as sharp spokes, which would alias too.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
