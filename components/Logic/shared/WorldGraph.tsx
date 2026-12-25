'use client';

import React from 'react';
import { PixelSvg, plural, pressable } from './kit';
import { INK } from './palette';

const ARROWS = [INK.yes, INK.pink, '#a3e635', INK.no];
export const arrowInk = (k: number) => ARROWS[k % ARROWS.length];
export interface Drawn {
  size: number;
  /** One name or several for each thing. */
  names: readonly string[];
  /** Capital letters of the one-place predicates true of each thing. */
  labels: readonly string[];
  /** Two-place predicates, each with its pairs. */
  arrows: readonly { name: string; pairs: readonly (readonly [number, number])[] }[];
  /** Whether some formula is true at each thing: a solid ring with a tick, or a dashed one with a cross. */
  marks?: readonly boolean[];
}
/** A small world: things on a circle, arrows for two-place predicates, letters for one-place ones. */
export function WorldGraph({ world, onPress, picked, height = 320, label = 'The world' }: { world: Drawn; onPress?: (i: number) => void; picked?: number | null; height?: number; label?: string }) {
  const n = world.size;
  const arrows = world.arrows.reduce((s, a) => s + a.pairs.length, 0);
  return (
    <PixelSvg height={height} label={`${label}: ${plural(n, 'thing')} and ${plural(arrows, 'arrow')}`}>
      {(w, h) => {
        const [rx, ry] = n === 1 ? [0, 0] : [Math.min(w / 2 - 62, h * 0.75), h / 2 - 62];
        const at = (i: number) => ({ x: w / 2 + rx * Math.sin((2 * Math.PI * i) / n), y: h / 2 - ry * Math.cos((2 * Math.PI * i) / n) });
        const head = (x: number, y: number, a: number, ink: string) => <path d="M0,0L-13,-6L-9,0L-13,6Z" transform={`translate(${x},${y}) rotate(${(a * 180) / Math.PI})`} fill={ink} />;
        return (
          <>
            {world.arrows.map((s, k) =>
              s.pairs.map(([i, j]) => {
                const ink = arrowInk(k);
                const [p, q] = [at(i), at(j)];
                const dash = k % 2 ? '7 4' : undefined;
                if (i === j) {
                  // A loop, on the side away from the middle.
                  const out = n === 1 ? -Math.PI / 2 + k : Math.atan2(p.y - h / 2, p.x - w / 2);
                  const c = { x: p.x + Math.cos(out) * 32, y: p.y + Math.sin(out) * 32 };
                  const r = 16 + 4 * k;
                  return (
                    <g key={`${k}:${i}`}>
                      <circle cx={c.x} cy={c.y} r={r} fill="none" stroke={ink} strokeWidth={2.4} strokeDasharray={dash} />
                      {head(p.x + Math.cos(out + 0.62) * 22, p.y + Math.sin(out + 0.62) * 22, out + Math.PI + 0.35, ink)}
                    </g>
                  );
                }
                const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
                const [ux, uy] = [(q.x - p.x) / d, (q.y - p.y) / d];
                const bend = 16 + 16 * k;
                const m = { x: (p.x + q.x) / 2 - uy * bend, y: (p.y + q.y) / 2 + ux * bend };
                const a = Math.atan2(q.y - m.y, q.x - m.x);
                const b = Math.atan2(m.y - p.y, m.x - p.x);
                const e = { x: q.x - Math.cos(a) * 22, y: q.y - Math.sin(a) * 22 };
                return (
                  <g key={`${k}:${i}:${j}`}>
                    <path d={`M${p.x + Math.cos(b) * 19},${p.y + Math.sin(b) * 19}Q${m.x},${m.y} ${e.x - Math.cos(a) * 6},${e.y - Math.sin(a) * 6}`} fill="none" stroke={ink} strokeWidth={2.4} strokeDasharray={dash} opacity={0.9} />
                    {head(e.x, e.y, a, ink)}
                  </g>
                );
              }),
            )}
            {Array.from({ length: n }, (_, i) => {
              const p = at(i);
              const mine = picked === i;
              const go = onPress ? pressable(`${world.names[i]}${world.labels[i] ? `, ${world.labels[i]}` : ''}${world.marks ? `, formula ${world.marks[i] ? 'true' : 'false'}` : ''}${mine ? ', picked' : ''}`, () => onPress(i)) : {};
              return (
                <g key={i} {...go}>
                  <circle cx={p.x} cy={p.y} r={26} fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={18} fill={mine ? INK.picked : '#1e293b'} stroke={mine ? INK.picked : world.marks ? (world.marks[i] ? INK.yes : INK.no) : INK.text} strokeWidth={world.marks ? 4 : 2.2} strokeDasharray={world.marks && !world.marks[i] ? '5 3' : undefined} />
                  {world.marks && <text x={p.x + 27} y={p.y - 14} textAnchor="middle" fontSize={16} fontWeight={700} fill={world.marks[i] ? INK.yes : INK.no} stroke={INK.background} strokeWidth={4} paintOrder="stroke">{world.marks[i] ? '✓' : '✕'}</text>}
                  <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={world.names[i].length > 3 ? 11 : 14} fontWeight={700} fill={mine ? INK.background : INK.text}>{world.names[i]}</text>
                  {world.labels[i] && <text x={p.x} y={p.y + (n > 1 && p.y < h / 2 - 1 ? 35 : -25)} textAnchor="middle" fontSize={14} fontWeight={700} fontFamily="ui-monospace, monospace" fill={INK.picked} stroke={INK.background} strokeWidth={4} paintOrder="stroke">{world.labels[i]}</text>}
                </g>
              );
            })}
          </>
        );
      }}
    </PixelSvg>
  );
}
