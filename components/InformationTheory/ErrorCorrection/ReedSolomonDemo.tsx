'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  polyEval,
  reedSolomonDecode,
  reedSolomonEncode,
  singletonMaxDistance,
} from '@/lib/information-theory/codes';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 40;
const PAD_R = 20;

const PRIME = 11; // small prime field GF(11)

// Pseudo-random integer 0..p-1 with a deterministic seed for reproducibility.
function seedrand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function ReedSolomonDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(7);
  const [k, setK] = useState(3);
  const [numErrors, setNumErrors] = useState(1);
  // Data symbols (length k) — we resample on demand.
  const [dataSeed, setDataSeed] = useState(7);

  const data = useMemo(() => {
    const rand = seedrand(dataSeed);
    return Array.from({ length: k }, () => Math.floor(rand() * PRIME));
  }, [k, dataSeed]);

  const encoded = useMemo(() => reedSolomonEncode(data, n, PRIME), [data, n]);

  // Build the corrupted received vector. We choose `numErrors` random
  // positions and set them to a different symbol than the original.
  const [errorSeed, setErrorSeed] = useState(11);
  const received = useMemo(() => {
    const rand = seedrand(errorSeed);
    const ys = encoded.ys.slice();
    const indices = Array.from({ length: n }, (_, i) => i);
    // Knuth shuffle
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const errPositions = indices.slice(0, Math.min(numErrors, n));
    for (const idx of errPositions) {
      // Choose a different symbol.
      let v = Math.floor(rand() * (PRIME - 1));
      if (v >= ys[idx]) v++;
      ys[idx] = v;
    }
    return { ys, errPositions };
  }, [encoded, errorSeed, numErrors, n]);

  const decoded = useMemo(
    () => reedSolomonDecode(received.ys, encoded.xs, k, PRIME),
    [received.ys, encoded.xs, k]
  );

  const dMax = singletonMaxDistance(n, k); // d for an MDS code = n - k + 1
  const tMax = Math.floor((dMax - 1) / 2); // correctable error count

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;

    // Axes: x in 0..n-1, y in 0..PRIME-1.
    const xToScreen = (x: number) =>
      PAD_L + (x / Math.max(1, n - 1)) * plotW;
    const yToScreen = (y: number) =>
      PAD_T + plotH - (y / (PRIME - 1)) * plotH;

    ctx.strokeStyle = 'rgba(148,163,184,0.15)';
    ctx.lineWidth = 1;
    for (let i = 0; i < PRIME; i++) {
      const y = yToScreen(i);
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + plotW, y);
      ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      const x = xToScreen(i);
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(148,163,184,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    // Y-tick labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    for (let i = 0; i < PRIME; i++) {
      ctx.fillText(`${i}`, 16, yToScreen(i) + 3);
    }
    for (let i = 0; i < n; i++) {
      ctx.fillText(`${i}`, xToScreen(i) - 3, PAD_T + plotH + 16);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('x (eval point)', PAD_L + plotW - 80, PAD_T + plotH + 36);
    ctx.save();
    ctx.translate(12, PAD_T + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`y mod ${PRIME}`, -28, 0);
    ctx.restore();

    // Original polynomial (smooth-ish dotted curve through encoded points).
    // Polynomial is over GF(p), so a smooth curve is a fiction — we draw the
    // encoded integer points as the "true" signal and connect them with light
    // amber dashed lines.
    ctx.strokeStyle = 'rgba(251,191,36,0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const sx = xToScreen(encoded.xs[i]);
      const sy = yToScreen(encoded.ys[i]);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Recovered polynomial (solid emerald, if decoding succeeded).
    if (decoded.coeffs) {
      ctx.strokeStyle = decoded.success ? 'rgb(52,211,153)' : 'rgb(239,68,68)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const v = polyEval(decoded.coeffs, encoded.xs[i], PRIME);
        const sx = xToScreen(encoded.xs[i]);
        const sy = yToScreen(v);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    // Encoded points (true codeword).
    for (let i = 0; i < n; i++) {
      const sx = xToScreen(encoded.xs[i]);
      const sy = yToScreen(encoded.ys[i]);
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
    }

    // Received points (red ring on errors, amber otherwise).
    for (let i = 0; i < n; i++) {
      const sx = xToScreen(encoded.xs[i]);
      const sy = yToScreen(received.ys[i]);
      const isErr = received.errPositions.includes(i);
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.strokeStyle = isErr ? '#ef4444' : 'rgba(148,163,184,0.7)';
      ctx.lineWidth = isErr ? 2.5 : 1.5;
      ctx.stroke();
      if (isErr) {
        // Draw a vertical line connecting received to true value to highlight error.
        const trueY = yToScreen(encoded.ys[i]);
        ctx.strokeStyle = 'rgba(239,68,68,0.45)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, trueY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Header
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 13px ui-monospace, monospace';
    fillMathText(ctx, `RS(n=${n}, k=${k}) over GF(${PRIME}) • d_min = ${dMax} • corrects ${tMax}`,
      16,
      22
    );
  }, [n, k, encoded, received, decoded, dMax, tMax]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Keep k <= n constraint when sliders move.
  const handleN = (val: number) => {
    setN(val);
    if (k > val) setK(val);
    if (numErrors > val) setNumErrors(val);
  };
  const handleK = (val: number) => {
    setK(Math.min(val, n));
  };

  const polyString = (coeffs: number[]) =>
    coeffs
      .map((c, i) => {
        if (c === 0) return null;
        if (i === 0) return `${c}`;
        if (i === 1) return `${c}x`;
        return `${c}x^${i}`;
      })
      .filter(Boolean)
      .join(' + ') || '0';

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-3 mb-3 items-center text-xs text-gray-300">
        <label className="flex items-center gap-2">
          <span className="font-mono">n</span>
          <RangeInput
            min={3}
            max={10}
            step={1}
            value={n}
            onChange={(e) => handleN(parseInt(e.target.value, 10))}
            className="w-24"
          />
          <span className="font-mono w-6 text-right">{n}</span>
        </label>
        <label className="flex items-center gap-2">
          <span className="font-mono">k</span>
          <RangeInput
            min={1}
            max={Math.min(7, n)}
            step={1}
            value={k}
            onChange={(e) => handleK(parseInt(e.target.value, 10))}
            className="w-24"
          />
          <span className="font-mono w-6 text-right">{k}</span>
        </label>
        <label className="flex items-center gap-2">
          <span className="font-mono">errors</span>
          <RangeInput
            min={0}
            max={Math.min(n, 5)}
            step={1}
            value={numErrors}
            onChange={(e) => setNumErrors(parseInt(e.target.value, 10))}
            className="w-24"
          />
          <span className="font-mono w-6 text-right">{numErrors}</span>
        </label>
        <ActionButton onClick={() => setDataSeed((s) => s + 1)} className="ml-auto">
          new data
        </ActionButton>
        <ActionButton primary tone="rose" onClick={() => setErrorSeed((s) => s + 1)}>
          new errors
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">data symbols</div>
          <div className="font-mono text-amber-300">{data.join(' ')}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">codeword (mod {PRIME})</div>
          <div className="font-mono text-amber-300">{encoded.ys.join(' ')}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">received</div>
          <div className="font-mono text-rose-300">{received.ys.join(' ')}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">decoded data</div>
          <div className={`font-mono ${decoded.success ? 'text-emerald-300' : 'text-rose-300'}`}>
            {decoded.coeffs ? decoded.coeffs.join(' ') : '—'}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">true polynomial</div>
          <div className="font-mono text-amber-300"><MathText>{polyString(data)}</MathText></div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">recovered polynomial</div>
          <div className={`font-mono ${decoded.success ? 'text-emerald-300' : 'text-rose-300'}`}>
            <MathText>{decoded.coeffs ? polyString(decoded.coeffs) : 'decoding failed'}</MathText>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Encode k = {k} symbols by treating them as the coefficients of a
        polynomial and evaluating at n = {n} points in GF({PRIME}). The Singleton
        bound says d ≤ n − k + 1 = {dMax}, so this code corrects up to{' '}
        {tMax} symbol errors. Push the error slider beyond {tMax} and watch the
        recovered polynomial diverge from the true one — decoding is no longer
        guaranteed.
      </p>
    </div>
  );
}
