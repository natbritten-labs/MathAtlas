'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  bscCapacity,
  generateBitStream,
  simulateBSC,
} from '@/lib/information-theory/channel';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 220;
const PAD_T = 24;
const PAD_B = 16;
const PAD_L = 60;
const PAD_R = 16;
const NUM_BITS = 80;

export function BinarySymmetricChannelDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [p, setP] = useState(0.1);
  const [seed, setSeed] = useState(7);

  const input = useMemo(() => generateBitStream(NUM_BITS, seed), [seed]);
  const sim = useMemo(() => simulateBSC(input, p, seed * 37 + 13), [input, p, seed]);
  const C = useMemo(() => bscCapacity(p, 'bits'), [p]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const plotW = CANVAS_W - PAD_L - PAD_R;
    const plotH = CANVAS_H - PAD_T - PAD_B;
    const cellW = plotW / NUM_BITS;
    const rowH = plotH / 3;

    // Row labels
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('input X', 8, PAD_T + rowH * 0.5 + 4);
    ctx.fillText('noise N', 8, PAD_T + rowH * 1.5 + 4);
    ctx.fillText('output Y', 8, PAD_T + rowH * 2.5 + 4);

    for (let i = 0; i < NUM_BITS; i++) {
      const x = PAD_L + i * cellW;

      // Input row
      const yIn = PAD_T;
      ctx.fillStyle = input[i] ? 'rgb(251,146,60)' : 'rgb(40,40,60)';
      ctx.fillRect(x + 1, yIn + 1, cellW - 2, rowH - 2);

      // Noise row — only mark flips
      const yNoise = PAD_T + rowH;
      if (sim.noise[i]) {
        ctx.fillStyle = 'rgb(244,63,94)'; // rose-500: this bit was flipped
        ctx.fillRect(x + 1, yNoise + 1, cellW - 2, rowH - 2);
      } else {
        ctx.fillStyle = 'rgba(40,40,60,0.5)';
        ctx.fillRect(x + 1, yNoise + 1, cellW - 2, rowH - 2);
      }

      // Output row — colored by value, outlined in red where flips changed it
      const yOut = PAD_T + rowH * 2;
      ctx.fillStyle = sim.output[i] ? 'rgb(251,146,60)' : 'rgb(40,40,60)';
      ctx.fillRect(x + 1, yOut + 1, cellW - 2, rowH - 2);
      if (sim.noise[i]) {
        ctx.strokeStyle = 'rgba(244,63,94,0.95)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 1.5, yOut + 1.5, cellW - 3, rowH - 3);
      }
    }

    // Row separators
    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.lineWidth = 1;
    for (let r = 0; r <= 3; r++) {
      const y = PAD_T + r * rowH;
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + plotW, y);
      ctx.stroke();
    }

    // Title
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(
      `BSC(p = ${p.toFixed(3)})  —  ${sim.flips} flips in ${NUM_BITS} bits`,
      PAD_L,
      14
    );
  }, [input, p, sim.flips, sim.noise, sim.output]);

  useEffect(() => {
    draw();
  }, [draw]);

  const ber = sim.flips / NUM_BITS;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Binary symmetric channel: every input bit is independently flipped with
        probability p. Outlined output bits are the ones the channel corrupted.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1 min-w-[260px]">
          <span className="font-mono whitespace-nowrap">crossover p</span>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={p}
            onChange={(e) => setP(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-16 text-right">{p.toFixed(3)}</span>
        </label>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>
          new sample
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">bit-error rate</div>
          <div className="font-mono text-rose-300 text-base">{(ber * 100).toFixed(1)}%</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">capacity C</div>
          <div className="font-mono text-orange-300 text-base">{C.toFixed(3)} bits</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">lost per use</div>
          <div className="font-mono text-gray-300 text-base">{(1 - C).toFixed(3)} bits</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Capacity C = 1 − H(p), where H is the binary entropy. The channel is
        useless only at p = 1/2 — when the bit you receive is independent of
        the bit that was sent, every bit you transmit is wasted. Surprisingly,
        a channel that flips every single bit (p = 1) is fully usable: just
        invert every output.
      </p>
    </div>
  );
}
