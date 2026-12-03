'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { selfInformation } from '@/lib/information-theory/entropy';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 320;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

interface Benchmark {
  label: string;
  p: number;
}

const BENCHMARKS: Benchmark[] = [
  { label: 'fair coin lands heads',        p: 1 / 2 },
  { label: 'fair die rolls 6',             p: 1 / 6 },
  { label: 'specific card from a deck',    p: 1 / 52 },
  { label: 'pick from a class of 30',      p: 1 / 30 },
  { label: 'random byte = 0x42',           p: 1 / 256 },
  { label: 'lottery jackpot (1 in 14M)',   p: 1 / 14_000_000 },
];

export function SelfInformationDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [logP, setLogP] = useState(-1); // log10(p), so p ∈ (10^-9, 1)
  const p = Math.pow(10, logP);
  const I = selfInformation(p, 'bits');

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;

    // I(p) = -log₂ p — plot it as a function of p on log axis
    // x-axis: log10(p) from -9 to 0
    const xMin = -9;
    const xMax = 0;
    const xToScreen = (lp: number) => PAD_L + ((lp - xMin) / (xMax - xMin)) * plotW;
    // y-axis: bits from 0 to ~30
    const yMax = 32;
    const yToScreen = (y: number) => PAD_T + (1 - y / yMax) * plotH;

    // Grid + axis labels
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    for (let lp = xMin; lp <= xMax; lp++) {
      const x = xToScreen(lp);
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
      ctx.fillText(`10${supExp(lp)}`, x - 14, PAD_T + plotH + 16);
    }
    for (let bits = 0; bits <= 30; bits += 5) {
      const y = yToScreen(bits);
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + plotW, y);
      ctx.stroke();
      ctx.fillText(`${bits}`, 18, y + 4);
    }

    // Axes
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('p (log scale)', xToScreen(-4) - 28, PAD_T + plotH + 36);
    ctx.save();
    ctx.translate(14, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('I(p) bits', -28, 0);
    ctx.restore();

    // Curve: I(p) = -log₂ p, drawn against log10(p)
    // I(p) = -log10(p) / log10(2), so it's a straight line of slope -1/log10(2) ≈ -3.32
    ctx.strokeStyle = 'rgb(251,191,36)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const lp = xMin + (i / 240) * (xMax - xMin);
      const Ipix = -lp / Math.log10(2);
      const sx = xToScreen(lp);
      const sy = yToScreen(Math.min(yMax, Ipix));
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    // Benchmark dots
    for (const b of BENCHMARKS) {
      const lp = Math.log10(b.p);
      const ib = -lp / Math.log10(2);
      const sx = xToScreen(lp);
      const sy = yToScreen(Math.min(yMax, ib));
      ctx.fillStyle = 'rgba(148,163,184,0.85)';
      ctx.beginPath();
      ctx.arc(sx, sy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Current marker
    const lp = Math.log10(Math.max(1e-9, p));
    const sx = xToScreen(lp);
    const sy = yToScreen(Math.min(yMax, I));
    ctx.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, PAD_T + plotH);
    ctx.lineTo(sx, sy);
    ctx.lineTo(PAD_L, sy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251,191,36,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 10, 0, Math.PI * 2);
    ctx.stroke();
  }, [p, I]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Self-information of a single outcome: I(x) = −log₂ p(x). Rare outcomes carry more bits.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1">
          <span className="font-mono">log₁₀ p</span>
          <RangeInput
            min={-9}
            max={0}
            step={0.05}
            value={logP}
            onChange={(e) => setLogP(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-20 text-right">{p.toExponential(2)}</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">probability</div>
          <div className="font-mono text-gray-200 text-base">{p.toExponential(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">self-information</div>
          <div className="font-mono text-amber-300 text-base">{I.toFixed(3)} bits</div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs">
        {BENCHMARKS.map((b) => {
          const ib = selfInformation(b.p, 'bits');
          return (
            <ActionButton
              onClick={() => setLogP(Math.log10(b.p))}
              key={b.label}
              className="text-left gap-2"
            >
              <span className="font-mono text-amber-400 w-16 text-right">{ib.toFixed(2)} b</span>
              <span className="text-gray-400">·</span>
              <span>{b.label}</span>
            </ActionButton>
          );
        })}
      </div>
    </div>
  );
}

// Render a small superscript for an integer exponent.
function supExp(n: number): string {
  const map: Record<string, string> = {
    '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  };
  return n.toString().split('').map((c) => map[c] ?? c).join('');
}
