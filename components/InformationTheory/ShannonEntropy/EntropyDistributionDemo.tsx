'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  entropy,
  maxEntropy,
  normalize,
  unitLabel,
  type EntropyUnit,
} from '@/lib/information-theory/entropy';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

const PRESETS: { key: string; label: string; build: (k: number) => number[] }[] = [
  {
    key: 'uniform',
    label: 'Uniform',
    build: (k) => new Array(k).fill(1 / k),
  },
  {
    key: 'almost-deterministic',
    label: 'Near-Deterministic',
    build: (k) => normalize([0.94, ...new Array(k - 1).fill(0.06 / (k - 1))]),
  },
  {
    key: 'descending',
    label: 'Descending (Zipf-ish)',
    build: (k) => normalize(new Array(k).fill(0).map((_, i) => 1 / (i + 1))),
  },
  {
    key: 'two-modes',
    label: 'Two Modes',
    build: (k) => {
      const w = new Array(k).fill(0.05);
      w[0] = 0.4;
      w[Math.floor(k / 2)] = 0.4;
      return normalize(w);
    },
  },
];

export function EntropyDistributionDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [k, setK] = useState(4);
  const [probs, setProbs] = useState<number[]>(() => new Array(4).fill(0.25));
  const [unit, setUnit] = useState<EntropyUnit>('bits');
  const [presetKey, setPresetKey] = useState('uniform');
  const [dragging, setDragging] = useState<number | null>(null);

  // When k changes, reset to uniform
  useEffect(() => {
    setProbs(new Array(k).fill(1 / k));
    setPresetKey('uniform');
  }, [k]);

  const applyPreset = (key: string) => {
    const p = PRESETS.find((p) => p.key === key);
    if (p) {
      setProbs(p.build(k));
      setPresetKey(key);
    }
  };

  const h = useMemo(() => entropy(probs, unit), [probs, unit]);
  const hMax = useMemo(() => maxEntropy(k, unit), [k, unit]);
  const efficiency = hMax > 0 ? h / hMax : 0;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;
    const barW = plotW / k;

    // Y-axis: probability from 0 to 1
    ctx.strokeStyle = 'rgba(148,163,184,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    // Y-axis ticks
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i <= 4; i++) {
      const v = i / 4;
      const y = PAD_T + plotH - v * plotH;
      ctx.fillText(v.toFixed(2), 8, y + 4);
      ctx.strokeStyle = 'rgba(148,163,184,0.1)';
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + plotW, y);
      ctx.stroke();
    }

    // Bars
    for (let i = 0; i < k; i++) {
      const p = probs[i];
      const x = PAD_L + i * barW + barW * 0.12;
      const w = barW * 0.76;
      const barH = p * plotH;
      const y = PAD_T + plotH - barH;
      // Color the bars by their contribution to entropy (-p log p) — peaks around p ≈ 1/e ≈ 0.37
      const contrib = p > 0 ? -p * Math.log(p) : 0;
      const t = Math.min(1, contrib / (1 / Math.E));
      const r = Math.floor(180 + 75 * t);
      const g = Math.floor(120 + 70 * t);
      const b = Math.floor(40 + 40 * (1 - t));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, w, barH);
      // Outline
      ctx.strokeStyle = 'rgba(252,211,77,0.6)';
      ctx.strokeRect(x, y, w, barH);
      // Label below: probability value
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(p.toFixed(3), x + w / 2 - 14, PAD_T + plotH + 16);
      // Symbol label
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = '#64748b';
      ctx.fillText(`x${(i + 1).toString()}`, x + w / 2 - 6, PAD_T + plotH + 32);
    }

    // Title overlay
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T - 22, 188, 18);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(
      `H(X) = ${h.toFixed(3)} ${unitLabel(unit)}`,
      CANVAS_W - PAD_R - 192,
      PAD_T - 8
    );
  }, [k, probs, h, unit]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Drag a bar by clicking + dragging vertically
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const plotW = CANVAS_W - PAD_L - PAD_R;
    const barW = plotW / k;
    const idx = Math.floor((sx - PAD_L) / barW);
    if (idx < 0 || idx >= k) return;
    canvas.setPointerCapture(e.pointerId);
    setDragging(idx);
    setProbAt(idx, e);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragging === null) return;
    setProbAt(dragging, e);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDragging(null);
  };

  function setProbAt(idx: number, e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const plotH = CANVAS_H - PAD_T - PAD_B;
    const raw = (PAD_T + plotH - sy) / plotH;
    const newWeight = Math.max(0, Math.min(1, raw));

    // Build new weight vector: change one entry, redistribute the rest
    // proportionally so the total still sums to 1.
    setProbs((prev) => {
      const others = prev.reduce((s, w, i) => (i === idx ? s : s + w), 0);
      const remaining = 1 - newWeight;
      const next = prev.slice();
      next[idx] = newWeight;
      if (others > 1e-9) {
        for (let i = 0; i < next.length; i++) {
          if (i !== idx) next[i] = (prev[i] / others) * remaining;
        }
      } else {
        // Edge case: all other bars were zero. Spread evenly.
        const each = remaining / (next.length - 1);
        for (let i = 0; i < next.length; i++) if (i !== idx) next[i] = each;
      }
      return next;
    });
    setPresetKey('custom');
  }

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
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono">alphabet size k</span>
          <RangeInput
            min={2}
            max={8}
            step={1}
            value={k}
            onChange={(e) => setK(parseInt(e.target.value, 10))}
            className="w-32"
          />
          <span className="font-mono w-6 text-right">{k}</span>
        </label>
        <div className="ml-auto flex gap-1 bg-gray-800 rounded-md p-1">
          {(['bits', 'nats'] as EntropyUnit[]).map((u) => (
            <ToggleButton pressed={unit === u} onPressedChange={() => setUnit(u)} key={u}>
              {u}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(X)</div>
          <div className="font-mono text-amber-300 text-base">{h.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">max H = log₂ k</div>
          <div className="font-mono text-gray-300 text-base">{hMax.toFixed(3)}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">efficiency</div>
          <div className="font-mono text-gray-300 text-base">
            {(efficiency * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Drag any bar up or down. The other bars rescale automatically so the
        distribution still sums to 1. Entropy is maximized when the distribution
        is uniform — every outcome equally surprising. A near-deterministic
        distribution carries almost no information.
      </p>
    </div>
  );
}
