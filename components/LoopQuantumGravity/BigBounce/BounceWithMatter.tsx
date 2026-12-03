'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { barotropicTrajectory } from '@/lib/loop-quantum-gravity/cosmology';
import { criticalDensity, BARBERO_IMMIRZI } from '@/lib/loop-quantum-gravity/constants';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

const CANVAS_W = 620;
const CANVAS_H = 380;
const PAD_L = 54;
const PAD_R = 22;
const PAD_T = 26;
const PAD_B = 48;
const SAMPLES = 481;

interface Fluid {
  id: string;
  label: string;
  w: number;
  note: string;
}

const FLUIDS: Fluid[] = [
  { id: 'dust', label: 'dust', w: 0, note: 'pressureless matter, w = 0' },
  { id: 'radiation', label: 'radiation', w: 1 / 3, note: 'a hot early universe, w = 1/3' },
  { id: 'stiff', label: 'stiff', w: 1, note: 'a massless scalar field, w = 1' },
];

/**
 * The bounce is not a special case.
 *
 * The exactly solvable model everyone quotes has a massless scalar field, and it
 * is fair to wonder whether the turnaround is an artefact of that choice. It is
 * not. For any barotropic fluid the effective equation still solves in closed
 * form, and the scale factor is a parabola raised to a power:
 * a(t) = a_b [1 + (2 pi/3) n^2 rho_c t^2]^(1/n) with n = 3(1+w). Drop the 1 and
 * you have the classical power law, which reaches zero. Keeping it is the whole
 * difference. The equation of state changes how sharp the turn is and how fast
 * the universe grows afterwards; it never removes the turn.
 *
 * The caveat panel is part of the demo on purpose. This robustness is robustness
 * within one quantisation prescription, not robustness against all of them.
 */
export function BounceWithMatter({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fluidId, setFluidId] = useState('radiation');
  const [gamma, setGamma] = useState(BARBERO_IMMIRZI);
  const [tMax, setTMax] = useState(6);
  const [showAll, setShowAll] = useState(false);

  const fluid = FLUIDS.find((f) => f.id === fluidId)!;
  const rhoC = criticalDensity(gamma);

  const plotW = CANVAS_W - PAD_L - PAD_R;
  const plotH = CANVAS_H - PAD_T - PAD_B;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const shown = showAll ? FLUIDS : [fluid];
    const series = shown.map((f) => ({
      fluid: f,
      points: barotropicTrajectory({ w: f.w, tMax, samples: SAMPLES, rhoC }),
    }));

    const yMax =
      Math.max(...series.flatMap((s) => s.points.map((p) => p.a))) * 1.08;

    const xToPx = (t: number) => PAD_L + ((t + tMax) / (2 * tMax)) * plotW;
    const yToPx = (a: number) => PAD_T + (1 - a / yMax) * plotH;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.strokeStyle = 'rgba(148,163,184,0.10)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) {
      const x = PAD_L + (i / 8) * plotW;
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
    for (let i = 0; i <= 5; i++) {
      const v = (i / 5) * yMax;
      ctx.fillText(v.toFixed(1), 14, yToPx(v) + 4);
    }
    for (let i = 0; i <= 4; i++) {
      const t = -tMax + (i / 4) * 2 * tMax;
      ctx.fillText(t.toFixed(1), xToPx(t) - 12, PAD_T + plotH + 16);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('proper time  t  (Planck times)', PAD_L + plotW / 2 - 84, PAD_T + plotH + 34);
    ctx.save();
    ctx.translate(14, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('scale factor  a', -42, 0);
    ctx.restore();

    // The bounce instant.
    ctx.strokeStyle = 'rgba(251,191,36,0.4)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(xToPx(0), PAD_T);
    ctx.lineTo(xToPx(0), PAD_T + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    const quantumColours = ['#34d399', '#22d3ee', '#a78bfa'];
    const classicalColours = ['#f87171', '#fb923c', '#f472b6'];

    series.forEach((s, index) => {
      // Classical: dives to zero at t = 0.
      ctx.strokeStyle = classicalColours[index % 3];
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      s.points.forEach((p, i) => {
        const px = xToPx(p.t);
        const py = yToPx(p.aClassical);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // Quantum: turns around at a_b.
      ctx.strokeStyle = quantumColours[index % 3];
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      s.points.forEach((p, i) => {
        const px = xToPx(p.t);
        const py = yToPx(p.a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    // The turning point.
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(xToPx(0), yToPx(1), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '11px ui-monospace, monospace';
    fillMathText(ctx, 'a = a_b, H = 0, ρ = ρ_c', xToPx(0) + 10, yToPx(1) + 4);

    // Legend.
    ctx.font = '12px ui-monospace, monospace';
    let legendY = PAD_T + 18;
    series.forEach((s, index) => {
      ctx.fillStyle = quantumColours[index % 3];
      ctx.fillText(`${s.fluid.label}  (w = ${s.fluid.w.toFixed(2)})`, PAD_L + 12, legendY);
      legendY += 17;
    });
    ctx.fillStyle = '#f87171';
    ctx.fillText('dashed: the classical solution', PAD_L + 12, legendY);
  }, [fluid, tMax, rhoC, showAll, plotH, plotW]);

  useEffect(() => {
    draw();
  }, [draw]);

  const sample = barotropicTrajectory({ w: fluid.w, tMax, samples: SAMPLES, rhoC });
  const peak = sample.reduce((best, p) =>
    Math.abs(p.hubble) > Math.abs(best.hubble) ? p : best
  );

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {FLUIDS.map((f) => (
          <ToggleButton
            pressed={!showAll && fluidId === f.id}
            onPressedChange={() => {
              setFluidId(f.id);
              setShowAll(false);
            }}
            key={f.id}
          >
            {f.label}
          </ToggleButton>
        ))}
        <ToggleButton
          pressed={showAll}
          onPressedChange={() => setShowAll((s) => !s)}
          className="ml-auto"
        >
          all three at once
        </ToggleButton>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <label className="mt-4 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-20">time window</span>
        <RangeInput
          min={1}
          max={40}
          step={0.5}
          value={tMax}
          onChange={(e) => setTMax(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-16 text-right">±{tMax.toFixed(1)} t<sub>P</sub></span>
      </label>
      <label className="mt-2 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-20">γ</span>
        <RangeInput
          min={0.05}
          max={1}
          step={0.005}
          value={gamma}
          onChange={(e) => setGamma(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono w-16 text-right">{gamma.toFixed(3)}</span>
      </label>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">fluid</div>
          <div className="text-emerald-300">{fluid.note}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">ρ<sub>c</sub></div>
          <div className="text-gray-300">{rhoC.toFixed(3)} ρ<sub>Planck</sub></div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">fastest H</div>
          <div className="text-gray-300">{Math.abs(peak.hubble).toFixed(3)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide">a at ±window</div>
          <div className="text-gray-300">{sample[sample.length - 1].a.toFixed(2)}</div>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-amber-900/60 bg-amber-950/30 px-3 py-2.5">
        <div className="text-[10px] uppercase tracking-wide text-amber-400/80 mb-1">
          what this demo does not show
        </div>
        <p className="text-xs text-amber-200/80 leading-relaxed">
          Every equation of state bounces, so the result is not an artefact of the massless
          scalar. But this is robustness within one quantisation prescription, not across all
          of them. The bounce depends on how the holonomy step is taken to scale with the
          volume, and other prescriptions give other answers. The field settled on the
          so-called improved dynamics because it puts the bounce at a fixed physical density
          rather than one that depends on the arbitrary fiducial cell you drew around the
          universe. That was a well-motivated choice. It was still a choice.
        </p>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Widen the time window and the solid curve settles onto the dashed one: far from the
        bounce the quantum universe is the classical universe, exactly. Narrow it and the two
        part company only in the last Planck time or so, where the dashed curve runs into zero
        and the solid one refuses to. Stiff matter dilutes fastest, so it makes the sharpest
        turn and the slowest subsequent growth.
      </p>
    </div>
  );
}
