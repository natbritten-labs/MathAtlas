'use client';

import React, { useMemo } from 'react';
import type { BraidWord } from '@/lib/knots/braids';
import { INK, STRAND } from '../shared/palette';

/**
 * A braid drawn left to right: strand positions 1, 2, … from the top, one column per letter. In σᵢ
 * the strand in position i crosses over the one below it (the module's convention, turned a quarter
 * turn so that "up the page" becomes "to the right"). Strands are coloured by the component of the
 * closure they end up in, matching the 3D closure. With `closure`, nested arcs above the braid join
 * each right-hand end to the left-hand end at the same position.
 */

const COL = 34;
const ROW = 30;
const PAD = 18;

export interface BraidHighlight {
  from: number;
  length: number;
  colour: string;
}

/** Component index of each strand (by starting position), in the order the 3D closure uses. */
export function strandComponents(w: BraidWord, strands: number): number[] {
  const posOf = Array.from({ length: strands }, (_, i) => i);
  for (const g of w) {
    const i = Math.abs(g) - 1;
    [posOf[i], posOf[i + 1]] = [posOf[i + 1], posOf[i]];
  }
  const endPos = new Array<number>(strands);
  posOf.forEach((strand, pos) => (endPos[strand] = pos));
  const comp = new Array<number>(strands).fill(-1);
  let c = 0;
  for (let s0 = 0; s0 < strands; s0++) {
    if (comp[s0] !== -1) continue;
    for (let s = s0; comp[s] === -1; s = endPos[s]) comp[s] = c;
    c++;
  }
  return comp;
}

function Generator({ g, x, y }: { g: number; x: number; y: number }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize="12" fill={INK.dim}>
      σ<tspan fontSize="9" dy="3">{Math.abs(g)}</tspan>
      {g < 0 && (
        <tspan fontSize="8" dy="-9">
          −1
        </tspan>
      )}
    </text>
  );
}

export function BraidDiagram({
  word,
  strands,
  closure = true,
  highlight,
  minColumns = 6,
  ariaLabel,
}: {
  word: BraidWord;
  strands: number;
  closure?: boolean;
  highlight?: BraidHighlight | null;
  minColumns?: number;
  ariaLabel: string;
}) {
  const L = Math.max(word.length, minColumns);
  const loopGap = 9;
  const top = PAD + (closure ? strands * loopGap + 8 : 0);
  const yOf = (pos: number) => top + pos * ROW;
  const x0 = PAD + (closure ? 6 + strands * 6 : 0);
  const width = x0 * 2 + L * COL;
  const height = yOf(strands - 1) + PAD + 18;
  const comps = useMemo(() => strandComponents(word, strands), [word, strands]);

  const { plain, crossings } = useMemo(() => {
    const posOf = Array.from({ length: strands }, (_, i) => i);
    const plainPaths: { d: string; strand: number }[] = [];
    const cross: { under: { d: string; strand: number }; over: { d: string; strand: number } }[] = [];
    const xL = (k: number) => x0 + k * COL;
    const curve = (k: number, p0: number, p1: number) => {
      const a = xL(k), b = xL(k + 1), m = (a + b) / 2;
      return `M ${a} ${yOf(p0)} C ${m} ${yOf(p0)} ${m} ${yOf(p1)} ${b} ${yOf(p1)}`;
    };
    for (let k = 0; k < L; k++) {
      const g = word[k] ?? 0;
      const i = Math.abs(g) - 1;
      for (let pos = 0; pos < strands; pos++) {
        if (g !== 0 && (pos === i || pos === i + 1)) continue;
        plainPaths.push({ d: `M ${xL(k)} ${yOf(pos)} L ${xL(k + 1)} ${yOf(pos)}`, strand: posOf[pos] });
      }
      if (g !== 0) {
        const down = { d: curve(k, i, i + 1), strand: posOf[i] };
        const up = { d: curve(k, i + 1, i), strand: posOf[i + 1] };
        cross.push(g > 0 ? { over: down, under: up } : { over: up, under: down });
        [posOf[i], posOf[i + 1]] = [posOf[i + 1], posOf[i]];
      }
    }
    return { plain: plainPaths, crossings: cross };
  }, [word, strands, L, x0, top]); // eslint-disable-line react-hooks/exhaustive-deps

  const colourOf = (strand: number) => STRAND[comps[strand] % STRAND.length];
  // The strand at each position at the right-hand end, for colouring the closing arcs.
  const endStrand = useMemo(() => {
    const posOf = Array.from({ length: strands }, (_, i) => i);
    for (const g of word) {
      const i = Math.abs(g) - 1;
      [posOf[i], posOf[i + 1]] = [posOf[i + 1], posOf[i]];
    }
    return posOf;
  }, [word, strands]);

  const right = x0 + L * COL;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel} className="mx-auto block w-full" style={{ maxHeight: 340, maxWidth: Math.round(width * 1.5), background: INK.background }}>
      {highlight && highlight.length > 0 && (
        <rect
          x={x0 + highlight.from * COL + 2}
          y={top - 12}
          width={highlight.length * COL - 4}
          height={(strands - 1) * ROW + 24}
          rx={6}
          fill={highlight.colour}
          opacity={0.16}
          stroke={highlight.colour}
          strokeOpacity={0.6}
        />
      )}
      {closure &&
        Array.from({ length: strands }, (_, pos) => {
          // Position 0 (the top) gets the innermost arc, so the arcs nest without crossing.
          const h = top - 12 - pos * loopGap;
          const ext = 8 + pos * 6;
          const r = 6;
          const xr = right + ext, xl = x0 - ext, y = yOf(pos);
          const d = `M ${right} ${y} L ${xr - r} ${y} Q ${xr} ${y} ${xr} ${y - r} L ${xr} ${h + r} Q ${xr} ${h} ${xr - r} ${h} L ${xl + r} ${h} Q ${xl} ${h} ${xl} ${h + r} L ${xl} ${y - r} Q ${xl} ${y} ${xl + r} ${y} L ${x0} ${y}`;
          return <path key={`c${pos}`} d={d} fill="none" stroke={colourOf(endStrand[pos])} strokeWidth={2} strokeOpacity={0.5} strokeDasharray="4 4" />;
        })}
      {plain.map((p, k) => (
        <path key={`p${k}`} d={p.d} fill="none" stroke={colourOf(p.strand)} strokeWidth={3} strokeLinecap="round" />
      ))}
      {crossings.map((c, k) => (
        <g key={`x${k}`}>
          <path d={c.under.d} fill="none" stroke={colourOf(c.under.strand)} strokeWidth={3} strokeLinecap="round" />
          <path d={c.over.d} fill="none" stroke={INK.background} strokeWidth={10} />
          <path d={c.over.d} fill="none" stroke={colourOf(c.over.strand)} strokeWidth={3} strokeLinecap="round" />
        </g>
      ))}
      {word.map((g, k) => (
        <Generator key={`g${k}`} g={g} x={x0 + (k + 0.5) * COL} y={yOf(strands - 1) + 24} />
      ))}
    </svg>
  );
}

/** A braid word in the body font, with real sub- and superscripts and runs grouped as powers. */
export function BraidText({ word, highlight }: { word: BraidWord; highlight?: { from: number; length: number; className: string } | null }) {
  if (!word.length) return <span>the empty braid</span>;
  const parts: React.ReactNode[] = [];
  for (let k = 0; k < word.length; ) {
    let j = k;
    // Group runs of a letter, but never across the edge of the highlight.
    const edge = (i: number) => highlight && (i === highlight.from || i === highlight.from + highlight.length);
    while (j < word.length && word[j] === word[k] && (j === k || !edge(j))) j++;
    const g = word[k], run = j - k;
    const on = highlight && k >= highlight.from && k < highlight.from + highlight.length;
    parts.push(
      <span key={k} className={on ? highlight.className : undefined}>
        σ<sub>{Math.abs(g)}</sub>
        {(g < 0 || run > 1) && <sup>{g < 0 ? `−${run > 1 ? run : 1}` : run}</sup>}
      </span>,
    );
    k = j;
  }
  return <>{parts}</>;
}

/** A braid word read aloud, for aria-labels. */
export const braidWords = (w: BraidWord) => (w.length ? w.map((g) => `sigma ${Math.abs(g)}${g < 0 ? ' inverse' : ''}`).join(', ') : 'the empty braid');
