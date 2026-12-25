'use client';

import React from 'react';
import type { Line } from '@/lib/logic/kernel';
import { showTerm } from '@/lib/logic/formula';
import { FormulaText, Wide } from './kit';
import { HUES, INK } from './palette';

const RULE: Record<Line['rule'], string> = {
  given: 'given', suppose: 'suppose', copy: 'again', '⊤': 'always', '⊥': 'from ⊥', '∧ in': 'both', '∧ out': 'part of', '∨ in': 'one is enough', '∨ cases': 'either way', '→ in': 'so if', '→ out': 'apply', '¬ in': 'absurd, so not', '¬ out': 'clash', '↔ in': 'both ways', '↔ out': 'one way of', contradiction: 'its denial fails', '∀ in': 'for any', '∀ out': 'a case of', '∃ in': 'example', '∃ out': 'whatever it is',
};
const cite = (from: Line['from']) => from.map((x) => (typeof x === 'number' ? String(x + 1) : `${x[0] + 1}–${x[1] + 1}`)).join(', ');

/** A proof as numbered lines. Each bar on the side is a supposition, open for as long as the bar runs. */
export function Fitch({ lines, fault, onPick, picked }: { lines: readonly Line[]; fault?: { line: number; why: string } | null; onPick?: (i: number) => void; picked?: number | null }) {
  const cited = new Set(picked !== null && picked !== undefined ? lines[picked]?.from.flatMap((x) => (typeof x === 'number' ? [x] : Array.from({ length: x[1] - x[0] + 1 }, (_, i) => x[0] + i))) : []);
  return (
    <Wide label="The proof, line by line">
      <ol className="min-w-fit text-sm">
        {lines.map((l, i) => {
          const bad = fault?.line === i;
          const inner = (
            <>
              <span className="w-7 shrink-0 text-right font-mono text-xs" style={{ color: bad ? INK.bad : INK.dim }}>{i + 1}</span>
              <span className="flex self-stretch">{Array.from({ length: l.depth }, (_, d) => <span key={d} className="ml-2 w-2" style={{ borderLeft: `3px solid ${HUES[d % HUES.length]}`, borderTop: l.rule === 'suppose' && d === l.depth - 1 ? `3px solid ${HUES[d % HUES.length]}` : undefined }} />)}</span>
              <span className="whitespace-nowrap py-1">{l.fresh && l.f.k === 'top' ? <span className="font-mono">any {l.fresh}</span> : <FormulaText f={l.f} />}{l.fresh && l.f.k !== 'top' && <span className="font-mono text-xs" style={{ color: INK.dim }}> ({l.fresh} is new)</span>}</span>
              <span className="ml-auto whitespace-nowrap pl-4 text-xs" style={{ color: bad ? INK.bad : INK.dim }}>{RULE[l.rule]} {cite(l.from)}{l.term ? `, with ${showTerm(l.term)}` : ''} {fault === undefined ? '' : fault && i >= fault.line ? (bad ? '✕' : '') : <span style={{ color: INK.good }}>✓</span>}</span>
            </>
          );
          const style = { background: i === picked ? 'rgba(253,224,71,0.18)' : cited.has(i) ? 'rgba(196,181,253,0.18)' : bad ? 'rgba(251,113,133,0.2)' : undefined };
          return <li key={i}>{onPick ? <button type="button" aria-pressed={i === picked} onClick={() => onPick(i)} className="flex w-full items-center gap-1.5 rounded px-1 text-left hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-yellow-300" style={style}>{inner}</button> : <span className="flex items-center gap-1.5 rounded px-1" style={style}>{inner}</span>}</li>;
        })}
      </ol>
    </Wide>
  );
}
