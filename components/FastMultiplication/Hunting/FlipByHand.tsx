'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bitCorrect, bitSchoolbook, flip, type BitScheme, type Flip } from '@/lib/fast-multiplication/flips';
import { Board, Caption, Key } from '../shared/Kit';
import { INK } from '../shared/palette';
import { MaskGrid, maskWords } from '../shared/MaskGrid';

const START = bitSchoolbook(2, 2, 2);
/** A shortest route from the ordinary eight products to seven, found by searching every flip breadth first. */
const ROUTE: Flip[] = [
  { i: 0, j: 1, shared: 2, swap: false },
  { i: 0, j: 4, shared: 1, swap: false },
  { i: 3, j: 1, shared: 0, swap: false },
  { i: 6, j: 2, shared: 1, swap: false },
  { i: 3, j: 2, shared: 2, swap: false },
  { i: 4, j: 3, shared: 0, swap: false },
  { i: 4, j: 5, shared: 2, swap: false },
  { i: 5, j: 7, shared: 0, swap: false },
];
const key = (s: BitScheme) => s.rows.map((r) => r.join(',')).join(';');
const ON_ROUTE = ROUTE.reduce<BitScheme[]>((all, f) => [...all, flip(all[all.length - 1], f)], [START]).map(key);
const FACTOR = ['A', 'B', 'C'] as const;
const COLOURS = [INK.a, INK.b, INK.c];

/** Change the ordinary scheme one flip at a time, modulo 2, and try to make a product vanish. */
export function FlipByHand() {
  const [history, setHistory] = useState<BitScheme[]>([START]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [hint, setHint] = useState(false);
  const s = history[history.length - 1];
  const step = ON_ROUTE.indexOf(key(s));
  const next = step >= 0 && step < ROUTE.length ? ROUTE[step] : null;
  const [i, j] = chosen.length === 2 ? chosen : [-1, -1];
  const shared = i >= 0 ? ([0, 1, 2] as const).filter((f) => s.rows[i][f] === s.rows[j][f]) : [];
  const apply = (f: Flip) => {
    setHistory((h) => [...h, flip(s, f)]);
    setChosen([]);
    setHint(false);
  };
  const pick = (k: number) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c.slice(-1), k]));
  const done = s.rows.length < 8;

  return (
    <DemoFrame>
      <Board>
        <Caption>Each row is one product, worked modulo 2: the entries of A it adds up, the entries of B, and the entries of C it goes into. Press two products that share a grid.</Caption>
        <div className="grid gap-1 sm:grid-cols-2" role="group" aria-label="Products">
          {s.rows.map((r, k) => {
            const on = chosen.includes(k);
            const suggested = hint && next && (next.i === k || next.j === k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => pick(k)}
                aria-pressed={on}
                aria-label={`Product ${k + 1}: A entries ${maskWords(r[0], 4)}; B entries ${maskWords(r[1], 4)}; into C entries ${maskWords(r[2], 4)}. Press to choose.`}
                className="flex items-center gap-3 rounded px-2 py-1.5 text-left text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{ background: on ? `${INK.picked}26` : INK.panel, border: `1px solid ${on ? INK.picked : suggested ? INK.product : 'transparent'}` }}
              >
                <span className="w-5 font-mono" style={{ color: INK.product }}>{k + 1}</span>
                {r.map((m, f) => (
                  <MaskGrid key={f} mask={m} rows={2} columns={2} colour={COLOURS[f]} size={11} />
                ))}
              </button>
            );
          })}
        </div>
        {chosen.length === 2 && (
          <div className="space-y-1">
            {shared.length ? (
              shared.flatMap((f) =>
                [false, true].map((swap) => {
                  const x = (f + (swap ? 2 : 1)) % 3;
                  const y = (f + (swap ? 1 : 2)) % 3;
                  const good = next && next.i === i && next.j === j && next.shared === f && next.swap === swap;
                  return (
                    <button key={`${f}${swap}`} type="button" onClick={() => apply({ i, j, shared: f, swap })} className="block w-full rounded px-2 py-1 text-left text-xs underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ border: `1px solid ${hint && good ? INK.product : INK.faint}` }}>
                      Both use the same {FACTOR[f]}: add product {j + 1}’s {FACTOR[x]} into product {i + 1}’s, and product {i + 1}’s {FACTOR[y]} into product {j + 1}’s
                    </button>
                  );
                }),
              )
            ) : (
              <p className="text-xs" style={{ color: INK.wrong }}>Products {i + 1} and {j + 1} share no grid, so no flip joins them.</p>
            )}
          </div>
        )}
        <Key items={[[INK.a, 'entries of A added'], [INK.b, 'entries of B added'], [INK.c, 'entries of C it goes into'], [INK.picked, 'chosen'], [INK.product, 'the hint']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h)); setChosen([]); }} disabled={history.length < 2}>Undo</ActionButton>
          <ActionButton onClick={() => { setHistory([START]); setChosen([]); }}>Start again</ActionButton>
          <ActionButton onClick={() => { setHint(true); if (next) setChosen([next.i, next.j]); }} disabled={!next}>Hint</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={s.rows.length} label="products" tone="violet" />
          <DemoStat value={history.length - 1} label="flips made" />
          <DemoStat value={bitCorrect(s) ? 'yes' : 'no'} label="still a correct scheme" tone="emerald" />
        </div>
        <DemoCallout tone={done ? 'emerald' : undefined}>
          {done
            ? `Seven products, reached in ${history.length - 1} flips, and still correct. The last flip emptied a grid, so a product vanished. Modulo 2 this is a seven-product scheme for 2 × 2 matrices, found without any insight at all.`
            : step >= 0
              ? `${history.length - 1 === 0 ? 'The ordinary method, eight products.' : `On a shortest route: ${ROUTE.length - step} more flip${ROUTE.length - step === 1 ? '' : 's'} to seven products.`} Every flip keeps the scheme correct. A product vanishes when a flip empties one of its grids.`
              : 'You have left the stored shortest route. Every flip still keeps the scheme correct, so keep exploring, or undo to get back to it.'}
        </DemoCallout>
        <DemoNote>
          A flip uses a·b·c + a·b′·c′ = a·(b + b′)·c + a·b′·(c + c′) when two products share a factor. Searching all flips breadth first shows that eight is the fewest that reach seven products; there are 122,609 different schemes within
          eight flips of the start.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
