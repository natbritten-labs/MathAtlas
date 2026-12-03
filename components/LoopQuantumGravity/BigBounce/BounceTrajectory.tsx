'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { bounceTrajectory, masslessScalarBounce } from '@/lib/loop-quantum-gravity/cosmology';
import {
  BARBERO_IMMIRZI,
  PLANCK_DENSITY,
  PLANCK_TIME,
  criticalDensity,
} from '@/lib/loop-quantum-gravity/constants';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const CANVAS_W = 660;
const CANVAS_H = 420;
const PAD_L = 64;
const PAD_R = 18;
const PAD_T = 24;
const PAD_B = 46;
const PLOT_W = CANVAS_W - PAD_L - PAD_R;
const PLOT_H = CANVAS_H - PAD_T - PAD_B;
const SAMPLES = 481;

function sci(x: number, digits = 2): string {
  if (!isFinite(x)) return '—';
  if (x === 0) return '0';
  const exponent = Math.floor(Math.log10(Math.abs(x)));
  const mantissa = x / 10 ** exponent;
  return `${mantissa.toFixed(digits)}e${exponent}`;
}

function fixedOrSci(x: number, digits = 3): string {
  if (x === 0) return '0';
  const magnitude = Math.abs(x);
  if (magnitude >= 1e-3 && magnitude < 1e4) return x.toFixed(digits);
  return sci(x, 2);
}

/**
 * The scale factor of a universe filled with a massless scalar field, run
 * through the moment where classical cosmology stops.
 *
 * The classical solution for this matter content is a proportional to the cube
 * root of the time, which reaches zero at a finite time: the Big Bang, where
 * the density diverges and the equations quit. The effective Friedmann equation
 * of loop quantum cosmology differs from the classical one by a single factor,
 * (1 - rho/rho_c), and that factor forces the expansion rate to vanish when the
 * density reaches rho_c instead of letting it run away. The exact solution is
 * a(t) = a_b (1 + 24 pi G rho_c t^2)^(1/6): the same expression as the classical
 * one with a 1 added inside the bracket, and that 1 is the difference between a
 * singularity and a bounce.
 *
 * Both curves are drawn from the library's closed-form solution, so the reader
 * can see one turn around at a finite size while the other drives into zero.
 * The Barbero-Immirzi slider moves rho_c, which is proportional to gamma^-3, and
 * so controls how sharp the turn is. The scale factor at the bounce is set by
 * the matter content and the choice of fiducial cell rather than by the quantum
 * theory, which is why moving it only rescales the picture: the density at the
 * bounce is always rho_c.
 */
export function BounceTrajectory({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);
  const [gamma, setGamma] = useState(BARBERO_IMMIRZI);
  const [aBounce, setABounce] = useState(1);
  const [tMax, setTMax] = useState(8);
  const [markerT, setMarkerT] = useState(-2.6);
  const [showClassical, setShowClassical] = useState(true);

  const rhoC = criticalDensity(gamma);
  const clampedMarker = Math.max(-tMax, Math.min(tMax, markerT));
  const marker = masslessScalarBounce(clampedMarker, aBounce, gamma);
  const markerClassicalDensity = rhoC / (24 * Math.PI * rhoC * clampedMarker * clampedMarker);
  const aMax = masslessScalarBounce(tMax, aBounce, gamma).a;
  const yMax = aMax * 1.08;

  const xToPx = useCallback(
    (t: number) => PAD_L + ((t + tMax) / (2 * tMax)) * PLOT_W,
    [tMax]
  );
  const yToPx = useCallback((a: number) => PAD_T + PLOT_H - (a / yMax) * PLOT_H, [yMax]);
  const pxToT = useCallback(
    (px: number) => ((px - PAD_L) / PLOT_W) * 2 * tMax - tMax,
    [tMax]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const points = bounceTrajectory(tMax, SAMPLES, aBounce, gamma);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Axes and grid.
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(148,163,184,0.75)';
    for (let i = 0; i <= 4; i++) {
      const t = -tMax + (i * 2 * tMax) / 4;
      const x = xToPx(t);
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + PLOT_H);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(t.toFixed(1), x, PAD_T + PLOT_H + 16);
    }
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const a = (i * yMax) / 4;
      const y = yToPx(a);
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + PLOT_W, y);
      ctx.stroke();
      ctx.fillText(a.toFixed(2), PAD_L - 8, y + 3.5);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(148,163,184,0.9)';
    // Right-aligned, to leave the middle of this row to the "bounce" label.
    ctx.textAlign = 'right';
    ctx.fillText('proper time t  (Planck times)', PAD_L + PLOT_W, CANVAS_H - 10);
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(15, PAD_T + PLOT_H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('scale factor a', 0, 0);
    ctx.restore();

    // The bounce line.
    ctx.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xToPx(0), PAD_T);
    ctx.lineTo(xToPx(0), PAD_T + PLOT_H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(PAD_L, yToPx(aBounce));
    ctx.lineTo(PAD_L + PLOT_W, yToPx(aBounce));
    ctx.stroke();
    ctx.setLineDash([]);

    // The classical solution: two disconnected branches, each running into a = 0.
    if (showClassical) {
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        let started = false;
        for (const p of points) {
          if (Math.sign(p.t) !== side || p.t === 0) continue;
          const x = xToPx(p.t);
          const y = yToPx(p.aClassical);
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else ctx.lineTo(x, y);
        }
        if (started) ctx.lineTo(xToPx(0), yToPx(0));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // The quantum-corrected solution.
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    points.forEach((p, i) => {
      const x = xToPx(p.t);
      const y = yToPx(p.a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Branch labels.
    ctx.font = '11px ui-sans-serif, system-ui';
    ctx.fillStyle = 'rgba(52,211,153,0.85)';
    ctx.textAlign = 'left';
    ctx.fillText('contracting  ←', PAD_L + 10, PAD_T + 18);
    ctx.textAlign = 'right';
    ctx.fillText('→  expanding', PAD_L + PLOT_W - 10, PAD_T + 18);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('bounce', xToPx(0), PAD_T + PLOT_H + 32);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(251,191,36,0.8)';
    fillMathText(ctx, `a_b = ${aBounce.toFixed(2)}`, PAD_L + 6, yToPx(aBounce) - 6);

    if (showClassical) {
      ctx.fillStyle = 'rgba(251,113,133,0.9)';
      fillMathText(ctx, 'classical: a ∝ |t|^(1/3), reaches a = 0', PAD_L + 10, PAD_T + PLOT_H - 12);
    }

    // Draggable time marker.
    const mx = xToPx(clampedMarker);
    ctx.strokeStyle = 'rgba(226,232,240,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(mx, PAD_T);
    ctx.lineTo(mx, PAD_T + PLOT_H);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(mx, yToPx(marker.a), 5, 0, Math.PI * 2);
    ctx.fillStyle = '#34d399';
    ctx.fill();
    if (showClassical && clampedMarker !== 0) {
      ctx.beginPath();
      ctx.arc(mx, yToPx(marker.aClassical), 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fb7185';
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(226,232,240,0.85)';
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = clampedMarker > 0 ? 'right' : 'left';
    fillMathText(ctx, `t = ${clampedMarker.toFixed(2)} t_P`,
      clampedMarker > 0 ? mx - 6 : mx + 6,
      PAD_T + 12
    );
    ctx.textAlign = 'left';
  }, [gamma, aBounce, tMax, clampedMarker, marker, showClassical, xToPx, yToPx, yMax]);

  const updateFromPointer = useCallback(
    (clientX: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const px = ((clientX - rect.left) / rect.width) * CANVAS_W;
      setMarkerT(Math.max(-tMax, Math.min(tMax, pxToT(px))));
    },
    [pxToT, tMax]
  );

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none touch-none cursor-ew-resize"
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (draggingRef.current) updateFromPointer(e.clientX);
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          e.currentTarget.releasePointerCapture(e.pointerId);
        }}
        onPointerLeave={() => {
          draggingRef.current = false;
        }}
      />

      <div className="mt-4 space-y-2">
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-32">Barbero-Immirzi γ</span>
          <RangeInput
            min={0.08}
            max={0.6}
            step={0.005}
            value={gamma}
            onChange={(e) => setGamma(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-32 text-right">
            {gamma.toFixed(3)} → ρ<sub>c</sub> {rhoC.toFixed(3)}
          </span>
        </label>
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-32">bounce scale a<sub>b</sub></span>
          <RangeInput
            min={0.4}
            max={4}
            step={0.05}
            value={aBounce}
            onChange={(e) => setABounce(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-32 text-right">{aBounce.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-32">time window ±t</span>
          <RangeInput
            min={0.5}
            max={60}
            step={0.5}
            value={tMax}
            onChange={(e) => setTMax(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-32 text-right">
            {tMax.toFixed(1)} t<sub>P</sub> = {sci(tMax * PLANCK_TIME)} s
          </span>
        </label>
        <div className="flex flex-wrap gap-2 pt-1">
          <ActionButton onClick={() => setMarkerT(0)}>
            jump to the bounce
          </ActionButton>
          <ActionButton onClick={() => setGamma(BARBERO_IMMIRZI)}>
            γ = 0.2375
          </ActionButton>
          <ToggleButton
            pressed={showClassical}
            onPressedChange={() => setShowClassical((s) => !s)}
            className="ml-auto"
          >
            classical solution
          </ToggleButton>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">time</div>
          <div className="text-gray-200">{clampedMarker.toFixed(3)} t<sub>P</sub></div>
          <div className="text-gray-500 text-[10px]">{sci(Math.abs(clampedMarker) * PLANCK_TIME)} s</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">scale factor</div>
          <div className="text-emerald-300">{marker.a.toFixed(4)}</div>
          <div className="text-rose-300 text-[10px]">
            classical {clampedMarker === 0 ? '0' : marker.aClassical.toFixed(4)}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">density</div>
          <div className="text-emerald-300">{fixedOrSci(marker.density)} ρ<sub>Pl</sub></div>
          <div className="text-gray-500 text-[10px]">
            {sci(marker.density * PLANCK_DENSITY)} kg/m³
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">ρ / ρ<sub>c</sub></div>
          <div className="text-amber-300">{(marker.density / rhoC).toFixed(4)}</div>
          <div className="text-rose-300 text-[10px]">
            classical {clampedMarker === 0 ? '∞' : fixedOrSci(markerClassicalDensity / rhoC)}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">Hubble rate H</div>
          <div className="text-gray-200">{marker.hubble.toFixed(4)} /t<sub>P</sub></div>
          <div className="text-gray-500 text-[10px]">
            {marker.hubble === 0 ? '0' : sci(marker.hubble / PLANCK_TIME)} /s
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Drag anywhere on the plot to move the marker. Watch the ρ/ρ<sub>c</sub> readout: on the quantum
        branch it climbs to exactly 1 at the bounce and comes back down, while the classical
        value beside it runs off to infinity. The two curves are indistinguishable a few Planck
        times either side of zero and disagree completely within one, which is the whole content
        of loop quantum cosmology. Note that moving a<sub>b</sub> only rescales the vertical axis:
        the size of the universe at the bounce depends on how much matter it contains, but the
        density there is always ρ<sub>c</sub> &mdash; {rhoC.toFixed(3)} Planck densities, or{' '}
        {sci(rhoC * PLANCK_DENSITY)} kg/m³, at the γ you have selected.
      </p>
    </div>
  );
}
