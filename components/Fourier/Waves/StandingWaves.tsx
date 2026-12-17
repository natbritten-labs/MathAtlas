'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/Fourier/shared/palette';
import { Axes, fmt, functionPath, makeFrame } from '@/components/Fourier/shared/plot';
import { useLoop } from '@/components/Fourier/shared/kit';
import { leftWave, nodesAndAntinodes, rightWave, standingEnvelope, standingWaveRatio, twoWaves, type Travelling } from '@/lib/fourier/waves';

/**
 * A wave travelling right and one travelling left, and their sum. With equal amplitudes the sum
 * stops travelling: it swings in place between fixed nodes. On a string tied at both ends that is
 * forced, and only wavelengths that fit a whole number of half-waves survive.
 */

type Mode = 'open' | 'string';
const LENGTH = 6;
const W = 600;
const H = 256;

export function StandingWaves() {
  const [mode, setMode] = useState<Mode>('open');
  const [reflected, setReflected] = useState(0.6);
  const [wavelength, setWavelength] = useState(2.4);
  const [phaseDeg, setPhaseDeg] = useState(0);
  const [harmonic, setHarmonic] = useState(3);
  const [running, setRunning] = useState(true);
  const [t, setT] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useLoop(ref, running, (dt) => setT((x) => (x + dt * 0.5) % 1000));

  const isString = mode === 'string';
  const lambda = isString ? (2 * LENGTH) / harmonic : wavelength;
  const k = (2 * Math.PI) / lambda;
  const w: Travelling = {
    right: 1,
    left: isString ? 1 : reflected,
    k,
    omega: 2 * Math.PI,
    // A fixed end at x = 0 needs the two waves to cancel there: φ = 0 in this convention.
    phase: isString ? 0 : (phaseDeg * Math.PI) / 180,
  };
  const frame = makeFrame(W, H, [0, LENGTH], [-2.2, 2.2], { left: 40, top: 26, bottom: 34 });
  // With no leftward wave every point swings equally, so there are no near-nodes to mark.
  const { nodes, antinodes } = w.left === 0 ? { nodes: [], antinodes: [] } : nodesAndAntinodes(w, 0, LENGTH);
  const exactNodes = w.left === w.right;
  const swr = standingWaveRatio(w.right, w.left);
  const minSwing = Math.abs(w.right - w.left);

  let message: string;
  if (isString)
    message = `Tied at both ends, the string must have a node at each end, so a whole number of half-wavelengths has to fit: λ = 2L/n. This is harmonic ${harmonic}, with ${harmonic + 1} nodes and ${harmonic} loops. Its frequency is ${harmonic} times the fundamental's, which is why a string's overtones are harmonics.`;
  else if (w.left === 0) message = 'Only the rightward wave: every point swings by the same amount, 1, and the pattern slides along. There are no nodes.';
  else if (exactNodes)
    message = `Equal amplitudes: the sum is 2 sin(kx + φ/2) cos(ωt + φ/2), a shape that swings in place. The green nodes never move, and they sit half a wavelength apart (${fmt(lambda / 2, 2)}). Nothing is travelling any more.`;
  else
    message = `The leftward wave is ${fmt(w.left, 2)} as strong. Points swing between ${fmt(minSwing, 2)} at the near-nodes and ${fmt(w.right + w.left, 2)} at the antinodes: a standing wave ratio of ${fmt(swr, 2)}. Part of the pattern travels and part stands. Push the reflection to 1 to make true nodes.`;

  const envelope = (x: number) => standingEnvelope(w, x);

  return (
    <DemoFrame>
      <div ref={ref} className="p-4">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block rounded" style={{ background: INK.background }} role="img" aria-label="Two travelling waves and their sum, with its envelope, nodes and antinodes">
          {/* The 0 label is left off: a node at x = 0 sits right on it. */}
          <Axes frame={frame} xTicks={[0, 1, 2, 3, 4, 5, 6]} yTicks={[-2, -1, 0, 1, 2]} formatY={(v) => (v === 0 ? '' : fmt(v, 0))} />
          <text x={frame.right} y={frame.bottom + 28} fontSize={10} fill={INK.dim} textAnchor="end">
            position x
          </text>
          <path d={functionPath(envelope, frame, 400)} fill="none" stroke={INK.exact} strokeDasharray="5 3" strokeOpacity={0.8} />
          <path d={functionPath((x) => -envelope(x), frame, 400)} fill="none" stroke={INK.exact} strokeDasharray="5 3" strokeOpacity={0.8} />
          <path d={functionPath((x) => rightWave(w, x, t), frame, 400)} fill="none" stroke={INK.signal} strokeWidth={1.4} strokeOpacity={0.75} />
          <path d={functionPath((x) => leftWave(w, x, t), frame, 400)} fill="none" stroke={INK.approx} strokeWidth={1.4} strokeOpacity={0.75} />
          <path d={functionPath((x) => twoWaves(w, x, t), frame, 400)} fill="none" stroke={INK.text} strokeWidth={2.4} />
          {nodes.map((x) => (
            <circle key={`n${x}`} cx={frame.x(x)} cy={frame.y(0)} r={4.5} fill={exactNodes ? INK.exact : 'none'} stroke={INK.exact} />
          ))}
          {antinodes.map((x) => (
            <line key={`a${x}`} x1={frame.x(x)} x2={frame.x(x)} y1={frame.y(envelope(x))} y2={frame.y(-envelope(x))} stroke={INK.highlight} strokeOpacity={0.25} />
          ))}
          {isString && (
            <>
              <rect x={frame.x(0) - 4} y={frame.top} width={4} height={frame.bottom - frame.top} fill={INK.muted} />
              <rect x={frame.x(LENGTH)} y={frame.top} width={4} height={frame.bottom - frame.top} fill={INK.muted} />
            </>
          )}
          <text x={W - 12} y={18} fontSize={11} fill={INK.dim} textAnchor="end">
            <tspan fill={INK.signal}>→ rightward</tspan> + <tspan fill={INK.approx}>← leftward</tspan> = <tspan fill={INK.text}>sum</tspan>
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={exactNodes ? nodes.length : 0} label="true nodes" />
          <DemoStat value={Number.isFinite(swr) ? fmt(swr, 2) : '∞'} label="standing wave ratio" />
          <DemoStat value={fmt(lambda, 2)} label="wavelength λ" />
        </div>
        <DemoCallout tone={exactNodes ? 'emerald' : undefined}>{message}</DemoCallout>
        <OptionGroup
          aria-label="Setting"
          options={[
            { value: 'open', label: 'Open line' },
            { value: 'string', label: 'String tied at both ends' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {isString ? (
            <LabeledSlider label="harmonic n" value={harmonic} min={1} max={8} onValueChange={setHarmonic} />
          ) : (
            <>
              <LabeledSlider label="strength of the leftward wave" value={reflected} min={0} max={1} step={0.05} onValueChange={setReflected} displayValue={fmt(reflected, 2)} />
              <LabeledSlider label="wavelength" value={wavelength} min={0.6} max={6} step={0.1} onValueChange={setWavelength} displayValue={fmt(wavelength, 1)} />
              <LabeledSlider label="phase of the leftward wave" value={phaseDeg} min={-180} max={180} step={5} onValueChange={setPhaseDeg} displayValue={`${phaseDeg}°`} />
            </>
          )}
        </div>
        <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
        <DemoNote>
          The waves are sin(kx − ωt) and B sin(kx + ωt + φ). The dashed envelope is the largest swing at each point, √(1 + B² − 2B cos(2kx + φ)), and the
          green circles are where it is smallest, solved for exactly (filled when they are true nodes). The animation pauses when scrolled away.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
