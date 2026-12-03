'use client';

import React, { useRef, useEffect, useMemo, useState } from 'react';
import { createFiberSampler, type AmoebaTerm } from '@/lib/beautiful-varieties/tropical';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Preset {
  name: string;
  /** Exponents (i, j) of the monomials; coefficients are user-adjustable moduli. */
  support: { i: number; j: number }[];
  /** Default coefficient moduli (as log10, matching the sliders). */
  defaults: number[];
  hint: string;
}

const PRESETS: Preset[] = [
  {
    name: 'Line: 1 + x + y',
    support: [
      { i: 0, j: 0 },
      { i: 1, j: 0 },
      { i: 0, j: 1 },
    ],
    defaults: [0, 0, 0],
    hint: 'Three tentacles — west, south, and northeast — dual to the three edges of the Newton triangle.',
  },
  {
    name: 'Conic (full degree 2)',
    support: [
      { i: 0, j: 0 },
      { i: 1, j: 0 },
      { i: 0, j: 1 },
      { i: 2, j: 0 },
      { i: 1, j: 1 },
      { i: 0, j: 2 },
    ],
    defaults: [0, 0.5, 0.5, 0, 0, 0],
    hint: 'Two tentacles per direction. Crank up the xy coefficient and a channel opens between the two northeast tentacles — the degree-2 triangle has no interior lattice points, so a conic amoeba never has a bounded hole.',
  },
  {
    name: 'Cubic: 1 + x³ + y³ + c·xy',
    support: [
      { i: 0, j: 0 },
      { i: 3, j: 0 },
      { i: 0, j: 3 },
      { i: 1, j: 1 },
    ],
    defaults: [0, 0, 0, 1.1],
    hint: 'With a large xy coefficient the amoeba develops a hole around the origin of the log plane.',
  },
];

const CANVAS_SIZE = 560;
const GRID = 220;
const RANGE = 6; // (u, v) in [-RANGE, RANGE]^2
const PHASE_STEPS = 20;

function monomialLabel(i: number, j: number): string {
  if (i === 0 && j === 0) return '1';
  const sup = (n: number) => (n === 2 ? '²' : n === 3 ? '³' : '');
  const xPart = i === 0 ? '' : `x${sup(i)}`;
  const yPart = j === 0 ? '' : `y${sup(j)}`;
  return `${xPart}${yPart}`;
}

export function AmoebaPlotter({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  // Coefficient moduli stored as log10 so sliders feel uniform across scales.
  const [logCoeffs, setLogCoeffs] = useState<number[]>(PRESETS[0].defaults);

  const preset = PRESETS[presetIdx];

  const terms: AmoebaTerm[] = useMemo(
    () =>
      preset.support.map((m, k) => ({
        i: m.i,
        j: m.j,
        a: Math.pow(10, logCoeffs[k] ?? 0),
      })),
    [preset, logCoeffs]
  );

  const selectPreset = (idx: number) => {
    setPresetIdx(idx);
    setLogCoeffs(PRESETS[idx].defaults);
  };

  // Debounced recompute: sample the log plane, classify each cell by
  // lopsidedness (certified outside) then phase sampling (membership).
  useEffect(() => {
    const timer = setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sampler = createFiberSampler(terms, PHASE_STEPS);
      const img = new ImageData(GRID, GRID);
      const data = img.data;
      const n = terms.length;

      for (let gy = 0; gy < GRID; gy++) {
        const v = RANGE - ((gy + 0.5) / GRID) * (2 * RANGE);
        for (let gx = 0; gx < GRID; gx++) {
          const u = -RANGE + ((gx + 0.5) / GRID) * (2 * RANGE);

          // Lopsidedness: one dominant monomial ⇒ certifiably outside.
          let sum = 0;
          let max = 0;
          for (let k = 0; k < n; k++) {
            const m = terms[k].a * Math.exp(terms[k].i * u + terms[k].j * v);
            sum += m;
            if (m > max) max = m;
          }
          let t = 0;
          if (max <= sum - max) {
            // Not lopsided: check the fiber for an (approximate) zero.
            const ratio = sampler(u, v);
            t = Math.max(0.14, Math.min(1, 1 - ratio / 0.45));
            t = Math.pow(t, 0.8);
          }

          const idx = (gy * GRID + gx) * 4;
          // Fuchsia gradient over the dark background.
          data[idx] = Math.round(10 + (232 - 10) * t);
          data[idx + 1] = Math.round(10 + (121 - 10) * t);
          data[idx + 2] = Math.round(26 + (249 - 26) * t);
          data[idx + 3] = 255;
        }
      }

      const off = document.createElement('canvas');
      off.width = GRID;
      off.height = GRID;
      off.getContext('2d')!.putImageData(img, 0, 0);

      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Axes through the origin of the log plane.
      const mid = CANVAS_SIZE / 2;
      ctx.strokeStyle = '#47556955';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, mid);
      ctx.lineTo(CANVAS_SIZE, mid);
      ctx.moveTo(mid, 0);
      ctx.lineTo(mid, CANVAS_SIZE);
      ctx.stroke();

      ctx.font = '12px monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('log|x|', CANVAS_SIZE - 52, mid - 8);
      ctx.fillText('log|y|', mid + 8, 16);
      ctx.fillStyle = '#64748b';
      ctx.fillText(`${-RANGE}`, 4, mid + 14);
      ctx.fillText(`${RANGE}`, CANVAS_SIZE - 18, mid + 14);
    }, 150);
    return () => clearTimeout(timer);
  }, [terms]);

  const polyString = terms
    .map((t, k) => {
      const coeff = t.a >= 10 ? t.a.toFixed(0) : t.a.toFixed(1);
      const mono = monomialLabel(preset.support[k].i, preset.support[k].j);
      if (mono === '1') return coeff;
      return coeff === '1.0' ? mono : `${coeff}${mono}`;
    })
    .join(' + ');

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p, idx) => (
          <ToggleButton
            pressed={idx === presetIdx}
            onPressedChange={() => selectPreset(idx)}
            size="default"
            key={p.name}
          >
            {p.name}
          </ToggleButton>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
        {preset.support.map((m, k) => (
          <div key={`${m.i}-${m.j}`}>
            <label className="block text-xs font-medium text-muted-foreground mb-0.5">
              |coeff of {monomialLabel(m.i, m.j)}| = {Math.pow(10, logCoeffs[k] ?? 0).toFixed(1)}
            </label>
            <RangeInput
              min={-1}
              max={1.5}
              step={0.02}
              value={logCoeffs[k] ?? 0}
              onChange={(e) => {
                const next = [...logCoeffs];
                next[k] = Number(e.target.value);
                setLogCoeffs(next);
              }}
              className="w-full"
            />
          </div>
        ))}
      </div>

      <div className="font-mono text-sm text-module">
        f(x, y) = {polyString}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        className="w-full max-w-[560px] mx-auto rounded-lg border border-border"
      />

      <p className="text-xs text-muted-foreground">
        Bright fuchsia: a zero of f was found on the torus fiber over (log|x|, log|y|) —
        the point is in the amoeba. Faint fringe: not lopsided (no single monomial
        dominates), the honest outer approximation of the amoeba. Dark: one monomial
        outweighs all the others combined, so f cannot vanish there. {preset.hint}
      </p>
    </div>
  );
}
