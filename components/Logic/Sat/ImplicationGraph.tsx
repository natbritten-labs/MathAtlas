'use client';

import React from 'react';
import type { Lit, Solver } from '@/lib/logic/sat';
import { litText } from '@/lib/logic/forms';
import { PixelSvg, Wide } from '../shared/kit';
import { INK } from '../shared/palette';

export interface Picture {
  nodes: { lit: Lit; level: number; from: Lit[]; choice: boolean }[];
  /** Literals of the clause that broke, all false. */
  clash: Lit[] | null;
}
export function snapshot(s: Solver, clash: number | null): Picture {
  return {
    nodes: s.trail.map((l) => {
      const r = s.reason[l >> 1];
      return { lit: l, level: s.level[l >> 1], from: r < 0 ? [] : [...s.clauses[r]].filter((m) => m !== l).map((m) => m ^ 1), choice: r < 0 };
    }),
    clash: clash === null ? null : [...s.clauses[clash]],
  };
}

/** Every value set so far, with an arrow from each cause to its effect. One band for each choice. */
export function ImplicationGraph({ picture, names, blame, uip }: { picture: Picture; names: readonly string[]; blame?: readonly Lit[]; uip?: Lit }) {
  const step = new Map<Lit, number>();
  const spot = new Map<Lit, { band: number; col: number; row: number }>();
  const bands = [...new Set(picture.nodes.map((n) => n.level))];
  const fill = new Map<string, number>();
  for (const n of picture.nodes) {
    // How many forced moves lead here within its own band.
    const before = n.from.filter((l) => picture.nodes.some((m) => m.lit === l && m.level === n.level)).map((l) => step.get(l) ?? 0);
    const col = n.choice || !before.length ? (n.choice ? 0 : 1) : Math.max(...before) + 1;
    step.set(n.lit, col);
    const k = `${n.level}:${col}`;
    const row = fill.get(k) ?? 0;
    fill.set(k, row + 1);
    spot.set(n.lit, { band: bands.indexOf(n.level), col, row });
  }
  const tall = bands.map((b) => Math.max(1, ...[...fill].filter(([k]) => k.startsWith(`${b}:`)).map(([, v]) => v)));
  const cols = Math.max(4, ...[...step.values()].map((c) => c + 1)) + (picture.clash ? 1 : 0);
  const ROW = 38;
  const top = bands.map((_, i) => tall.slice(0, i).reduce((a, b) => a + b * ROW + 26, 8));
  const height = Math.max(150, tall.reduce((a, b) => a + b * ROW + 26, 16) + (picture.clash ? 10 : 0));
  const widest = Math.max(...picture.nodes.map((n) => litText(n.lit, names).length), 2);
  const pill = 20 + 8 * widest;
  return (
    <Wide label="What was chosen and what followed from it">
      <div style={{ minWidth: cols * (pill + 16) }}>
        <PixelSvg height={height} label={`${picture.nodes.length} values set over ${bands.length} levels${picture.clash ? ', ending in a clash' : ''}`}>
          {(w, h) => {
            const X = (c: number) => pill / 2 + 6 + (c / Math.max(1, cols - 1)) * (w - pill - 12);
            const at = (l: Lit) => {
              const s = spot.get(l);
              return s ? { x: X(s.col), y: top[s.band] + 30 + s.row * ROW } : null;
            };
            const end = { x: X(cols - 1), y: h - 24 };
            const arrow = (a: { x: number; y: number }, b: { x: number; y: number }, c: string, wide: number, key: string) => <path key={key} d={`M${a.x},${a.y}C${a.x + (b.x - a.x) * 0.5},${a.y} ${b.x - (b.x - a.x) * 0.5},${b.y} ${b.x},${b.y}`} fill="none" stroke={c} strokeWidth={wide} opacity={0.6} />;
            const first = blame?.length ? picture.nodes.filter((n) => blame.includes(n.lit ^ 1)) : [];
            return (
              <>
                {bands.map((b, i) => (
                  <g key={b}>
                    <rect x={1} y={top[i]} width={w - 2} height={tall[i] * ROW + 20} rx={8} fill={i % 2 ? 'rgba(148,163,184,0.05)' : 'rgba(148,163,184,0.09)'} />
                    <text x={10} y={top[i] + 11} fontSize={10.5} fill={INK.dim}>{b === 0 ? 'known from the start' : `choice ${b}`}</text>
                  </g>
                ))}
                {picture.nodes.flatMap((n) => n.from.map((l) => {
                  const [a, b] = [at(l), at(n.lit)];
                  return a && b ? arrow(a, b, INK.slate, 1.3, `${l}>${n.lit}`) : null;
                }))}
                {picture.clash?.map((l) => {
                  const a = at(l ^ 1);
                  return a ? arrow(a, end, INK.bad, 2.2, `clash${l}`) : null;
                })}
                {picture.nodes.map((n) => {
                  const p = at(n.lit)!;
                  const blamed = first.includes(n);
                  const c = n.choice ? INK.picked : n.lit & 1 ? INK.no : INK.yes;
                  return (
                    <g key={n.lit}>
                      <rect x={p.x - pill / 2} y={p.y - 13} width={pill} height={26} rx={n.choice ? 5 : 13} fill={n.choice ? INK.picked : INK.background} stroke={c} strokeWidth={1.8} />
                      {blamed && <rect x={p.x - pill / 2 - 4} y={p.y - 17} width={pill + 8} height={34} rx={n.choice ? 8 : 17} fill="none" stroke={INK.violet} strokeWidth={n.lit === uip ? 4 : 2.5} />}
                      <text x={p.x} y={p.y + 4.5} textAnchor="middle" fontSize={13} fontWeight={600} fontFamily="ui-monospace, monospace" fill={n.choice ? INK.background : INK.text}>{litText(n.lit, names)}</text>
                    </g>
                  );
                })}
                {picture.clash && (
                  <g>
                    <path d={Array.from({ length: 16 }, (_, i) => `${i ? 'L' : 'M'}${end.x + Math.cos((i * Math.PI) / 8) * (i % 2 ? 11 : 20)},${end.y + Math.sin((i * Math.PI) / 8) * (i % 2 ? 11 : 20)}`).join('') + 'Z'} fill={INK.bad} />
                    <text x={end.x} y={end.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK.background}>✕</text>
                  </g>
                )}
              </>
            );
          }}
        </PixelSvg>
      </div>
    </Wide>
  );
}
