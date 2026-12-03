'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { normalize, type EntropyUnit } from '@/lib/information-theory/entropy';
import { klDivergence } from '@/lib/information-theory/kl';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 360;
const PAD_T = 30;
const PAD_B = 50;
const PAD_L = 50;
const PAD_R = 30;

const P_COLOR = 'rgb(251,146,60)';   // orange-400
const P_FILL  = 'rgba(251,146,60,0.55)';
const Q_COLOR = 'rgb(96,165,250)';   // blue-400
const Q_FILL  = 'rgba(96,165,250,0.55)';

type ActiveDist = 'p' | 'q';

interface Preset {
  key: string;
  label: string;
  build: (k: number) => { p: number[]; q: number[] };
}

const PRESETS: Preset[] = [
  {
    key: 'uniform-vs-peaked',
    label: 'Uniform vs Peaked',
    build: (k) => ({
      p: new Array(k).fill(1 / k),
      q: normalize([0.7, ...new Array(k - 1).fill(0.3 / (k - 1))]),
    }),
  },
  {
    key: 'shifted',
    label: 'Two Shifted Modes',
    build: (k) => {
      const p = new Array(k).fill(0.05);
      const q = new Array(k).fill(0.05);
      p[Math.floor(k / 4)] = 0.6;
      q[Math.floor((3 * k) / 4)] = 0.6;
      return { p: normalize(p), q: normalize(q) };
    },
  },
  {
    key: 'support-mismatch',
    label: 'Support Mismatch (∞)',
    build: (k) => {
      // p has full support, q has zero on the last symbol — KL(p ‖ q) = ∞
      const p = new Array(k).fill(1 / k);
      const q = new Array(k).fill(1 / (k - 1));
      q[k - 1] = 0;
      return { p, q };
    },
  },
  {
    key: 'equal',
    label: 'p = q (KL = 0)',
    build: (k) => {
      const p = normalize(new Array(k).fill(0).map((_, i) => 1 / (i + 1)));
      return { p, q: p.slice() };
    },
  },
];

export function KLAsymmetryDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [k, setK] = useState(5);
  const [p, setP] = useState<number[]>(() => new Array(5).fill(1 / 5));
  const [q, setQ] = useState<number[]>(() => normalize([0.6, 0.1, 0.1, 0.1, 0.1]));
  const [active, setActive] = useState<ActiveDist>('p');
  const [unit, setUnit] = useState<EntropyUnit>('bits');
  const [presetKey, setPresetKey] = useState('uniform-vs-peaked');
  const [dragging, setDragging] = useState<number | null>(null);

  // When k changes, reset to a fresh preset.
  useEffect(() => {
    const preset = PRESETS.find((pr) => pr.key === 'uniform-vs-peaked')!;
    const { p: pp, q: qq } = preset.build(k);
    setP(pp);
    setQ(qq);
    setPresetKey('uniform-vs-peaked');
  }, [k]);

  const applyPreset = (key: string) => {
    const preset = PRESETS.find((pr) => pr.key === key);
    if (!preset) return;
    const { p: pp, q: qq } = preset.build(k);
    setP(pp);
    setQ(qq);
    setPresetKey(key);
  };

  const klPQ = useMemo(() => klDivergence(p, q, unit), [p, q, unit]);
  const klQP = useMemo(() => klDivergence(q, p, unit), [p, q, unit]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;
    const slotW = plotW / k;

    // Axes
    ctx.strokeStyle = 'rgba(148,163,184,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, monospace';
    for (let i = 0; i <= 4; i++) {
      const v = i / 4;
      const y = PAD_T + plotH - v * plotH;
      ctx.fillText(v.toFixed(2), 8, y + 4);
      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + plotW, y);
      ctx.stroke();
    }

    // Bars: each symbol gets a slot; p (orange, left half) and q (blue, right half).
    for (let i = 0; i < k; i++) {
      const xSlot = PAD_L + i * slotW;
      const subW = slotW * 0.4;
      const gap = slotW * 0.06;

      const drawBar = (
        prob: number,
        x0: number,
        fill: string,
        outline: string,
        emphasize: boolean
      ) => {
        const barH = prob * plotH;
        const y = PAD_T + plotH - barH;
        ctx.fillStyle = fill;
        ctx.fillRect(x0, y, subW, barH);
        ctx.strokeStyle = outline;
        ctx.lineWidth = emphasize ? 2 : 1;
        ctx.strokeRect(x0, y, subW, barH);
      };

      drawBar(p[i], xSlot + gap, P_FILL, P_COLOR, active === 'p');
      drawBar(q[i], xSlot + gap + subW + gap, Q_FILL, Q_COLOR, active === 'q');

      // Symbol label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(`x${i + 1}`, xSlot + slotW / 2 - 8, PAD_T + plotH + 14);

      // Numeric labels
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(251,146,60,0.85)';
      ctx.fillText(p[i].toFixed(2), xSlot + gap, PAD_T + plotH + 28);
      ctx.fillStyle = 'rgba(96,165,250,0.85)';
      ctx.fillText(q[i].toFixed(2), xSlot + gap + subW + gap, PAD_T + plotH + 28);
    }

    // KL readouts (top right)
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 220, PAD_T - 22, 208, 18);
    ctx.fillStyle = '#fb923c';
    ctx.font = '11px ui-monospace, monospace';
    const klStr =
      klPQ === Infinity ? '∞' : klPQ.toFixed(3);
    ctx.fillText(
      `D(p ‖ q) = ${klStr} ${unit}`,
      CANVAS_W - PAD_R - 212,
      PAD_T - 8
    );
  }, [k, p, q, klPQ, unit, active]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Pointer interactions: click within a sub-bar slot drags that probability.
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const plotW = CANVAS_W - PAD_L - PAD_R;
    const slotW = plotW / k;
    const idx = Math.floor((sx - PAD_L) / slotW);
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

    const setter = active === 'p' ? setP : setQ;
    const dist = active === 'p' ? p : q;
    const others = dist.reduce((s, w, i) => (i === idx ? s : s + w), 0);
    const remaining = 1 - newWeight;
    const next = dist.slice();
    next[idx] = newWeight;
    if (others > 1e-9) {
      for (let i = 0; i < next.length; i++) {
        if (i !== idx) next[i] = (dist[i] / others) * remaining;
      }
    } else {
      const each = remaining / (next.length - 1);
      for (let i = 0; i < next.length; i++) if (i !== idx) next[i] = each;
    }
    setter(next);
    setPresetKey('custom');
  }

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-1">presets:</span>
        {PRESETS.map((pr) => (
          <ToggleButton
            pressed={presetKey === pr.key}
            onPressedChange={() => applyPreset(pr.key)}
            tone="orange"
            key={pr.key}
          >
            {pr.label}
          </ToggleButton>
        ))}
      </div>

      <div className="flex items-center gap-2 mb-3 text-xs text-gray-400">
        <span>edit:</span>
        <div className="flex gap-1 bg-gray-800 rounded-md p-1">
          <ToggleButton
            pressed={active === 'p'}
            onPressedChange={() => setActive('p')}
            tone="orange"
          >
            p (orange)
          </ToggleButton>
          <ToggleButton pressed={active === 'q'} onPressedChange={() => setActive('q')} tone="blue">
            q (blue)
          </ToggleButton>
        </div>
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
            min={3}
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
            <ToggleButton
              pressed={unit === u}
              onPressedChange={() => setUnit(u)}
              tone="orange"
              key={u}
            >
              {u}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-md px-3 py-2 bg-orange-900/30 border border-orange-800/60">
          <div className="text-orange-300 text-[10px] uppercase">D(p ‖ q)</div>
          <div className="font-mono text-orange-200 text-base">
            {klPQ === Infinity ? '∞' : klPQ.toFixed(4)} <span className="text-gray-500 text-xs">{unit}</span>
          </div>
          <div className="text-[10px] text-gray-400 mt-0.5">extra cost when truth is p, code is for q</div>
        </div>
        <div className="rounded-md px-3 py-2 bg-blue-900/30 border border-blue-800/60">
          <div className="text-blue-300 text-[10px] uppercase">D(q ‖ p)</div>
          <div className="font-mono text-blue-200 text-base">
            {klQP === Infinity ? '∞' : klQP.toFixed(4)} <span className="text-gray-500 text-xs">{unit}</span>
          </div>
          <div className="text-[10px] text-gray-400 mt-0.5">flip the roles &mdash; usually a different number</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Pick which distribution you are editing, then drag any orange or blue bar
        up or down. The other bars in that distribution rescale automatically.
        Notice that <span className="text-orange-400">D(p ‖ q)</span> and{' '}
        <span className="text-blue-400">D(q ‖ p)</span> are usually
        different — that is the famous asymmetry of KL. Try the
        Support Mismatch preset: q assigns probability zero to a symbol p still
        uses, and D(p ‖ q) blows up to infinity.
      </p>
    </div>
  );
}
