import React from 'react';
import { INK, clamp } from '../shared/kit';

/** Heights the walkers may start and end at. */
const TOP = 9;

/** The highest place with a given parity. */
const highest = (odd: number) => TOP - ((TOP - odd) % 2);

/** Move one end to a height, keeping its parity, its place in the order and its distance from the others. */
export function moveEnd(list: readonly number[], i: number, height: number): number[] {
  const odd = Math.abs(list[i]) % 2;
  const high = i ? list[i - 1] - 2 : highest(odd);
  const low = i + 1 < list.length ? list[i + 1] + 2 : -highest(odd);
  const h = 2 * Math.round((height - odd) / 2) + odd;
  return list.map((v, k) => (k === i ? clamp(h, low, high) : v));
}
/** The places of k walkers in the middle of the board, two or more steps apart. */
export const spread = (k: number, step = 2): number[] => Array.from({ length: k }, (_, i) => (k - 1 - 2 * i) * (step / 2));

/** A start or an end that can be dragged up and down, or moved with the arrow keys. */
export function EndHandle({ x, y, label, colour, onNudge, children }: { x: number; y: number; label: string; colour: string; onNudge: (by: number) => void; children: string }) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${label}. Up and down arrow keys move it`}
      data-keyboard-scope=""
      className="cursor-ns-resize focus-visible:outline-2 focus-visible:outline-yellow-300"
      onKeyDown={(e) => {
        const by = { ArrowUp: 2, ArrowDown: -2 }[e.key];
        if (!by) return;
        e.preventDefault();
        onNudge(by);
      }}
    >
      <circle cx={x} cy={y} r={18} fill="transparent" />
      <circle cx={x} cy={y} r={11} fill={colour} stroke={INK.background} strokeWidth={2} />
      <text x={x} y={y + 0.5} fontSize={11} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={INK.background}>{children}</text>
    </g>
  );
}
