'use client';

import React, { useMemo } from 'react';
import { show } from '@/lib/logic/formula';
import { branch, clash, ends, expand, ready, suggest, type Tree } from '@/lib/logic/tableau';
import { PixelSvg, Wide, plural, pressable } from '../shared/kit';
import { INK } from '../shared/palette';

const ROW = 34;
/** The truth tree. A cross ends a branch that contradicts itself; a ring ends one that is finished and still open. */
export function TreeView({ tree, onPick, picked, end, onEnd }: { tree: Tree; onPick: (id: number) => void; picked?: number | null; /** The branch to light up, by its last node. */ end?: number | null; onEnd?: (id: number) => void }) {
  const can = useMemo(() => new Set(ready(tree)), [tree]);
  const last = useMemo(() => new Map(ends(tree).map((e) => [e, clash(tree, e)])), [tree]);
  const lit = new Set(end !== null && end !== undefined ? branch(tree, end) : []);
  const pair = new Set(end !== null && end !== undefined ? (last.get(end) ?? []) : []);
  const place = useMemo(() => {
    const text = tree.nodes.map((n) => show(n.f));
    const own = text.map((s) => Math.max(40, [...s].length * 8.6 + 18));
    const width: number[] = [];
    for (let i = tree.nodes.length - 1; i >= 0; i--) width[i] = Math.max(own[i], tree.children[i].reduce((s, c) => s + width[c] + 14, -14));
    const x: number[] = [];
    const y: number[] = [];
    const go = (i: number, left: number, row: number) => {
      x[i] = left + width[i] / 2;
      y[i] = row;
      const kids = tree.children[i];
      let at = left + (width[i] - kids.reduce((s, c) => s + width[c] + 14, -14)) / 2;
      for (const c of kids) {
        go(c, at, row + (kids.length > 1 ? 1.5 : 1));
        at += width[c] + 14;
      }
    };
    go(0, 0, 0);
    return { text, own, x, y, total: width[0], rows: Math.max(...y) };
  }, [tree]);
  const live = [...last].filter(([, c]) => !c).length;
  return (
    <Wide label="The truth tree">
      <div style={{ minWidth: place.total + 12 }}>
        <PixelSvg height={Math.max(180, (place.rows + 2) * ROW + 10)} label={`Truth tree with ${plural(tree.nodes.length, 'formula', 'formulas')}, ${plural(last.size, 'branch', 'branches')}, ${live} open`}>
          {(w) => {
            const k = w / place.total;
            const X = (i: number) => place.x[i] * k;
            const Y = (i: number) => 20 + place.y[i] * ROW;
            return (
              <>
                {tree.nodes.map((n) => n.parent >= 0 && <line key={n.id} x1={X(n.parent)} y1={Y(n.parent) + 12} x2={X(n.id)} y2={Y(n.id) - 12} stroke={lit.has(n.id) ? INK.picked : INK.slate} strokeWidth={lit.has(n.id) ? 3 : 1.4} opacity={lit.has(n.id) ? 1 : 0.6} />)}
                {tree.nodes.map((n) => {
                  const go = can.has(n.id);
                  const bad = pair.has(n.id);
                  return (
                    <g key={n.id} {...(go ? pressable(`Take apart ${place.text[n.id]}`, () => onPick(n.id)) : {})}>
                      <rect x={X(n.id) - place.own[n.id] / 2} y={Y(n.id) - 13} width={place.own[n.id]} height={26} rx={7} fill={bad ? '#4c1624' : picked === n.id ? '#4a4410' : go ? '#17345c' : INK.background} stroke={bad ? INK.bad : picked === n.id ? INK.picked : go ? INK.blue : 'transparent'} strokeWidth={1.6} />
                      <text x={X(n.id)} y={Y(n.id) + 5} textAnchor="middle" fontSize={14} fontFamily="ui-monospace, monospace" fill={go || bad || lit.has(n.id) ? INK.text : INK.dim}>{place.text[n.id]}</text>
                    </g>
                  );
                })}
                {[...last].map(([e, c]) => (
                  <g key={e} {...(onEnd ? pressable(c ? 'A closed branch: show the contradiction' : 'An open branch: read it', () => onEnd(e)) : {})}>
                    <circle cx={X(e)} cy={Y(e) + 28} r={16} fill="transparent" />
                    {c ? <path d={`M${X(e) - 7},${Y(e) + 21}l14,14m0,-14l-14,14`} stroke={INK.bad} strokeWidth={3.2} strokeLinecap="round" /> : <circle cx={X(e)} cy={Y(e) + 28} r={8} fill={end === e ? INK.good : 'none'} stroke={INK.good} strokeWidth={3} />}
                  </g>
                ))}
              </>
            );
          }}
        </PixelSvg>
      </div>
    </Wide>
  );
}

/** A tree with its first few moves made, and the way there, so that a demo does not open on a bare formula. */
export function opened(tree: Tree, moves: number): Tree[] {
  const past = [tree];
  for (let i = 0; i < moves; i++) {
    const t = past[past.length - 1];
    const s = suggest(t);
    if (s) past.push(expand(t, s.id, s.name));
  }
  return past;
}
