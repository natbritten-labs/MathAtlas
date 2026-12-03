'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { entropy } from '@/lib/information-theory/entropy';
import {
  makeRng,
  sampleEntropyRates,
  typicalFraction,
} from '@/lib/information-theory/aep';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 320;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

const NUM_SAMPLES = 600;

interface SourcePreset {
  key: string;
  label: string;
  probs: number[];
}

const SOURCES: SourcePreset[] = [
  { key: 'fair-coin',     label: 'Fair coin',           probs: [0.5, 0.5] },
  { key: 'biased-coin',   label: 'Biased coin (0.85)',  probs: [0.85, 0.15] },
  { key: 'very-biased',   label: 'Very biased (0.97)',  probs: [0.97, 0.03] },
  { key: 'three-skew',    label: 'Skewed 3-symbol',     probs: [0.6, 0.3, 0.1] },
  { key: 'four-uniform',  label: 'Uniform 4-symbol',    probs: [0.25, 0.25, 0.25, 0.25] },
  { key: 'four-skew',     label: 'Skewed 4-symbol',     probs: [0.7, 0.15, 0.1, 0.05] },
];

export function TypicalSetExplorer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sourceKey, setSourceKey] = useState('biased-coin');
  const [n, setN] = useState(15);
  const [epsilon, setEpsilon] = useState(0.15);
  const [seed, setSeed] = useState(7);

  const source = useMemo(
    () => SOURCES.find((s) => s.key === sourceKey) ?? SOURCES[0],
    [sourceKey]
  );

  const H = useMemo(() => entropy(source.probs, 'bits'), [source]);

  const rates = useMemo(() => {
    const rng = makeRng(seed * 9973 + n * 31 + sourceKey.length);
    return sampleEntropyRates(source.probs, n, NUM_SAMPLES, rng);
  }, [source, n, seed, sourceKey]);

  const fracTypical = useMemo(
    () => typicalFraction(rates, H, epsilon),
    [rates, H, epsilon]
  );

  // Mean per-symbol log-prob across the samples (a Monte Carlo estimate of H)
  const meanRate = useMemo(() => {
    if (rates.length === 0) return 0;
    let s = 0;
    for (const r of rates) s += r;
    return s / rates.length;
  }, [rates]);

  // Standard deviation, useful for showing concentration
  const stdRate = useMemo(() => {
    if (rates.length === 0) return 0;
    let s = 0;
    for (const r of rates) s += (r - meanRate) ** 2;
    return Math.sqrt(s / rates.length);
  }, [rates, meanRate]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;

    // X-axis range: a window centered on H, wide enough to cover most samples
    // and at least the typicality band.
    const k = source.probs.length;
    const Hmax = Math.log2(k);
    const winHalf = Math.max(0.5, Math.max(epsilon * 2, H * 0.6));
    let xMin = Math.max(0, H - winHalf);
    let xMax = Math.min(Math.max(Hmax + 0.2, H + winHalf), H + winHalf);
    if (xMax - xMin < 0.5) {
      // Make sure we always have a visible window
      xMin = Math.max(0, H - 0.3);
      xMax = H + 0.3;
    }

    const xToScreen = (x: number) =>
      PAD_L + ((x - xMin) / (xMax - xMin)) * plotW;

    // Bin the samples
    const NUM_BINS = 36;
    const counts = new Array(NUM_BINS).fill(0);
    for (const r of rates) {
      const t = (r - xMin) / (xMax - xMin);
      const b = Math.max(0, Math.min(NUM_BINS - 1, Math.floor(t * NUM_BINS)));
      counts[b]++;
    }
    const maxC = Math.max(1, ...counts);
    const yToScreen = (c: number) => PAD_T + plotH - (c / maxC) * plotH;

    // Typicality band shading [H - eps, H + eps]
    const bandX1 = xToScreen(Math.max(xMin, H - epsilon));
    const bandX2 = xToScreen(Math.min(xMax, H + epsilon));
    if (bandX2 > bandX1) {
      ctx.fillStyle = 'rgba(251,191,36,0.12)';
      ctx.fillRect(bandX1, PAD_T, bandX2 - bandX1, plotH);
    }

    // Bars
    const binWpx = plotW / NUM_BINS;
    for (let b = 0; b < NUM_BINS; b++) {
      if (counts[b] === 0) continue;
      const binCenter = xMin + ((b + 0.5) / NUM_BINS) * (xMax - xMin);
      const inBand = Math.abs(binCenter - H) <= epsilon;
      ctx.fillStyle = inBand ? 'rgb(251,191,36)' : 'rgba(120,120,160,0.7)';
      const x = PAD_L + b * binWpx + 1;
      const y = yToScreen(counts[b]);
      const h = PAD_T + plotH - y;
      ctx.fillRect(x, y, Math.max(1, binWpx - 2), h);
    }

    // Axes
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    // X tick labels (every 0.2 bits, snapped)
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    const tickStep = (xMax - xMin) / 6;
    for (let i = 0; i <= 6; i++) {
      const v = xMin + i * tickStep;
      const x = xToScreen(v);
      ctx.fillText(v.toFixed(2), x - 12, PAD_T + plotH + 16);
      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      ctx.beginPath();
      ctx.moveTo(x, PAD_T);
      ctx.lineTo(x, PAD_T + plotH);
      ctx.stroke();
    }

    // X-axis label
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(
      '−(1/n) log₂ P(seq)   bits/symbol',
      PAD_L + plotW / 2 - 80,
      PAD_T + plotH + 36
    );

    // Vertical line at H
    const Hx = xToScreen(H);
    ctx.strokeStyle = 'rgba(251,191,36,0.95)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(Hx, PAD_T);
    ctx.lineTo(Hx, PAD_T + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(`H(X) = ${H.toFixed(3)}`, Hx + 4, PAD_T + 12);

    // Legend
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T + 4, 188, 36);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(CANVAS_W - PAD_R - 192, PAD_T + 12, 10, 8);
    ctx.fillStyle = 'rgba(120,120,160,0.9)';
    ctx.fillRect(CANVAS_W - PAD_R - 192, PAD_T + 26, 10, 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('typical sample', CANVAS_W - PAD_R - 176, PAD_T + 19);
    ctx.fillText('atypical', CANVAS_W - PAD_R - 176, PAD_T + 33);
  }, [rates, H, epsilon, source.probs]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-1">source:</span>
        {SOURCES.map((s) => (
          <ToggleButton
            pressed={sourceKey === s.key}
            onPressedChange={() => setSourceKey(s.key)}
            key={s.key}
          >
            {s.label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-16">length n</span>
          <RangeInput
            min={5}
            max={60}
            step={1}
            value={n}
            onChange={(e) => setN(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="font-mono w-8 text-right">{n}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-16">ε</span>
          <RangeInput
            min={0.02}
            max={0.5}
            step={0.01}
            value={epsilon}
            onChange={(e) => setEpsilon(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{epsilon.toFixed(2)}</span>
        </label>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>
          Resample (seed {seed})
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(X)</div>
          <div className="font-mono text-amber-300 text-base">{H.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">sample mean</div>
          <div className="font-mono text-gray-200 text-base">{meanRate.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">sample std</div>
          <div className="font-mono text-gray-200 text-base">{stdRate.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">% typical</div>
          <div className="font-mono text-amber-300 text-base">
            {(fracTypical * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Each bar is the count of sampled length-n sequences whose per-symbol
        log-probability lies in that bin. The dashed line marks H(X). As you
        crank up n, the histogram tightens around H — that is the AEP.
        Sequences whose rate lands inside the shaded band [H − ε, H + ε] are
        the ε-typical sequences. The standard deviation should shrink like
        roughly 1/√n.
      </p>
    </div>
  );
}
