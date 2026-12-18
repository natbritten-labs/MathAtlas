'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { StretchedTube, burgersVortex } from '@/lib/navier-stokes/vortex';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * A tube of spinning fluid pulled out along its axis: it thins and spins faster, e^{γt}, unless
 * viscosity spreads it as fast as the strain squeezes it, when it settles on Burgers' vortex.
 */

const NUS = [0, 0.01, 0.02, 0.05, 0.1, 0.2];
const END = 6;
const FRAMES = 60;
const CELLS = 160;
const R = 4;
type Shape = 'gaussian' | 'disc' | 'ring';
const PROFILE: Record<Shape, (r: number) => number> = {
  gaussian: (r) => Math.exp(-r * r),
  disc: (r) => 1 / (1 + Math.exp((r - 1) * 14)),
  ring: (r) => Math.exp(-((r - 1) ** 2) * 12),
};

interface Frame {
  t: number;
  omega: number[];
  peak: number;
  width: number;
}

function runTube(shape: Shape, gamma: number, nu: number): { frames: Frame[]; circulation: number } {
  const tube = new StretchedTube(CELLS, R, gamma, nu);
  tube.set(PROFILE[shape]);
  const circulation = tube.circulation();
  const frames: Frame[] = [];
  const width = (w: number[]) => {
    // Radius holding half the circulation.
    let acc = 0;
    for (let i = 0; i < w.length; i++) {
      acc += 2 * Math.PI * w[i] * tube.r(i) * tube.dr;
      if (acc >= circulation / 2) return tube.r(i);
    }
    return R;
  };
  for (let k = 0; k <= FRAMES; k++) {
    const t = (END * k) / FRAMES;
    if (nu === 0) {
      // Exact: each ring of fluid keeps its flux, so ω(r, t) = e^{γt} ω₀(r e^{γt/2}).
      const g = Math.exp(gamma * t);
      const omega = Array.from({ length: CELLS }, (_, i) => g * PROFILE[shape](tube.r(i) * Math.sqrt(g)));
      const w0 = width(Array.from({ length: CELLS }, (_, i) => PROFILE[shape](tube.r(i))));
      frames.push({ t, omega, peak: g * (shape === 'disc' ? PROFILE.disc(0) : 1), width: w0 / Math.sqrt(g) });
    } else {
      if (k > 0) tube.advance(t - tube.t);
      const omega = Array.from(tube.omega);
      frames.push({ t, omega, peak: tube.peak(), width: width(omega) });
    }
  }
  return { frames, circulation };
}

export function VortexStretching() {
  const [shape, setShape] = useState<Shape>('gaussian');
  const [gammaTenths, setGammaTenths] = useState(10);
  const [nuIndex, setNuIndex] = useState(2);
  const [frame, setFrame] = useState(0);
  const [running, setRunning] = useState(true);
  const clock = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const gamma = gammaTenths / 10;
  const nu = NUS[nuIndex];
  const run = useMemo(() => runTube(shape, gamma, nu), [shape, gamma, nu]);
  useLoop(box, running, (dt) => {
    clock.current += dt * 12;
    if (clock.current >= 1) {
      const steps = Math.floor(clock.current);
      clock.current -= steps;
      setFrame((f) => {
        if (f + steps >= FRAMES) setRunning(false);
        return Math.min(FRAMES, f + steps);
      });
    }
  });
  const now = run.frames[frame];
  const first = run.frames[0];
  const steady = nu > 0 && gamma > 0 ? burgersVortex(run.circulation, gamma, nu) : null;
  const stretch = Math.exp(gamma * now.t);

  let callout: string;
  if (gamma === 0) callout = nu === 0 ? 'No pull and no viscosity: nothing changes. Turn up the strain to stretch the tube.' : 'With no pull, viscosity spreads the spin outwards and the peak only falls. This is what happens in two dimensions.';
  else if (nu === 0)
    callout = `With no viscosity the tube spins ${fmt(now.peak / first.peak)} times as fast as it did, exactly the factor e^(γt) by which it has been stretched. That grows for ever, but exponentially: reaching infinity would take infinite time. A finite-time singularity needs the strain itself to grow as the vortex strengthens.`;
  else
    callout = `The tube has been stretched ${fmt(stretch)} times, but its peak vorticity is ${fmt(now.peak)}, heading for ${fmt(steady!.peak)}: Burgers’ vortex, where viscosity spreads the spin outwards as fast as the strain sweeps it in. Every starting shape ends there.`;

  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-1 gap-3 p-3 md:grid-cols-[14rem_1fr]" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={240} label="A tube of fluid stretched along its axis, seen from the side.">
          {(w, h) => {
            const half = Math.min(w * 0.4, Math.max(2, (now.width / first.width) * w * 0.17));
            const len = h * 0.42 * Math.min(1, 0.35 + (0.65 * (frame / FRAMES) * gamma) / 1);
            const turns = 6;
            const strength = Math.min(1, 0.35 + Math.log10(1 + now.peak / first.peak) * 0.5);
            const cx = w / 2;
            const cy = h / 2;
            return (
              <>
                {gamma > 0 &&
                  [-1, 1].map((s) => (
                    <g key={s} stroke={INK.negative} strokeWidth={1.6} fill="none">
                      <path d={`M ${cx} ${cy + s * (len + 4)} v ${s * 10} m -4 ${s * -5} l 4 ${s * 5} l 4 ${s * -5}`} />
                      <path d={`M ${cx + s * w * 0.46} ${cy} h ${-s * 16} m ${s * 5} -4 l ${-s * 5} 4 l ${s * 5} 4`} />
                    </g>
                  ))}
                <rect x={cx - half} y={cy - len} width={2 * half} height={2 * len} rx={Math.min(half, 10)} fill={INK.positive} opacity={strength * 0.8} />
                {Array.from({ length: turns }, (_, i) => {
                  const y = cy - len + ((i + 0.5) * 2 * len) / turns;
                  return <path key={i} d={`M ${cx - half} ${y} Q ${cx} ${y + 9} ${cx + half} ${y}`} stroke={INK.background} strokeWidth={1.4} fill="none" opacity={0.8} />;
                })}
                <text x={6} y={14} fontSize={11} fill={INK.dim}>
                  stretched {fmt(stretch)}×
                </text>
              </>
            );
          }}
        </PixelSvg>
        <div className="min-w-0 space-y-3">
          <LineChart
            label="Peak vorticity of the tube against time, on a logarithmic scale."
            series={[
              { points: run.frames.slice(0, frame + 1).map((f) => [f.t, f.peak]), color: INK.positive, label: 'peak vorticity' },
              ...(gamma > 0 ? [{ points: run.frames.map((f) => [f.t, first.peak * Math.exp(gamma * f.t)] as [number, number]), color: INK.exact, dashed: true, label: 'no viscosity' }] : []),
              ...(steady
                ? [
                    {
                      points: [
                        [0, steady.peak],
                        [END, steady.peak],
                      ] as [number, number][],
                      color: INK.energy,
                      dashed: true,
                      label: 'Burgers’ vortex',
                    },
                  ]
                : []),
            ]}
            logY
            xDomain={[0, END]}
            yDomain={[0.01, Math.max(10, Math.min(1e6, Math.exp(gamma * END)))]}
            height={200}
            xLabel="time"
          />
          <LineChart
            label="Vorticity across the tube now."
            series={[
              { points: first.omega.map((v, i) => [((i + 0.5) * R) / CELLS, v]), color: INK.dim, dashed: true, label: 'start' },
              { points: now.omega.map((v, i) => [((i + 0.5) * R) / CELLS, v]), color: INK.positive, label: 'now' },
            ]}
            xDomain={[0, 2.5]}
            yDomain={[0, Math.max(1.1, now.peak * 1.1)]}
            height={180}
            xLabel="distance from the axis"
          />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Starting profile"
          options={[
            { value: 'gaussian', label: 'Smooth core' },
            { value: 'disc', label: 'Solid core' },
            { value: 'ring', label: 'Hollow ring' },
          ]}
          value={shape}
          onValueChange={(s) => {
            setShape(s);
            setFrame(0);
            setRunning(true);
          }}
        />
        <LabeledSlider label="Strain γ (how hard the tube is pulled)" value={gammaTenths} min={0} max={20} displayValue={gamma.toFixed(1)} onValueChange={(v) => setGammaTenths(Math.round(v))} />
        <LabeledSlider label="Viscosity ν" value={nuIndex} min={0} max={NUS.length - 1} displayValue={String(nu)} onValueChange={(v) => setNuIndex(Math.round(v))} />
        <LabeledSlider
          label="Time"
          value={frame}
          min={0}
          max={FRAMES}
          displayValue={now.t.toFixed(1)}
          onValueChange={(v) => {
            setRunning(false);
            setFrame(Math.round(v));
          }}
        />
        <ActionButton
          primary
          onClick={() => {
            if (!running && frame >= FRAMES) setFrame(0);
            setRunning((r) => !r);
          }}
        >
          {running ? 'Pause' : frame >= FRAMES ? 'Run again' : 'Run'}
        </ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(now.peak)} label="Peak vorticity" tone="orange" />
          <DemoStat value={fmt(now.width)} label="Radius holding half the spin" />
          <DemoStat value={steady ? fmt(steady.peak) : '—'} label="Peak of Burgers’ vortex Γγ/(4πν)" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The vorticity equation is solved across the tube on {CELLS} rings with the strain held fixed (with ν = 0 the exact solution is used). The side view is a
          sketch: its width follows the computed radius, its length is not to scale.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
