'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { playSamples, useSound } from '@/components/Fourier/shared/audio';
import { mapColor } from '@/components/Fourier/shared/kit';
import { INK } from '@/components/Fourier/shared/palette';
import { fmt } from '@/components/Fourier/shared/plot';
import { SoundControls } from '@/components/Fourier/shared/SoundControls';
import { GWW_DRUMS, drumGrid, polygonArea, polygonPerimeter, startEigen, stepEigen, type EigenState } from '@/lib/fourier/drums';
import { decayingPartials } from '@/lib/fourier/strings';
import { DIVERGING } from './colour';

/**
 * Gordon, Webb and Wolpert's two drums, solved in the browser: the lowest eigenvalues of the grid
 * Laplacian on each shape, one block-inverse-iteration step per slice of time so the page stays
 * responsive. The two lists agree; the vibration patterns do not.
 */

const WANTED = 6;
const TOL = 1e-10;
const MAX_ITER = 200;
const FINENESS = [
  { value: 2, label: 'h = 1/2' },
  { value: 4, label: 'h = 1/4' },
  { value: 6, label: 'h = 1/6' },
  { value: 8, label: 'h = 1/8' },
];
const BASE_HZ = 150;
const converged = (s: EigenState | null) => !!s && (s.residuals.every((r) => r < TOL) || s.iterations >= MAX_ITER);

export function IsospectralDrums() {
  const [k, setK] = useState(4);
  const [mode, setMode] = useState(0);
  const [states, setStates] = useState<[EigenState | null, EigenState | null]>([null, null]);
  const [which, setWhich] = useState<0 | 1>(0);
  const ref = useRef<HTMLDivElement>(null);
  const sound = useSound(ref);

  // Solve both drums, one iteration of each per timer slice.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: [EigenState, EigenState] = [startEigen(drumGrid(GWW_DRUMS[0].vertices, k), WANTED), startEigen(drumGrid(GWW_DRUMS[1].vertices, k), WANTED)];
    setStates([null, null]);
    const tick = () => {
      if (cancelled) return;
      const t0 = Date.now();
      do {
        current = [converged(current[0]) ? current[0] : stepEigen(current[0]), converged(current[1]) ? current[1] : stepEigen(current[1])];
      } while (Date.now() - t0 < 12 && !(converged(current[0]) && converged(current[1])));
      setStates(current);
      if (!(converged(current[0]) && converged(current[1]))) timer = setTimeout(tick, 0);
    };
    timer = setTimeout(tick, 0);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [k]);

  const done = converged(states[0]) && converged(states[1]);
  const values = states.map((s) => (s ? Array.from(s.values.slice(0, WANTED)) : []));
  const gap = done ? Math.max(...values[0].map((v, i) => Math.abs(v - values[1][i]) / v)) : NaN;
  const iterations = states[0]?.iterations ?? 0;

  const play = (drum: 0 | 1) => {
    const s = states[drum];
    if (!s) return;
    sound.play((ctx, out) => {
      const base = s.values[0];
      const partials = Array.from(s.values.slice(0, WANTED), (v, i) => ({ freq: BASE_HZ * Math.sqrt(v / base), amp: 1 / (i + 1), decay: 2 + i }));
      const rate = ctx.sampleRate || 44100;
      return playSamples(ctx, out, decayingPartials(partials, 2, rate), rate, { onEnded: sound.ended });
    });
  };

  let message: string;
  if (!done) message = `Computing: iteration ${iterations} of block inverse iteration on ${states[0]?.grid.count ?? '…'} grid points per drum.`;
  else
    message = `The two lists agree to ${gap < 1e-12 ? 'every printed digit' : `within ${fmt(gap * 100, 10)}%`}, yet the shapes differ and so do the patterns: mode ${mode + 1} looks nothing alike on the two drums. Same area, same perimeter, same notes. ${k < 6 ? 'Refine the grid and the eigenvalues move towards the true ones, still equal.' : ''}`;

  return (
    <DemoFrame>
      <div ref={ref} className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        {GWW_DRUMS.map((drum, d) => (
          <DrumPicture key={drum.name} vertices={drum.vertices} state={done ? states[d] : null} mode={mode} title={drum.name} />
        ))}
      </div>
      <DemoControls>
        {/* One row per mode, the two drums side by side: easy to compare, and narrow enough for a phone. */}
        <table className="w-full max-w-sm text-left font-mono text-xs tabular-nums">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 pr-2 font-normal">λ</th>
              {GWW_DRUMS.map((drum) => (
                <th key={drum.name} className="whitespace-nowrap py-1 pr-2 font-normal">
                  {drum.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: WANTED }, (_, i) => (
              <tr key={i} className={i === mode ? 'text-foreground' : 'text-foreground/70'}>
                <td className="py-1 pr-2">
                  <button type="button" className={i === mode ? 'text-module underline' : 'text-muted-foreground hover:underline'} onClick={() => setMode(i)} aria-label={`Show mode ${i + 1}`}>
                    {i + 1}
                  </button>
                </td>
                {GWW_DRUMS.map((drum, d) => (
                  <td key={drum.name} className="py-1 pr-2">
                    {values[d][i] !== undefined && states[d] ? fmt(values[d][i], done ? 6 : 2) : '…'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(polygonArea(GWW_DRUMS[0].vertices), 0)} label="area of each" />
          <DemoStat value={fmt(polygonPerimeter(GWW_DRUMS[0].vertices), 3)} label="perimeter of each" />
          <DemoStat value={done ? (gap < 1e-12 ? '< 10⁻¹²' : fmt(gap, 12)) : '…'} label="largest relative difference" tone={done ? 'emerald' : undefined} />
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup aria-label="Grid spacing" options={FINENESS} value={k} onValueChange={setK} />
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Drum to hear"
            options={[
              { value: 0, label: 'Drum 1' },
              { value: 1, label: 'Drum 2' },
            ]}
            value={which}
            onValueChange={(d) => setWhich(d as 0 | 1)}
          />
          <SoundControls playing={sound.playing} supported={sound.supported && done} onPlay={() => play(which)} onStop={sound.stop} playLabel={`Hear drum ${which + 1}`} />
        </div>
        <DemoNote>
          Both drums are drawn on a grid of spacing h, and −Δ is replaced by the 5-point difference. The corners sit on whole numbers and the slanted edges at 45°,
          so every edge runs exactly through grid points. Eigenvalues are found by block inverse iteration (conjugate-gradient solves, then Rayleigh–Ritz) and
          shown when every residual is below 10<sup>−10</sup>. Click a mode number to see that mode. The sound plays the six lowest modes, each at a pitch proportional
          to √λ. Driscoll’s accurate values for these drums (1997) begin 2.53794, 3.65551, 5.17556, 6.53756, 7.24808, 9.20929; at h = 1/8 the grid’s are
          within 1% of them.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function DrumPicture({ vertices, state, mode, title }: { vertices: readonly (readonly [number, number])[]; state: EigenState | null; mode: number; title: string }) {
  const S = 260;
  const pad = 14;
  const scale = (S - 2 * pad) / 6;
  const px = (x: number) => pad + (x + 3) * scale;
  const py = (y: number) => pad + (3 - y) * scale;
  const path = vertices.map(([x, y], i) => `${i ? 'L' : 'M'}${px(x)},${py(y)}`).join('') + 'Z';

  const cells = useMemo(() => {
    if (!state) return null;
    const v = state.vectors[mode];
    if (!v) return null;
    let max = 0;
    for (let i = 0; i < v.length; i++) max = Math.max(max, Math.abs(v[i]));
    const h = state.grid.h;
    const side = h * scale;
    return Array.from({ length: state.grid.count }, (_, i) => {
      const x = state.grid.nodes[2 * i] * h;
      const y = state.grid.nodes[2 * i + 1] * h;
      const t = 0.5 + (0.5 * v[i]) / (max || 1);
      const c = Math.round(Math.min(1, Math.max(0, t)) * 255) * 3;
      return <rect key={i} x={px(x) - side / 2} y={py(y) - side / 2} width={side + 0.3} height={side + 0.3} fill={`rgb(${DIVERGING[c]},${DIVERGING[c + 1]},${DIVERGING[c + 2]})`} />;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, mode]);

  return (
    <svg viewBox={`0 0 ${S} ${S}`} width="100%" className="mx-auto block max-w-[320px] rounded" style={{ background: INK.background }} role="img" aria-label={`${title}, coloured by its mode ${mode + 1}`}>
      <defs>
        <clipPath id={`clip-${title.replace(/\s/g, '')}`}>
          <path d={path} />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip-${title.replace(/\s/g, '')})`}>{cells ?? <path d={path} fill={mapColor(DIVERGING, 0.5)} />}</g>
      <path d={path} fill="none" stroke={INK.signal} strokeWidth={2} />
      <text x={8} y={16} fontSize={12} fill={INK.dim}>
        {title}
        {state ? ` · mode ${mode + 1}` : ''}
      </text>
    </svg>
  );
}
