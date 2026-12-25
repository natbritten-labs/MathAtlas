'use client';

import Link from 'next/link';
import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, MatrixView } from '../shared/Kit';
import { INK } from '../shared/palette';

type Way = 'entries' | 'columns' | 'rows' | 'outer';
const N = 3;
const ALL = N ** 3;
const WAYS: { value: Way; label: string }[] = [
  { value: 'entries', label: 'Row × column' },
  { value: 'columns', label: 'Columns of A' },
  { value: 'rows', label: 'Rows of B' },
  { value: 'outer', label: 'Column × row' },
];
/** Product t is a[i][k]·b[k][j], numbered by k, then i, then j. */
const parts = (t: number) => ({ k: Math.floor(t / 9), i: Math.floor(t / 3) % 3, j: t % 3 });
/** Which step of each way makes product t. */
const stepOf = (way: Way, t: number) => {
  const { i, j, k } = parts(t);
  return way === 'entries' ? i * N + j : way === 'columns' ? j : way === 'rows' ? i : k;
};
const TEXT: Record<Way, (s: number) => string> = {
  entries: (s) => `Row ${Math.floor(s / N) + 1} of A against column ${(s % N) + 1} of B: three products, one from each table, finish one entry of C.`,
  columns: (s) => `Column ${s + 1} of C: a mixture of A’s three columns, weighted by the numbers in column ${s + 1} of B.`,
  rows: (s) => `Row ${s + 1} of C: a mixture of B’s three rows, weighted by the numbers in row ${s + 1} of A.`,
  outer: (s) => `Column ${s + 1} of A times row ${s + 1} of B: one whole table of nine products, added to C in one go.`,
};

/** The 27 products of a 3 × 3 matrix product, to be made in any order: one at a time by hand, or by one of four plans. */
export function FourWays() {
  const [way, setWay] = useState<Way>('outer');
  const [seed, setSeed] = useState(3);
  const [done, setDone] = useState<ReadonlySet<number>>(() => new Set(Array.from({ length: 9 }, (_, t) => t)));
  const [last, setLast] = useState<{ text: string; made: readonly number[] }>({ text: TEXT.outer(0), made: Array.from({ length: 9 }, (_, t) => t) });
  const { a, b } = useMemo(() => {
    const r = makeRandom(seed);
    const v = () => Math.floor(r() * 7) - 3;
    return { a: Array.from({ length: N * N }, v), b: Array.from({ length: N * N }, v) };
  }, [seed]);
  const value = (t: number) => {
    const { i, j, k } = parts(t);
    return a[i * N + k] * b[k * N + j];
  };
  const c = new Array<number>(N * N).fill(0);
  const terms = new Array<number>(N * N).fill(0);
  done.forEach((t) => {
    const { i, j } = parts(t);
    c[i * N + j] += value(t);
    terms[i * N + j]++;
  });
  const finished = terms.filter((x) => x === N).length;
  const usedA = new Set(last.made.map((t) => parts(t).i * N + parts(t).k));
  const usedB = new Set(last.made.map((t) => parts(t).k * N + parts(t).j));

  const press = (t: number) => {
    const next = new Set(done);
    const { i, j, k } = parts(t);
    if (next.delete(t)) setLast({ text: `Taken back: a${i + 1}${k + 1} × b${k + 1}${j + 1}.`, made: [] });
    else {
      next.add(t);
      setLast({ text: `One product by hand: a${i + 1}${k + 1} × b${k + 1}${j + 1} = ${a[i * N + k]} × ${b[k * N + j]} = ${value(t)}, added into row ${i + 1}, column ${j + 1} of C.`, made: [t] });
    }
    setDone(next);
  };
  const advance = () => {
    const missing = Array.from({ length: ALL }, (_, t) => t).filter((t) => !done.has(t));
    if (!missing.length) return;
    const step = Math.min(...missing.map((t) => stepOf(way, t)));
    const made = missing.filter((t) => stepOf(way, t) === step);
    setDone(new Set([...done, ...made]));
    setLast({ text: TEXT[way](step), made });
  };
  const clear = () => {
    setDone(new Set());
    setLast({ text: 'Nothing done yet: C starts at zero.', made: [] });
  };

  return (
    <DemoFrame>
      <Board>
        <Caption>All 27 products of A × B, sorted into three tables by which column of A they use. Press any of them to make it, in any order you like, or follow one of the four plans.</Caption>
        <div className="flex flex-wrap items-center gap-3 font-mono">
          <MatrixView values={a} columns={N} colour={INK.a} label="A" tint={(i) => (usedA.has(i) ? INK.a : undefined)} />
          <span>×</span>
          <MatrixView values={b} columns={N} colour={INK.b} label="B" tint={(i) => (usedB.has(i) ? INK.b : undefined)} />
          <span>=</span>
          <MatrixView values={c} columns={N} colour={INK.c} label="C so far" tint={(i) => (terms[i] === N ? INK.c : undefined)} />
        </div>
        <div className="flex flex-wrap gap-4">
          {[0, 1, 2].map((k) => (
            <figure key={k} className="space-y-1">
              <figcaption className="text-xs" style={{ color: INK.dim }}>column {k + 1} of A × row {k + 1} of B</figcaption>
              <div className="grid grid-cols-3 gap-1">
                {Array.from({ length: 9 }, (_, s) => {
                  const t = k * 9 + s;
                  const { i, j } = parts(t);
                  const on = done.has(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={on}
                      aria-label={`a${i + 1}${k + 1} times b${k + 1}${j + 1}${on ? `, made: ${value(t)}` : ', not made yet'}`}
                      onClick={() => press(t)}
                      className="h-8 w-10 rounded font-mono text-xs tabular-nums focus-visible:outline-2 focus-visible:outline-yellow-300"
                      style={{ background: on ? INK.product : INK.panel, color: on ? '#0a0a1a' : INK.dim, outline: last.made.includes(t) ? `2px solid ${INK.picked}` : undefined }}
                    >
                      {on ? value(t) : '·'}
                    </button>
                  );
                })}
              </div>
            </figure>
          ))}
        </div>
        <p className="text-xs" aria-live="polite" style={{ color: INK.text }}>{last.text}</p>
        <Key items={[[INK.product, 'products made'], [INK.picked, 'made just now'], [INK.a, 'entries of A just used'], [INK.b, 'entries of B just used'], [INK.c, 'finished entries of C']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Plan to follow" value={way} onValueChange={(w) => { setWay(w); clear(); }} options={WAYS} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={advance} disabled={done.size === ALL}>Next step of this plan</ActionButton>
          <ActionButton onClick={clear} disabled={!done.size}>Start again</ActionButton>
          <ActionButton onClick={() => { setSeed((x) => x + 1); clear(); }}>New numbers</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${done.size} of ${ALL}`} label="products made" tone="violet" />
          <DemoStat value={`${finished} of ${N * N}`} label="entries of C finished" tone="emerald" />
        </div>
        <DemoCallout tone={done.size === ALL ? 'emerald' : undefined}>
          {done.size === ALL
            ? 'Finished. Any order reaches the same C with the same 27 products. On a real computer the order still matters, because it decides which numbers sit close together in memory.'
            : way === 'entries' || way === 'columns' || way === 'rows'
              ? `This plan finishes ${way === 'entries' ? 'one entry' : way === 'columns' ? 'a column' : 'a row'} of C at a time, and takes something from all three tables to do it.`
              : 'This plan fills one table at a time. Every entry of C gets something from each table, so none is finished until the third.'}
        </DemoCallout>
        <DemoNote>The three tables are the seed of <Link href="/fast-multiplication/the-multiplication-tensor" className="underline">the multiplication tensor</Link>, where schemes with fewer products come from covering the same 27 products differently.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
