'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { playPartials } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { seededRandom } from '@/lib/fourier/random';
import { noteName, pressureFromDecibels, speedOfSoundAir } from '@/lib/waves/sound';
import { CanvasBox, INK, Key, Legend, PlayButtons, clamp, disc, fmt, label, line, polyline, useCanvas, useDemoSound, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A sound wave in a two-metre tube of air. The dots are parcels of air, each shaking back and
 * forth along the tube with the displacement s(x, t) = s₀ sin(kx − ωt); where they crowd the
 * pressure is high. Pitch, level and temperature are the reader's, and the tone can be played.
 */

const LENGTH = 2; // metres shown
const DOTS = 900;
const AIR_DENSITY_20C = 1.204;

/** Amplitude of the played tone: in step with the level slider, full scale at 90 dB. */
const playAmplitude = (db: number) => clamp(10 ** ((db - 90) / 20), 0, 1);

export function PressureWaveDemo() {
  const [logF, setLogF] = useState(Math.log2(440));
  const [db, setDb] = useState(76);
  const [temp, setTemp] = useState(20);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const phase = useRef(0);
  const sound = useDemoSound(box);
  const dots = useMemo(() => {
    const r = seededRandom(5);
    return Array.from({ length: DOTS }, () => [r() * (LENGTH + 0.4) - 0.2, r()] as [number, number]);
  }, []);

  useSimLoop(
    (dt) => {
      phase.current += dt * 2 * Math.PI * 0.6; // slowed down so each cycle takes 1.7 s
      redraw();
    },
    running,
    box,
  );

  const f = 2 ** logF;
  const c = speedOfSoundAir(temp);
  const lambda = c / f;
  const k = (2 * Math.PI) / lambda;
  const p = pressureFromDecibels(db);
  const density = (AIR_DENSITY_20C * 293.15) / (273.15 + temp);
  // Peak displacement of a plane wave: p_peak / (ω ρ c).
  const displacement = (Math.SQRT2 * p) / (2 * Math.PI * f * density * c);
  const note = noteName(f);

  // Retune a tone that is already sounding.
  const playing = sound.playing;
  const play = () => sound.play((ctx, out) => playPartials(ctx, out, [{ freq: f, amp: playAmplitude(db) }]));
  const playRef = useRef(play);
  playRef.current = play;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => {
      if (playingRef.current) playRef.current();
    }, 60);
    return () => clearTimeout(id);
    // Only a change of tone should restart it, not `playing` itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, db]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 12;
      const right = width - 12;
      const X = (x: number) => left + (x / LENGTH) * (right - left);
      const tubeTop = 30;
      const tubeH = height * 0.38;
      // Exaggerated so it can be seen: the swing grows with level but never folds the air over.
      const swing = (0.75 / k) * clamp((db - 20) / 80, 0.08, 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, tubeTop, right - left, tubeH);
      ctx.clip();
      for (const [x, y] of dots) {
        const s = swing * Math.sin(k * x - phase.current);
        disc(ctx, X(x + s), tubeTop + y * tubeH, 1.5, INK.other);
      }
      ctx.restore();
      line(ctx, left, tubeTop, right, tubeTop, INK.matter, 2);
      line(ctx, left, tubeTop + tubeH, right, tubeTop + tubeH, INK.matter, 2);
      // One marked parcel, to show it only shakes.
      const mx = 1;
      disc(ctx, X(mx + swing * Math.sin(k * mx - phase.current)), tubeTop + tubeH / 2, 5, INK.measured);
      label(ctx, `${LENGTH} m of air, slowed down`, left, 14, INK.dim);
      // Pressure: −∂s/∂x, so it peaks where the parcels crowd.
      const mid = height * 0.76;
      const amp = height * 0.15 * clamp((db - 20) / 80, 0.04, 1);
      line(ctx, left, mid, right, mid, INK.grid, 1, [3, 4]);
      const pts: [number, number][] = [];
      const n = Math.max(200, Math.floor(width * 1.5));
      for (let j = 0; j <= n; j++) {
        const x = (LENGTH * j) / n;
        pts.push([X(x), mid + amp * Math.cos(k * x - phase.current)]);
      }
      polyline(ctx, pts, INK.wave, 2);
      label(ctx, 'pressure above and below normal', left, height * 0.57, INK.wave);
      if (lambda < LENGTH * 0.95) {
        const y = height - 12;
        line(ctx, X(0.04), y, X(0.04 + lambda), y, INK.exact, 2);
        line(ctx, X(0.04), y - 4, X(0.04), y + 4, INK.exact, 2);
        line(ctx, X(0.04 + lambda), y - 4, X(0.04 + lambda), y + 4, INK.exact, 2);
        label(ctx, 'one wavelength', X(0.04 + lambda) + 8, y, INK.exact);
      }
    },
    [tick, f, db, temp],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[280px] w-full" role="img" aria-label={`Air parcels bunching and spreading in a sound wave of ${fmt(f, 0)} hertz, with the pressure drawn below`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} />
        <LabeledSlider label="Pitch (frequency)" value={logF} displayValue={`${fmt(f, 0)} Hz, about ${note.name}`} min={Math.log2(110)} max={Math.log2(3520)} step={1 / 24} onValueChange={setLogF} />
        <LabeledSlider label="Sound level" value={db} displayValue={`${db} dB`} min={20} max={100} step={1} onValueChange={setDb} />
        <LabeledSlider label="Air temperature" value={temp} displayValue={`${fmt(temp, 0)} °C`} min={-40} max={45} step={1} onValueChange={setTemp} />
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Play this tone" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(c, 1)} m/s`} label="speed of sound" tone="amber" />
          <DemoStat value={lambda >= 1 ? `${fmt(lambda, 2)} m` : `${fmt(lambda * 100, 1)} cm`} label="wavelength c/f" tone="teal" />
          <DemoStat value={p >= 0.1 ? `${fmt(p, 2)} Pa` : `${fmt(p * 1000, 2)} mPa`} label="pressure swing (rms)" />
          <DemoStat value={displacement >= 1e-6 ? `${fmt(displacement * 1e6, 1)} µm` : `${fmt(displacement * 1e9, displacement < 1e-9 ? 2 : 0)} nm`} label="how far the air really moves" tone="amber" />
        </div>
        <DemoCallout>
          At {db} dB the pressure changes by about {p / 101325 < 1e-6 ? `${fmt((p / 101325) * 1e9, 0)} parts in a billion` : `${fmt((p / 101325) * 1e6, 1)} parts in a million`} of atmospheric pressure, and each parcel of air
          moves only {displacement >= 1e-6 ? `${fmt(displacement * 1e6, 1)} micrometres` : `${fmt(displacement * 1e9, displacement < 1e-9 ? 2 : 0)} nanometres`} either way. The yellow parcel shakes on the spot; what travels is
          the squeeze. {db < 30 ? 'This is as quiet as a whisper across a room.' : db > 85 ? 'Hours at this level damage hearing.' : 'Add 20 dB and the pressure swing grows tenfold.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.other} dot>
            parcels of air
          </Key>
          <Key colour={INK.wave}>pressure</Key>
        </Legend>
        <DemoNote>
          The motion in the tube is exaggerated many thousands of times and slowed down; the numbers are the real ones, for a plane wave in dry air. Level is measured from 20 µPa.
          What you hear depends on your device’s volume, so the slider changes the loudness of the tone but cannot set its true level. Start quietly.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
