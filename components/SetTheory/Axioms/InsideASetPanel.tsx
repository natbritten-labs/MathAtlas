'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { russellOver } from '@/lib/set-theory/pure-sets';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Russell's paradox, second tab: the repair. A set A of a few objects a, b, c, … whose members are
 * again among those objects; the reader draws who is in whom on a grid (column y lists the members
 * of y). Separation allows R = {x ∈ A : x ∉ x}, a subset of A computed live, and the grid shows why
 * R is not any member of A: R's column is the diagonal flipped, so it disagrees with column y in row
 * y. This is Cantor's diagonal argument again.
 */

const NAMES = ['a', 'b', 'c', 'd', 'e', 'f'];
const MAX = NAMES.length;

/** The starting picture, x ∈ y for (x, y): a = {a, b}, b = {a, c}, c = ∅, d = {c, d}, e = {a, b}, f = {e, f}. */
const START: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [2, 1],
  [2, 3],
  [3, 3],
  [0, 4],
  [1, 4],
  [4, 5],
  [5, 5],
];

const startGrid = () => {
  const g = Array.from({ length: MAX }, () => Array.from({ length: MAX }, () => false));
  for (const [x, y] of START) g[x][y] = true;
  return g;
};

const setText = (xs: number[]) => (xs.length ? `{${xs.map((x) => NAMES[x]).join(', ')}}` : '∅');

export function InsideASetPanel() {
  const [n, setN] = useState(4);
  const [grid, setGrid] = useState<boolean[][]>(startGrid);
  const [focus, setFocus] = useState(0);

  const inside = useMemo(() => grid.slice(0, n).map((row) => row.slice(0, n)), [grid, n]);
  const r = useMemo(() => russellOver(inside), [inside]);
  const y = Math.min(focus, n - 1);
  const w = r.witnesses[y];
  const membersOf = (col: number) => Array.from({ length: n }, (_, x) => x).filter((x) => inside[x][col]);

  const toggle = (x: number, col: number) =>
    setGrid((g) => g.map((row, i) => (i === x ? row.map((v, j) => (j === col ? !v : v)) : row)));
  const setDiagonal = (value: boolean) => setGrid((g) => g.map((row, i) => row.map((v, j) => (i === j ? value : v))));

  const cellSize = 'h-9 w-9 sm:h-10 sm:w-10';

  return (
    <>
      <div className="space-y-3 p-3 md:p-4">
        <p className="text-xs text-muted-foreground">
          A = {setText(Array.from({ length: n }, (_, i) => i))}. Each column lists the members of one object; tap a cell to put the row’s object in or out of it. Tap a
          column name to compare that object with R.
        </p>
        <div className="overflow-x-auto">
          <table className="mx-auto border-separate border-spacing-1" aria-label="Who is a member of whom: the cell in row x and column y is filled when x ∈ y">
            <thead>
              <tr>
                <th className="text-xs font-normal text-muted-foreground" scope="col">
                  x ∈ y?
                </th>
                {Array.from({ length: n }, (_, col) => (
                  <th key={col} scope="col">
                    <button
                      type="button"
                      onClick={() => setFocus(col)}
                      aria-pressed={col === y}
                      aria-label={`Compare ${NAMES[col]} with R`}
                      className="h-8 w-full rounded font-mono text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{ color: INK.a, background: col === y ? INK.accentSoft : undefined }}
                    >
                      {NAMES[col]}
                    </button>
                  </th>
                ))}
                <th scope="col" className="pl-2 font-mono text-sm font-bold" style={{ color: INK.diagonal }}>
                  R
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: n }, (_, x) => (
                <tr key={x}>
                  <th scope="row" className="pr-1 text-right font-mono text-sm font-semibold" style={{ color: INK.a }}>
                    {NAMES[x]}
                  </th>
                  {Array.from({ length: n }, (_, col) => {
                    const on = inside[x][col];
                    const diagonal = x === col;
                    const witness = x === y && col === y;
                    return (
                      <td key={col}>
                        <button
                          type="button"
                          onClick={() => toggle(x, col)}
                          aria-label={`${NAMES[x]} ∈ ${NAMES[col]}: ${on ? 'yes' : 'no'}${diagonal ? ' (the diagonal)' : ''}`}
                          aria-pressed={on}
                          className={`${cellSize} rounded-md border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                          style={{
                            borderColor: witness ? INK.bad : diagonal ? INK.diagonal : INK.grid,
                            background: on ? (col === y ? INK.result : INK.resultSoft) : 'transparent',
                          }}
                        >
                          {on && <span className="text-xs text-white">∈</span>}
                        </button>
                      </td>
                    );
                  })}
                  <td className="pl-2">
                    <div
                      className={`${cellSize} grid place-items-center rounded-md border-2`}
                      style={{ borderColor: x === y ? INK.bad : INK.diagonal, background: r.members.includes(x) ? INK.diagonal : 'transparent' }}
                      aria-label={`${NAMES[x]} ${r.members.includes(x) ? '∈' : '∉'} R`}
                      role="img"
                    >
                      {r.members.includes(x) && <span className="text-xs" style={{ color: INK.background }}>∈</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <DemoControls>
        {w && (
          <DemoCallout tone="rose">
            R ≠ {NAMES[y]}. Look at row {NAMES[y]}, on the diagonal:{' '}
            {w.inY
              ? `${NAMES[y]} ∈ ${NAMES[y]}, so ${NAMES[y]} fails the test x ∉ x and ${NAMES[y]} ∉ R.`
              : `${NAMES[y]} ∉ ${NAMES[y]}, so ${NAMES[y]} passes the test x ∉ x and ${NAMES[y]} ∈ R.`}{' '}
            So {NAMES[y]} = {setText(membersOf(y))} and R = {setText(r.members)} differ at {NAMES[y]} itself.
          </DemoCallout>
        )}
        <DemoCallout>
          Separation gives R = {'{'}x ∈ A : x ∉ x{'}'} = {setText(r.members)}, a perfectly good subset of A. It is not a member of A: it differs from every column in that
          column’s own row. Nothing went wrong, because R was carved out of a set we already had. If A held every set, R would have to be in A, which is why there is no set
          of all sets.
        </DemoCallout>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={setText(r.members)} label="R, the objects with x ∉ x" tone="amber" />
          <DemoStat value={r.equalTo.length ? r.equalTo.map((i) => NAMES[i]).join(', ') : 'none'} label={`objects of A equal to R (of ${n})`} tone="rose" />
          <DemoStat value={n - r.members.length} label="objects with x ∈ x" />
        </div>
        <LabeledSlider label="Objects in A" value={n} min={1} max={MAX} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setDiagonal(false)} title="The axiom of foundation forbids x ∈ x">
            Obey foundation: clear the diagonal
          </ActionButton>
          <ActionButton onClick={() => setDiagonal(true)}>Fill the diagonal</ActionButton>
          <ActionButton onClick={() => setGrid(startGrid())}>Reset</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.result}>x ∈ y (brighter in the column being compared)</Key>
          <Key colour={INK.diagonal}>the diagonal, and R</Key>
          <Key colour={INK.bad}>where R and the chosen object disagree</Key>
        </Legend>
        <DemoNote>
          With the diagonal clear, as foundation demands of real sets, R is all of A, and still not a member of A. Flipping the diagonal to build something new is
          Cantor’s diagonal argument; see also{' '}
          <Link href="/set-theory/uncountable-sets" className="text-primary underline underline-offset-2">
            Uncountable Sets
          </Link>
          .
        </DemoNote>
      </DemoControls>
    </>
  );
}
