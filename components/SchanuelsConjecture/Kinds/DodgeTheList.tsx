'use client';

import React, { useState } from 'react';
import { polyText } from '@/lib/schanuel/sky';
import { cantorList } from '@/lib/schanuel/sums';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, Stat, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

interface Row {
  digits: string;
  name: string;
}
const N = 12;
const LIST: Row[] = cantorList(48).map((e) => ({ digits: e.value.toFixed(15).slice(2, 2 + N), name: polyText(e.poly) }));
const RULES = {
  five: { label: '5 becomes 4, others 5', f: (d: number) => (d === 5 ? 4 : 5) },
  up: { label: 'Go up one, 8 and 9 become 1', f: (d: number) => (d >= 8 ? 1 : d + 1) },
};

/** Cantor's diagonal argument on his own list of the algebraic numbers. */
export function DodgeTheList() {
  const [rule, setRule] = useState<keyof typeof RULES>('five');
  const [rows, setRows] = useState<Row[]>(LIST);
  const [look, setLook] = useState(1);
  const [added, setAdded] = useState(0);
  const dodge = rows.slice(0, N).map((r, k) => RULES[rule].f(Number(r.digits[k])));
  const row = rows[look - 1];
  const reset = () => {
    setRows(LIST);
    setAdded(0);
  };
  return (
    <DemoFrame>
      <Board>
        <div className="space-y-1 font-mono text-sm tabular-nums" role="group" aria-label="The list, one number to a row">
          {rows.slice(0, N).map((r, i) => (
            <button key={i} type="button" aria-pressed={look === i + 1} aria-label={`Number ${i + 1}: 0.${r.digits}, ${r.name.startsWith('your') ? r.name : `a root of ${r.name}`}`} onClick={() => setLook(i + 1)} className="flex min-h-7 w-full items-center gap-2 rounded px-1 text-left" style={{ background: look === i + 1 ? 'rgba(253,224,71,0.14)' : undefined }}>
              <span className="w-5 shrink-0 text-right text-xs" style={{ color: INK.dim }}>{i + 1}</span>
              <span>0.{[...r.digits].map((d, k) => <span key={k} className="inline-block w-[1.05em] text-center" style={k === i ? { background: INK.algebraic, color: INK.background, borderRadius: 3, fontWeight: 700 } : { color: INK.dim }}>{d}</span>)}…</span>
              <span className="hidden truncate font-sans text-xs sm:inline" style={{ color: INK.dim }}>{withMath(r.name)}</span>
            </button>
          ))}
          <div className="flex min-h-9 items-center gap-2 border-t px-1 pt-1" style={{ borderColor: INK.faint }}>
            <span className="w-5 shrink-0" />
            <span style={{ color: INK.text }}>0.{dodge.map((d, k) => <span key={k} className="inline-block w-[1.05em] text-center" style={{ background: k === look - 1 ? INK.path : INK.free, color: INK.background, borderRadius: 3, fontWeight: 700 }}>{d}</span>)}…</span>
          </div>
        </div>
        <Key items={[[INK.algebraic, 'the diagonal'], [INK.free, 'the number you build']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Rule for the new digits" value={rule} onValueChange={setRule} options={(Object.keys(RULES) as (keyof typeof RULES)[]).map((k) => ({ value: k, label: RULES[k].label }))} />
        <LabeledSlider label="Compare with number" value={look} min={1} max={N} onValueChange={setLook} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { setRows([{ digits: dodge.join(''), name: 'your last number' }, ...rows]); setAdded(added + 1); setLook(1); }}>Put the new number on the list</ActionButton>
          <ActionButton onClick={() => {
            const next = [...rows];
            for (let i = next.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [next[i], next[j]] = [next[j], next[i]];
            }
            setRows(next);
          }}>Shuffle the list</ActionButton>
          <ActionButton onClick={reset} disabled={rows === LIST}>Start again</ActionButton>
        </div>
        <Stat value={`0.${dodge.join('')}…`} label="built from the diagonal" />
        <DemoCallout>
          In place {look}, number {look} has the digit {row.digits[look - 1]} and yours has {dodge[look - 1]}. So they are different numbers.{' '}
          {added === 0 ? 'The same is true for every row, however long the list. A complete list of algebraic numbers exists, so the number built from it is not algebraic.' : 'You put the last one on the list, and the diagonal gave you another that is not on it.'}
        </DemoCallout>
        <DemoNote>The list holds the real algebraic numbers between 0 and 1, in Cantor’s order: polynomials with small coefficients and low degree first. {withMath(`Number ${look} is ${row.name.startsWith('your') ? row.name : `a root of ${row.name}`}.`)}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
