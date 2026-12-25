'use client';

import React from 'react';
import { show, type Formula } from '@/lib/logic/formula';
import type { Lam, LamPath } from '@/lib/logic/lambda';
import { PixelSvg, Wide, pressable } from '../shared/kit';
import { INK } from '../shared/palette';

const WORD: Record<Lam['k'], string> = { var: '', lam: 'λ', app: 'apply', pair: 'pair', fst: 'fst', snd: 'snd', inl: 'inl', inr: 'inr', absurd: 'absurd', case: 'case', unit: 'unit' };
const RULE: Record<Lam['k'], string> = { var: 'supposed', lam: 'so if', app: 'apply', pair: 'both', fst: 'part of', snd: 'part of', inl: 'one is enough', inr: 'one is enough', absurd: 'from ⊥', case: 'either way', unit: 'always' };
const DARK: Partial<Record<Lam['k'], string>> = { lam: '#17345c', pair: '#17345c', inl: '#17345c', inr: '#17345c', app: '#3b2a52', fst: '#3b2a52', snd: '#3b2a52', case: '#3b2a52', absurd: '#3b2a52' };
const word = (t: Lam) => (t.k === 'var' ? t.x : t.k === 'lam' ? `λ${t.x}` : t.k === 'case' ? `case ${t.x} | ${t.y}` : WORD[t.k]);
interface Spot {
  t: Lam;
  path: LamPath;
  up: number;
  x: number;
  y: number;
  text: string;
  own: number;
}
/** One tree with two readings: as a program, each mark is a piece of the program; as a proof, each mark is what that piece proves. */
export function TermTree({ term, types, as, hot, onHot, picked, onPick, height = 0 }: { term: Lam; types?: ReadonlyMap<LamPath, Formula>; as: 'program' | 'proof'; /** Parts that can be simplified. */ hot?: ReadonlySet<LamPath>; onHot?: (p: LamPath) => void; picked?: LamPath | null; onPick?: (p: LamPath) => void; height?: number }) {
  const spots: Spot[] = [];
  const text = (t: Lam, path: LamPath) => (as === 'proof' && types ? (types.has(path) ? show(types.get(path)!) : '?') : word(t));
  const lay = (t: Lam, path: LamPath, up: number, left: number, y: number): number => {
    const me = spots.length;
    const s = text(t, path);
    const own = Math.max(34, [...s].length * 8.4 + 16, as === 'proof' ? RULE[t.k].length * 6.4 + 8 : 0);
    spots.push({ t, path, up, x: 0, y, text: s, own });
    let right = left;
    for (const k of ['a', 'b', 'c'] as const) {
      const kid = (t as unknown as Record<string, Lam | undefined>)[k];
      if (kid) right = lay(kid, path + k, me, right, y + 1) + 12;
    }
    const kids = spots.filter((q) => q.up === me);
    const wide = Math.max(own, right - left - 12);
    if (kids.length) {
      // Centre the children under a wide parent.
      const shift = (wide - (right - left - 12)) / 2;
      if (shift > 0) for (let i = me + 1; i < spots.length; i++) spots[i].x += shift;
    }
    spots[me].x = left + wide / 2;
    return left + wide;
  };
  const total = lay(term, '', -1, 0, 0);
  const deep = Math.max(...spots.map((s) => s.y));
  const ROW = as === 'proof' ? 56 : 46;
  return (
    <Wide label={as === 'proof' ? 'The proof tree' : 'The program as a tree'}>
      <div style={{ minWidth: total + 8 }}>
        <PixelSvg height={Math.max(height, deep * ROW + 56)} label={`${as === 'proof' ? 'Proof' : 'Program'} with ${spots.length} parts`}>
          {(w) => {
            const k = Math.min(1.7, w / total);
            const pad = (w - total * k) / 2;
            const X = (s: Spot) => pad + s.x * k;
            const Y = (s: Spot) => 26 + s.y * ROW;
            return (
              <>
                {spots.map((s, i) => s.up >= 0 && <line key={i} x1={X(spots[s.up])} y1={Y(spots[s.up]) + 13} x2={X(s)} y2={Y(s) - 13} stroke={hot?.has(spots[s.up].path) && s.path.endsWith('a') ? INK.picked : INK.slate} strokeWidth={hot?.has(spots[s.up].path) && s.path.endsWith('a') ? 5 : 1.6} />)}
                {spots.map((s, i) => {
                  const on = hot?.has(s.path) ?? false;
                  const mine = picked === s.path;
                  const go = on && onHot ? pressable(`Simplify at ${word(s.t)}`, () => onHot(s.path)) : onPick ? pressable(`${word(s.t)}${types?.has(s.path) ? `, of type ${show(types.get(s.path)!)}` : ''}`, () => onPick(s.path)) : {};
                  return (
                    <g key={i} {...go}>
                      <rect x={X(s) - s.own / 2} y={Y(s) - 14} width={s.own} height={28} rx={8} fill={mine ? '#4a4410' : (DARK[s.t.k] ?? '#1e293b')} stroke={on || mine ? INK.picked : s.t.k === 'var' ? 'transparent' : INK.slate} strokeWidth={on ? 3 : 1.4} />
                      <text x={X(s)} y={Y(s) + 5} textAnchor="middle" fontSize={14} fontFamily="ui-monospace, monospace" fontWeight={as === 'program' ? 700 : 400} fill={INK.text}>{s.text}</text>
                      {as === 'proof' && <text x={X(s)} y={Y(s) + 25} textAnchor="middle" fontSize={11} fill={INK.dim} stroke={INK.background} strokeWidth={4} paintOrder="stroke">{RULE[s.t.k]}</text>}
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
