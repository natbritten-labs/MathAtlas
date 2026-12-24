'use client';

import React from 'react';
import type { Tree } from '@/lib/game-theory/tree';
import { PixelSvg, plain } from './Kit';
import { INK } from './palette';

interface Spot { tree: Tree; x: number; depth: number; below: Spot[] }

/** Lay a tree out with its ends evenly spaced and every branching point above the middle of what it leads to. */
function place(tree: Tree): { root: Spot; ends: number; depth: number } {
  let ends = 0;
  let deepest = 0;
  const walk = (t: Tree, depth: number): Spot => {
    deepest = Math.max(deepest, depth);
    if (t.kind === 'end') return { tree: t, x: ends++, depth, below: [] };
    const below = t.moves.map((m) => walk(m.to, depth + 1));
    return { tree: t, x: (below[0].x + below[below.length - 1].x) / 2, depth, below };
  };
  return { root: walk(tree, 0), ends, depth: deepest };
}

/** A game tree. Chosen moves are thick, the line of play is yellow, and players' payoffs stand under each end. */
export function TreeView({ tree, chosen, names, label }: { tree: Tree; chosen: (info: string) => readonly number[]; names: readonly [string, string]; label: string }) {
  const { root, ends, depth } = place(tree);
  const colours = [INK.you, INK.other];
  return (
    <PixelSvg height={64 + 84 * depth} label={label}>
      {(w, h) => {
        const px = (s: Spot) => ((s.x + 0.5) / ends) * (w - 16) + 8;
        const py = (s: Spot) => 28 + s.depth * ((h - 84) / depth);
        const draw = (s: Spot, onPath: boolean): React.ReactNode => {
          const t = s.tree;
          if (t.kind === 'end') {
            return (
              <g key={`e${s.x}`} fontSize={14} fontWeight={700} textAnchor="middle">
                {onPath && <rect x={px(s) - 18} y={py(s) + 5} width={36} height={42} rx={5} fill={INK.solved} opacity={0.22} />}
                <text x={px(s)} y={py(s) + 22} fill={INK.you}>{plain(t.pays[0])}</text>
                <text x={px(s)} y={py(s) + 40} fill={INK.other}>{plain(t.pays[1])}</text>
              </g>
            );
          }
          if (t.kind === 'chance') return null;
          const picks = chosen(t.info);
          return (
            <g key={t.info}>
              {s.below.map((b, i) => {
                const on = picks.includes(i);
                const [x1, y1, x2, y2] = [px(s), py(s), px(b), py(b)];
                return (
                  <g key={i}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on && onPath ? INK.solved : on ? colours[t.player] : INK.axis} strokeWidth={on ? 4 : 1.5} />
                    <text x={x1 + (x2 - x1) * 0.6 + (x2 < x1 ? -7 : 7)} y={y1 + (y2 - y1) * 0.6 - Math.max(0, Math.abs(x2 - x1) - 90) * 0.12} textAnchor={x2 < x1 ? 'end' : 'start'} fontSize={12} fill={on ? INK.text : INK.dim}>{t.moves[i].name}</text>
                  </g>
                );
              })}
              {s.below.map((b, i) => draw(b, onPath && picks.includes(i)))}
              <circle cx={px(s)} cy={py(s)} r={7} fill={colours[t.player]} />
              <text x={px(s) + 12} y={py(s) - 7} fontSize={12} fill={colours[t.player]}>{names[t.player]}</text>
            </g>
          );
        };
        return draw(root, true);
      }}
    </PixelSvg>
  );
}
