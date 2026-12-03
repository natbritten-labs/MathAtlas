'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  entropy,
  letterFrequencies,
  maxEntropy,
} from '@/lib/information-theory/entropy';
import { ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 220;
const PAD_T = 20;
const PAD_B = 30;
const PAD_L = 30;
const PAD_R = 20;

const SAMPLES: { key: string; label: string; text: string }[] = [
  {
    key: 'english',
    label: 'English prose',
    text:
      'It is a truth universally acknowledged that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families that he is considered the rightful property of some one or other of their daughters.',
  },
  {
    key: 'shannon',
    label: 'Shannon (technical)',
    text:
      'The fundamental problem of communication is that of reproducing at one point either exactly or approximately a message selected at another point. Frequently the messages have meaning; that is they refer to or are correlated according to some system with certain physical or conceptual entities. These semantic aspects of communication are irrelevant to the engineering problem.',
  },
  {
    key: 'repeated',
    label: 'All As (zero entropy)',
    text: 'A'.repeat(300),
  },
  {
    key: 'two-letters',
    label: 'Only A and B',
    text: 'AB'.repeat(150),
  },
  {
    key: 'uniform',
    label: 'Pseudo-uniform 26 letters',
    text: (() => {
      // 200 chars, each letter exactly ~7-8 times
      const chars: string[] = [];
      for (let i = 0; i < 208; i++) chars.push(String.fromCharCode(65 + (i % 26)));
      return chars.join('');
    })(),
  },
];

export function EntropyOfText({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sampleKey, setSampleKey] = useState('english');
  const [customText, setCustomText] = useState('');
  const sample = SAMPLES.find((s) => s.key === sampleKey);

  const text = sampleKey === 'custom' ? customText : (sample?.text ?? '');
  const probs = useMemo(() => letterFrequencies(text), [text]);
  const h = useMemo(() => entropy(probs, 'bits'), [probs]);
  const hMax = useMemo(() => maxEntropy(26, 'bits'), []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;
    const barW = plotW / 26;
    const maxProb = Math.max(...probs, 0.05);

    // Bars
    for (let i = 0; i < 26; i++) {
      const p = probs[i];
      const x = PAD_L + i * barW + barW * 0.12;
      const w = barW * 0.76;
      const barH = (p / maxProb) * plotH;
      const y = PAD_T + plotH - barH;
      ctx.fillStyle = p > 0 ? 'rgb(251,191,36)' : 'rgb(60,60,80)';
      ctx.fillRect(x, y, w, barH);
      // Letter label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(String.fromCharCode(65 + i), x + w / 2 - 3, PAD_T + plotH + 14);
    }

    // Baseline
    ctx.strokeStyle = 'rgba(148,163,184,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T + plotH);
    ctx.lineTo(PAD_L + plotW, PAD_T + plotH);
    ctx.stroke();

    // Title overlay
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - PAD_R - 200, PAD_T, 188, 18);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(`H = ${h.toFixed(3)} / ${hMax.toFixed(3)} bits`, CANVAS_W - PAD_R - 192, PAD_T + 14);
  }, [probs, h, hMax]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {SAMPLES.map((s) => (
          <ToggleButton
            pressed={sampleKey === s.key}
            onPressedChange={() => setSampleKey(s.key)}
            key={s.key}
          >
            {s.label}
          </ToggleButton>
        ))}
        <ToggleButton
          pressed={sampleKey === 'custom'}
          onPressedChange={() => setSampleKey('custom')}
        >
          Your text
        </ToggleButton>
      </div>

      {sampleKey === 'custom' ? (
        <textarea
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder="Type or paste any text…"
          className="w-full h-20 mb-3 text-xs bg-gray-800 border border-gray-700 rounded-md p-2 text-gray-200 font-mono resize-none focus:outline-none focus:border-amber-500"
        />
      ) : (
        <p className="text-xs text-gray-400 mb-3 italic line-clamp-3">
          {sample?.text}
        </p>
      )}

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">H of letters</div>
          <div className="font-mono text-amber-300 text-base">{h.toFixed(3)} bits</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">uniform max log₂ 26</div>
          <div className="font-mono text-gray-300 text-base">{hMax.toFixed(3)} bits</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">redundancy</div>
          <div className="font-mono text-gray-300 text-base">{((1 - h / hMax) * 100).toFixed(1)}%</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Single-letter entropy of English is around 4.0 to 4.2 bits — well below the
        4.70 bits a uniform 26-letter alphabet would carry. The gap is redundancy,
        and it is exactly what compression algorithms exploit. Repeated text has
        almost zero entropy; pseudo-uniform text approaches the upper bound.
      </p>
    </div>
  );
}
