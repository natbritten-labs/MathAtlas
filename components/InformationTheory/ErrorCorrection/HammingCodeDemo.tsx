'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  hammingDecode,
  hammingDistance,
  hammingEncode,
} from '@/lib/information-theory/codes';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 560;
const CANVAS_H = 420;

// Three overlapping Venn-style circles for the three parity bits.
// Position numbering (1..7) follows the standard Hamming layout:
//   1 = parity p1   covers bit positions 1, 3, 5, 7
//   2 = parity p2   covers bit positions 2, 3, 6, 7
//   4 = parity p4   covers bit positions 4, 5, 6, 7
//
// Mapping each bit position to a region:
//   1 = p1-only           5 = in p1 ∩ p4
//   2 = p2-only           6 = in p2 ∩ p4
//   3 = in p1 ∩ p2        7 = in p1 ∩ p2 ∩ p4 (center)
//   4 = p4-only

const CENTER_X = CANVAS_W / 2;
const CENTER_Y = CANVAS_H / 2 - 10;
const R = 110; // circle radius
const OFFSET = 65; // distance from center to each circle's center

// Circle centers (for p1 top-left, p2 top-right, p4 bottom).
const CIRCLES = [
  { id: 'p1', label: 'p1', cx: CENTER_X - OFFSET, cy: CENTER_Y - OFFSET * 0.55 },
  { id: 'p2', label: 'p2', cx: CENTER_X + OFFSET, cy: CENTER_Y - OFFSET * 0.55 },
  { id: 'p4', label: 'p4', cx: CENTER_X, cy: CENTER_Y + OFFSET * 0.95 },
];

// Position of each bit slot inside the diagram. Each entry includes the
// bit position (1..7), display label, and screen coordinates.
const BIT_SLOTS: { pos: number; label: string; x: number; y: number; kind: 'parity' | 'data' }[] = [
  // p1 only (left lobe)
  { pos: 1, label: 'p1', x: CENTER_X - OFFSET - 55, y: CENTER_Y - OFFSET * 0.65, kind: 'parity' },
  // p2 only (right lobe)
  { pos: 2, label: 'p2', x: CENTER_X + OFFSET + 55, y: CENTER_Y - OFFSET * 0.65, kind: 'parity' },
  // p4 only (bottom lobe)
  { pos: 4, label: 'p4', x: CENTER_X, y: CENTER_Y + OFFSET * 1.55, kind: 'parity' },
  // p1 ∩ p2 (top center)
  { pos: 3, label: 'd3', x: CENTER_X, y: CENTER_Y - OFFSET * 0.85, kind: 'data' },
  // p1 ∩ p4 (lower-left intersection)
  { pos: 5, label: 'd5', x: CENTER_X - OFFSET * 0.85, y: CENTER_Y + OFFSET * 0.55, kind: 'data' },
  // p2 ∩ p4 (lower-right intersection)
  { pos: 6, label: 'd6', x: CENTER_X + OFFSET * 0.85, y: CENTER_Y + OFFSET * 0.55, kind: 'data' },
  // p1 ∩ p2 ∩ p4 (center)
  { pos: 7, label: 'd7', x: CENTER_X, y: CENTER_Y + OFFSET * 0.05, kind: 'data' },
];

// Which positions live inside which parity circle.
const PARITY_MEMBERS: Record<string, number[]> = {
  p1: [1, 3, 5, 7],
  p2: [2, 3, 6, 7],
  p4: [4, 5, 6, 7],
};

export function HammingCodeDemo({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [data, setData] = useState<number[]>([1, 0, 1, 1]); // d3, d5, d6, d7
  const [received, setReceived] = useState<number[]>(() => {
    const enc = hammingEncode([1, 0, 1, 1]);
    return enc.codeword.slice();
  });
  const [errorPos, setErrorPos] = useState<number | null>(null);

  // When data changes, re-encode and reset received to the clean codeword.
  const encoded = useMemo(() => hammingEncode(data), [data]);
  useEffect(() => {
    setReceived(encoded.codeword.slice());
    setErrorPos(null);
  }, [encoded]);

  const decoded = useMemo(() => hammingDecode(received), [received]);
  // Per-circle parity-check pass/fail using the received word.
  const parityChecks = useMemo(() => {
    const checks: Record<string, { sum: number; ok: boolean }> = {};
    for (const key of Object.keys(PARITY_MEMBERS)) {
      const sum = PARITY_MEMBERS[key].reduce(
        (acc, pos) => acc + (received[pos - 1] & 1),
        0
      );
      checks[key] = { sum, ok: sum % 2 === 0 };
    }
    return checks;
  }, [received]);

  const flipReceived = (pos: number) => {
    setReceived((prev) => {
      const next = prev.slice();
      next[pos - 1] = next[pos - 1] ^ 1;
      return next;
    });
    // If the user clicks the same position again, treat it as un-toggle.
    setErrorPos((cur) => (cur === pos ? null : pos));
  };

  const introduceRandomError = () => {
    const pos = 1 + Math.floor(Math.random() * 7);
    setReceived(encoded.codeword.slice());
    setReceived((prev) => {
      const next = prev.slice();
      next[pos - 1] = next[pos - 1] ^ 1;
      return next;
    });
    setErrorPos(pos);
  };

  const reset = () => {
    setReceived(encoded.codeword.slice());
    setErrorPos(null);
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw the three parity circles. Tint each circle red if its parity
    // check fails on the received word.
    for (const c of CIRCLES) {
      const chk = parityChecks[c.id];
      const ok = chk.ok;
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, R, 0, Math.PI * 2);
      ctx.fillStyle = ok ? 'rgba(251,191,36,0.08)' : 'rgba(239,68,68,0.18)';
      ctx.fill();
      ctx.strokeStyle = ok ? 'rgba(251,191,36,0.55)' : 'rgba(239,68,68,0.85)';
      ctx.lineWidth = ok ? 1.5 : 2.5;
      ctx.stroke();
      // Circle label
      ctx.fillStyle = ok ? '#fbbf24' : '#fca5a5';
      ctx.font = 'bold 14px ui-monospace, monospace';
      const labelDx = c.cx < CENTER_X ? -R - 6 : c.cx > CENTER_X ? R - 12 : -8;
      const labelDy = c.cy < CENTER_Y ? -R - 6 : R + 18;
      ctx.fillText(c.label, c.cx + labelDx, c.cy + labelDy);
      // Parity-sum hint (sum of bits inside the circle)
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = ok ? '#94a3b8' : '#fca5a5';
      ctx.fillText(
        `Σ = ${chk.sum} (${ok ? 'even ✓' : 'odd ✗'})`,
        c.cx + labelDx,
        c.cy + labelDy + 14
      );
    }

    // Draw bit slots.
    for (const slot of BIT_SLOTS) {
      const bit = received[slot.pos - 1];
      const isError = errorPos === slot.pos;
      const isCorrect = decoded.errorPosition === slot.pos && decoded.errorPosition !== 0;

      // Outer ring: red if user flipped this bit, yellow ring if syndrome points here
      ctx.beginPath();
      ctx.arc(slot.x, slot.y, 22, 0, Math.PI * 2);
      ctx.fillStyle = bit === 1 ? '#fbbf24' : '#1e293b';
      ctx.fill();
      ctx.strokeStyle = isError
        ? '#ef4444'
        : isCorrect
        ? '#22d3ee'
        : slot.kind === 'parity'
        ? 'rgba(251,191,36,0.7)'
        : 'rgba(148,163,184,0.7)';
      ctx.lineWidth = isError || isCorrect ? 3 : 1.5;
      ctx.stroke();

      // Bit value
      ctx.font = 'bold 16px ui-monospace, monospace';
      ctx.fillStyle = bit === 1 ? '#0a0a1a' : '#fbbf24';
      ctx.textAlign = 'center';
      ctx.fillText(`${bit}`, slot.x, slot.y + 5);

      // Position label below
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`pos ${slot.pos} (${slot.label})`, slot.x, slot.y + 38);
      ctx.textAlign = 'start';
    }

    // Header
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 13px ui-monospace, monospace';
    ctx.fillText('Hamming(7,4) — three parity circles', 16, 22);

    // Syndrome readout (bottom-right corner)
    const [s1, s2, s4] = decoded.syndromeBits;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(CANVAS_W - 200, CANVAS_H - 56, 188, 44);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText(
      `syndrome = (${s4}${s2}${s1})₂ = ${decoded.syndrome}`,
      CANVAS_W - 192,
      CANVAS_H - 38
    );
    ctx.fillStyle = decoded.syndrome === 0 ? '#86efac' : '#fca5a5';
    ctx.fillText(
      decoded.syndrome === 0
        ? 'no error detected'
        : `error at position ${decoded.errorPosition}`,
      CANVAS_W - 192,
      CANVAS_H - 20
    );
  }, [received, decoded, parityChecks, errorPos]);

  useEffect(() => {
    draw();
  }, [draw]);

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    for (const slot of BIT_SLOTS) {
      const dx = sx - slot.x;
      const dy = sy - slot.y;
      if (dx * dx + dy * dy <= 22 * 22) {
        flipReceived(slot.pos);
        return;
      }
    }
  };

  const dist = hammingDistance(received, encoded.codeword);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3 items-center">
        <span className="text-xs text-gray-400 mr-2">data bits (d3 d5 d6 d7):</span>
        {data.map((bit, i) => (
          <ToggleButton
            pressed={bit === 1}
            onPressedChange={() =>
              setData((prev) => {
                const next = prev.slice();
                next[i] = next[i] ^ 1;
                return next;
              })}
            key={i}
            className="font-mono"
          >
            d{[3, 5, 6, 7][i]} = {bit}
          </ToggleButton>
        ))}
        <ActionButton primary tone="rose" onClick={introduceRandomError} className="ml-auto">
          inject random error
        </ActionButton>
        <ActionButton onClick={reset}>
          clean reset
        </ActionButton>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md cursor-pointer touch-none select-none"
        onPointerDown={onCanvasPointerDown}
      />

      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">codeword sent</div>
          <div className="font-mono text-amber-300">
            {encoded.codeword.join(' ')}
          </div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">received</div>
          <div className="font-mono text-amber-300">{received.join(' ')}</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">distance</div>
          <div className="font-mono text-gray-300">{dist} bits</div>
        </div>
        <div className="bg-gray-800 rounded-md px-3 py-2">
          <div className="text-gray-400 text-[10px] uppercase">decoded data</div>
          <div className="font-mono text-emerald-300">{decoded.data.join(' ')}</div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Toggle any data bit to re-encode; the parity bits update so every circle
        contains an even number of ones. Click any bit on the diagram to flip
        it (simulating channel noise). Failing parity circles turn red — the
        binary number formed by which circles fail is the syndrome, and it
        names the bit position to flip back. Try flipping two bits to see how
        the decoder is fooled into &quot;correcting&quot; the wrong one.
      </p>
    </div>
  );
}
