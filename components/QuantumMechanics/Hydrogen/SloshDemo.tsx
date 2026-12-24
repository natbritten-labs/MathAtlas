'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { averagePosition, beatRate } from '@/lib/quantum-mechanics/cloud';
import { dipoleAllowed, emissionRate, energy, type Orbital } from '@/lib/quantum-mechanics/hydrogen';
import { photonWavelength } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, PhaseKey, PlayButtons, disc, drawAxes, drawCurve, fmt, line, makePlot, sci, useCanvas, useSimLoop } from '../shared/kit';
import { MathText } from '@/components/shared/MathText';
import { OrbitalView } from '../shared/OrbitalView';
import type { View } from '../shared/Turntable';

/** Two states of hydrogen at once: the charge sways, and a swaying charge shines. */

type Pair = '1s2p' | '1s2p+' | '1s2s' | '1s3d' | '2p3d';
const S = (n: number, l: number, m: number): Orbital => ({ n, l, m, real: false });
const PAIRS: Record<Pair, { label: string; a: Orbital; b: Orbital }> = {
  '1s2p': { label: '1s and 2p', a: S(1, 0, 0), b: S(2, 1, 0) },
  '1s2p+': { label: '1s and 2p, m = 1', a: S(1, 0, 0), b: S(2, 1, 1) },
  '1s2s': { label: '1s and 2s', a: S(1, 0, 0), b: S(2, 0, 0) },
  '1s3d': { label: '1s and 3d', a: S(1, 0, 0), b: S(3, 2, 0) },
  '2p3d': { label: '2p and 3d', a: S(2, 1, 0), b: S(3, 2, 0) },
};
const LETTER = ['s', 'p', 'd'];

export function SloshDemo() {
  const [pair, setPair] = useState<Pair>('1s2p');
  const [share, setShare] = useState(0.5);
  const [angle, setAngle] = useState(0.4);
  const [running, setRunning] = useState(true);
  const [cut, setCut] = useState(false);
  const [view, setView] = useState<View>({ turn: 0.4, tilt: 0.35 });
  const box = useRef<HTMLDivElement>(null);
  const { a, b } = PAIRS[pair];
  // One sway in four seconds.
  useSimLoop((dt) => setAngle((t) => t + (Math.min(dt, 0.05) * Math.PI) / 2), running, box);
  const weights = useMemo((): [number, number, number, number] => {
    const [p, q] = [Math.sqrt(1 - share), Math.sqrt(share)];
    // Only the difference of the phases shows; share the turning between them.
    return [p * Math.cos(angle / 2), p * Math.sin(angle / 2), q * Math.cos(angle / 2), -q * Math.sin(angle / 2)];
  }, [share, angle]);
  const mean = useMemo(() => averagePosition(a, b, share, angle), [a, b, share, angle]);
  const start = useMemo(() => averagePosition(a, b, share, 0), [a, b, share]);
  const reach = Math.hypot(...start);
  const allowed = dipoleAllowed(a, b);
  const gap = energy(b.n) - energy(a.n);
  const period = (2 * Math.PI) / beatRate(a, b);
  const rate = emissionRate(b.n, b.l, a.n, a.l);
  const mixed = share > 0 && share < 1;
  const name = (o: Orbital) => `${o.n}${LETTER[o.l]}`;

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = makePlot(w, h, [0, 3], [-1.15, 1.15], { left: 52, right: 14, top: 10, bottom: 40 });
      drawAxes(ctx, p, [0, 1, 2, 3], [-1, 0, 1], { xLabel: `time (sways of ${fmt(period, 2)} fs)`, yLabel: 'average (a₀)', fmtY: (v) => (v < 0 ? `−${-v}` : String(v)) });
      const along = b.m === a.m ? 2 : 0;
      drawCurve(ctx, p, Array.from({ length: 241 }, (_, i): [number, number] => {
        const t = (i / 240) * 3;
        return [t, start[along] * Math.cos(2 * Math.PI * t)];
      }), INK.prob, 2);
      const now = (angle / (2 * Math.PI)) % 3;
      line(ctx, p.x(now), p.top, p.x(now), p.top + p.height, INK.muted, 1, [4, 4]);
      disc(ctx, p.x(now), p.y(mean[along]), 5, '#ffffff');
    },
    [angle, start, mean, period, a, b],
  );

  return (
    <DemoFrame>
      <div ref={box} className="bg-[#0a0a1a]">
        <OrbitalView a={a} b={b} weights={weights} view={view} onView={setView} cut={cut} mark={mixed && allowed ? mean : undefined} name={`Hydrogen with ${name(a)} and ${name(b)} mixed; ${allowed && mixed ? 'its charge sways' : 'its average charge stays centred'}`} />
        <CanvasBox>
          <canvas ref={ref} className="h-[150px] w-full" role="img" aria-label={`Average position against time, swaying by ${fmt(reach, 2)} Bohr radii`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Pair of states" options={(Object.keys(PAIRS) as Pair[]).map((k) => ({ value: k, label: PAIRS[k].label }))} value={pair} onValueChange={setPair} />
        <div className="flex flex-wrap items-center gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ToggleButton pressed={cut} onPressedChange={setCut}>
            Cut it in half
          </ToggleButton>
        </div>
        <LabeledSlider label={`Share of ${name(b)}`} value={share} displayValue={`${fmt(share * 100, 0)}%`} min={0} max={1} step={0.05} onValueChange={setShare} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(period, 2)} fs`} label="one sway" />
          <DemoStat value={`${fmt(photonWavelength(gap), 0)} nm`} label="light with that rhythm" />
          <DemoStat value={rate > 0 ? <MathText>{`${sci(1e9 / rate, 1)} ns`}</MathText> : 'none'} label={`mean life of ${name(b)} before jumping to ${name(a)}`} />
        </div>
        <DemoCallout>
          {!mixed ? (
            <>One state alone: the cloud is perfectly still. An atom in a single level has nothing swaying, which is why it does not radiate its energy away as an orbiting charge would.</>
          ) : allowed ? (
            <>
              The cloud {b.m === a.m ? 'sways to and fro' : 'swings round the axis'}, and its average with it, by up to {fmt(reach, 2)} Bohr radii. A swaying charge drives light of the same rhythm: {fmt(photonWavelength(gap), 0)} nm, the very wavelength of the jump from {name(b)} to {name(a)}.
            </>
          ) : (
            <>
              The cloud {pair === '1s2s' ? 'breathes in and out' : 'pulses, longer and then flatter'}, but its average never leaves the nucleus. With no swaying charge this pair hardly shines. Such a jump is called forbidden, and it happens much more slowly, in other ways.
            </>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey />
          <Key colour="#ffffff" dot>average position</Key>
          <Key colour={INK.prob}>average {b.m === a.m ? 'along z' : 'along x'}</Key>
        </Legend>
        <DemoNote>The motion is slowed about {fmt(4 / (period * 1e-15) / 1e15, 0)} thousand million million times. The light itself is not simulated. Lifetimes are computed from the same waves and count only the jump named. a₀ is the Bohr radius, 0.053 nm.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
