'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { mapColor, THERMAL, useLoop } from '@/components/Fourier/shared/kit';
import { colourOf, INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { heatModes, heatProfile, modeSamples, totalHeat, type HeatBoundary } from '@/lib/fourier/heat';
import { DRAW_POINTS, DrawSurface, preset, PRESETS, RodBar, useProfileDrawing } from './drawing';

/**
 * One drawn temperature, three places to put it, all of length 2π: a ring (no ends at all), a rod
 * with insulated ends and a rod whose ends are held at 0. The ring needs sines and cosines, the
 * rods only one or the other; the ring and the insulated rod keep their heat, the fixed rod
 * loses it through its ends.
 */

const L = 2 * Math.PI;
const MODES = 60;
const T_MAX = 8;
const W = 420;
const H = 260;
const SAMPLES = 181;
const SS = Float64Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1));
const XS = Float64Array.from(SS, (s) => s * L);
const DRAWN_SS = Float64Array.from({ length: DRAW_POINTS }, (_, i) => i / (DRAW_POINTS - 1));
const CASES: { boundary: HeatBoundary; label: string; colour: string }[] = [
  { boundary: 'ring', label: 'ring', colour: INK.signal },
  { boundary: 'insulated', label: 'insulated rod', colour: INK.approx },
  { boundary: 'fixed', label: 'rod, ends at 0', colour: colourOf(6) },
];

export function RingAndRod() {
  const [drawn, setDrawn] = useState(() => preset('spikes'));
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const all = useMemo(() => CASES.map((c) => heatModes(modeSamples(drawn, c.boundary), c.boundary, MODES, L)), [drawn]);
  const profiles = useMemo(() => all.map((m) => heatProfile(m, XS, 1, t)), [all, t]);
  const heat = all.map((m) => totalHeat(m, 1, t));
  const heat0 = all.map((m) => totalHeat(m, 1, 0));
  const share = heat.map((h, i) => (heat0[i] > 1e-9 ? h / heat0[i] : 1));

  useLoop(ref, playing, (dt) => {
    setT((prev) => {
      const next = prev + dt * (0.15 + 0.4 * prev);
      if (next >= T_MAX) {
        setPlaying(false);
        return T_MAX;
      }
      return next;
    });
  });

  const frame = useMemo(() => makeFrame(W, H, [0, 1], [-0.1, 1.1], { left: 30, bottom: 22 }), []);
  const handlers = useProfileDrawing(frame, drawn, (next) => {
    setDrawn(next);
    setT(0);
    setPlaying(false);
  });

  // The ring: 90 arc cells coloured by the ring's temperature, starting at the top and going clockwise.
  const R = 92;
  const C = 130;
  const cells = 90;
  const ring = profiles[0];
  const arcs = Array.from({ length: cells }, (_, i) => {
    const a0 = (i / cells) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1.05) / cells) * 2 * Math.PI - Math.PI / 2;
    const v = ring[Math.round((i / cells) * (SAMPLES - 1))];
    const p = (a: number, r: number) => `${(C + r * Math.cos(a)).toFixed(1)},${(C + r * Math.sin(a)).toFixed(1)}`;
    return <path key={i} d={`M${p(a0, R - 14)}L${p(a0, R + 14)}L${p(a1, R + 14)}L${p(a1, R - 14)}Z`} fill={mapColor(THERMAL, Number.isFinite(v) ? v : 0)} />;
  });

  const mean = all[0].coefficients[0];
  let message: string;
  if (t === 0) {
    message = 'The same temperature is laid on a ring and on two rods of the same length. Draw on the chart or pick a start, then press Play.';
  } else if (t > 4) {
    message = `By t = ${fmt(t, 1)} the ring is level at ${fmt(mean, 3)}, the average of what you drew. The insulated rod is getting there more slowly, and the rod with cold ends has kept only ${fmt(100 * share[2], 1)}% of its heat.`;
  } else {
    message = `At t = ${fmt(t, 2)} the ring and the insulated rod still hold all their heat (${fmt(100 * share[0], 1)}% and ${fmt(100 * share[1], 1)}%); the rod with cold ends holds ${fmt(100 * share[2], 1)}%. The ring levels out fastest: its slowest wave fits once round it, decaying as e^(−t), while a rod’s slowest wave is twice as long and decays as e^(−t/4).`;
  }

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-3 sm:p-4 md:grid-cols-[260px_1fr]">
        <svg viewBox="0 0 260 260" width="100%" className="mx-auto block max-w-[300px] rounded" style={{ background: INK.background }} role="img" aria-label="The ring, coloured by temperature">
          {arcs}
          <circle cx={C} cy={C} r={R + 14} fill="none" stroke={INK.axis} />
          <circle cx={C} cy={C} r={R - 14} fill="none" stroke={INK.axis} />
          <text x={C} y={C - 4} textAnchor="middle" fontSize={11} fill={INK.dim}>
            ring
          </text>
          <text x={C} y={C + 12} textAnchor="middle" fontSize={11} fill={INK.text}>
            t = {fmt(t, 2)}
          </text>
          <line x1={C} y1={C - R - 18} x2={C} y2={C - R + 18} stroke={INK.highlight} strokeWidth={1.5} />
        </svg>
        <div className="space-y-2">
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background, touchAction: 'none' }} role="img" aria-label="Temperature against position for the ring in violet, the insulated rod in amber and the rod with cold ends in pink">
            <Axes frame={frame} xTicks={[0, 0.5, 1]} formatX={(v) => (v === 0 ? '0' : v === 1 ? '2π' : 'π')} yTicks={[0, 0.5, 1]} />
            <path d={linePath(DRAWN_SS, drawn, frame)} fill="none" stroke={INK.highlight} strokeOpacity={0.45} strokeDasharray="4 3" strokeWidth={1.5} />
            {CASES.map((c, i) => (
              <path key={c.boundary} d={linePath(SS, profiles[i], frame)} fill="none" stroke={c.colour} strokeWidth={2} />
            ))}
            <DrawSurface frame={frame} handlers={handlers} label="Draw the starting temperature" />
          </svg>
          <svg viewBox={`0 0 ${W} 120`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The three bodies as bars coloured by temperature">
            {CASES.map((c, i) => (
              <g key={c.boundary}>
                <RodBar values={Array.from({ length: 60 }, (_, k) => profiles[i][Math.round((k / 59) * (SAMPLES - 1))])} x0={30} x1={W - 10} y={18 + i * 36} height={12} />
                <text x={30} y={14 + i * 36} fontSize={10} fill={c.colour}>
                  {c.label}
                  {c.boundary === 'ring' ? ' (cut open at the yellow mark)' : ''}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          {CASES.map((c, i) => (
            <DemoStat key={c.boundary} value={`${fmt(100 * share[i], 1)}%`} label={`heat left: ${c.label}`} alarming={share[i] < 0.5} />
          ))}
        </div>
        <DemoCallout>{message}</DemoCallout>
        <div className="flex flex-wrap gap-2">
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
          {PRESETS.map((p) => (
            <ActionButton
              key={p.value}
              onClick={() => {
                setDrawn(preset(p.value));
                setT(0);
                setPlaying(false);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <LabeledSlider
          label="time t"
          value={t}
          min={0}
          max={T_MAX}
          step={0.01}
          displayValue={fmt(t, 2)}
          onValueChange={(v) => {
            setPlaying(false);
            setT(v);
          }}
        />
        <DemoNote>
          All three have length 2π and α = 1. The ring uses cos(nx) and sin(nx), decaying as e<sup>−n²t</sup>; the rods use cos(nx/2) or sin(nx/2), decaying as
          e<sup>−n²t/4</sup>. Heat is the integral of the temperature, computed from the modes. {MODES} modes each.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
