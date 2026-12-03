'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { entropy, normalize } from '@/lib/information-theory/entropy';
import {
  crossEntropy,
  huffmanCodeLengths,
  klDivergence,
} from '@/lib/information-theory/kl';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 320;
const PAD_T = 30;
const PAD_B = 70;
const PAD_L = 50;
const PAD_R = 30;

const P_COLOR = 'rgb(251,146,60)';
const Q_COLOR = 'rgb(96,165,250)';

// A small, fixed alphabet for the source. Each preset is a probability vector
// of length 6 — small enough that Huffman code lengths are easy to read off.
const SYMBOLS = ['A', 'B', 'C', 'D', 'E', 'F'];
const K = SYMBOLS.length;

const PRESETS: { key: string; label: string; build: () => number[] }[] = [
  {
    key: 'natural',
    label: 'English-like',
    build: () => normalize([0.30, 0.22, 0.18, 0.14, 0.10, 0.06]),
  },
  {
    key: 'uniform',
    label: 'Uniform',
    build: () => new Array(K).fill(1 / K),
  },
  {
    key: 'peaked',
    label: 'Peaked',
    build: () => normalize([0.55, 0.20, 0.10, 0.07, 0.05, 0.03]),
  },
];

export function CrossEntropyAsCoding({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetKey, setPresetKey] = useState('natural');
  const [p, setP] = useState<number[]>(() => PRESETS[0].build());
  // morph t ∈ [0, 1]: q = (1 − t) · q0 + t · p, where q0 is "very wrong"
  // (uniform). At t = 0 you code with a uniform code; at t = 1 you code with
  // a code matched to p, and cross-entropy collapses to H(p).
  const [t, setT] = useState(0);

  // q0: the misspecified starting distribution. We anchor it as the reverse of
  // p, so q0 puts most of its mass where p puts least — a deliberately "bad"
  // model. As t slides toward 1, q morphs toward p.
  const q0 = useMemo(() => normalize(p.slice().reverse()), [p]);
  const q = useMemo(() => {
    const out = new Array<number>(K);
    for (let i = 0; i < K; i++) out[i] = (1 - t) * q0[i] + t * p[i];
    return normalize(out);
  }, [p, q0, t]);

  const codeLens = useMemo(() => huffmanCodeLengths(q), [q]);
  const Hp = useMemo(() => entropy(p, 'bits'), [p]);
  const Hpq = useMemo(() => crossEntropy(p, q, 'bits'), [p, q]);
  const KLpq = useMemo(() => klDivergence(p, q, 'bits'), [p, q]);
  // Expected Huffman code length under p — the actual achievable rate.
  const Lavg = useMemo(() => {
    let s = 0;
    for (let i = 0; i < K; i++) s += p[i] * codeLens[i];
    return s;
  }, [p, codeLens]);

  const applyPreset = (key: string) => {
    const preset = PRESETS.find((pr) => pr.key === key);
    if (!preset) return;
    setP(preset.build());
    setPresetKey(key);
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;
    const slotW = plotW / K;

    // Top half: probabilities p (orange) vs q (blue).
    const halfH = plotH * 0.55;
    const codeAreaY = PAD_T + halfH + 18;
    const codeAreaH = plotH - halfH - 18;

    // p / q axis
    ctx.strokeStyle = 'rgba(148,163,184,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T);
    ctx.lineTo(PAD_L, PAD_T + halfH);
    ctx.lineTo(PAD_L + plotW, PAD_T + halfH);
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('prob', 8, PAD_T + 8);

    // Bars: p on the left, q on the right within each slot.
    for (let i = 0; i < K; i++) {
      const xSlot = PAD_L + i * slotW;
      const subW = slotW * 0.36;
      const gap = slotW * 0.07;

      const barP = p[i] * halfH * 1.6; // exaggerate vertical
      const barQ = q[i] * halfH * 1.6;
      const yP = PAD_T + halfH - Math.min(halfH, barP);
      const yQ = PAD_T + halfH - Math.min(halfH, barQ);

      ctx.fillStyle = 'rgba(251,146,60,0.55)';
      ctx.fillRect(xSlot + gap, yP, subW, PAD_T + halfH - yP);
      ctx.strokeStyle = P_COLOR;
      ctx.lineWidth = 1;
      ctx.strokeRect(xSlot + gap, yP, subW, PAD_T + halfH - yP);

      ctx.fillStyle = 'rgba(96,165,250,0.55)';
      ctx.fillRect(xSlot + gap + subW + gap, yQ, subW, PAD_T + halfH - yQ);
      ctx.strokeStyle = Q_COLOR;
      ctx.strokeRect(xSlot + gap + subW + gap, yQ, subW, PAD_T + halfH - yQ);

      // Symbol label
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.fillText(SYMBOLS[i], xSlot + slotW / 2 - 4, PAD_T + halfH + 14);
    }

    // Bottom: code lengths (one per symbol). Visualize as stacked unit "bit"
    // blocks under each symbol. Optimal length under p would be -log2 p_i; we
    // overlay that as a faint orange line.
    ctx.strokeStyle = 'rgba(148,163,184,0.15)';
    ctx.beginPath();
    ctx.moveTo(PAD_L, codeAreaY);
    ctx.lineTo(PAD_L + plotW, codeAreaY);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText('bits', 8, codeAreaY + 8);

    const maxLen = Math.max(6, ...codeLens);
    const cellH = codeAreaH / maxLen;
    for (let i = 0; i < K; i++) {
      const xSlot = PAD_L + i * slotW;
      const len = codeLens[i];
      // Stack of code blocks (Huffman length under q).
      for (let b = 0; b < len; b++) {
        const cy = codeAreaY + b * cellH + 1;
        ctx.fillStyle = 'rgba(96,165,250,0.45)';
        ctx.fillRect(xSlot + slotW * 0.15, cy, slotW * 0.7, cellH - 2);
        ctx.strokeStyle = Q_COLOR;
        ctx.lineWidth = 1;
        ctx.strokeRect(xSlot + slotW * 0.15, cy, slotW * 0.7, cellH - 2);
      }
      // Optimal length (under p): -log2 p_i, drawn as a faint orange tick.
      const opt = p[i] > 0 ? -Math.log2(p[i]) : maxLen;
      const optY = codeAreaY + Math.min(maxLen, opt) * cellH;
      ctx.strokeStyle = 'rgba(251,146,60,0.85)';
      ctx.setLineDash([3, 2]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xSlot + slotW * 0.1, optY);
      ctx.lineTo(xSlot + slotW * 0.9, optY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Code length number
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.fillText(`L=${len}`, xSlot + slotW / 2 - 12, codeAreaY + codeAreaH + 14);
    }

    // Top-right readout: H(p), H(p,q), KL.
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 230, PAD_T - 22, 218, 18);
    ctx.fillStyle = '#fb923c';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(
      `H(p)=${Hp.toFixed(2)}  H(p,q)=${Hpq.toFixed(2)}  D=${KLpq.toFixed(2)}`,
      CANVAS_W - PAD_R - 222,
      PAD_T - 8
    );
  }, [p, q, codeLens, Hp, Hpq, KLpq]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-1">source p:</span>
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

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1">
          <span className="font-mono whitespace-nowrap">morph q toward p</span>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={t}
            onChange={(e) => setT(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{t.toFixed(2)}</span>
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(p)</div>
          <div className="font-mono text-orange-300 text-base">{Hp.toFixed(3)}</div>
          <div className="text-[10px] text-gray-500">optimal rate</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H(p, q)</div>
          <div className="font-mono text-blue-300 text-base">{Hpq.toFixed(3)}</div>
          <div className="text-[10px] text-gray-500">cross-entropy</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">D(p ‖ q)</div>
          <div className="font-mono text-rose-300 text-base">{KLpq.toFixed(3)}</div>
          <div className="text-[10px] text-gray-500">wasted bits</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">L̄ (Huffman)</div>
          <div className="font-mono text-gray-200 text-base">{Lavg.toFixed(3)}</div>
          <div className="text-[10px] text-gray-500">avg code length</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Symbols come from the source distribution{' '}
        <span className="text-orange-400">p</span> but you encode them with a
        Huffman code built for{' '}
        <span className="text-blue-400">q</span>. The blue stacks under each
        symbol show that code&apos;s actual length; the dashed orange tick is the
        ideal length −log₂ p<sub>i</sub>. Drag the slider to morph q toward p — the
        code lengths shift to match, the cross-entropy{' '}
        <span className="text-blue-300">H(p, q)</span> falls toward the entropy{' '}
        <span className="text-orange-300">H(p)</span>, and the gap{' '}
        <span className="text-rose-300">D(p ‖ q)</span> &mdash; the wasted
        bits per symbol &mdash; collapses to zero. Cross-entropy is exactly
        H(p) plus that waste.
      </p>
    </div>
  );
}
