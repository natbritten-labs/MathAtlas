'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { at, key, letters, show, walk, type Formula } from '@/lib/logic/formula';
import { kind, rowOf, value } from '@/lib/logic/truth';
import { SyntaxTree } from '../shared/SyntaxTree';
import { Board, Caption, FormulaField, FormulaText, INK, Key, Presets, Tf, Wide, plural, useFormula } from '../shared/kit';

const MOST = 5;
const tooMany = (f: Formula) => (letters(f).length > MOST ? `at most ${MOST} different letters fit in this table` : null);
const PRESETS = [
  ['((p → q) ∧ (q → r)) → (p → r)', 'chain of ifs'],
  ['((p → q) ∧ q) → p', 'a common mistake'],
  ['((p → q) → p) → p', 'Peirce’s law'],
  ['p ∧ (q ∨ ¬p) ∧ ¬q', 'never true'],
  ['(p ∧ q) ∨ (p ∧ r) ∨ (q ∧ r)', 'majority'],
] as const;

export function TruthTableDemo() {
  const input = useFormula(PRESETS[1][0], 'propositional', tooMany);
  const f = input.formula;
  const names = useMemo(() => letters(f), [f]);
  const [row, setRow] = useState(2);
  const [part, setPart] = useState('');
  const rows = 2 ** names.length;
  const i = Math.min(row, rows - 1);
  const now = rowOf(names, i);
  const columns = useMemo(() => {
    const seen = new Map<string, Formula>();
    walk(f, (g) => g.k !== 'atom' && seen.set(key(g), g));
    return [...seen.values()].reverse();
  }, [f]);
  const chosen = useMemo(() => {
    try {
      return at(f, part);
    } catch {
      return f;
    }
  }, [f, part]);
  const flip = (letter: string) => setRow(i ^ (1 << (names.length - 1 - names.indexOf(letter))));
  const count = Array.from({ length: rows }, (_, j) => value(f, rowOf(names, j))).filter(Boolean).length;
  const what = kind(f);
  const next = Array.from({ length: rows }, (_, j) => (i + 1 + j) % rows).find((j) => !value(f, rowOf(names, j)));

  return (
    <DemoFrame>
      <Board>
        <Caption>Press a letter at the bottom to flip it, and watch the change climb. Press a sign to find its column in the table.</Caption>
        <SyntaxTree f={f} label={`The parts of ${show(f)}, with ${names.map((n) => `${n} ${now[n] ? 'true' : 'false'}`).join(', ')}`} value={(_, g) => value(g, now)} picked={(p) => p === part} describe={(_, g) => (g.k === 'atom' ? `Flip ${g.p}, now ${now[g.p] ? 'true' : 'false'}` : `Show the column of ${show(g)}, now ${value(g, now) ? 'true' : 'false'}`)} onPress={(p, g) => (g.k === 'atom' ? flip(g.p) : setPart(p))} />
        <Key items={[[INK.yes, 'true: solid line, T'], [INK.no, 'false: dashed line, F']]} />
        <Wide label="Truth table">
          <table className="border-collapse text-center font-mono text-xs sm:text-sm">
            <thead>
              <tr>
                {names.map((n) => <th key={n} scope="col" className="px-2.5 py-1">{n}</th>)}
                {columns.map((g) => <th key={key(g)} scope="col" className="whitespace-nowrap px-2.5 py-1 font-normal" style={{ background: key(g) === key(chosen) ? 'rgba(253,224,71,0.16)' : undefined }}>{show(g)}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: rows }, (_, j) => {
                const r = rowOf(names, j);
                return (
                  <tr key={j} className="cursor-pointer" style={{ background: j === i ? 'rgba(253,224,71,0.18)' : undefined, outline: j === i ? `1px solid ${INK.picked}` : undefined }} onClick={() => setRow(j)}>
                    {names.map((n, m) => <td key={n} className="border-t border-white/10 px-2.5 py-1">{m === 0 ? <button type="button" aria-label={`Row ${j + 1}: ${names.map((x) => `${x} ${r[x] ? 'true' : 'false'}`).join(', ')}`} aria-pressed={j === i}><Tf x={r[n]} /></button> : <Tf x={r[n]} />}</td>)}
                    {columns.map((g) => <td key={key(g)} className="border-t border-white/10 px-2.5 py-1" style={{ background: key(g) === key(chosen) ? 'rgba(253,224,71,0.1)' : undefined }}><Tf x={value(g, r)} /></td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Wide>
      </Board>
      <DemoControls>
        <FormulaField label="Your formula" input={input} language="propositional" hint="or type and, or, not, ->" />
        <Presets items={PRESETS} onPick={input.setText} />
        <DemoCallout>
          {names.length === 0 ? (
            <>There are no letters here, so there is only one case, and the formula is {value(f, {}) ? 'true' : 'false'} in it.</>
          ) : what === 'tautology' ? (
            <><FormulaText f={f} /> is true in all {plural(rows, 'row')}. A formula like that is called a <strong>tautology</strong>: its shape alone makes it true.</>
          ) : what === 'contradiction' ? (
            <><FormulaText f={f} /> is false in all {plural(rows, 'row')}. It contradicts itself, whatever its letters mean.</>
          ) : (
            <><FormulaText f={f} /> is true in {count} of {plural(rows, 'row')}. {value(f, now) ? <>In the row you are on it is true.</> : <>You are on a row where it fails: {names.map((n) => `${n} is ${now[n] ? 'true' : 'false'}`).join(', ')}.</>}</>
          )}
        </DemoCallout>
        {what === 'contingent' && next !== undefined && <ActionButton onClick={() => setRow(next)}>Go to the next row where it fails</ActionButton>}
        <DemoNote>With n letters there are 2<sup>n</sup> rows. The table stops at {MOST} letters, which make {2 ** MOST}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
