'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { entropy, maxEntropy, normalize } from '@/lib/machine-learning/information';
import { ActionButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PADDING = { top: 24, right: 16, bottom: 36, left: 44 };

type DistributionPreset = {
  key: string;
  label: string;
  build: (k: number) => number[];
};

const PRESETS: DistributionPreset[] = [
  {
    key: 'uniform',
    label: 'Uniform',
    build: (k) => new Array(k).fill(1 / k),
  },
  {
    key: 'one-hot',
    label: 'One-hot',
    build: (k) => {
      const v = new Array(k).fill(0);
      v[0] = 1;
      return v;
    },
  },
  {
    key: 'two-hot',
    label: 'Two-hot',
    build: (k) => {
      const v = new Array(k).fill(0);
      v[0] = 0.5;
      v[k - 1] = 0.5;
      return v;
    },
  },
  {
    key: 'skewed',
    label: 'Skewed',
    build: (k) => {
      const w = new Array(k).fill(0).map((_, i) => Math.exp(-i));
      return normalize(w);
    },
  },
];

const CLASS_COUNTS = [2, 3, 4, 5, 6, 8] as const;

export function EntropyExplorer({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [k, setK] = useState<number>(4);
  const [p, setP] = useState<number[]>(() => PRESETS[0].build(4));
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [animTarget, setAnimTarget] = useState<number[] | null>(null);

  // Reset distribution when k changes
  useEffect(() => {
    setP(PRESETS[0].build(k));
    setAnimTarget(null);
  }, [k]);

  // Smooth animation toward a preset target
  useEffect(() => {
    if (!animTarget) return;
    let id: number;
    const tick = () => {
      setP((prev) => {
        let done = true;
        const next = prev.map((pi, i) => {
          const t = animTarget[i];
          const delta = t - pi;
          if (Math.abs(delta) > 1e-3) done = false;
          return pi + delta * 0.18;
        });
        if (done) {
          setAnimTarget(null);
          return animTarget;
        }
        return next;
      });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [animTarget]);

  // Live readouts
  const Hbits = useMemo(() => entropy(p, 'bits'), [p]);
  const Hmax = useMemo(() => maxEntropy(p.length, 'bits'), [p.length]);
  const efficiency = Hmax > 0 ? Hbits / Hmax : 0;

  // ---- Render ----
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PADDING.left - PADDING.right;
    const plotH = CANVAS_H - PADDING.top - PADDING.bottom;

    // y-axis: probability 0..1
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PADDING.left, PADDING.top);
    ctx.lineTo(PADDING.left, PADDING.top + plotH);
    ctx.lineTo(PADDING.left + plotW, PADDING.top + plotH);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '11px ui-monospace, monospace';
    for (let g = 0; g <= 4; g++) {
      const y = PADDING.top + plotH - (g / 4) * plotH;
      const v = (g / 4).toFixed(2);
      ctx.fillText(v, 6, y + 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      ctx.moveTo(PADDING.left, y);
      ctx.lineTo(PADDING.left + plotW, y);
      ctx.stroke();
    }

    // Bars
    const k = p.length;
    const slot = plotW / k;
    const barW = Math.max(8, slot * 0.7);
    for (let i = 0; i < k; i++) {
      const x = PADDING.left + slot * i + (slot - barW) / 2;
      const h = p[i] * plotH;
      const y = PADDING.top + plotH - h;

      // Glow ring on dragged bar
      if (i === draggingIndex) {
        ctx.fillStyle = 'rgba(16,185,129,0.15)';
        ctx.fillRect(x - 4, PADDING.top, barW + 8, plotH);
      }

      ctx.fillStyle = '#10b981';
      ctx.fillRect(x, y, barW, h);

      // Cap
      ctx.fillStyle = '#34d399';
      ctx.fillRect(x, y, barW, 3);

      // Label below
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.font = '11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`c${i + 1}`, x + barW / 2, PADDING.top + plotH + 16);
      ctx.fillText(p[i].toFixed(2), x + barW / 2, PADDING.top + plotH + 30);
      ctx.textAlign = 'left';
    }

    // Max-entropy reference (uniform)
    const uy = PADDING.top + plotH - (1 / k) * plotH;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(PADDING.left, uy);
    ctx.lineTo(PADDING.left + plotW, uy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('uniform = 1/k', PADDING.left + plotW - 80, uy - 4);
  }, [p, draggingIndex]);

  useEffect(() => {
    draw();
  }, [draw]);

  // ---- Interaction ----
  // Drag a bar to set its probability; redistribute the remainder uniformly
  // among the other classes so the total stays at 1.
  const probabilityFromPointer = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
      const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
      const plotW = CANVAS_W - PADDING.left - PADDING.right;
      const plotH = CANVAS_H - PADDING.top - PADDING.bottom;
      const localX = sx - PADDING.left;
      if (localX < 0 || localX > plotW) return null;
      const idx = Math.min(p.length - 1, Math.max(0, Math.floor((localX / plotW) * p.length)));
      const newProb = Math.max(
        0,
        Math.min(1, 1 - (sy - PADDING.top) / plotH)
      );
      return { idx, newProb };
    },
    [p.length]
  );

  const setBar = (idx: number, newProb: number) => {
    setP((prev) => {
      const k = prev.length;
      const others = k - 1;
      const remaining = 1 - newProb;
      const oldOthersSum = prev.reduce((s, v, i) => (i === idx ? s : s + v), 0);
      const next = prev.slice();
      if (oldOthersSum < 1e-9 || others === 0) {
        next[idx] = newProb;
        const share = others > 0 ? remaining / others : 0;
        for (let i = 0; i < k; i++) if (i !== idx) next[i] = share;
      } else {
        // Scale others proportionally so total remains 1
        const scale = remaining / oldOthersSum;
        for (let i = 0; i < k; i++) {
          next[i] = i === idx ? newProb : prev[i] * scale;
        }
      }
      // numerical clean-up
      let sum = 0;
      for (const v of next) sum += v;
      for (let i = 0; i < k; i++) next[i] = next[i] / sum;
      return next;
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setAnimTarget(null);
    const hit = probabilityFromPointer(e);
    if (!hit) return;
    canvasRef.current?.setPointerCapture(e.pointerId);
    setDraggingIndex(hit.idx);
    setBar(hit.idx, hit.newProb);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingIndex === null) return;
    const hit = probabilityFromPointer(e);
    if (!hit) return;
    setBar(draggingIndex, hit.newProb);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDraggingIndex(null);
  };

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <span className="font-mono">k</span>
          <select
            value={k}
            onChange={(e) => setK(parseInt(e.target.value, 10))}
            className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs"
          >
            {CLASS_COUNTS.map((n) => (
              <option key={n} value={n}>
                {n} classes
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2 ml-auto">
          {PRESETS.map((preset) => (
            <ActionButton onClick={() => setAnimTarget(preset.build(k))} key={preset.key}>
              {preset.label}
            </ActionButton>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-pointer touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400">Entropy H(p)</div>
          <div className="font-mono text-emerald-300 text-lg">
            {Hbits.toFixed(3)} <span className="text-gray-500 text-sm">bits</span>
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400">Maximum log₂(k)</div>
          <div className="font-mono text-gray-200 text-lg">
            {Hmax.toFixed(3)} <span className="text-gray-500 text-sm">bits</span>
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400">Efficiency H/Hₘₐₓ</div>
          <div className="font-mono text-gray-200 text-lg">
            {(efficiency * 100).toFixed(1)}<span className="text-gray-500 text-sm">%</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Drag any bar to change its probability — the others rescale so the total stays at 1.
        Try the <strong>Uniform</strong> preset and watch entropy hit the dashed maximum
        log₂(k). Try <strong>One-hot</strong> and watch entropy collapse to zero — perfect
        certainty has no information content.
      </p>
    </div>
  );
}
