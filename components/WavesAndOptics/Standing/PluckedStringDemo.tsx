'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { playPartials } from '@/components/Fourier/shared/audio';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { WaveString, modeSum, pluckCoefficient, pluckShape } from '@/lib/waves/string';
import { CanvasBox, INK, Key, Legend, PlayButtons, clamp, cssPoint, disc, fmt, label, line, polyline, useCanvas, useDemoSound, useRedraw, useSimLoop } from '../shared/kit';

/**
 * A string fixed at both ends, plucked at a point the reader drags. The finite-difference solver
 * runs it; the dashed curve is the exact sum of its harmonics, sin(nπx)cos(nπt) weighted by the
 * Fourier coefficients of the triangle. The bars show the harmonics, and the sound plays them.
 */

const POINTS = 301;
const MODES = 80;
const BARS = 12;
const F0 = 220;

export function PluckedStringDemo() {
  const [p, setP] = useState(0.25);
  const [running, setRunning] = useState(true);
  const [showModes, setShowModes] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const str = useRef<WaveString | null>(null);
  const carry = useRef(0);
  const sound = useDemoSound(box);
  const coeffs = useMemo(() => Array.from({ length: MODES }, (_, k) => pluckCoefficient(k + 1, p, 1)), [p]);

  const build = (pos: number) => {
    const w = new WaveString({ points: POINTS, speed: 1, courant: 1 });
    w.setShape(pluckShape(pos, 1));
    str.current = w;
  };
  if (!str.current) build(p);

  useSimLoop(
    (dt) => {
      const w = str.current!;
      carry.current += dt * 0.25;
      while (carry.current >= w.dt) {
        carry.current -= w.dt;
        w.step();
      }
      redraw();
    },
    running,
    box,
  );

  const w = str.current!;
  const geometry = (width: number, height: number) => ({ left: 20, right: width - 20, mid: 112, amp: Math.min(70, height * 0.25) });

  const ref = useCanvas(
    (ctx, width, height) => {
      const g = geometry(width, height);
      const X = (x: number) => g.left + x * (g.right - g.left);
      line(ctx, g.left, g.mid - 30, g.left, g.mid + 30, INK.matter, 3);
      line(ctx, g.right, g.mid - 30, g.right, g.mid + 30, INK.matter, 3);
      const exact: [number, number][] = [];
      for (let j = 0; j <= 300; j++) exact.push([X(j / 300), g.mid - modeSum(coeffs, j / 300, w.t) * g.amp]);
      polyline(ctx, exact, INK.exact, 1.5, [6, 4]);
      const pts: [number, number][] = [];
      for (let i = 0; i < w.n; i++) pts.push([X(w.x(i)), g.mid - w.u[i] * g.amp]);
      polyline(ctx, pts, INK.wave, 2.5);
      disc(ctx, X(p), g.mid - g.amp - 14, 6, INK.drive);
      label(ctx, 'pluck here (drag)', clamp(X(p), 58, width - 58), g.mid - g.amp - 28, INK.drive, 'center');
      // The first few harmonics, drawn small, under the string.
      if (showModes) {
        const top = 206;
        for (let n = 1; n <= 4; n++) {
          const y0 = top + (n - 1) * 21;
          const a = coeffs[n - 1] * Math.cos(n * Math.PI * w.t);
          const h: [number, number][] = [];
          for (let j = 0; j <= 120; j++) h.push([X(j / 120), y0 - a * Math.sin((n * Math.PI * j) / 120) * 22]);
          polyline(ctx, h, INK.other, 1.2);
          label(ctx, `n = ${n}`, g.left - 4, y0 - 6, INK.dim);
        }
      }
      // Bars of |bₙ|.
      const bh = 70;
      const by = height - 18;
      const bw = (g.right - g.left) / BARS;
      const max = Math.abs(coeffs[0]) || 1;
      for (let n = 1; n <= BARS; n++) {
        const v = Math.abs(coeffs[n - 1]) / max;
        const h = Math.max(1, Math.sqrt(v) * bh);
        ctx.fillStyle = v < 1e-6 ? INK.muted : INK.measured;
        ctx.fillRect(g.left + (n - 1) * bw + 3, by - h, bw - 6, h);
        label(ctx, String(n), g.left + (n - 1) * bw + bw / 2, by + 9, INK.dim, 'center');
      }
      label(ctx, 'size of each harmonic (square-root scale)', g.left, by - bh - 10, INK.dim);
    },
    [tick, p, showModes, coeffs],
  );

  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      const [px, py] = cssPoint(e);
      const g = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
      if (py > g.mid + g.amp + 20) return null;
      const x = clamp((px - g.left) / (g.right - g.left), 0.04, 0.96);
      setP(x);
      build(x);
      return true;
    },
    onMove: (e) => {
      const [px] = cssPoint(e);
      const g = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
      const x = clamp((px - g.left) / (g.right - g.left), 0.04, 0.96);
      setP(x);
      build(x);
    },
  });

  const play = () =>
    sound.play((ctx, out) => {
      const amps = coeffs.slice(0, 24).map((b) => Math.abs(b));
      const total = amps.reduce((s, a) => s + a, 0) || 1;
      return playPartials(
        ctx,
        out,
        amps.map((a, i) => ({ freq: F0 * (i + 1), amp: (0.9 * a) / total })),
      );
    });

  const missing = Array.from({ length: BARS }, (_, k) => k + 1).filter((n) => Math.abs(coeffs[n - 1]) < 1e-3 * Math.abs(coeffs[0]));
  let worst = 0;
  for (let i = 0; i < w.n; i += 5) worst = Math.max(worst, Math.abs(w.u[i] - modeSum(coeffs, w.x(i), w.t)));

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas
            ref={ref}
            {...drag}
            className="h-[400px] w-full cursor-pointer touch-pinch-zoom"
            role="img"
            aria-label={`A string plucked at ${fmt(p * 100, 0)}% of its length, vibrating, with the sizes of its harmonics`}
          />
        </CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => build(p)} resetLabel="Pluck again">
          <ToggleButton pressed={showModes} onPressedChange={setShowModes}>
            Show the first four harmonics
          </ToggleButton>
        </PlayButtons>
        <LabeledSlider
          label="Pluck point"
          value={p}
          displayValue={`${fmt(p * 100, 0)}% along`}
          min={0.04}
          max={0.96}
          step={0.01}
          onValueChange={(v) => {
            setP(v);
            build(v);
          }}
        />
        <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Play the note" />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={worst < 1e-4 ? '< 0.0001' : fmt(worst, 4)} label="largest gap: solver minus mode sum" tone="emerald" />
          <DemoStat value={missing.length ? missing.join(', ') : 'none'} label="harmonics (up to 12) that are missing" tone="amber" />
        </div>
        <DemoCallout>
          {missing.length ? (
            <>
              Plucked at {fmt(p * 100, 0)}%, harmonics {missing.join(', ')} are missing: they have a node exactly where you plucked, so a pluck there cannot start them. Guitarists
              use this, playing near the bridge for a bright, thin sound rich in high harmonics and over the neck for a round one.
            </>
          ) : (
            <>
              The triangle you pluck is a sum of sines with sizes 2 sin(nπp)/(n²π²p(1 − p)). Each harmonic then vibrates at n times the lowest frequency, and the solver and the
              sum agree. Drag the pluck point to the middle, or to a quarter of the way along.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.wave}>finite-difference solver</Key>
          <Key colour={INK.exact} dashed>
            exact sum of {MODES} harmonics
          </Key>
          <Key colour={INK.other}>single harmonics</Key>
        </Legend>
        <DemoNote>
          An ideal string, fixed at both ends, with no stiffness or damping, released from rest. The sound plays the first 24 harmonics of a 220 Hz note with the sizes shown;
          a real string loses its high harmonics faster, so it sounds mellower over time.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
