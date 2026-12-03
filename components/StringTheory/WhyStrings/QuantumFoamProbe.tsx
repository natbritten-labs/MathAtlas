'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Quantum Foam Probe
// ---------------------------------------------------------------------------
// A spacetime grid that looks perfectly smooth at everyday scales, but
// dissolves into violent "quantum foam" as the probe wavelength approaches
// the Planck length. Includes the punchline: squeezing a point probe below
// the Planck length concentrates so much energy that it collapses into a
// black hole — while a string probe simply refuses to shrink further.
// ---------------------------------------------------------------------------

const EXP_MIN = 15; // 10^-15 m — proton scale
const EXP_MAX = 37; // beyond the Planck length
const PLANCK_EXP = 35;
const STRING_EXP = 34; // illustrative string length ~10x Planck

interface FoamReadout {
  lambda: string;
  energyGeV: string;
  schwarzschild: string;
  blackHole: boolean;
}

function computeReadout(exp: number): FoamReadout {
  const lambda = Math.pow(10, -exp); // meters
  const energyGeV = 1.24e-15 / lambda; // E = hc/lambda in GeV
  const rs = 3.28e-69 / lambda; // Schwarzschild radius of that energy, meters
  return {
    lambda: `10⁻${exp.toFixed(1)} m`,
    energyGeV: energyGeV.toExponential(1),
    schwarzschild: rs.toExponential(1),
    blackHole: rs >= lambda,
  };
}

function foamFactor(exp: number): number {
  // 0 at everyday scales, ramps up near the Planck length
  const f = (exp - 29) / (PLANCK_EXP - 29);
  return Math.min(Math.max(f, 0), 1.35);
}

function drawFoam(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  time: number,
  exp: number,
  probeIsString: boolean,
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, W, H);

  const effectiveExp = probeIsString ? Math.min(exp, STRING_EXP) : exp;
  const foam = foamFactor(effectiveExp);
  const amp = foam * 14;

  // Displacement field: sum of incommensurate sines = froth
  const displace = (x: number, y: number): [number, number] => {
    if (amp <= 0.01) return [0, 0];
    const dx =
      Math.sin(x * 0.045 + time * 1.9) * Math.cos(y * 0.061 + time * 1.3) +
      0.6 * Math.sin(x * 0.11 - time * 2.7 + y * 0.05) +
      0.4 * Math.sin(y * 0.16 + time * 3.4);
    const dy =
      Math.cos(x * 0.052 - time * 1.6) * Math.sin(y * 0.048 + time * 2.1) +
      0.6 * Math.cos(y * 0.12 + time * 2.4 + x * 0.06) +
      0.4 * Math.sin(x * 0.14 - time * 3.1);
    return [dx * amp * 0.5, dy * amp * 0.5];
  };

  // Grid
  const cols = 22;
  const rows = 14;
  const cellW = W / cols;
  const cellH = H / rows;

  const foamColor = foam > 0.01
    ? `rgba(${99 + Math.floor(foam * 90)}, ${102 + Math.floor(foam * 40)}, 241, ${0.35 + foam * 0.3})`
    : 'rgba(99, 102, 241, 0.35)';
  ctx.strokeStyle = foamColor;
  ctx.lineWidth = 1;

  // Horizontal lines
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    for (let c = 0; c <= cols * 2; c++) {
      const x = (c / 2) * cellW;
      const y = r * cellH;
      const [dx, dy] = displace(x, y);
      if (c === 0) ctx.moveTo(x + dx, y + dy);
      else ctx.lineTo(x + dx, y + dy);
    }
    ctx.stroke();
  }
  // Vertical lines
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    for (let r = 0; r <= rows * 2; r++) {
      const x = c * cellW;
      const y = (r / 2) * cellH;
      const [dx, dy] = displace(x, y);
      if (r === 0) ctx.moveTo(x + dx, y + dy);
      else ctx.lineTo(x + dx, y + dy);
    }
    ctx.stroke();
  }

  // Foam bubbles at extreme zoom
  if (foam > 0.55) {
    const bubbleAlpha = (foam - 0.55) * 0.9;
    for (let i = 0; i < 26; i++) {
      const bx = (Math.sin(i * 12.9898) * 0.5 + 0.5) * W;
      const by = (Math.sin(i * 78.233) * 0.5 + 0.5) * H;
      const phase = time * (1.5 + (i % 5) * 0.6) + i;
      const r = (6 + (i % 7) * 3) * (0.5 + 0.5 * Math.sin(phase));
      if (r < 1.5) continue;
      ctx.strokeStyle = `rgba(165, 180, 252, ${bubbleAlpha * (0.25 + 0.3 * Math.sin(phase))})`;
      ctx.beginPath();
      ctx.arc(bx + Math.sin(phase) * 6, by + Math.cos(phase * 0.7) * 6, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // ---- Probe ----
  const cx = W / 2;
  const cy = H / 2;
  const readout = computeReadout(exp);

  if (!probeIsString && readout.blackHole) {
    // Point probe collapsed into a black hole
    const rBH = 34 + 6 * Math.sin(time * 3);
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rBH * 2);
    grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    grad.addColorStop(0.5, 'rgba(30, 10, 60, 0.9)');
    grad.addColorStop(1, 'rgba(129, 140, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rBH * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rBH, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EVENT HORIZON', cx, cy - rBH - 12);
  } else if (probeIsString) {
    // String probe: a wobbling loop that cannot shrink below the string length
    const rBase = 34;
    ctx.strokeStyle = '#a5b4fc';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#818cf8';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    const n = 80;
    for (let i = 0; i <= n; i++) {
      const th = (i / n) * Math.PI * 2;
      const r = rBase + 5 * Math.sin(3 * th + time * 4) + 3 * Math.sin(5 * th - time * 3);
      const px = cx + r * Math.cos(th);
      const py = cy + r * Math.sin(th);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else {
    // Point probe: a wave packet whose drawn wavelength shrinks with exp
    const lambdaPx = Math.max(80 - (exp - EXP_MIN) * 3.2, 10);
    ctx.strokeStyle = '#f0abfc';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#d946ef';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    const packetW = 150;
    for (let px = -packetW; px <= packetW; px += 2) {
      const envelope = Math.exp(-(px * px) / (2 * 55 * 55));
      const y = cy + envelope * 26 * Math.sin((px / lambdaPx) * Math.PI * 2 - time * 6);
      if (px === -packetW) ctx.moveTo(cx + px, y);
      else ctx.lineTo(cx + px, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Scale label
  ctx.fillStyle = '#9ca3af';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`probe wavelength: ${readout.lambda}`, 12, H - 12);
  if (probeIsString && exp > STRING_EXP) {
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText(`string refuses to shrink below ~10⁻${STRING_EXP} m`, 12, H - 28);
  }
}

export function QuantumFoamProbe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [exp, setExp] = useState(20);
  const [probeIsString, setProbeIsString] = useState(false);

  const expRef = useRef(exp);
  const probeRef = useRef(probeIsString);
  useEffect(() => { expRef.current = exp; }, [exp]);
  useEffect(() => { probeRef.current = probeIsString; }, [probeIsString]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = Math.min(window.devicePixelRatio, 2);
    const w = parent.clientWidth;
    const h = 400;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const start = performance.now();
    const draw = (now: number) => {
      animRef.current = requestAnimationFrame(draw);
      const t = (now - start) / 1000;
      drawFoam(ctx, w, h, t, expRef.current, probeRef.current);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  const readout = computeReadout(exp);
  const pointFails = !probeIsString && readout.blackHole;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="w-full bg-[#0a0a1a]">
        <canvas ref={canvasRef} className="w-full" style={{ height: 400 }} />
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Probe wavelength: 10⁻{exp.toFixed(1)} m
          </label>
          <RangeInput
            min={EXP_MIN}
            max={EXP_MAX}
            step={0.1}
            value={exp}
            onChange={(e) => setExp(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-gray-500 font-mono mt-1">
            <span>10⁻¹⁵ m (proton)</span>
            <span>10⁻³⁵ m (Planck length)</span>
            <span>10⁻³⁷ m</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-md overflow-hidden border border-border">
            <ToggleButton
              pressed={!probeIsString}
              onPressedChange={() => setProbeIsString(false)}
              size="default"
            >
              Point probe
            </ToggleButton>
            <ToggleButton
              pressed={probeIsString}
              onPressedChange={() => setProbeIsString(true)}
              size="default"
            >
              String probe
            </ToggleButton>
          </div>

          {pointFails && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-500 animate-pulse">
              Probe collapsed into a black hole — measurement impossible
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-gray-100 dark:bg-gray-900/60 rounded p-2">
          <div>
            <span className="text-gray-500 block">Wavelength λ</span>
            <span className="text-gray-800 dark:text-white">{readout.lambda}</span>
          </div>
          <div>
            <span className="text-gray-500 block">Probe energy E = hc/λ</span>
            <span className="text-indigo-500 dark:text-indigo-400">{readout.energyGeV} GeV</span>
          </div>
          <div>
            <span className="text-gray-500 block">Schwarzschild radius</span>
            <span className={readout.blackHole ? 'text-red-500' : 'text-gray-800 dark:text-white'}>
              {readout.schwarzschild} m
            </span>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          To see smaller details you need shorter wavelengths — and therefore higher energies.
          Near the Planck length, those energies warp spacetime itself into a churning quantum
          foam. Push a point probe past 10⁻³⁵ m and its Schwarzschild radius exceeds its
          wavelength: it collapses into a black hole before it can measure anything. A string
          probe sidesteps the catastrophe — it has a minimum size and simply cannot resolve
          distances below the string length.
        </p>
      </div>
    </div>
  );
}
