'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { binaryEntropy } from '@/lib/information-theory/entropy';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const CANVAS_W = 560;
const CANVAS_H = 360;

/**
 * Visualize the partition of binary sequence space.
 *
 * Total sequences: 2^n. Typical-set size: ≈ 2^(nH(p)).
 * For p ≠ 1/2 the typical set is a tiny sliver of the full cube.
 *
 * We can't draw 2^n cells when n is large, so we render two area-scaled
 * rectangles: outer = 2^n, inner = 2^(nH). The inner rectangle is centered
 * inside the outer one with its area on the same scale, so the visual ratio
 * is exactly 2^(n(1−H)).
 *
 * To keep things readable for large n, we cap the outer rectangle at the
 * canvas and let the inner shrink toward zero — which is exactly the
 * intuition the AEP delivers.
 */

export function TypicalVsAtypical({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(20);
  const [p, setP] = useState(0.85);

  const Hp = binaryEntropy(p, 'bits');
  const ratioLog2 = n * (1 - Hp); // log₂(|all| / |typical|)
  const ratio = Math.pow(2, ratioLog2);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const cx = CANVAS_W / 2;
    const cy = CANVAS_H / 2 + 8;

    const outerW = 460;
    const outerH = 240;
    const outerArea = outerW * outerH;

    // Inner = typical set. Inner_area / Outer_area = 2^(nH) / 2^n = 2^(-n(1-H)).
    const fraction = Math.pow(2, -n * (1 - Hp));
    const innerArea = outerArea * fraction;
    // Use the same aspect ratio as the outer rectangle.
    const aspect = outerW / outerH;
    let innerW = Math.sqrt(innerArea * aspect);
    let innerH = innerW / aspect;
    // Floor at 1px so something is always visible.
    innerW = Math.max(1, innerW);
    innerH = Math.max(1, innerH);

    // Outer rectangle (all 2^n sequences) — gray fill
    const outerX = cx - outerW / 2;
    const outerY = cy - outerH / 2;
    ctx.fillStyle = 'rgba(60, 60, 90, 0.55)';
    ctx.fillRect(outerX, outerY, outerW, outerH);
    ctx.strokeStyle = 'rgba(148,163,184,0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(outerX, outerY, outerW, outerH);

    // Inner rectangle (typical set) — amber fill
    const innerX = cx - innerW / 2;
    const innerY = cy - innerH / 2;
    ctx.fillStyle = 'rgba(251,191,36,0.85)';
    ctx.fillRect(innerX, innerY, innerW, innerH);
    ctx.strokeStyle = 'rgb(251,191,36)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(innerX, innerY, innerW, innerH);

    // Outer label (top-left of outer)
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '12px ui-monospace, monospace';
    fillMathText(ctx, `all 2^n sequences = ${formatPow2(n)}`, outerX + 10, outerY - 8);

    // Inner label (only show if visible)
    if (innerW >= 60 && innerH >= 18) {
      ctx.fillStyle = '#1f1300';
      ctx.font = 'bold 11px ui-monospace, monospace';
      const label = `typical ≈ 2^(nH) = ${formatPow2(n * Hp)}`;
      fillMathText(ctx, label, innerX + 6, innerY + 14);
    } else {
      // Annotate with a leader line. The note sits inside the outer rectangle,
      // right-aligned, because there is no room for it beyond the edge.
      const line1 = `typical ≈ 2^(nH)`;
      const line2 = `= ${formatPow2(n * Hp)}`;
      ctx.font = '11px ui-monospace, monospace';
      const annotRight = outerX + outerW - 10;
      const annotX = annotRight - Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width);
      const annotY = innerY + innerH / 2;
      ctx.strokeStyle = 'rgba(251,191,36,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(innerX + innerW, innerY + innerH / 2);
      ctx.lineTo(annotX - 4, annotY);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.textAlign = 'right';
      fillMathText(ctx, line1, annotRight, annotY - 4);
      fillMathText(ctx, line2, annotRight, annotY + 10);
      ctx.textAlign = 'left';
    }

    // Footnote: the visual ratio
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    fillMathText(ctx, `area ratio  |all| / |typical|  =  2^(n(1−H))  =  ${formatPow2(ratioLog2)}`,
      outerX,
      outerY + outerH + 22
    );
  }, [n, Hp, ratioLog2]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        For a binary source with bias p, the full sequence space has 2<sup>n</sup>{' '}
        elements, but the typical set only ≈ 2<sup>nH(p)</sup>. The ratio is exact —
        the rectangles are area-scaled.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-16">length n</span>
          <RangeInput
            min={1}
            max={80}
            step={1}
            value={n}
            onChange={(e) => setN(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="font-mono w-8 text-right">{n}</span>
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
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(p)</div>
          <div className="font-mono text-amber-300 text-base">
            {Hp.toFixed(3)}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">2<sup>n</sup></div>
          <div className="font-mono text-gray-200 text-base"><MathText>{formatPow2(n)}</MathText></div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">2<sup>nH</sup></div>
          <div className="font-mono text-amber-300 text-base">
            <MathText>{formatPow2(n * Hp)}</MathText>
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">ratio</div>
          <div className="font-mono text-gray-200 text-base">
            <MathText>{formatRatio(ratio)}</MathText>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        For a fair coin (p = 1/2) the typical set is the entire sequence space
        — there is nothing to compress. Push p toward 1 and the typical set
        becomes a vanishing sliver of the full cube, even though it still
        carries almost all of the probability. That gap is exactly Shannon&apos;s
        compression budget.
      </p>
    </div>
  );
}

/**
 * Format a number as `2^k` if k is non-trivial, otherwise as plain decimal.
 * Uses scientific notation for the explicit value when it is too big for
 * native JS doubles to print cleanly.
 */
function formatPow2(log2value: number): string {
  if (!isFinite(log2value)) return '∞';
  if (log2value < 30) {
    const v = Math.round(Math.pow(2, log2value));
    return v.toLocaleString();
  }
  // 2^k = 10^(k log10(2))
  const log10 = log2value * Math.log10(2);
  const exp = Math.floor(log10);
  const mantissa = Math.pow(10, log10 - exp);
  return `${mantissa.toFixed(2)} × 10^${exp}`;
}

function formatRatio(r: number): string {
  if (!isFinite(r)) return '∞';
  if (r < 1.5) return r.toFixed(2) + '×';
  if (r < 1e4) return Math.round(r).toLocaleString() + '×';
  const log10 = Math.log10(r);
  const exp = Math.floor(log10);
  const mantissa = Math.pow(10, log10 - exp);
  return `${mantissa.toFixed(1)} × 10^${exp}×`;
}
