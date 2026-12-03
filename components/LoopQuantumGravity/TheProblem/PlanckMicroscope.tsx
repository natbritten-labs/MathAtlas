'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  PLANCK_LENGTH,
  C_LIGHT,
  G_NEWTON,
  H_BAR,
} from '@/lib/loop-quantum-gravity/constants';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const CANVAS_W = 620;
const CANVAS_H = 400;
const CENTER_X = CANVAS_W / 2;
const CENTER_Y = CANVAS_H / 2 + 10;

/** The two marks we are trying to resolve are always drawn this far apart. */
const SEPARATION_PX = 96;

const JOULES_PER_GEV = 1.602176634e-10;

/** Resolution range, as log10 of metres. */
const LOG_MIN = -37;
const LOG_MAX = -10;

interface Probe {
  /** Resolution being attempted, in metres. */
  resolution: number;
  /** Energy the probe photon must carry, in joules. */
  energyJoules: number;
  energyGeV: number;
  /** Schwarzschild radius of that energy, in metres. */
  horizon: number;
  /** horizon / resolution -- the whole story is in this ratio. */
  ratio: number;
}

function probeAt(resolution: number): Probe {
  const energyJoules = (H_BAR * C_LIGHT) / resolution;
  const horizon = (2 * G_NEWTON * energyJoules) / C_LIGHT ** 4;
  return {
    resolution,
    energyJoules,
    energyGeV: energyJoules / JOULES_PER_GEV,
    horizon,
    ratio: horizon / resolution,
  };
}

/** Where the horizon swallows the target: 2 G hbar / c^3 = 2 l_P^2, so dx = sqrt(2) l_P. */
const CRITICAL_RESOLUTION = Math.SQRT2 * PLANCK_LENGTH;

const LANDMARKS: { label: string; metres: number }[] = [
  { label: 'atom', metres: 1e-10 },
  { label: 'nucleus', metres: 1e-15 },
  { label: 'LHC reach', metres: 1e-19 },
  { label: 'Planck length', metres: PLANCK_LENGTH },
];

function formatMetres(x: number): string {
  const exponent = Math.floor(Math.log10(x));
  const mantissa = x / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent} m`;
}

function formatEnergy(gev: number): string {
  if (gev < 1e3) return `${gev.toPrecision(3)} GeV`;
  const exponent = Math.floor(Math.log10(gev));
  const mantissa = gev / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent} GeV`;
}

/**
 * Heisenberg's microscope, run down to the scale where it destroys itself.
 *
 * To resolve two marks a distance dx apart you need a probe of wavelength dx,
 * which costs energy hbar*c/dx. That energy has a Schwarzschild radius
 * 2G E / c^4, and the ratio of horizon to resolution is 2 (l_P / dx)^2 -- so
 * every factor of ten you gain in resolution costs you a hundred in horizon
 * size. Somewhere around the Planck length the probe becomes a black hole
 * centred on the thing you were trying to look at.
 */
export function PlanckMicroscope({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [logResolution, setLogResolution] = useState(-19);
  const [showWave, setShowWave] = useState(true);
  const phaseRef = useRef(0);
  const frameRef = useRef(0);

  const resolution = 10 ** logResolution;
  const probe = probeAt(resolution);
  const collapsed = probe.ratio >= 1;

  const draw = useCallback(
    (phase: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const current = probeAt(10 ** logResolution);
      const horizonPx = Math.min(CANVAS_W, current.ratio * SEPARATION_PX);
      const swallowed = current.ratio >= 1;

      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Faint field of view, so the zoom reads as a zoom.
      ctx.strokeStyle = 'rgba(148,163,184,0.10)';
      ctx.lineWidth = 1;
      for (let r = 40; r < 260; r += 40) {
        ctx.beginPath();
        ctx.arc(CENTER_X, CENTER_Y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // The incoming probe: a wave packet whose wavelength is the resolution,
      // so it always looks the same size relative to the separation.
      if (showWave && !swallowed) {
        const wavelengthPx = SEPARATION_PX;
        ctx.strokeStyle = 'rgba(52,211,153,0.75)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let x = 20; x <= CANVAS_W - 20; x += 2) {
          const envelopeCentre = 60 + ((phase * 90) % (CANVAS_W - 40));
          const envelope = Math.exp(-((x - envelopeCentre) ** 2) / (2 * 70 ** 2));
          const y =
            60 +
            envelope * 34 * Math.sin(((x - envelopeCentre) / wavelengthPx) * Math.PI * 2);
          if (x === 20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(148,163,184,0.8)';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(`probe photon, wavelength = ${formatMetres(current.resolution)}`, 20, 24);
      }

      // The two marks we want to tell apart.
      const leftX = CENTER_X - SEPARATION_PX / 2;
      const rightX = CENTER_X + SEPARATION_PX / 2;

      // The horizon of the probe's own energy.
      if (horizonPx > 1.5) {
        const glow = ctx.createRadialGradient(
          CENTER_X,
          CENTER_Y,
          Math.max(1, horizonPx * 0.4),
          CENTER_X,
          CENTER_Y,
          horizonPx * 1.35
        );
        glow.addColorStop(0, 'rgba(15,23,42,1)');
        glow.addColorStop(0.72, 'rgba(30,41,59,0.92)');
        glow.addColorStop(1, 'rgba(30,41,59,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(CENTER_X, CENTER_Y, horizonPx * 1.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(CENTER_X, CENTER_Y, horizonPx, 0, Math.PI * 2);
        ctx.fillStyle = '#05050c';
        ctx.fill();
        ctx.strokeStyle = swallowed ? 'rgba(248,113,113,0.95)' : 'rgba(251,146,60,0.65)';
        ctx.lineWidth = swallowed ? 2.4 : 1.4;
        ctx.setLineDash(swallowed ? [] : [5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Marks: drawn under the horizon so they vanish behind it.
      for (const x of [leftX, rightX]) {
        const hidden = Math.abs(x - CENTER_X) < horizonPx;
        ctx.beginPath();
        ctx.arc(x, CENTER_Y, 6, 0, Math.PI * 2);
        ctx.fillStyle = hidden ? 'rgba(100,116,139,0.25)' : '#34d399';
        ctx.fill();
      }

      if (!swallowed) {
        ctx.strokeStyle = 'rgba(52,211,153,0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(leftX, CENTER_Y + 24);
        ctx.lineTo(rightX, CENTER_Y + 24);
        ctx.stroke();
        ctx.fillStyle = 'rgba(148,163,184,0.9)';
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText('Δx', CENTER_X - 8, CENTER_Y + 40);
      }

      // Horizon label.
      if (horizonPx > 14) {
        ctx.fillStyle = swallowed ? '#fca5a5' : '#fdba74';
        ctx.font = '11px ui-monospace, monospace';
        fillMathText(ctx, `horizon r_s = ${formatMetres(current.horizon)}`,
          CENTER_X - horizonPx + 6,
          CENTER_Y - horizonPx - 8
        );
      }

      if (swallowed) {
        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 14px ui-sans-serif, system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('the probe has collapsed into a black hole', CENTER_X, CANVAS_H - 26);
        ctx.font = '12px ui-sans-serif, system-ui';
        ctx.fillStyle = 'rgba(248,113,113,0.75)';
        ctx.fillText('whatever was there is now behind a horizon', CENTER_X, CANVAS_H - 8);
        ctx.textAlign = 'left';
      }
    },
    [logResolution, showWave]
  );

  useEffect(() => {
    const loop = () => {
      phaseRef.current += 0.016;
      draw(phaseRef.current);
      frameRef.current = requestAnimationFrame(loop);
    };
    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-4">
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-24">resolution Δx</span>
          <RangeInput
            min={LOG_MIN}
            max={LOG_MAX}
            step={0.05}
            value={logResolution}
            onChange={(e) => setLogResolution(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-28 text-right">{formatMetres(resolution)}</span>
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {LANDMARKS.map((mark) => (
            <ActionButton
              onClick={() => setLogResolution(Math.log10(mark.metres))}
              key={mark.label}
            >
              {mark.label}
            </ActionButton>
          ))}
          <ToggleButton
            pressed={showWave}
            onPressedChange={() => setShowWave((s) => !s)}
            className="ml-auto"
          >
            probe wave
          </ToggleButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">photon energy</div>
          <div className="text-emerald-300">{formatEnergy(probe.energyGeV)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">its horizon</div>
          <div className="text-orange-300">{formatMetres(probe.horizon)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">r<sub>s</sub> / Δx</div>
          <div className={collapsed ? 'text-red-400' : 'text-gray-300'}>
            {probe.ratio < 1e-3 ? probe.ratio.toExponential(2) : probe.ratio.toFixed(3)}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">verdict</div>
          <div className={collapsed ? 'text-red-400' : 'text-emerald-300'}>
            {collapsed ? 'no image' : 'resolvable'}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The ratio in the third box is exactly 2(ℓ<sub>P</sub>/Δx)<sup>2</sup>, so it grows a
        hundredfold for every factor of ten you gain in sharpness. It reaches one at
        Δx = √2 ℓ<sub>P</sub> ≈ {formatMetres(CRITICAL_RESOLUTION)}, and past that point the
        experiment answers a different question than the one you asked. Nothing here is
        quantum gravity yet &mdash; it is just quantum mechanics and general relativity, each
        used exactly as its own textbook says, arriving together at a length below which
        &ldquo;distance&rdquo; stops having an operational meaning.
      </p>
    </div>
  );
}
