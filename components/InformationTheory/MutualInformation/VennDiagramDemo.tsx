'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  jointEntropy,
  marginalX,
  marginalY,
  conditionalEntropyXgivenY,
  conditionalEntropyYgivenX,
  mutualInformation,
} from '@/lib/information-theory/joint';
import { entropy } from '@/lib/information-theory/entropy';
import { RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 380;

/**
 * Build a 2x2 joint for binary X with P(X=1) = p, and binary Y where the
 * "agreement" parameter q = P(Y = X | X) controls the channel:
 *   q = 1   -> Y = X (perfectly informative)
 *   q = 0.5 -> Y independent of X
 *   q = 0   -> Y = 1 - X (still perfectly informative; just relabel)
 */
function correlatedBinaryJoint(p: number, q: number): number[][] {
  // P(X=0,Y=0) = (1-p) q
  // P(X=0,Y=1) = (1-p) (1-q)
  // P(X=1,Y=0) = p (1-q)
  // P(X=1,Y=1) = p q
  return [
    [(1 - p) * q, (1 - p) * (1 - q)],
    [p * (1 - q), p * q],
  ];
}

export function VennDiagramDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [p, setP] = useState(0.5);
  const [q, setQ] = useState(0.85);

  const joint = correlatedBinaryJoint(p, q);
  const px = marginalX(joint);
  const py = marginalY(joint);
  const hX = entropy(px);
  const hY = entropy(py);
  const hXY = jointEntropy(joint);
  const hXgY = conditionalEntropyXgivenY(joint);
  const hYgX = conditionalEntropyYgivenX(joint);
  const I = mutualInformation(joint);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Layout: two circles whose total area = H(X, Y), areas proportional to H(X)
    // and H(Y), and intersection area = I(X; Y). For a clean visual we treat
    // each circle as an "entropy disk" with area proportional to H. We still
    // need the intersection to look right when I = 0 (separated) and when
    // I = H(X) = H(Y) (fully overlapping). We use a continuous overlap parameter.
    //
    // Trick: we don't try to make the geometric overlap exactly equal I; instead
    // we use a normalized overlap fraction f = I / max(H(X), H(Y)) ∈ [0, 1] and
    // place the circles so that the visual intersection scales with f. The
    // numeric labels carry the precise values.

    const maxH = Math.max(hX, hY, 0.5); // never zero
    // Pick radii so the bigger entropy circle has ~125 px radius.
    const baseR = 120;
    const rX = baseR * Math.sqrt(Math.max(0.01, hX) / maxH);
    const rY = baseR * Math.sqrt(Math.max(0.01, hY) / maxH);

    const f = Math.min(1, I / Math.max(hX, hY, 1e-9));
    // Center distance: 0 (full overlap) when f -> 1, rX + rY (no overlap) when f -> 0
    const cy = CANVAS_H / 2 - 10;
    const cxMid = CANVAS_W / 2;
    const minDist = Math.abs(rX - rY); // smaller circle inside larger one
    const maxDist = rX + rY;
    const dist = maxDist - (maxDist - minDist) * f;
    const cxX = cxMid - dist / 2;
    const cxY = cxMid + dist / 2;

    // Draw H(X) circle (left) — slightly transparent amber
    ctx.beginPath();
    ctx.arc(cxX, cy, rX, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251,191,36,0.32)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251,191,36,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw H(Y) circle (right) — slightly transparent cyan
    ctx.beginPath();
    ctx.arc(cxY, cy, rY, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56,189,248,0.32)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56,189,248,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Labels
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('H(X)', cxX - rX - 4, cy - rX - 8);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('H(Y)', cxY + rY - 28, cy - rY - 8);

    // Region labels with values
    ctx.font = '11px ui-monospace, monospace';
    // X-only crescent ≈ H(X | Y)
    ctx.fillStyle = '#fde68a';
    ctx.fillText(
      `H(X | Y) = ${hXgY.toFixed(3)}`,
      cxX - rX + 8,
      cy + 4
    );
    // Y-only crescent ≈ H(Y | X)
    ctx.fillStyle = '#bae6fd';
    const ygxLabel = `H(Y | X) = ${hYgX.toFixed(3)}`;
    const ygxW = ctx.measureText(ygxLabel).width;
    ctx.fillText(ygxLabel, cxY + rY - 8 - ygxW, cy + 4);

    // Intersection ≈ I(X; Y)
    if (f > 0.01) {
      ctx.fillStyle = '#fff7ed';
      const iLabel = `I(X ; Y) = ${I.toFixed(3)}`;
      const iLabelW = ctx.measureText(iLabel).width;
      ctx.fillText(iLabel, cxMid - iLabelW / 2, cy + 4);
    } else {
      // Show I = 0 between the circles
      ctx.fillStyle = '#94a3b8';
      const lbl = `I(X ; Y) = ${I.toFixed(3)}`;
      const w = ctx.measureText(lbl).width;
      ctx.fillText(lbl, cxMid - w / 2, cy + 4);
    }

    // H(X, Y) total label below
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px ui-monospace, monospace';
    const totalLabel = `H(X, Y) = ${hXY.toFixed(3)} bits  =  H(X) + H(Y) − I(X ; Y)`;
    const totalW = ctx.measureText(totalLabel).width;
    ctx.fillText(totalLabel, cxMid - totalW / 2, CANVAS_H - 12);
  }, [hX, hY, hXY, hXgY, hYgX, I]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Two binary variables X and Y. The amber crescent is H(X | Y) — what you
        still don&apos;t know about X after seeing Y. The cyan crescent is
        H(Y | X). Their intersection is I(X ; Y), the bits of overlap.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md"
      />

      <div className="mt-3 grid sm:grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-28">P(X = 1) = p</span>
          <RangeInput
            min={0.01}
            max={0.99}
            step={0.01}
            value={p}
            onChange={(e) => setP(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{p.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono w-28">agreement q</span>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={q}
            onChange={(e) => setQ(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{q.toFixed(2)}</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs">
        <ReadoutTile label="H(X)" value={hX} accent="amber" />
        <ReadoutTile label="H(Y)" value={hY} accent="cyan" />
        <ReadoutTile label="H(X, Y)" value={hXY} accent="gray" />
        <ReadoutTile label="H(X | Y)" value={hXgY} accent="gray" />
        <ReadoutTile label="H(Y | X)" value={hYgX} accent="gray" />
        <ReadoutTile label="I(X ; Y)" value={I} accent="amber-strong" />
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Slide the agreement q toward 1 (Y copies X) and the circles slide
        together — I(X ; Y) climbs to H(X) and the conditional entropies vanish.
        Slide q to 1/2 and the circles separate completely — I(X ; Y) drops to
        zero, recovering H(X, Y) = H(X) + H(Y) for independent variables. q = 0
        means Y always disagrees with X, which is just as informative as q = 1.
      </p>
    </div>
  );
}

function ReadoutTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: 'amber' | 'cyan' | 'gray' | 'amber-strong';
}) {
  const valueClass =
    accent === 'amber'
      ? 'text-amber-300'
      : accent === 'cyan'
      ? 'text-cyan-300'
      : accent === 'amber-strong'
      ? 'text-amber-300'
      : 'text-gray-200';
  const wrapperClass =
    accent === 'amber-strong'
      ? 'bg-gray-800 rounded-md px-3 py-2 ring-1 ring-amber-500/40'
      : 'bg-gray-800 rounded-md px-3 py-2';
  return (
    <div className={wrapperClass}>
      <div className="text-gray-400 text-[10px] uppercase">{label}</div>
      <div className={`font-mono ${valueClass} text-base`}>{value.toFixed(3)}</div>
    </div>
  );
}
