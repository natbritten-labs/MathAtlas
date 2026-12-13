'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { useLoop } from '@/components/Fourier/shared/kit';
import { colourOf, INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, linePath, makeFrame } from '@/components/Fourier/shared/plot';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { stringAt, stringCoefficients, stringSound, type Excitation } from '@/lib/fourier/strings';

/**
 * A string fixed at both ends, plucked or struck at a point the reader chooses. Its motion is the
 * sum of its modes sin(nπx)cos(nπt); the bars show each mode's size, and the sound plays the
 * same modes as harmonics of one note.
 */

const MODES = 60;
const BARS = 16;
const W = 600;
const H = 220;
const XS = Float64Array.from({ length: 241 }, (_, i) => i / 240);
const F0 = 196; // G3, the lowest string of a violin
const SAMPLE_RATE = 44100;

export function PluckedString() {
  const [kind, setKind] = useState<Excitation>('pluck');
  const [a, setA] = useState(0.2);
  const [upTo, setUpTo] = useState(MODES);
  const [showModes, setShowModes] = useState(false);
  const [t, setT] = useState(0);
  const [moving, setMoving] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);

  const coeffs = useMemo(() => stringCoefficients(kind, a, MODES), [kind, a]);
  const shape = useMemo(() => Float64Array.from(XS, (x) => stringAt(coeffs, kind, x, t, upTo)), [coeffs, kind, t, upTo]);

  useLoop(ref, moving, (dt) => setT((prev) => (prev + dt * 0.35) % 2));

  const scale = kind === 'pluck' ? 1.15 : Math.max(1e-6, ...Array.from({ length: 41 }, (_, i) => Math.abs(stringAt(coeffs, kind, i / 40, 0.5, upTo)))) * 1.3;
  const frame = makeFrame(W, H, [0, 1], [-scale, scale], { left: 14, right: 14, bottom: 14, top: 14 });

  const sizes = Array.from({ length: BARS }, (_, i) => Math.abs(coeffs[i + 1]));
  const biggest = Math.max(1e-12, ...sizes);
  const barFrame = makeFrame(W, 140, [0.4, BARS + 0.6], [0, 1], { left: 34, bottom: 24, top: 12 });
  const barW = ((barFrame.right - barFrame.left) / BARS) * 0.6;
  const silent = sizes.map((s, i) => i + 1).filter((n) => sizes[n - 1] < biggest * 1e-3);

  const position = fmt(a, 2);
  let message: string;
  if (silent.length > 0) {
    message = `Harmonic${silent.length > 1 ? 's' : ''} ${silent.slice(0, 5).join(', ')}${silent.length > 5 ? ', …' : ''} ${silent.length > 1 ? 'are' : 'is'} missing: ${kind === 'pluck' ? 'plucking' : 'striking'} at ${position} puts the string’s ${silent.length > 1 ? 'modes' : 'mode'} ${silent[0]}${silent.length > 1 ? ', …' : ''} at a node, where ${silent.length > 1 ? 'they do' : 'it does'} not move, so ${silent.length > 1 ? 'they get' : 'it gets'} no energy.`;
  } else if (kind === 'pluck') {
    message = `A pluck at ${position} makes a triangle, and its modes shrink like 1/n². ${a < 0.12 ? 'Near the end, many modes get a share: the tone is bright and thin.' : 'Move it to the middle and every even harmonic drops out, for a hollow tone.'}`;
  } else {
    message = 'A narrow hammer gives the string a sudden velocity instead of a shape. Its modes shrink only like 1/n, so a struck string sounds brighter than a plucked one.';
  }
  if (upTo < 6) message += ` Only ${upTo} mode${upTo === 1 ? ' is' : 's are'} drawn, so the kinks are rounded off.`;

  const play = () =>
    sound.play((ctx, out) => playSamples(ctx, out, stringSound(coeffs, F0, 2.5, ctx.sampleRate || SAMPLE_RATE), ctx.sampleRate || SAMPLE_RATE, { onEnded: sound.ended }));

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3 sm:p-4">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The string in violet, with its first modes in faint colours">
          <line x1={frame.x(0)} x2={frame.x(1)} y1={frame.y(0)} y2={frame.y(0)} stroke={INK.grid} />
          {showModes &&
            [1, 2, 3, 4].map((n) => (
              <path
                key={n}
                d={linePath(XS, Float64Array.from(XS, (x) => coeffs[n] * Math.sin(n * Math.PI * x) * (kind === 'pluck' ? Math.cos(n * Math.PI * t) : Math.sin(n * Math.PI * t))), frame)}
                fill="none"
                stroke={colourOf(n)}
                strokeOpacity={0.6}
                strokeWidth={1.2}
              />
            ))}
          <path d={linePath(XS, shape, frame)} fill="none" stroke={INK.signal} strokeWidth={2.6} />
          <line x1={frame.x(a)} x2={frame.x(a)} y1={frame.top} y2={frame.bottom} stroke={INK.highlight} strokeOpacity={0.5} strokeDasharray="3 4" />
          <circle cx={frame.x(0)} cy={frame.y(0)} r={4} fill={INK.text} />
          <circle cx={frame.x(1)} cy={frame.y(0)} r={4} fill={INK.text} />
          <text x={frame.x(a) + 4} y={frame.top + 10} fontSize={10} fill={INK.highlight}>
            {kind === 'pluck' ? 'plucked here' : 'struck here'}
          </text>
        </svg>
        <svg viewBox={`0 0 ${W} 140`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="The size of each harmonic as sky-blue bars">
          <Axes frame={barFrame} xTicks={[1, 4, 8, 12, 16]} yTicks={[]} />
          {sizes.map((s, i) => {
            const h = (s / biggest) * (barFrame.bottom - barFrame.top);
            return <rect key={i} x={barFrame.x(i + 1) - barW / 2} y={barFrame.bottom - h} width={barW} height={Math.max(0, h)} fill={i + 1 <= upTo ? INK.spectrum : INK.muted} />;
          })}
          {silent.map((n) => (
            <text key={n} x={barFrame.x(n)} y={barFrame.bottom - 4} fontSize={10} fill={INK.error} textAnchor="middle">
              ×
            </text>
          ))}
          <text x={barFrame.right - 4} y={barFrame.top + 8} fontSize={10} fill={INK.dim} textAnchor="end">
            harmonic n: size of mode n
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={position} label={kind === 'pluck' ? 'pluck point' : 'strike point'} />
          <DemoStat value={silent.length ? silent.slice(0, 3).join(', ') : 'none'} label="missing harmonics" />
          <DemoStat value={`${F0} Hz`} label="fundamental (G below middle C)" />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="How the string is set going"
          options={[
            { value: 'pluck', label: 'Pluck' },
            { value: 'strike', label: 'Strike' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="where along the string" value={a} min={0.05} max={0.95} step={0.01} displayValue={position} onValueChange={setA} />
          <LabeledSlider label="modes added up" value={upTo} min={1} max={MODES} onValueChange={setUpTo} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setMoving((m) => !m)}>{moving ? 'Freeze' : 'Let it vibrate'}</ActionButton>
          <ToggleButton pressed={showModes} onPressedChange={setShowModes}>
            Show modes 1–4
          </ToggleButton>
          <SoundControls playing={sound.playing} supported={sound.supported} onPlay={play} onStop={sound.stop} playLabel="Hear it" />
        </div>
        <DemoNote>
          Length 1, wave speed 1: mode n is sin(nπx) and swings with period 2/n, so the motion repeats every 2 time units and is shown slowed down. The sound plays
          mode n at n × 196 Hz with strength n|b<sub>n</sub>| (the force on the bridge follows the string’s slope), higher modes fading faster.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
