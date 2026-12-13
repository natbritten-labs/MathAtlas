'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useLoop } from '@/components/Fourier/shared/kit';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { heatModes, heatProfile, modeAmplitudes, modeSamples, type HeatBoundary } from '@/lib/fourier/heat';
import { DRAW_POINTS, DrawSurface, preset, PRESETS, RodBar, useProfileDrawing } from './drawing';

/**
 * Fourier's method on a rod of length π: the reader draws a starting temperature, it is split
 * into modes, and each mode n fades as e^(−n²t). The bars show every mode's size now against
 * its size at the start.
 */

const MAX_MODES = 40;
const BARS = 20;
const T_MAX = 2;
const W = 600;
const H = 260;
const PLOT_POINTS = 241;
const XS = Float64Array.from({ length: PLOT_POINTS }, (_, i) => (i / (PLOT_POINTS - 1)) * Math.PI);
const DRAWN_XS = Float64Array.from({ length: DRAW_POINTS }, (_, i) => (i / (DRAW_POINTS - 1)) * Math.PI);

export function CoolingRod() {
  const [drawn, setDrawn] = useState(() => preset('box'));
  const [boundary, setBoundary] = useState<Exclude<HeatBoundary, 'ring'>>('fixed');
  const [t, setT] = useState(0);
  const [modeCount, setModeCount] = useState(MAX_MODES);
  const [playing, setPlaying] = useState(false);
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const modes = useMemo(() => heatModes(modeSamples(drawn, boundary), boundary, MAX_MODES), [drawn, boundary]);
  const profile = useMemo(() => heatProfile(modes, XS, 1, t, modeCount), [modes, t, modeCount]);
  const amps = useMemo(() => modeAmplitudes(modes, 1, t), [modes, t]);
  const start = useMemo(() => modeAmplitudes(modes, 1, 0), [modes]);

  useLoop(ref, playing, (dt) => {
    setT((prev) => {
      const next = prev + dt * (0.04 + 0.5 * prev);
      if (next >= T_MAX) {
        setPlaying(false);
        return T_MAX;
      }
      return next;
    });
  });

  const frame = useMemo(() => makeFrame(W, H, [0, Math.PI], [-0.15, 1.15], { left: 34, bottom: 56, top: 12 }), []);
  const handlers = useProfileDrawing(frame, drawn, (next) => {
    setDrawn(next);
    setTouched(true);
    setT(0);
    setPlaying(false);
  });

  const rodValues = useMemo(() => Array.from({ length: 60 }, (_, i) => profile[Math.round((i / 59) * (PLOT_POINTS - 1))]), [profile]);

  // Bars: mode sizes now (sky) over their starting sizes (outline).
  const barFrame = makeFrame(W, 150, [0.4, BARS + 0.6], [0, 1], { left: 34, bottom: 24, top: 10 });
  const biggest = Math.max(1e-9, ...Array.from(start.slice(boundary === 'fixed' ? 1 : 0, BARS + 1)));
  const barW = ((barFrame.right - barFrame.left) / BARS) * 0.62;

  // How many modes still hold more than 1% of their starting size: n² t < ln 100.
  const alive = t > 0 ? Math.floor(Math.sqrt(Math.log(100) / t)) : Infinity;
  const keep = (n: number) => Math.exp(-n * n * t);
  const mean = modes.coefficients[0];

  let message: string;
  if (t === 0) {
    message =
      modeCount < 8
        ? `At t = 0 the curve shown is only the first ${modeCount} mode${modeCount === 1 ? '' : 's'}, so its corners are rounded off. Add modes to sharpen it, or press Play.`
        : touched
          ? 'Your drawing, rebuilt from its modes. Press Play: the wiggly modes will go first.'
          : 'Draw a temperature on the rod with the pointer, or pick a preset, then press Play.';
  } else if (alive < 1) {
    message =
      boundary === 'fixed'
        ? `By t = ${fmt(t, 2)} even mode 1 keeps only ${fmt(100 * keep(1), 1)}% of its size: the whole rod is draining out through its cold ends.`
        : `By t = ${fmt(t, 2)} only the mean is left: the rod sits at a uniform ${fmt(mean, 3)}, because insulated ends keep every bit of heat in.`;
  } else {
    message = `At t = ${fmt(t, 2)} mode 1 keeps ${fmt(100 * keep(1), 1)}% of its size, mode 3 keeps ${fmt(100 * keep(3), 1)}% and mode 10 keeps ${keep(10) < 1e-4 ? 'almost nothing' : `${fmt(100 * keep(10), 2)}%`}. Only modes up to ${alive} still hold more than 1% of their start, which is why the sharp corners have gone.`;
  }

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3 sm:p-4">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background, touchAction: 'none' }} role="img" aria-label="Temperature along the rod: the drawn start in yellow, the temperature now in violet, and the rod coloured by temperature below">
          <Axes frame={frame} xTicks={[0, Math.PI / 2, Math.PI]} formatX={(v) => (v === 0 ? '0' : v < 2 ? 'π/2' : 'π')} yTicks={[0, 0.5, 1]} yLabel="temperature" />
          <path d={linePath(DRAWN_XS, drawn, frame)} fill="none" stroke={INK.highlight} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="4 3" />
          <path d={linePath(XS, profile, frame)} fill="none" stroke={INK.signal} strokeWidth={2.4} />
          <RodBar values={rodValues} x0={frame.left} x1={frame.right} y={H - 30} height={16} />
          <text x={frame.right - 4} y={frame.top + 10} fontSize={10} fill={INK.dim} textAnchor="end">
            {boundary === 'fixed' ? 'ends held at 0' : 'ends insulated'}
          </text>
          <DrawSurface frame={frame} handlers={handlers} label="Draw the starting temperature" />
        </svg>
        <svg viewBox={`0 0 ${W} 150`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The size of each mode now, in sky blue, against its size at the start, in outline">
          <Axes frame={barFrame} xTicks={[1, 5, 10, 15, 20]} yTicks={[]} />
          {Array.from({ length: BARS }, (_, i) => {
            const n = i + 1;
            const x = barFrame.x(n) - barW / 2;
            const h0 = (start[n] / biggest) * (barFrame.bottom - barFrame.top);
            const h1 = (amps[n] / biggest) * (barFrame.bottom - barFrame.top);
            return (
              <g key={n}>
                <rect x={x} y={barFrame.bottom - h0} width={barW} height={Math.max(0, h0)} fill="none" stroke={INK.muted} />
                <rect x={x} y={barFrame.bottom - h1} width={barW} height={Math.max(0, h1)} fill={n <= modeCount ? INK.spectrum : INK.muted} opacity={n <= modeCount ? 0.9 : 0.3} />
              </g>
            );
          })}
          <text x={barFrame.left + 4} y={barFrame.top + 10} fontSize={10} fill={INK.dim}>
            mode n: size now (filled) and at the start (outline)
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(t, 3)} label="time t" />
          <DemoStat value={`${fmt(100 * keep(1), 1)}%`} label="mode 1 left, e^(−t)" />
          <DemoStat value={`${fmt(100 * keep(5), 2)}%`} label="mode 5 left, e^(−25t)" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (playing) return setPlaying(false);
              if (t >= T_MAX) setT(0);
              setPlaying(true);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setT(0);
            }}
          >
            Reset time
          </ActionButton>
          {PRESETS.map((p) => (
            <ActionButton
              key={p.value}
              onClick={() => {
                setDrawn(preset(p.value));
                setTouched(true);
                setT(0);
                setPlaying(false);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <OptionGroup
          aria-label="Ends of the rod"
          options={[
            { value: 'fixed', label: 'Ends held at 0' },
            { value: 'insulated', label: 'Insulated ends' },
          ]}
          value={boundary}
          onValueChange={(b) => {
            setBoundary(b);
            setT(0);
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="time t" value={t} min={0} max={T_MAX} step={0.002} displayValue={fmt(t, 3)} onValueChange={(v) => {
              setPlaying(false);
              setT(v);
            }} />
          <LabeledSlider label="modes used" value={modeCount} min={1} max={MAX_MODES} onValueChange={setModeCount} />
        </div>
        <DemoNote>
          The rod runs from 0 to π and α = 1, so mode n is sin(nx) (or cos(nx) for insulated ends) and decays exactly as e<sup>−n²t</sup>. Coefficients come from the
          midpoint rule on 256 samples of your drawing, and the temperature is the sum of the first modes at each time: there is no time stepping.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
