'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  jointEntropy,
  marginalX,
  marginalY,
  conditionalEntropyXgivenY,
  conditionalEntropyYgivenX,
  mutualInformation,
  normalizeJoint,
  independentJoint,
} from '@/lib/information-theory/joint';
import { entropy } from '@/lib/information-theory/entropy';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 460;

// Heatmap occupies the lower-left square; column-marginal bars sit above,
// row-marginal bars sit to the right.
const PAD_L = 60;     // leaves room for row labels (X = x_i)
const PAD_T = 80;     // leaves room for top column-marginal bars
const MARGIN_BAR = 70; // reserved on right for row-marginal bars
const PAD_B = 40;     // leaves room for column labels

const HEAT_W = CANVAS_W - PAD_L - MARGIN_BAR - 16;
const HEAT_H = CANVAS_H - PAD_T - PAD_B;

const PRESETS: { key: string; label: string; build: (n: number) => number[][] }[] = [
  {
    key: 'uniform',
    label: 'Uniform',
    build: (n) => {
      const v = 1 / (n * n);
      return Array.from({ length: n }, () => new Array(n).fill(v));
    },
  },
  {
    key: 'independent',
    label: 'Independent (skewed)',
    build: (n) => {
      // Skewed marginals so H(X), H(Y) are nontrivial but I(X;Y) ≈ 0.
      const px = new Array(n).fill(0).map((_, i) => 1 / (i + 1));
      const py = new Array(n).fill(0).map((_, i) => 1 / (n - i));
      const sx = px.reduce((a, b) => a + b, 0);
      const sy = py.reduce((a, b) => a + b, 0);
      const pxn = px.map((v) => v / sx);
      const pyn = py.map((v) => v / sy);
      return independentJoint(pxn, pyn);
    },
  },
  {
    key: 'identity',
    label: 'Y = X (perfect)',
    build: (n) => {
      const v = 1 / n;
      return Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => (i === j ? v : 0))
      );
    },
  },
  {
    key: 'noisy',
    label: 'Y ≈ X (noisy)',
    build: (n) => {
      const w: number[][] = Array.from({ length: n }, () => new Array(n).fill(0.05));
      for (let i = 0; i < n; i++) w[i][i] = 0.7;
      return normalizeJoint(w);
    },
  },
];

export function JointDistributionDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(4);
  const [joint, setJoint] = useState<number[][]>(() =>
    Array.from({ length: 4 }, () => new Array(4).fill(1 / 16))
  );
  const [presetKey, setPresetKey] = useState('uniform');
  const [hoveredCell, setHoveredCell] = useState<{ i: number; j: number } | null>(null);
  const [dragging, setDragging] = useState<{ i: number; j: number } | null>(null);

  // When n changes, reset to uniform.
  useEffect(() => {
    const v = 1 / (n * n);
    setJoint(Array.from({ length: n }, () => new Array(n).fill(v)));
    setPresetKey('uniform');
  }, [n]);

  const applyPreset = (key: string) => {
    const p = PRESETS.find((p) => p.key === key);
    if (!p) return;
    setJoint(p.build(n));
    setPresetKey(key);
  };

  const px = useMemo(() => marginalX(joint), [joint]);
  const py = useMemo(() => marginalY(joint), [joint]);
  const hX = useMemo(() => entropy(px), [px]);
  const hY = useMemo(() => entropy(py), [py]);
  const hXY = useMemo(() => jointEntropy(joint), [joint]);
  const hXgY = useMemo(() => conditionalEntropyXgivenY(joint), [joint]);
  const hYgX = useMemo(() => conditionalEntropyYgivenX(joint), [joint]);
  const I = useMemo(() => mutualInformation(joint), [joint]);

  const cellW = HEAT_W / n;
  const cellH = HEAT_H / n;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Find peak for color scaling
    let pMax = 0;
    for (const row of joint) for (const v of row) if (v > pMax) pMax = v;
    if (pMax <= 0) pMax = 1 / (n * n);

    // Heatmap cells
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const p = joint[i][j];
        const t = Math.min(1, p / pMax);
        // amber ramp: dark gray -> warm amber
        const r = Math.floor(15 + (251 - 15) * t);
        const g = Math.floor(15 + (191 - 15) * t);
        const b = Math.floor(28 + (36 - 28) * t);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        const x = PAD_L + j * cellW;
        const y = PAD_T + i * cellH;
        ctx.fillRect(x, y, cellW - 1, cellH - 1);

        // Hover/drag highlight
        const isFocus =
          (hoveredCell && hoveredCell.i === i && hoveredCell.j === j) ||
          (dragging && dragging.i === i && dragging.j === j);
        if (isFocus) {
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 0.5, y + 0.5, cellW - 2, cellH - 2);
        }

        // Cell value text (only legible for n <= 5)
        if (n <= 5) {
          ctx.fillStyle = t > 0.55 ? '#1f1304' : '#cbd5e1';
          ctx.font = '10px ui-monospace, monospace';
          const label = p.toFixed(3);
          const w = ctx.measureText(label).width;
          ctx.fillText(label, x + cellW / 2 - w / 2, y + cellH / 2 + 3);
        }
      }
    }

    // Row labels (X = x_i) on the left
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i < n; i++) {
      const y = PAD_T + i * cellH + cellH / 2 + 4;
      ctx.fillText(`x${i + 1}`, PAD_L - 24, y);
    }
    // Column labels (Y = y_j) below
    for (let j = 0; j < n; j++) {
      const x = PAD_L + j * cellW + cellW / 2 - 8;
      ctx.fillText(`y${j + 1}`, x, PAD_T + HEAT_H + 16);
    }

    // Axis titles
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText('Y', PAD_L + HEAT_W / 2 - 4, PAD_T + HEAT_H + 32);
    ctx.save();
    ctx.translate(18, PAD_T + HEAT_H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('X', 0, 0);
    ctx.restore();

    // Marginal bar charts
    // Column marginals P(Y) above the heatmap (bars going down from top)
    const marginMax = Math.max(...px, ...py, 1e-9);
    const colBarH = PAD_T - 22;
    const colBaseY = PAD_T - 4;
    ctx.fillStyle = 'rgba(251,191,36,0.85)';
    for (let j = 0; j < n; j++) {
      const v = py[j];
      const h = (v / marginMax) * colBarH;
      const x = PAD_L + j * cellW + 2;
      const w = cellW - 4;
      ctx.fillRect(x, colBaseY - h, w, h);
    }
    // P(Y) label
    ctx.fillStyle = '#fbbf24';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('P(Y)', PAD_L + HEAT_W / 2 - 14, 16);

    // Row marginals P(X) to the right of the heatmap
    const rowBarW = MARGIN_BAR - 16;
    const rowBaseX = PAD_L + HEAT_W + 8;
    for (let i = 0; i < n; i++) {
      const v = px[i];
      const w = (v / marginMax) * rowBarW;
      const y = PAD_T + i * cellH + 2;
      const h = cellH - 4;
      ctx.fillStyle = 'rgba(251,191,36,0.85)';
      ctx.fillRect(rowBaseX, y, w, h);
    }
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('P(X)', rowBaseX, PAD_T - 6);
  }, [joint, n, cellW, cellH, hoveredCell, dragging, px, py]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Translate pointer to cell coords; null if outside heatmap
  const cellAt = (e: React.PointerEvent<HTMLCanvasElement>): { i: number; j: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    if (sx < PAD_L || sx > PAD_L + HEAT_W) return null;
    if (sy < PAD_T || sy > PAD_T + HEAT_H) return null;
    const j = Math.floor((sx - PAD_L) / cellW);
    const i = Math.floor((sy - PAD_T) / cellH);
    if (i < 0 || i >= n || j < 0 || j >= n) return null;
    return { i, j };
  };

  // On drag, increase the focused cell and rescale the rest so the joint
  // still sums to 1. Vertical drag = "pump up" amount; we map screen-y
  // displacement-from-cell-center directly to a target probability for that cell.
  const setProbAt = (
    i: number,
    j: number,
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    // Map y-position within the cell to a target probability: top of heatmap
    // = high probability, bottom of heatmap = low. Use the full heatmap so the
    // user gets fine control regardless of where the cell is.
    const tFromTop = (sy - PAD_T) / HEAT_H; // 0 at top, 1 at bottom
    const target = Math.max(0, Math.min(0.999, 1 - tFromTop));

    setJoint((prev) => {
      const next = prev.map((row) => row.slice());
      const oldCell = next[i][j];
      const otherSum = 1 - oldCell;
      next[i][j] = target;
      const remaining = 1 - target;
      if (otherSum > 1e-9) {
        const k = remaining / otherSum;
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            if (!(r === i && c === j)) next[r][c] = prev[r][c] * k;
          }
        }
      } else {
        // All other cells were zero — spread the remaining mass uniformly.
        const each = remaining / (n * n - 1);
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            if (!(r === i && c === j)) next[r][c] = each;
          }
        }
      }
      return next;
    });
    setPresetKey('custom');
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = cellAt(e);
    if (!cell) return;
    canvasRef.current?.setPointerCapture(e.pointerId);
    setDragging(cell);
    setProbAt(cell.i, cell.j, e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragging) {
      setProbAt(dragging.i, dragging.j, e);
    } else {
      setHoveredCell(cellAt(e));
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDragging(null);
  };
  const onPointerLeave = () => {
    setHoveredCell(null);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-2">presets:</span>
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={presetKey === p.key}
            onPressedChange={() => applyPreset(p.key)}
            key={p.key}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-ns-resize touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono">grid n &times; n</span>
          <RangeInput
            min={2}
            max={6}
            step={1}
            value={n}
            onChange={(e) => setN(parseInt(e.target.value, 10))}
            className="w-32"
          />
          <span className="font-mono w-6 text-right">{n}</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(X)</div>
          <div className="font-mono text-amber-300 text-base">{hX.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(Y)</div>
          <div className="font-mono text-amber-300 text-base">{hY.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(X, Y)</div>
          <div className="font-mono text-amber-200 text-base">{hXY.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(X | Y)</div>
          <div className="font-mono text-gray-200 text-base">{hXgY.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(Y | X)</div>
          <div className="font-mono text-gray-200 text-base">{hYgX.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2 ring-1 ring-amber-500/40">
          <div className="text-amber-400 text-[10px] uppercase">I(X ; Y)</div>
          <div className="font-mono text-amber-300 text-base">{I.toFixed(3)}</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Each cell of the heatmap is one joint probability P(X = x<sub>i</sub>, Y = y<sub>j</sub>). Drag
        a cell up or down to redistribute probability mass; the other cells rescale
        so the total still sums to 1. The bars on top and right are the marginals
        P(Y) and P(X). Try the &quot;Y = X&quot; preset: H(X | Y) collapses to 0 and
        I(X ; Y) jumps to log&#8322; n. The &quot;Independent&quot; preset drives
        I(X ; Y) to 0 with no change to the marginals.
      </p>
    </div>
  );
}
