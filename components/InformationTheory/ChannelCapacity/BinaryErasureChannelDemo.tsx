'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  becCapacity,
  generateBitStream,
  simulateBEC,
} from '@/lib/information-theory/channel';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 220;
const PAD_T = 24;
const PAD_B = 16;
const PAD_L = 60;
const PAD_R = 16;
const NUM_BITS = 80;

export function BinaryErasureChannelDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [eps, setEps] = useState(0.25);
  const [seed, setSeed] = useState(11);

  const input = useMemo(() => generateBitStream(NUM_BITS, seed), [seed]);
  const sim = useMemo(() => simulateBEC(input, eps, seed * 41 + 19), [input, eps, seed]);
  const C = useMemo(() => becCapacity(eps, 'bits'), [eps]);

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
    ctx.fillText('erase E', 8, PAD_T + rowH * 1.5 + 4);
    ctx.fillText('output Y', 8, PAD_T + rowH * 2.5 + 4);

    for (let i = 0; i < NUM_BITS; i++) {
      const x = PAD_L + i * cellW;

      // Input row — orange = 1, dark = 0
      const yIn = PAD_T;
      ctx.fillStyle = input[i] ? 'rgb(251,146,60)' : 'rgb(40,40,60)';
      ctx.fillRect(x + 1, yIn + 1, cellW - 2, rowH - 2);

      // Erase mask — yellow when erased
      const yErase = PAD_T + rowH;
      if (sim.erasures[i]) {
        ctx.fillStyle = 'rgb(250,204,21)';
        ctx.fillRect(x + 1, yErase + 1, cellW - 2, rowH - 2);
      } else {
        ctx.fillStyle = 'rgba(40,40,60,0.5)';
        ctx.fillRect(x + 1, yErase + 1, cellW - 2, rowH - 2);
      }

      // Output row
      const yOut = PAD_T + rowH * 2;
      const out = sim.output[i];
      if (out === -1) {
        ctx.fillStyle = 'rgb(250,204,21)';
        ctx.fillRect(x + 1, yOut + 1, cellW - 2, rowH - 2);
        // '?' label if there's room
        if (cellW > 6) {
          ctx.fillStyle = '#0a0a1a';
          ctx.font = `${Math.min(rowH - 4, 12)}px ui-monospace, monospace`;
          ctx.fillText('?', x + cellW / 2 - 3, yOut + rowH / 2 + 4);
          ctx.font = '11px ui-monospace, monospace';
        }
      } else {
        ctx.fillStyle = out ? 'rgb(251,146,60)' : 'rgb(40,40,60)';
        ctx.fillRect(x + 1, yOut + 1, cellW - 2, rowH - 2);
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
      `BEC(ε = ${eps.toFixed(3)})  —  ${sim.erased} erasures in ${NUM_BITS} bits`,
      PAD_L,
      14
    );
  }, [input, eps, sim.erased, sim.erasures, sim.output]);

  useEffect(() => {
    draw();
  }, [draw]);

  const erasureRate = sim.erased / NUM_BITS;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <p className="text-xs text-gray-400 mb-3 italic">
        Binary erasure channel: each input bit either arrives intact or is
        replaced with a known erasure symbol &lsquo;?&rsquo;. The receiver knows
        which bits are missing — a much friendlier failure mode than a flip.
      </p>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-gray-300 flex-1 min-w-[260px]">
          <span className="font-mono whitespace-nowrap">erasure ε</span>
          <RangeInput
            min={0}
            max={1}
            step={0.001}
            value={eps}
            onChange={(e) => setEps(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-16 text-right">{eps.toFixed(3)}</span>
        </label>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>
          new sample
        </ActionButton>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">erasure rate</div>
          <div className="font-mono text-yellow-300 text-base">
            {(erasureRate * 100).toFixed(1)}%
          </div>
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
        Capacity C = 1 − ε. The drop is purely linear because the receiver
        always knows where the gaps are — it loses information only at exactly
        the rate the channel destroys it. Compare to the BSC, where the
        receiver has to guess which bits to trust.
      </p>
    </div>
  );
}
