'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { binaryEntropy } from '@/lib/information-theory/entropy';
import {
  empiricalEntropyRate,
  isTypical,
  makeRng,
  sampleSequence,
  typicalFraction,
  sampleEntropyRates,
} from '@/lib/information-theory/aep';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 220;

const NUM_TRIALS = 800;

/**
 * Compressibility / Shannon source coding demo.
 *
 * Generate a long binary sequence with bias p, then "compress" it by
 * encoding only typical sequences. The achievable per-symbol bit rate
 * converges to H(p) as n grows.
 */
export function CompressibilityDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(50);
  const [p, setP] = useState(0.85);
  const [epsilon, setEpsilon] = useState(0.1);
  const [seed, setSeed] = useState(11);

  const probs = useMemo(() => [p, 1 - p], [p]);
  const Hp = binaryEntropy(p, 'bits');

  // Sample one example sequence to display
  const exampleSeq = useMemo(() => {
    const rng = makeRng(seed * 7919 + 13);
    return sampleSequence(probs, n, rng);
  }, [probs, n, seed]);

  const exampleRate = useMemo(
    () => empiricalEntropyRate(exampleSeq, probs),
    [exampleSeq, probs]
  );

  const exampleTypical = useMemo(
    () => isTypical(exampleSeq, probs, epsilon, Hp),
    [exampleSeq, probs, epsilon, Hp]
  );

  // Many trials → estimate P(typical) and average achieved rate
  const trialRates = useMemo(() => {
    const rng = makeRng(seed * 6151 + n * 17 + Math.floor(p * 1000));
    return sampleEntropyRates(probs, n, NUM_TRIALS, rng);
  }, [probs, n, seed, p]);

  const fracTypical = useMemo(
    () => typicalFraction(trialRates, Hp, epsilon),
    [trialRates, Hp, epsilon]
  );

  // Achieved rate: typical sequences encoded with ⌈n(H+ε)⌉ bits, atypical
  // ones with the worst-case n bits (a literal copy). Divide by n to get
  // bits per symbol.
  const achievedRate = useMemo(() => {
    const typicalBitsPerSeq = Math.ceil(n * (Hp + epsilon));
    const atypicalBitsPerSeq = n;
    return (
      (fracTypical * typicalBitsPerSeq + (1 - fracTypical) * atypicalBitsPerSeq) /
      n
    );
  }, [fracTypical, n, Hp, epsilon]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw the example sequence as a row of cells (0 = dark, 1 = amber-ish)
    const PAD = 18;
    const TOP = 30;
    const cells = exampleSeq.length;
    const maxCellW = (CANVAS_W - 2 * PAD) / cells;
    const cellW = Math.max(2, Math.min(20, maxCellW));
    const totalW = cells * cellW;
    const startX = (CANVAS_W - totalW) / 2;
    const cellH = 28;

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(`a sample sequence (n = ${n}, bias p = ${p.toFixed(2)})`, startX, TOP - 8);

    for (let i = 0; i < cells; i++) {
      const v = exampleSeq[i];
      const x = startX + i * cellW;
      ctx.fillStyle = v === 0 ? 'rgba(251,191,36,0.85)' : 'rgba(60,60,90,0.85)';
      ctx.fillRect(x, TOP, cellW - (cellW > 4 ? 1 : 0), cellH);
    }
    // Border around the sequence
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(startX, TOP, totalW, cellH);

    // Status line: typical or not
    ctx.fillStyle = exampleTypical ? '#fbbf24' : '#f87171';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(
      `−(1/n) log₂ P = ${exampleRate.toFixed(3)}   ${
        exampleTypical ? '· typical (within ε of H)' : '· atypical (outside ε band)'
      }`,
      startX,
      TOP + cellH + 18
    );

    // Bar comparison: raw n bits per symbol vs achieved rate vs H(p)
    const barTop = TOP + cellH + 38;
    const barH = 22;
    const labelW = 110;
    const barX = startX + labelW;
    const barMaxW = totalW - labelW;
    const barRange = 1.0; // all rates are in [0, 1] bits per symbol for binary

    const drawBar = (
      y: number,
      label: string,
      value: number,
      color: string,
      labelColor: string
    ) => {
      ctx.fillStyle = labelColor;
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(label, startX, y + barH / 2 + 4);
      ctx.fillStyle = 'rgba(40,40,60,0.55)';
      ctx.fillRect(barX, y, barMaxW, barH);
      ctx.fillStyle = color;
      const w = Math.max(1, Math.min(barMaxW, (value / barRange) * barMaxW));
      ctx.fillRect(barX, y, w, barH);
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(`${value.toFixed(3)} b/sym`, barX + barMaxW + 6, y + barH / 2 + 4);
    };

    drawBar(barTop,            'raw',       1.0,          'rgba(120,120,160,0.85)', '#cbd5e1');
    drawBar(barTop + barH + 6, 'achieved',  achievedRate, 'rgba(251,191,36,0.85)',  '#cbd5e1');
    drawBar(barTop + 2 * (barH + 6), 'H(p) limit', Hp,    'rgba(34,197,94,0.85)',   '#cbd5e1');
  }, [exampleSeq, exampleRate, exampleTypical, n, p, achievedRate, Hp]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        &ldquo;Compress&rdquo; by encoding typical sequences with ⌈n(H + ε)⌉ bits
        and atypical ones literally with n bits. The achieved rate converges to
        H(p) — Shannon&apos;s source coding theorem.
      </p>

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
            min={10}
            max={300}
            step={1}
            value={n}
            onChange={(e) => setN(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="font-mono w-10 text-right">{n}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-16">bias p</span>
          <RangeInput
            min={0.5}
            max={0.99}
            step={0.01}
            value={p}
            onChange={(e) => setP(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{p.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-16">ε</span>
          <RangeInput
            min={0.02}
            max={0.4}
            step={0.01}
            value={epsilon}
            onChange={(e) => setEpsilon(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{epsilon.toFixed(2)}</span>
        </label>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <ActionButton onClick={() => setSeed((s) => s + 1)}>
          New sample (seed {seed})
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(p) limit</div>
          <div className="font-mono text-emerald-300 text-base">
            {Hp.toFixed(3)}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">achieved</div>
          <div className="font-mono text-amber-300 text-base">
            {achievedRate.toFixed(3)}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">% typical</div>
          <div className="font-mono text-gray-200 text-base">
            {(fracTypical * 100).toFixed(1)}%
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">overhead</div>
          <div className="font-mono text-gray-200 text-base">
            {((achievedRate - Hp) * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Increase n and the achieved rate squeezes down toward H(p), the
        information-theoretic floor. Tighten ε (smaller band) and the floor
        is closer, but the typical-set probability shrinks unless n is large
        enough to compensate. This is exactly the trade-off in Shannon&apos;s
        source coding theorem: for any rate above H, there exists an n large
        enough that we can encode typical sequences within budget and ignore
        the vanishing tail.
      </p>
    </div>
  );
}
