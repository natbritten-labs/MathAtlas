'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { seededRandom } from '@/lib/fourier/random';
import { Membrane, freeGridFrequency } from '@/lib/waves/membrane';
import { CanvasBox, INK, fmt, label, paintField, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Chladni's experiment, computed. A square sheet with free edges is shaken at its centre at a
 * frequency the reader sets, by solving the two-dimensional wave equation on a grid. Sand is
 * thrown about wherever the sheet moves and settles where it is still. Only at the sheet's own
 * frequencies does the motion build up into a strong standing pattern.
 */

const N = 61;
const GRAINS = 2600;
const DAMPING = 0.003;
const COURANT = 0.5;
const DT = COURANT; // wave speed 1, grid spacing 1
const STEPS_PER_FRAME = 140;
/** Times each grain is kicked per frame. */
const KICKS = 2;
/** Steps run before the sand goes on, so the first picture is already close to steady. */
const WARM_UP = 4000;
/** Typical ω × rms displacement over the whole sheet when the drive sits on a listed resonance. */
const RESONANT_LEVEL = 0.16;

/** Natural angular frequencies of the grid with free edges that the centre can drive (m, n even). */
function gridResonances(): { m: number; n: number; omega: number }[] {
  const out: { m: number; n: number; omega: number }[] = [];
  for (let m = 0; m <= 12; m += 2)
    for (let n = m; n <= 12; n += 2) {
      if (m === 0 && n === 0) continue;
      out.push({ m, n, omega: freeGridFrequency(m, n, N, N, DT) });
    }
  return out.sort((a, b) => a.omega - b.omega).slice(0, 8);
}

export function DrivenPlateDemo() {
  const resonances = useMemo(gridResonances, []);
  const [omega, setOmega] = useState(() => Number(resonances[2].omega.toFixed(4)));
  const [running, setRunning] = useState(true);
  const [showMotion, setShowMotion] = useState(false);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef<{ m: Membrane; ema: Float32Array; sand: Float32Array; rand: () => number } | null>(null);

  const build = (w: number) => {
    const m = new Membrane({ nx: N, ny: N, edge: 'free', courant: COURANT, damping: DAMPING });
    m.sources = [{ x: (N - 1) / 2, y: (N - 1) / 2, omega: w, amplitude: 1, soft: true }];
    const rand = seededRandom(11);
    const sand = new Float32Array(2 * GRAINS);
    for (let i = 0; i < GRAINS; i++) {
      sand[2 * i] = rand() * (N - 1);
      sand[2 * i + 1] = rand() * (N - 1);
    }
    for (let k = 0; k < WARM_UP; k++) {
      if (k === WARM_UP - 1000) m.resetAverage();
      m.step();
    }
    sim.current = { m, ema: Float32Array.from(m.meanSquare), sand, rand };
  };
  if (!sim.current) build(omega);
  /** Retune the shaker and leave the sand where it is, as an experimenter would. */
  const tune = (w: number) => {
    setOmega(w);
    sim.current!.m.sources[0].omega = w;
  };

  useSimLoop(
    () => {
      const s = sim.current!;
      const { m, ema } = s;
      for (let k = 0; k < STEPS_PER_FRAME; k++) {
        m.step();
        const u = m.u;
        for (let j = 0; j < ema.length; j++) ema[j] += (u[j] * u[j] - ema[j]) * 0.002;
      }
      // Sand: each grain jumps by an amount proportional to the local shaking (speed ∝ ω × rms).
      const mobility = (2.2 * m.sources[0].omega) / RESONANT_LEVEL;
      const { sand, rand } = s;
      for (let g = 0; g < KICKS * GRAINS; g++) {
        const i = g % GRAINS;
        const x = sand[2 * i];
        const y = sand[2 * i + 1];
        const k = Math.round(y) * N + Math.round(x);
        const jump = Math.min(4, mobility * Math.sqrt(ema[k]));
        sand[2 * i] = Math.min(N - 1, Math.max(0, x + (rand() - 0.5) * jump));
        sand[2 * i + 1] = Math.min(N - 1, Math.max(0, y + (rand() - 0.5) * jump));
      }
      redraw();
    },
    running,
    box,
  );

  const s = sim.current!;
  let rms = 0;
  for (let j = 0; j < s.ema.length; j++) rms += s.ema[j];
  rms = Math.sqrt(rms / s.ema.length);
  const level = (rms * omega) / RESONANT_LEVEL;
  const nearest = resonances.reduce((best, r) => (Math.abs(r.omega - omega) < Math.abs(best.omega - omega) ? r : best), resonances[0]);
  const onResonance = Math.abs(nearest.omega - omega) / nearest.omega < 0.006;

  const ref = useCanvas(
    (ctx, width, height) => {
      const size = Math.min(width - 20, height - 20);
      const x0 = (width - size) / 2;
      const y0 = (height - size) / 2;
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(x0, y0, size, size);
      if (showMotion) {
        const field = new Float32Array(s.ema.length);
        let max = 1e-12;
        for (let j = 0; j < field.length; j++) max = Math.max(max, s.ema[j]);
        for (let j = 0; j < field.length; j++) field[j] = Math.sqrt(s.ema[j] / max);
        paintField(ctx, field, N, N, { x: x0, y: y0, w: size, h: size }, 1, undefined, 'magnitude');
      }
      ctx.fillStyle = '#f5e6c8';
      const scale = size / (N - 1);
      for (let i = 0; i < GRAINS; i++) ctx.fillRect(x0 + s.sand[2 * i] * scale - 0.8, y0 + s.sand[2 * i + 1] * scale - 0.8, 1.6, 1.6);
      ctx.fillStyle = INK.drive;
      ctx.beginPath();
      ctx.arc(x0 + size / 2, y0 + size / 2, 4, 0, 2 * Math.PI);
      ctx.fill();
      label(ctx, 'shaker', x0 + size / 2 + 8, y0 + size / 2 - 8, INK.drive);
    },
    [tick, showMotion],
  );

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} className="h-[340px] w-full" role="img" aria-label={`A square sheet covered in sand, shaken at its centre at frequency ${fmt(omega, 3)}`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => build(omega)}>Fresh sand</ActionButton>
          <ToggleButton pressed={showMotion} onPressedChange={setShowMotion}>
            Show how much each point moves
          </ToggleButton>
        </div>
        <LabeledSlider
          label="Shaking frequency"
          value={omega}
          displayValue={fmt(omega, 4)}
          min={0.08}
          max={0.42}
          step={0.0005}
          onValueChange={tune}
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>The sheet’s own frequencies:</span>
          {resonances.map((r) => (
            <ActionButton
              key={`${r.m}-${r.n}`}
              onClick={() => tune(Number(r.omega.toFixed(4)))}
            >
              {fmt(r.omega, 3)}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(100 * level, 0)}%`} label="shaking, as a share of a resonant level" tone={onResonance ? 'amber' : undefined} />
          <DemoStat value={`(${nearest.m}, ${nearest.n})`} label="nearest natural mode (m, n)" tone="teal" />
        </div>
        <DemoCallout>
          {onResonance ? (
            <>
              On a natural frequency: the sheet’s motion builds up into a standing wave and the sand drains off the moving parts into lines that stay still, the nodal lines of
              the mode (m, n) = ({nearest.m}, {nearest.n}){nearest.m !== nearest.n && ' added to its mirror image'}. Try the other natural frequencies.
            </>
          ) : (
            <>
              Between natural frequencies the sheet responds more weakly and as a blend of shapes, so the sand drifts without settling into clean lines. Move the frequency
              slowly towards one of the natural frequencies and watch the shaking climb.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          A {N} × {N} grid with free edges, stepped by finite differences ({STEPS_PER_FRAME} steps a frame, Courant number {COURANT}), light damping ({DAMPING} per time
          unit), and a sinusoidal force on the centre point. Units: grid spacing 1, wave speed 1. This is a membrane rather than a stiff plate (the plate equation has fourth derivatives and different frequencies),
          but the physics of Chladni’s figures is the same: sand collects on the nodal lines of the mode being driven. The listed frequencies are the grid’s exact natural frequencies for
          the modes cos(mπx/L) cos(nπy/L) with m and n even, the only ones a shaker at the centre can start.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
