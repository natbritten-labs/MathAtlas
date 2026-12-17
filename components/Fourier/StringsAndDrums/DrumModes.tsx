'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { paintGrid, useLoop } from '@/components/Fourier/shared/kit';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { besselJ, besselZero, strikeWeight } from '@/lib/fourier/bessel';
import { decayingPartials } from '@/lib/fourier/strings';
import { DIVERGING } from './colour';

/**
 * A circular drum's modes J_m(j_{m,n} r) cos(mθ), computed from Bessel functions and their zeros.
 * The picture shows the chosen mode swinging (amber up, sky down, dark nodal lines); the ruler
 * below places every mode's pitch against the evenly spaced harmonics a string would have.
 */

const SIZE = 160;
const M_MAX = 5;
const N_MAX = 4;
const BASE_HZ = 110;

interface ModeInfo {
  m: number;
  n: number;
  j: number;
}

const ALL_MODES: ModeInfo[] = (() => {
  const list: ModeInfo[] = [];
  for (let m = 0; m <= M_MAX; m++) for (let n = 1; n <= N_MAX; n++) list.push({ m, n, j: besselZero(m, n) });
  return list.sort((p, q) => p.j - q.j);
})();
const J01 = besselZero(0, 1);

function modeImage(m: number, n: number): Float64Array {
  const j = besselZero(m, n);
  const out = new Float64Array(SIZE * SIZE).fill(NaN);
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      const x = ((px + 0.5) / SIZE) * 2 - 1;
      const y = 1 - ((py + 0.5) / SIZE) * 2;
      const r = Math.hypot(x, y);
      if (r <= 1) out[py * SIZE + px] = besselJ(m, j * r) * Math.cos(m * Math.atan2(y, x));
    }
  }
  let max = 0;
  for (const v of out) if (Number.isFinite(v)) max = Math.max(max, Math.abs(v));
  for (let i = 0; i < out.length; i++) if (Number.isFinite(out[i])) out[i] /= max || 1;
  return out;
}

export function DrumModes() {
  const [m, setM] = useState(1);
  const [n, setN] = useState(1);
  const [strikeAt, setStrikeAt] = useState(0.4);
  const [what, setWhat] = useState<'mode' | 'strike'>('mode');
  const [moving, setMoving] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const phase = useRef(0);
  const sound = useSound(ref);

  const image = useMemo(() => modeImage(m, n), [m, n]);
  const j = besselZero(m, n);
  const ratio = j / J01;
  const frame = useRef<Float64Array>(new Float64Array(SIZE * SIZE));

  const draw = () => {
    const c = Math.cos(phase.current);
    const buf = frame.current;
    for (let i = 0; i < buf.length; i++) buf[i] = Number.isFinite(image[i]) ? image[i] * c : 0;
    paintGrid(canvas.current, buf, SIZE, SIZE, {
      lut: DIVERGING,
      lo: -1,
      hi: 1,
      tint: (i, rgb) => {
        if (!Number.isFinite(image[i])) {
          rgb[0] = 10;
          rgb[1] = 10;
          rgb[2] = 26;
        }
      },
    });
  };

  useEffect(draw);
  useLoop(ref, moving, (dt) => {
    // one swing every 1.6 s for the lowest mode, faster in proportion to the pitch
    phase.current += (dt * 2 * Math.PI * ratio) / 1.6;
    draw();
  });

  // The strike's weights on every mode (only cos(mθ) modes, struck on the line θ = 0).
  const weights = useMemo(() => ALL_MODES.map((mode) => Math.abs(strikeWeight(mode.m, mode.n, strikeAt)) / mode.j), [strikeAt]);
  const heaviest = Math.max(1e-12, ...weights);

  const play = () =>
    sound.play((ctx, out) => {
      const partials =
        what === 'mode'
          ? [{ freq: BASE_HZ * ratio, amp: 1, decay: 1.2 }]
          : ALL_MODES.map((mode, k) => ({ freq: BASE_HZ * (mode.j / J01), amp: weights[k] / heaviest, decay: 2 + 1.5 * (mode.j / J01) }));
      const rate = ctx.sampleRate || 44100;
      return playSamples(ctx, out, decayingPartials(partials, 2.5, rate), rate, { onEnded: sound.ended });
    });

  // Pitch ruler: modes as ticks at j/j₀₁, harmonics of a string as dots at 1, 2, 3, …
  const RW = 600;
  const RH = 170;
  const maxRatio = 4.2;
  const rx = (v: number) => 20 + ((v - 0.8) / (maxRatio - 0.8)) * (RW - 40);
  const nodalCircles = n - 1;
  const nodalDiameters = m;

  const message =
    what === 'strike'
      ? strikeAt < 0.05
        ? 'Struck dead centre, only the circularly symmetric modes (m = 0) sound: every other mode has a node there.'
        : `Struck ${fmt(strikeAt, 2)} of the way out, the drum sounds many modes at once, at pitches that are not whole multiples of the lowest. That is why a drum thuds rather than sings a clear note.`
      : m === 0 && n === 1
        ? 'Mode (0, 1) is the lowest: the whole drumhead rises and falls together, with no nodal lines inside the rim. Its pitch sets the scale for the others.'
        : `Mode (${m}, ${n}) has ${nodalDiameters} nodal diameter${nodalDiameters === 1 ? '' : 's'} and ${nodalCircles} nodal circle${nodalCircles === 1 ? '' : 's'} inside the rim. Its pitch is j_(${m},${n}) / j_(0,1) = ${fmt(j, 4)} / ${fmt(J01, 4)} = ${fmt(ratio, 3)} times the lowest${Math.abs(ratio - Math.round(ratio)) < 0.03 ? ', close to a whole number by coincidence' : ', not a whole number: a drum’s overtones are not harmonics'}.`;

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-3 sm:p-4 md:grid-cols-[minmax(0,320px)_1fr]">
        <div className="relative mx-auto w-full max-w-[320px]">
          <canvas ref={canvas} width={SIZE} height={SIZE} className="block w-full rounded" style={{ imageRendering: 'auto', background: INK.background }} role="img" aria-label={`The drum vibrating in mode (${m}, ${n}): amber above rest, sky below, dark on the nodal lines`} />
        </div>
        <div className="space-y-2">
          <svg viewBox={`0 0 ${RW} ${RH}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The pitches of the drum's modes against the harmonics of a string">
            {[1, 2, 3, 4].map((h) => (
              <g key={h}>
                <line x1={rx(h)} x2={rx(h)} y1={28} y2={RH - 22} stroke={INK.exact} strokeOpacity={0.5} strokeDasharray="2 3" />
                <text x={rx(h)} y={RH - 6} textAnchor="middle" fontSize={13} fill={INK.exact}>
                  {h}
                </text>
              </g>
            ))}
            {ALL_MODES.filter((mode) => mode.j / J01 <= maxRatio).map((mode) => {
              const k = ALL_MODES.indexOf(mode);
              const x = rx(mode.j / J01);
              const selected = mode.m === m && mode.n === n;
              const h = what === 'strike' ? 8 + 90 * (weights[k] / heaviest) : 40;
              return (
                <g key={`${mode.m}-${mode.n}`}>
                  <line x1={x} x2={x} y1={RH - 26} y2={RH - 26 - h} stroke={selected ? INK.highlight : INK.spectrum} strokeWidth={selected ? 3 : 2} />
                  {selected && (
                    <text x={x} y={RH - 30 - h} textAnchor="middle" fontSize={13} fill={INK.highlight}>
                      ({mode.m},{mode.n})
                    </text>
                  )}
                </g>
              );
            })}
            <text x={20} y={18} fontSize={13} fill={INK.dim}>
              pitch ÷ lowest pitch
            </text>
          </svg>
          <DemoNote>
            Each sky tick is one drum mode (m, n) with m ≤ {M_MAX} and n ≤ {N_MAX}. The emerald lines mark where a string’s harmonics would be. {what === 'strike' ? 'Tick heights show how strongly the strike excites each mode.' : ''}
          </DemoNote>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(j, 6)} label={`zero j_(${m},${n}) of J_${m}`} />
          <DemoStat value={`× ${fmt(ratio, 3)}`} label="pitch over the lowest mode" />
          <DemoStat value={`${fmt(BASE_HZ * ratio, 0)} Hz`} label={`if the lowest is ${BASE_HZ} Hz`} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="What to hear"
          options={[
            { value: 'mode', label: 'One mode' },
            { value: 'strike', label: 'A strike' },
          ]}
          value={what}
          onValueChange={setWhat}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="m, nodal diameters" value={m} min={0} max={M_MAX} onValueChange={setM} />
          <LabeledSlider label="n, ring number" value={n} min={1} max={N_MAX} onValueChange={setN} />
          <LabeledSlider label="strike distance from centre" value={strikeAt} min={0} max={0.95} step={0.01} displayValue={fmt(strikeAt, 2)} onValueChange={setStrikeAt} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setMoving((v) => !v)}>{moving ? 'Freeze' : 'Let it vibrate'}</ActionButton>
          <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel={what === 'mode' ? 'Hear this mode' : 'Hear the strike'} />
        </div>
        <DemoNote>
          Bessel functions are computed by Miller’s backward recurrence and their zeros by bisection, so j(0,1) = 2.404826 and j(1,1) = 3.831706 come out to 12
          digits. Mode (m, n) is J<sub>m</sub>(j<sub>m,n</sub> r) cos(mθ) and sounds at a pitch proportional to j<sub>m,n</sub>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
