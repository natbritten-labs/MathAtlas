'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { STRASSEN, schoolbookScheme, type Scheme } from '@/lib/fast-multiplication/scheme';
import { combinations, type Factors, type Fraction } from '@/lib/fast-multiplication/span';
import { Board, Caption, Key } from '../shared/Kit';
import { LinearForm } from '../shared/formulas';
import { INK } from '../shared/palette';

const MOST = 8;
const NAMES = ['11', '12', '21', '22'];
const factorsOf = (s: Scheme): Factors[] => s.u.map((a, k) => ({ a, b: s.v[k] }));
const STRASSEN_PRODUCTS = factorsOf(STRASSEN);
const EMPTY: Factors = { a: [0, 0, 0, 0], b: [0, 0, 0, 0] };
/** Off, then added, then taken away. */
const turn = (x: number) => (x === 0 ? 1 : x === 1 ? -1 : 0);
const flat = (p: Factors) => [...p.a, ...p.b].join();

function Switches({ letter, values, colour, onTurn }: { letter: string; values: readonly number[]; colour: string; onTurn: (i: number) => void }) {
  return (
    <div className="inline-grid grid-cols-2 gap-1" role="group" aria-label={`Entries of ${letter} in this product`}>
      {values.map((x, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onTurn(i)}
          aria-label={`${letter}${NAMES[i]}: ${x === 0 ? 'not used' : x > 0 ? 'added' : 'taken away'}. Press to change.`}
          className="h-10 w-14 rounded font-mono text-sm focus-visible:outline-2 focus-visible:outline-yellow-300"
          style={{ background: x ? colour : INK.panel, color: x ? '#0a0a1a' : INK.dim, opacity: x < 0 ? 0.75 : 1 }}
        >
          {x > 0 ? '+' : x < 0 ? '−' : ''}
          {letter}
          <sub>{NAMES[i]}</sub>
        </button>
      ))}
    </div>
  );
}

/** A sum of products such as M₁ + M₄ − ½M₅. */
function Recipe({ parts }: { parts: readonly Fraction[] }) {
  const used = parts.flatMap(([top, bottom], k) => (top ? [{ k, top, bottom }] : []));
  return (
    <>
      {used.map(({ k, top, bottom }, i) => (
        <span key={k}>
          {i ? (top < 0 ? ' − ' : ' + ') : top < 0 ? '−' : ''}
          {Math.abs(top) !== 1 || bottom !== 1 ? `${Math.abs(top)}${bottom !== 1 ? `/${bottom}` : ''}·` : ''}
          <span style={{ color: INK.product }}>M<sub>{k + 1}</sub></span>
        </span>
      ))}
    </>
  );
}

/**
 * Build a scheme for 2 × 2 matrices: choose the products, and an exact solver says which entries of the answer they
 * can be added up to.
 */
export function BuildScheme() {
  const [products, setProducts] = useState<Factors[]>(() => STRASSEN_PRODUCTS.slice(0, 5));
  const [at, setAt] = useState(4);
  const current = products[at] ?? EMPTY;
  const parts = combinations(products);
  const made = parts.filter(Boolean).length;
  const blank = products.filter((p) => !p.a.some(Boolean) || !p.b.some(Boolean)).length;
  const change = (side: 'a' | 'b', i: number) =>
    setProducts((all) => all.map((p, k) => (k === at ? { ...p, [side]: p[side].map((x, t) => (t === i ? turn(x) : x)) } : p)));
  const load = (list: Factors[]) => {
    setProducts(list);
    setAt(Math.max(0, list.length - 1));
  };
  const add = (p: Factors) => load([...products, p]);
  const missing = STRASSEN_PRODUCTS.find((s) => !products.some((p) => flat(p) === flat(s)));
  // A blank product is filled in by a hint, so hints never waste a place.
  const hint = () => {
    if (!missing) return;
    const spare = products.findIndex((p) => !p.a.some(Boolean) || !p.b.some(Boolean));
    if (spare < 0) add(missing);
    else {
      setProducts(products.map((p, k) => (k === spare ? missing : p)));
      setAt(spare);
    }
  };
  const r = products.length - blank;

  return (
    <DemoFrame>
      <Board>
        <Caption>Your products. Press one to change it. Underneath, the four entries of C = AB: a solver looks for a way to add your products up to each.</Caption>
        <div className="grid gap-1 font-mono text-xs sm:grid-cols-2" role="group" aria-label="Your products">
          {products.map((p, k) => (
            <button
              key={k}
              type="button"
              aria-pressed={k === at}
              onClick={() => setAt(k)}
              className="rounded px-2 py-2 text-left focus-visible:outline-2 focus-visible:outline-yellow-300"
              style={{ background: INK.panel, border: `1px solid ${k === at ? INK.picked : 'transparent'}` }}
            >
              <span style={{ color: INK.product }}>M<sub>{k + 1}</sub></span> ={' '}
              {p.a.some(Boolean) ? <LinearForm coeffs={p.a} letter="a" columns={2} colour={INK.a} /> : <span style={{ color: INK.dim }}>(nothing of A)</span>}{' '}
              {p.b.some(Boolean) ? <LinearForm coeffs={p.b} letter="b" columns={2} colour={INK.b} /> : <span style={{ color: INK.dim }}>(nothing of B)</span>}
            </button>
          ))}
        </div>
        <div className="grid gap-1 font-mono text-xs sm:grid-cols-2" aria-live="polite">
          {parts.map((p, c) => (
            <p key={c} className="rounded px-2 py-2" style={{ background: p ? 'rgba(52, 211, 153, 0.14)' : 'rgba(251, 113, 133, 0.12)' }}>
              <span style={{ color: p ? INK.c : INK.wrong }}>c<sub>{NAMES[c]}</sub></span> {p ? <>= <Recipe parts={p} /></> : 'cannot be made yet'}
            </p>
          ))}
        </div>
        <Key items={[[INK.a, 'entries of A'], [INK.b, 'entries of B'], [INK.product, 'products'], [INK.c, 'an entry your products reach'], [INK.wrong, 'out of reach']]} />
      </Board>
      <DemoControls>
        {products.length > 0 && (
          <div className="space-y-2 rounded-md border p-3">
            <p className="text-xs text-muted-foreground">
              Product M<sub>{at + 1}</sub>: press an entry to add it, again to take it away, again to leave it out.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Switches letter="a" values={current.a} colour={INK.a} onTurn={(i) => change('a', i)} />
              <span aria-hidden>×</span>
              <Switches letter="b" values={current.b} colour={INK.b} onTurn={(i) => change('b', i)} />
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => add(EMPTY)} disabled={products.length >= MOST}>Add a product</ActionButton>
          <ActionButton onClick={() => load(products.filter((_, k) => k !== at))} disabled={!products.length}>Remove this one</ActionButton>
          <ActionButton onClick={hint} disabled={!missing || (products.length >= MOST && !blank)}>Hint: one of Strassen’s</ActionButton>
          <ActionButton onClick={() => load([])} disabled={!products.length}>Start from nothing</ActionButton>
          <ActionButton onClick={() => load(factorsOf(schoolbookScheme(2, 2, 2)))}>The ordinary eight</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={r} label="products used" tone="violet" />
          <DemoStat value={`${made} of 4`} label="entries of C within reach" tone="emerald" />
        </div>
        <DemoCallout tone={made === 4 ? 'emerald' : undefined}>
          {made === 4
            ? r === 7
              ? 'All four entries from seven products: a correct scheme, solved exactly. It works for blocks as well as numbers, so it is as fast as Strassen’s. Six would be better still, but no choice of six can work.'
              : `All four entries from ${r} products, solved exactly. That is a correct scheme. Can you do it with seven?`
            : products.length >= MOST
              ? `Eight products and only ${made} of the four entries. Change one, or remove one and try another.`
              : `${made} of the four entries can be made from ${r} product${r === 1 ? '' : 's'} so far. ${blank ? 'Fill in the empty product, or a' : 'A'}dd products until all four turn green. The fewer the better.`}
        </DemoCallout>
        <DemoNote>
          Each product must be a sum of entries of A times a sum of entries of B, never mixed, so that the scheme also works when the entries are blocks. The solver works with fractions, so “cannot be made” means no combination exists, not that none was found.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
