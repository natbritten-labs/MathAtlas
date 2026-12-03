'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  hubbleSquared,
  classicalHubbleSquared,
} from '@/lib/loop-quantum-gravity/cosmology';
import {
  criticalDensity,
  BARBERO_IMMIRZI,
  PLANCK_DENSITY,
} from '@/lib/loop-quantum-gravity/constants';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const CANVAS_W = 620;
const CANVAS_H = 380;
const PAD_L = 62;
const PAD_R = 24;
const PAD_T = 26;
const PAD_B = 48;

type View = 'linear' | 'decades';

interface Landmark {
  label: string;
  /** Density in kilograms per cubic metre. */
  kgPerCubicMetre: number;
}

const LANDMARKS: Landmark[] = [
  { label: 'water', kgPerCubicMetre: 1e3 },
  { label: 'white dwarf', kgPerCubicMetre: 1e9 },
  { label: 'nuclear matter', kgPerCubicMetre: 2.3e17 },
  { label: 'end of inflation', kgPerCubicMetre: 2.3e84 },
];

function formatDensity(planckDensities: number): string {
  const kg = planckDensities * PLANCK_DENSITY;
  const exponent = Math.floor(Math.log10(kg));
  const mantissa = kg / 10 ** exponent;
  return `${mantissa.toFixed(2)}e${exponent} kg/m³`;
}

/**
 * The one term that changes everything, and how well it hides.
 *
 * Loop quantum cosmology multiplies the right-hand side of the Friedmann
 * equation by a single factor, (1 - rho/rho_c). Plotted against density it turns
 * a line that climbs forever into a parabola that comes back down and touches
 * zero at the critical density: the expansion rate is forced to vanish there
 * instead of running away, which is what makes a contracting universe turn
 * around rather than end.
 *
 * The second view is the more honest one. The correction is smaller than one
 * part in ten to the seventy at nuclear density, and it stays negligible through
 * every regime physics has ever probed. It is not a small effect that we might
 * have missed by being careless. It is an effect that switches on in the last
 * factor of a few before the Planck density and is invisible everywhere else.
 */
export function FriedmannComparison({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gamma, setGamma] = useState(BARBERO_IMMIRZI);
  const [view, setView] = useState<View>('linear');
  const [markerFraction, setMarkerFraction] = useState(0.55);
  const [dragging, setDragging] = useState(false);

  const rhoC = criticalDensity(gamma);
  const density = markerFraction * rhoC;
  const quantum = hubbleSquared(density, rhoC);
  const classical = classicalHubbleSquared(density);
  const correction = 1 - density / rhoC;

  const plotW = CANVAS_W - PAD_L - PAD_R;
  const plotH = CANVAS_H - PAD_T - PAD_B;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.strokeStyle = 'rgba(148,163,184,0.10)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = PAD_L + (i / 10) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
    }
    for (let i = 0; i <= 5; i++) {
      const y = PAD_T + (i / 5) * plotH;
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + plotW, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = '#94a3b8';

    if (view === 'linear') {
      // H^2 against density, both curves, over [0, rho_c].
      const yMax = classicalHubbleSquared(rhoC) * 1.05;
      const xToPx = (rho: number) => PAD_L + (rho / rhoC) * plotW;
      const yToPx = (h2: number) => PAD_T + (1 - h2 / yMax) * plotH;

      for (let i = 0; i <= 5; i++) {
        const v = (i / 5) * yMax;
        ctx.fillText(v.toFixed(2), 8, yToPx(v) + 4);
      }
      for (let i = 0; i <= 5; i++) {
        const v = (i / 5) * rhoC;
        ctx.fillText(v.toFixed(2), xToPx(v) - 12, PAD_T + plotH + 16);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('density  ρ  (Planck densities)', PAD_L + plotW / 2 - 78, PAD_T + plotH + 34);
      ctx.save();
      ctx.translate(16, PAD_T + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('H²', -8, 0);
      ctx.restore();

      // Classical: a straight line that never comes back.
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xToPx(0), yToPx(0));
      ctx.lineTo(xToPx(rhoC), yToPx(classicalHubbleSquared(rhoC)));
      ctx.stroke();

      // Quantum: a parabola that returns to zero at rho_c.
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 240; i++) {
        const rho = (i / 240) * rhoC;
        const px = xToPx(rho);
        const py = yToPx(hubbleSquared(rho, rhoC));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // The bounce point.
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(xToPx(rhoC), yToPx(0), 5, 0, Math.PI * 2);
      ctx.fill();
      fillMathText(ctx, 'H = 0 at ρ_c', xToPx(rhoC) - 92, yToPx(0) - 10);

      // Draggable marker.
      const mx = xToPx(density);
      ctx.strokeStyle = 'rgba(251,191,36,0.75)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(mx, PAD_T);
      ctx.lineTo(mx, PAD_T + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(mx, yToPx(quantum), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(mx, yToPx(classical), 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Legend.
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillStyle = '#f87171';
      ctx.fillText('classical:  H² = (8π/3) ρ', PAD_L + 14, PAD_T + 20);
      ctx.fillStyle = '#34d399';
      fillMathText(ctx, 'quantum:   H² = (8π/3) ρ (1 − ρ/ρ_c)', PAD_L + 14, PAD_T + 38);
    } else {
      // The fractional correction across every density that has ever mattered.
      const logMin = 0;
      const logMax = Math.log10(rhoC * PLANCK_DENSITY);
      const xToPx = (logKg: number) =>
        PAD_L + ((logKg - logMin) / (logMax - logMin)) * plotW;
      // Correction size on a log axis spanning 100 decades.
      const yToPx = (logCorrection: number) =>
        PAD_T + (1 - (logCorrection + 100) / 100) * plotH;

      for (let d = 0; d <= 100; d += 20) {
        const y = yToPx(-d);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(d === 0 ? '1' : `1e-${d}`, 8, y + 4);
      }
      for (let i = 0; i <= 5; i++) {
        const logKg = logMin + (i / 5) * (logMax - logMin);
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(`1e${Math.round(logKg)}`, xToPx(logKg) - 16, PAD_T + plotH + 16);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('density  (kg/m³)', PAD_L + plotW / 2 - 44, PAD_T + plotH + 34);
      ctx.save();
      ctx.translate(16, PAD_T + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      fillMathText(ctx, 'size of the correction  ρ/ρ_c', -78, 0);
      ctx.restore();

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 300; i++) {
        const logKg = logMin + (i / 300) * (logMax - logMin);
        const ratio = 10 ** logKg / (rhoC * PLANCK_DENSITY);
        const px = xToPx(logKg);
        const py = yToPx(Math.max(-100, Math.log10(ratio)));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      for (const mark of LANDMARKS) {
        const logKg = Math.log10(mark.kgPerCubicMetre);
        if (logKg < logMin || logKg > logMax) continue;
        const px = xToPx(logKg);
        ctx.strokeStyle = 'rgba(148,163,184,0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(px, PAD_T);
        ctx.lineTo(px, PAD_T + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.save();
        ctx.translate(px - 4, PAD_T + 8);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px ui-monospace, monospace';
        ctx.fillText(mark.label, 0, 0);
        ctx.restore();
      }
    }
  }, [view, rhoC, density, quantum, classical, plotH, plotW]);

  useEffect(() => {
    draw();
  }, [draw]);

  const setFromPointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas || view !== 'linear') return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / rect.width) * CANVAS_W;
    setMarkerFraction(Math.max(0, Math.min(1, (sx - PAD_L) / plotW)));
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {(['linear', 'decades'] as View[]).map((v) => (
          <ToggleButton pressed={view === v} onPressedChange={() => setView(v)} key={v}>
            {v === 'linear' ? 'H² against density' : 'how well it hides'}
          </ToggleButton>
        ))}
        <span className="ml-auto text-[11px] font-mono text-gray-500">
          ρ<sub>c</sub> = {rhoC.toFixed(3)} ρ<sub>Planck</sub>
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className={`w-full rounded-md select-none touch-none ${
          view === 'linear' ? 'cursor-ew-resize' : ''
        }`}
        onPointerDown={(e) => {
          canvasRef.current?.setPointerCapture(e.pointerId);
          setDragging(true);
          setFromPointer(e.clientX);
        }}
        onPointerMove={(e) => dragging && setFromPointer(e.clientX)}
        onPointerUp={(e) => {
          canvasRef.current?.releasePointerCapture(e.pointerId);
          setDragging(false);
        }}
        onPointerCancel={() => setDragging(false)}
      />

      <label className="mt-4 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-16">γ</span>
        <RangeInput
          min={0.05}
          max={1}
          step={0.005}
          value={gamma}
          onChange={(e) => setGamma(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-14 text-right">{gamma.toFixed(3)}</span>
      </label>

      {view === 'linear' && (
        <label className="mt-2 flex items-center gap-3 text-xs text-gray-300">
          <span className="font-mono whitespace-nowrap w-16">ρ / ρ<sub>c</sub></span>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={markerFraction}
            onChange={(e) => setMarkerFraction(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-14 text-right">{markerFraction.toFixed(3)}</span>
        </label>
      )}

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">density</div>
          <div className="text-gray-300">{formatDensity(density)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">classical H²</div>
          <div className="text-red-400">{classical.toFixed(4)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">quantum H²</div>
          <div className="text-emerald-300">{quantum.toFixed(4)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">1 − ρ/ρ<sub>c</sub></div>
          <div className={correction < 0.05 ? 'text-amber-300' : 'text-gray-300'}>
            {correction.toFixed(4)}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        In the first view the two curves are indistinguishable near the origin and part company
        only in the last stretch before ρ<sub>c</sub>, where the quantum one turns over and comes back to
        zero. That return is the bounce: a vanishing expansion rate at finite density instead of
        an infinite one at zero size. The second view is the reason nobody noticed. Sliding γ
        moves ρ<sub>c</sub>, which is the only place the Barbero-Immirzi parameter shows its face in
        cosmology, and it moves the turnover without changing anything at densities we can
        reach.
      </p>
    </div>
  );
}
