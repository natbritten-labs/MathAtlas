'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BARBERO_IMMIRZI } from '@/lib/loop-quantum-gravity/constants';
import {
  areaGap,
  areaInSquareMetres,
  areaSpectrum,
  meanLevelSpacing,
} from '@/lib/loop-quantum-gravity/spectra';
import type { AreaLevel } from '@/lib/loop-quantum-gravity/spectra';
import { formatSpin } from '@/lib/loop-quantum-gravity/spin-network';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 620;
const CANVAS_H = 360;
const PAD_L = 20;
const PAD_R = 16;
const PAD_T = 26;
const PAD_B = 52;

const PLOT_W = CANVAS_W - PAD_L - PAD_R;
const PLOT_H = CANVAS_H - PAD_T - PAD_B;
const BASELINE = PAD_T + PLOT_H;

/** One colour per number of punctures, so the structure of the spectrum is visible. */
const PUNCTURE_COLORS = [
  '#34d399',
  '#22d3ee',
  '#a78bfa',
  '#fbbf24',
  '#f472b6',
  '#fb923c',
  '#94a3b8',
];

function colourFor(n: number): string {
  return PUNCTURE_COLORS[Math.min(n, PUNCTURE_COLORS.length) - 1];
}

function formatSquareMetres(x: number): string {
  const exponent = Math.floor(Math.log10(x));
  const mantissa = x / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent} m²`;
}

function describeSpins(spins: number[]): string {
  const counts = new Map<number, number>();
  for (const j of spins) counts.set(j, (counts.get(j) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([j, n]) => (n === 1 ? `j=${formatSpin(j)}` : `${n}×j=${formatSpin(j)}`))
    .join('  +  ');
}

/**
 * The spectrum of the area operator, drawn as a ladder of allowed values.
 *
 * A surface only acquires area where a spin network link punctures it, and each
 * puncture of spin j adds 8*pi*gamma*sqrt(j(j+1)) Planck areas. So the set of
 * areas a surface can have is the set of sums of Casimir lengths over multisets
 * of spins: an irregular, widely spaced ladder near zero, crowding towards a
 * continuum as the area grows. The single most important feature is the left
 * edge. Below the first rung there is nothing at all except zero, and that rung
 * sits at 4*sqrt(3)*pi*gamma Planck areas.
 */
export function AreaSpectrumLadder({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [maxPunctures, setMaxPunctures] = useState(4);
  const [jMax, setJMax] = useState(2);
  const [gamma, setGamma] = useState(BARBERO_IMMIRZI);
  const [viewFraction, setViewFraction] = useState(1);
  const [hovered, setHovered] = useState<AreaLevel | null>(null);
  const [pinned, setPinned] = useState<AreaLevel | null>(null);

  const levels = useMemo(
    () => areaSpectrum(maxPunctures, jMax, gamma),
    [maxPunctures, jMax, gamma]
  );

  const gap = areaGap(gamma);
  const maxArea = levels.length > 0 ? levels[levels.length - 1].area : gap;
  const viewMax = Math.max(3 * gap, maxArea * viewFraction);

  const shown = useMemo(() => levels.filter((l) => l.area <= viewMax), [levels, viewMax]);

  const probeLow = Math.max(3 * gap, maxArea * 0.15);
  const probeHigh = maxArea * 0.6;
  const window = Math.max(2 * gap, maxArea * 0.08);
  const spacingLow = meanLevelSpacing(levels, probeLow, window);
  const spacingHigh = meanLevelSpacing(levels, probeHigh, window);

  const selected = hovered ?? pinned;

  const xOf = useCallback((area: number) => PAD_L + (area / viewMax) * PLOT_W, [viewMax]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // The forbidden strip: no surface can have an area between zero and the gap.
    const gapX = xOf(gap);
    ctx.fillStyle = 'rgba(248,113,113,0.08)';
    ctx.fillRect(PAD_L, PAD_T, Math.max(0, gapX - PAD_L), PLOT_H);

    // Axis.
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, BASELINE + 0.5);
    ctx.lineTo(CANVAS_W - PAD_R, BASELINE + 0.5);
    ctx.stroke();

    const tickStep = Math.max(5, Math.round(viewMax / 8 / 5) * 5);
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    ctx.textAlign = 'center';
    for (let a = 0; a <= viewMax; a += tickStep) {
      const x = xOf(a);
      ctx.strokeStyle = 'rgba(148,163,184,0.25)';
      ctx.beginPath();
      ctx.moveTo(x, BASELINE);
      ctx.lineTo(x, BASELINE + 5);
      ctx.stroke();
      ctx.fillText(String(a), x, BASELINE + 17);
    }
    ctx.fillText('area, in Planck areas', PAD_L + PLOT_W / 2, BASELINE + 34);
    ctx.textAlign = 'left';

    // The rungs. Height falls with the number of punctures, so a single-puncture
    // level stands above the composites that surround it.
    for (const level of shown) {
      const n = level.spins.length;
      const h = PLOT_H * Math.max(0.22, 0.92 - 0.115 * (n - 1));
      const x = Math.round(xOf(level.area)) + 0.5;
      ctx.strokeStyle = colourFor(n);
      ctx.globalAlpha = n === 1 ? 0.95 : 0.55;
      ctx.lineWidth = n === 1 ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x, BASELINE);
      ctx.lineTo(x, BASELINE - h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // The gap, marked as prominently as it deserves.
    ctx.strokeStyle = 'rgba(248,113,113,0.9)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(gapX, PAD_T);
    ctx.lineTo(gapX, BASELINE);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fca5a5';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(`gap = ${gap.toFixed(2)}`, Math.min(gapX + 6, CANVAS_W - 120), PAD_T + 12);
    ctx.fillStyle = 'rgba(248,113,113,0.6)';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('nothing here but 0', PAD_L + 4, BASELINE - 8);

    // The selected rung.
    if (selected && selected.area <= viewMax) {
      const x = Math.round(xOf(selected.area)) + 0.5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, BASELINE);
      ctx.lineTo(x, PAD_T);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, PAD_T, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(148,163,184,0.8)';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(`${shown.length} eigenvalues shown`, PAD_L + 2, 16);
  }, [shown, gap, viewMax, selected, xOf]);

  const nearestLevel = useCallback(
    (clientX: number): AreaLevel | null => {
      const canvas = canvasRef.current;
      if (!canvas || shown.length === 0) return null;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
      const area = ((x - PAD_L) / PLOT_W) * viewMax;
      let best: AreaLevel | null = null;
      let bestDistance = Infinity;
      for (const level of shown) {
        const d = Math.abs(level.area - area);
        if (d < bestDistance) {
          bestDistance = d;
          best = level;
        }
      }
      // Only bite within a few pixels, so the readout tracks the pointer honestly.
      return bestDistance / viewMax <= 8 / PLOT_W ? best : null;
    },
    [shown, viewMax]
  );

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none cursor-crosshair"
        onMouseMove={(e) => setHovered(nearestLevel(e.clientX))}
        onMouseLeave={() => setHovered(null)}
        onClick={(e) => setPinned(nearestLevel(e.clientX))}
      />

      <div className="mt-3 space-y-2">
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-28">punctures ≤</span>
          <RangeInput
            min={1}
            max={7}
            step={1}
            value={maxPunctures}
            onChange={(e) => setMaxPunctures(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="font-mono w-24 text-right">{maxPunctures}</span>
        </label>
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-28">spin j ≤</span>
          <RangeInput
            min={1}
            max={8}
            step={1}
            value={Math.round(2 * jMax)}
            onChange={(e) => setJMax(parseInt(e.target.value, 10) / 2)}
            className="flex-1"
          />
          <span className="font-mono w-24 text-right">{formatSpin(jMax)}</span>
        </label>
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-28">γ</span>
          <RangeInput
            min={0.05}
            max={1}
            step={0.005}
            value={gamma}
            onChange={(e) => setGamma(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-24 text-right">{gamma.toFixed(3)}</span>
        </label>
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-28">axis range</span>
          <RangeInput
            min={0.06}
            max={1}
            step={0.01}
            value={viewFraction}
            onChange={(e) => setViewFraction(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-24 text-right">{viewMax.toFixed(0)} ℓ<sub>P</sub>²</span>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <ActionButton onClick={() => setGamma(BARBERO_IMMIRZI)}>
          γ = 0.2375
        </ActionButton>
        <ActionButton
          onClick={() => {
            setViewFraction(0.06);
            setPinned(levels[0] ?? null);
          }}
        >
          zoom to the gap
        </ActionButton>
        <ActionButton
          onClick={() => {
            setViewFraction(1);
            setPinned(null);
          }}
        >
          reset view
        </ActionButton>
        <div className="ml-auto flex flex-wrap gap-2 text-[10px] font-mono text-gray-400">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className="inline-flex items-center gap-1">
              <span
                className="inline-block w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: colourFor(n) }}
              />
              {n} puncture{n > 1 ? 's' : ''}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">area gap</div>
          <div className="text-red-300">{gap.toFixed(3)} ℓ<sub>P</sub>²</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">in SI units</div>
          <div className="text-red-300">{formatSquareMetres(areaInSquareMetres(gap))}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            spacing near {probeLow.toFixed(0)}
          </div>
          <div className="text-emerald-300">{spacingLow.toFixed(3)} ℓ<sub>P</sub>²</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">
            spacing near {probeHigh.toFixed(0)}
          </div>
          <div className="text-emerald-300">{spacingHigh.toFixed(3)} ℓ<sub>P</sub>²</div>
        </div>
      </div>

      <div className="mt-3 rounded-md bg-gray-800/60 px-3 py-2 text-xs font-mono min-h-[3.5rem]">
        {selected ? (
          <>
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">
              eigenvalue built from {selected.spins.length} puncture
              {selected.spins.length > 1 ? 's' : ''}
            </div>
            <div className="text-emerald-300">{describeSpins(selected.spins)}</div>
            <div className="text-gray-400 mt-0.5">
              A = {selected.area.toFixed(4)} ℓ<sub>P</sub>² ={' '}
              {formatSquareMetres(areaInSquareMetres(selected.area))}
            </div>
          </>
        ) : (
          <div className="text-gray-500">
            Hover a rung to see which spins produce it. Click to pin it.
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Two things are worth watching for. First, the left edge does not move: however you set
        the sliders there is nothing between zero and the first rung, because the smallest
        Casimir is √(3)/2 and one puncture is the least you can have. Raising γ slides the whole
        ladder outwards without ever opening a level below the gap. Second, the right end fills
        in. Near {probeLow.toFixed(0)} ℓ<sub>P</sub><sup>2</sup> the mean spacing is{' '}
        {spacingLow.toFixed(3)}; near {probeHigh.toFixed(0)} it is {spacingHigh.toFixed(3)}, and
        it keeps falling, because the number of spin multisets summing to a given area grows far
        faster than the area does. The plot truncates at {maxPunctures} punctures and j ={' '}
        {formatSpin(jMax)}, so the true spectrum is denser still than what is drawn here,
        especially at the right-hand end.
      </p>
    </div>
  );
}
