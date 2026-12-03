'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { braceString, kuratowski, pairSet, unpairKuratowski, vonNeumann, vonNeumannValue, type PureSet } from '@/lib/set-theory/pure-sets';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { SetBubbles } from './SetBubbles';
import { BraceLine } from './parts';

/**
 * Everything from nothing, tab two: ordered pairs. Tap a cell of the 4 × 4 grid to choose (a, b) from
 * {0, 1, 2, 3}; Kuratowski's pair {{a}, {a, b}} is drawn and written out, and read back step by step
 * with the library's projection. The grid marks every other pair that the plain set {a, b} cannot
 * tell apart from yours (the swapped pair), and the readouts count how many different sets each
 * method gives over all 16 pairs.
 */

const K = 4;
const NUMS = Array.from({ length: K }, (_, i) => vonNeumann(i));

const curly = (inner: string) => `{${inner}}`;
/** Kuratowski's pair written with the names of a and b, before simplifying. */
const written = (a: number, b: number) => (a === b ? curly(curly(String(a))) : curly(`${curly(String(a))}, ${curly(`${a}, ${b}`)}`));
const name = (s: PureSet) => {
  const v = vonNeumannValue(s);
  return v === null ? braceString(s, { numerals: true }) : String(v);
};

export function PairsPanel() {
  const [[a, b], setPair] = useState<[number, number]>([1, 2]);

  const p = kuratowski(NUMS[a], NUMS[b]);
  const plain = pairSet(NUMS[a], NUMS[b]);
  const back = unpairKuratowski(p);

  const counts = useMemo(() => {
    const k = new Set<PureSet>();
    const u = new Set<PureSet>();
    for (const x of NUMS)
      for (const y of NUMS) {
        k.add(kuratowski(x, y));
        u.add(pairSet(x, y));
      }
    return { kuratowski: k.size, plain: u.size };
  }, []);

  const singletonMember = p.members.find((x) => x.members.length === 1)!;
  const bigMember = p.members.find((x) => x.members.length === 2);

  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-[auto_minmax(0,1fr)] md:p-4">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Choose (a, b): a across, b down.</p>
          <table className="border-separate border-spacing-1" aria-label="Choose an ordered pair (a, b)">
            <thead>
              <tr>
                <th className="text-xs font-normal text-muted-foreground">b \ a</th>
                {NUMS.map((_, x) => (
                  <th key={x} scope="col" className="font-mono text-sm" style={{ color: INK.a }}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {NUMS.map((_, y) => (
                <tr key={y}>
                  <th scope="row" className="pr-1 font-mono text-sm" style={{ color: INK.b }}>
                    {y}
                  </th>
                  {NUMS.map((__, x) => {
                    const chosen = x === a && y === b;
                    const twin = !chosen && pairSet(NUMS[x], NUMS[y]) === plain;
                    return (
                      <td key={x}>
                        <button
                          type="button"
                          onClick={() => setPair([x, y])}
                          aria-pressed={chosen}
                          aria-label={`The pair (${x}, ${y})${twin ? ', which the plain set {a, b} confuses with yours' : ''}`}
                          className="h-10 w-12 rounded-md border-2 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          style={{
                            borderColor: chosen ? INK.result : twin ? INK.bad : INK.grid,
                            borderStyle: twin ? 'dashed' : 'solid',
                            background: chosen ? INK.resultSoft : undefined,
                            color: INK.text,
                          }}
                        >
                          ({x}, {y})
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="min-w-0 space-y-2 rounded-lg p-2" style={{ background: INK.background }}>
          <SetBubbles set={p} emphasise={(s, d) => d === 1} maxHeight={150} ariaLabel={`The Kuratowski pair (${a}, ${b})`} />
          <p className="break-all text-center font-mono text-sm" style={{ color: INK.text }}>
            ({a}, {b}) = {written(a, b)}
            {a !== b && <span style={{ color: INK.muted }}> = {braceString(p, { numerals: true })}</span>}
          </p>
          <BraceLine set={p} prefix="in full: " className="text-center text-xs text-muted-foreground" />
        </div>
      </div>

      <DemoControls>
        {back && (
          <DemoCallout tone="emerald">
            Reading it back.{' '}
            {p.members.length === 1
              ? `The pair has a single member, ${name(singletonMember)} = {${name(back.first)}}, so a and b are both ${name(back.first)}: the pair is (${name(back.first)}, ${name(back.second)}).`
              : `The member with one element is {${name(back.first)}}, so a = ${name(back.first)}. The other member is {${bigMember!.members.map(name).join(', ')}}; take away a and what is left is b = ${name(back.second)}. So the pair is (${name(back.first)}, ${name(back.second)}).`}
          </DemoCallout>
        )}
        <DemoCallout tone={a === b ? 'emerald' : 'rose'}>
          {a === b
            ? `With a = b the plain set {${a}, ${b}} is just {${a}}, and nothing is lost yet.`
            : `The plain set {${a}, ${b}} is the same set as {${b}, ${a}} (dashed cell), so it forgets which came first. Kuratowski’s (${b}, ${a}) = ${written(b, a)} is a different set, because the singleton member now holds ${b}.`}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${counts.kuratowski} of ${K * K}`} label="different sets from {{a}, {a, b}} over the 16 pairs" tone="emerald" />
          <DemoStat value={`${counts.plain} of ${K * K}`} label="different sets from plain {a, b}" tone="rose" />
        </div>
        <Legend>
          <Key colour={INK.result}>your pair</Key>
          <Key colour={INK.bad} dashed>
            a pair the plain set {'{'}a, b{'}'} cannot tell from yours
          </Key>
        </Legend>
        <DemoNote>
          Numbers are von Neumann numerals, coloured as in the first tab. Simplifying shows how pure sets overlap: {'{'}0{'}'} is the numeral 1 and {'{'}0, 1{'}'} is 2, so
          (0, 1) is the set {'{'}1, 2{'}'}.
        </DemoNote>
      </DemoControls>
    </>
  );
}
