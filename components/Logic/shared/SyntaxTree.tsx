'use client';

import React, { useMemo } from 'react';
import { SIGN, isBinary, showTerm, walk, type Formula, type Path } from '@/lib/logic/formula';
import { PixelSvg, Wide, pressable, reduced } from './kit';
import { INK } from './palette';

interface Spot {
  path: Path;
  f: Formula;
  x: number;
  depth: number;
}
/** Leaves are spread evenly in reading order and every other part sits above the middle of what it joins. */
function layout(f: Formula): { spots: Spot[]; leaves: number; depth: number } {
  const spots: Spot[] = [];
  let leaves = 0;
  const go = (g: Formula, path: Path, depth: number): number => {
    let x: number;
    if (isBinary(g)) x = (go(g.a, `${path}a`, depth + 1) + go(g.b, `${path}b`, depth + 1)) / 2;
    else if ('a' in g) x = go(g.a, `${path}a`, depth + 1);
    else x = leaves++;
    spots.push({ path, f: g, x, depth });
    return x;
  };
  go(f, '', 0);
  let depth = 0;
  walk(f, (_, p) => (depth = Math.max(depth, p.length)));
  return { spots, leaves, depth };
}
const name = (g: Formula): string => (g.k === 'atom' ? `${g.p}${g.args.length ? `(${g.args.map((a) => showTerm(a)).join(', ')})` : ''}` : 'v' in g ? `${SIGN[g.k]}${g.v}` : SIGN[g.k]);

/** A formula drawn as the tree of its parts. Signals run from the letters up to the main sign. */
export function SyntaxTree({ f, value, onPress, picked, label, describe, extra }: { f: Formula; value?: (path: Path, g: Formula) => boolean | null; onPress?: (path: Path, g: Formula) => void; picked?: (path: Path, g: Formula) => boolean; label: string; describe?: (path: Path, g: Formula) => string; extra?: (at: (path: Path) => { x: number; y: number }) => React.ReactNode }) {
  const { spots, leaves, depth } = useMemo(() => layout(f), [f]);
  const wait = reduced() ? 0 : 90;
  const widest = Math.max(...spots.map((s) => name(s.f).length));
  const need = leaves * Math.max(38, 16 + 9 * widest);
  return (
    <Wide label={label}>
      <div style={{ minWidth: need }}>
        <PixelSvg height={Math.max(120, 54 * depth + 60)} label={label}>
          {(w, h) => {
            const X = (s: { x: number }) => ((s.x + 0.5) / leaves) * w;
            const Y = (d: number) => 28 + (depth ? (d / depth) * (h - 62) : 0);
            const at = new Map(spots.map((s) => [s.path, { x: X(s), y: Y(s.depth) }]));
            return (
              <>
                {spots.map((s) => {
                  if (!s.path) return null;
                  const a = at.get(s.path)!;
                  const b = at.get(s.path.slice(0, -1))!;
                  const on = value?.(s.path, s.f);
                  return <path key={s.path} d={`M${a.x},${a.y}C${a.x},${(a.y + b.y) / 2} ${b.x},${(a.y + b.y) / 2} ${b.x},${b.y}`} fill="none" stroke={on === true ? INK.yes : on === false ? INK.no : INK.slate} strokeWidth={on ? 4 : 2} strokeDasharray={on === false ? '4 5' : undefined} opacity={0.85} style={{ transition: 'stroke 200ms', transitionDelay: `${(depth - s.depth) * wait}ms` }} />;
                })}
                {extra?.((p) => at.get(p) ?? { x: 0, y: 0 })}
                {spots.map((s) => {
                  const { x, y } = at.get(s.path)!;
                  const on = value?.(s.path, s.f);
                  const c = on === true ? INK.yes : on === false ? INK.no : INK.slate;
                  const text = name(s.f);
                  const half = Math.max(16, 7 + 4.6 * text.length);
                  const chosen = picked?.(s.path, s.f);
                  return (
                    <g key={s.path} {...(onPress ? pressable(describe?.(s.path, s.f) ?? name(s.f), () => onPress(s.path, s.f)) : {})}>
                      <rect x={x - Math.max(half, 20)} y={y - 20} width={2 * Math.max(half, 20)} height={40} fill="transparent" />
                      <rect x={x - half} y={y - 16} width={2 * half} height={32} rx={16} fill={on === true ? INK.yes : INK.background} stroke={chosen ? INK.picked : c} strokeWidth={chosen ? 3.5 : 2} style={{ transition: 'fill 200ms, stroke 200ms', transitionDelay: `${(depth - s.depth) * wait}ms` }} />
                      <text x={x} y={y + 5.5} textAnchor="middle" fontSize={16} fontWeight={600} fontFamily="ui-monospace, monospace" fill={on === true ? INK.background : INK.text}>{text}</text>
                      {on !== undefined && on !== null && <text x={x + half + 3} y={y + 14} fontSize={11} fontWeight={700} fill={c}>{on ? 'T' : 'F'}</text>}
                    </g>
                  );
                })}
              </>
            );
          }}
        </PixelSvg>
      </div>
    </Wide>
  );
}
