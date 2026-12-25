'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { letters, type Formula } from '@/lib/logic/formula';
import { column, rowOf } from '@/lib/logic/truth';
import { Board, Caption, FormulaField, FormulaText, INK, Key, PixelSvg, Presets, Tf, plural, useFormula } from '../shared/kit';
import { holdStill } from '@/components/Functions/shared/Plot';

const MOST = 8;
const few = (f: Formula) => (letters(f).length > MOST ? `at most ${MOST} different letters fit in this picture` : null);
const PAIRS: Record<string, readonly [string, string]> = {
  'turning “if” around': ['p → q', 'q → p'],
  'contrapositive': ['p → q', '¬q → ¬p'],
  'De Morgan': ['¬(p ∧ q ∧ r)', '¬p ∨ ¬q ∨ ¬r'],
  'spreading': ['(p ∧ q) ∨ (r ∧ s)', '(p ∨ r) ∧ (p ∨ s) ∧ (q ∨ r) ∧ (q ∨ s)'],
  'eight letters': ['((p ↔ q) ↔ (r ↔ s)) ↔ ((t ↔ u) ↔ (v ↔ w))', '((p ∧ q) ∨ (r ∧ s)) ↔ ((t ∧ u) ∨ (v ∧ w))'],
};

function Picture({ cells, across, label, paint, at, onPick }: { cells: number; across: number; label: string; paint: (i: number) => string; at: number; onPick: (i: number) => void }) {
  const down = cells / across;
  return (
    <div>
      <p className="mb-1 text-xs" style={{ color: INK.dim }}>{label}</p>
      <PixelSvg height={(w) => Math.min(280, (w * down) / across, 90 * down)} label={`${label}: ${cells} squares, one for each row of the truth table`}>
        {(w, h) => {
          const cw = w / across;
          const ch = h / down;
          return Array.from({ length: cells }, (_, i) => {
            const x = (i % across) * cw;
            const y = Math.floor(i / across) * ch;
            const c = paint(i);
            return (
              <g key={i} ref={holdStill} onPointerDown={(e) => { (e.target as Element).releasePointerCapture?.(e.pointerId); onPick(i); }} onPointerMove={(e) => e.buttons > 0 && onPick(i)}>
                <rect x={x} y={y} width={cw} height={ch} fill={c} stroke={INK.background} strokeWidth={Math.min(3, cw / 8)} />
                {i === at && <rect x={x + 1.5} y={y + 1.5} width={cw - 3} height={ch - 3} fill="none" stroke={INK.picked} strokeWidth={3} />}
              </g>
            );
          });
        }}
      </PixelSvg>
    </div>
  );
}

export function EquivalenceCheckerDemo() {
  const a = useFormula('(p ∧ q) ∨ (r ∧ s)', 'propositional', few);
  const b = useFormula('(p ∨ r) ∧ (q ∨ s)', 'propositional', few);
  const [at, setAt] = useState(6);
  const { names, A, B, apart } = useMemo(() => {
    const names = letters(a.formula, b.formula).slice(0, 12);
    const [A, B] = [column(a.formula, names), column(b.formula, names)];
    return { names, A, B, apart: [...A].flatMap((x, i) => (x === B[i] ? [] : [i])) };
  }, [a.formula, b.formula]);
  const n = names.length;
  const tooMany = n > MOST;
  const cells = 2 ** n;
  const across = 2 ** Math.ceil(n / 2);
  const i = Math.min(at, cells - 1);
  const row = rowOf(names, i);
  const fill = (x: number) => (x ? INK.yes : 'rgba(244,162,97,0.32)');
  const move = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[e.key];
    if (!step) return;
    e.preventDefault();
    setAt((i + step + cells) % cells);
  };
  return (
    <DemoFrame>
      <Board>
        {tooMany ? (
          <p>Together the two formulas use {n} letters. The pictures have room for {MOST}, so use some letters in both.</p>
        ) : (
          <div tabIndex={0} data-keyboard-scope role="group" aria-label="Truth pictures. The arrow keys move the yellow frame." onKeyDown={move} className="space-y-3 rounded focus-visible:outline-2 focus-visible:outline-yellow-300">
            <Caption>One square for each way to set {n ? names.join(', ') : 'no letters at all'}. Press or drag across a square to read it.</Caption>
            <div className="grid gap-3 sm:grid-cols-3">
              <Picture cells={cells} across={across} label="First formula" at={i} onPick={setAt} paint={(j) => fill(A[j])} />
              <Picture cells={cells} across={across} label="Second formula" at={i} onPick={setAt} paint={(j) => fill(B[j])} />
              <Picture cells={cells} across={across} label="Where they disagree" at={i} onPick={setAt} paint={(j) => (A[j] === B[j] ? 'rgba(148,163,184,0.16)' : INK.bad)} />
            </div>
            <Key items={[[INK.yes, 'true'], ['rgba(244,162,97,0.5)', 'false'], [INK.bad, 'one is true and the other false']]} />
            <p className="font-mono text-sm">{names.map((x) => <span key={x} className="mr-3 inline-block">{x} <Tf x={row[x]} /></span>)}<span className="inline-block">first <Tf x={!!A[i]} />, second <Tf x={!!B[i]} /></span></p>
          </div>
        )}
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormulaField label="First formula" input={a} language="propositional" />
          <FormulaField label="Second formula" input={b} language="propositional" />
        </div>
        <Presets items={Object.keys(PAIRS).map((k) => [k] as const)} onPick={(k) => { a.setText(PAIRS[k][0]); b.setText(PAIRS[k][1]); }} />
        {!tooMany && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <DemoStat value={`${apart.length} of ${cells}`} label="rows where they disagree" />
              <DemoStat value={`${[...A].filter(Boolean).length} and ${[...B].filter(Boolean).length}`} label="rows where each is true" />
            </div>
            <DemoCallout tone={apart.length ? undefined : 'emerald'}>
              {apart.length ? <><FormulaText f={a.formula} /> and <FormulaText f={b.formula} /> are not the same claim. They part ways when {names.length ? names.map((x) => `${x} is ${rowOf(names, apart[0])[x] ? 'true' : 'false'}`).join(', ') : 'nothing is assumed'}{apart.length > 1 ? `, and in ${plural(apart.length - 1, 'other row')}` : ''}. One such row is enough to settle it.</> : <>The pictures match square for square, so <FormulaText f={a.formula} /> and <FormulaText f={b.formula} /> are <strong>equivalent</strong>: either can replace the other anywhere.</>}
            </DemoCallout>
          </>
        )}
      </DemoControls>
    </DemoFrame>
  );
}
