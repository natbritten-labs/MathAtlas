'use client';

import React, { useMemo, useState } from 'react';
import { knownFree } from '@/lib/schanuel/machine';
import { exp, isAlgebraic, isZero, type Num, numText } from '@/lib/schanuel/tower';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, digitsOf, NumberField, pretty, readExact, useExact, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

type Kind = 'algebraic' | 'transcendental' | 'open';
const kindOf = (x: Num | null): Kind => (!x ? 'open' : isAlgebraic(x) ? 'algebraic' : knownFree(x) ? 'transcendental' : 'open');
const START = ['1', 'log(2)', 'pi', 'i*pi', 'sqrt(2)', '0'];

function place(source: string) {
  const z = readExact(source).num;
  if (!z) return null;
  let e: Num | null = null;
  try {
    e = exp(z);
  } catch {
    e = null;
  }
  return { source, z, e, row: kindOf(z), column: kindOf(e) };
}
/** Every z falls into one of four boxes, and one box holds nothing but 0. */
export function TwoByTwo() {
  const [source, setSource] = useState('i*pi');
  const [placed, setPlaced] = useState<string[]>(START);
  const read = useExact(source);
  const now = useMemo(() => (read.num ? place(source) : null), [read, source]);
  const all = useMemo(() => [...new Set([...placed, ...(now ? [source] : [])])].map(place).filter((x) => x !== null), [placed, now, source]);
  const kinds: Kind[] = ['algebraic', 'transcendental'];
  const open = all.filter((x) => x.row === 'open' || x.column === 'open');
  const chip = (x: (typeof all)[number]) => (
    <span key={x.source} className="rounded px-1.5 py-0.5 text-sm" style={{ background: x.source === source ? INK.input : INK.panel, color: x.source === source ? INK.background : INK.text, fontWeight: x.source === source ? 700 : 400 }}>{withMath(numText(x.z))}</span>
  );
  return (
    <DemoFrame>
      <Board>
        <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-sm">
          <span />
          {kinds.map((k) => <span key={k} className="text-center text-xs sm:text-sm" style={{ color: k === 'algebraic' ? INK.algebraic : INK.free }}>{withMath('e^z')} {k}</span>)}
          {kinds.map((row) => (
            <React.Fragment key={row}>
              <span className="flex items-center text-xs [writing-mode:vertical-rl] rotate-180 justify-center sm:text-sm" style={{ color: row === 'algebraic' ? INK.algebraic : INK.free }}>z {row}</span>
              {kinds.map((column) => {
                const special = row === 'algebraic' && column === 'algebraic';
                const here = now?.row === row && now.column === column;
                return (
                  <div key={column} className="flex min-h-28 flex-wrap content-center items-center justify-center gap-1.5 rounded-lg border-2 p-2 transition-colors" style={{ borderColor: here ? INK.input : special ? INK.bad : INK.faint, borderStyle: special ? 'dashed' : 'solid', background: here ? 'rgba(167,139,250,0.12)' : 'transparent' }}>
                    {all.filter((x) => x.row === row && x.column === column).map(chip)}
                    {special && <span className="w-full text-center text-xs" style={{ color: INK.bad }}>only 0 can be here</span>}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
        {open.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg border p-2 text-sm" style={{ borderColor: INK.slate, color: INK.dim }}>
            <span className="text-xs">Box not settled by the older theorems:</span>
            {open.map(chip)}
          </div>
        )}
      </Board>
      <DemoControls>
        <NumberField label="z =" value={source} onChange={setSource} error={read.error} examples={['i*pi', 'log(3)', 'sqrt(3)', 'pi*sqrt(2)', 'log(pi)', 'e', '2*i*pi']} echo={now ? <>{withMath('e^z')} = {now.e ? withMath(numText(now.e)) : 'no exact form here'}{now.e && !isAlgebraic(now.e) && digitsOf(now.e, 12) ? <> ≈ {withMath(digitsOf(now.e, 12)!)}</> : null}</> : null} />
        <ActionButton onClick={() => now && setPlaced([...new Set([...placed, source])])} disabled={!now || placed.includes(source)}>Leave it on the board</ActionButton>
        <DemoCallout>
          {!now ? (
            <>Type a number that the page can read.</>
          ) : isZero(now.z) ? (
            <><Verdict good={null}>The exception.</Verdict> Both 0 and e<sup>0</sup> = 1 are algebraic. This is the only number in that box.</>
          ) : now.row === 'open' || now.column === 'open' ? (
            <><Verdict good={null}>Not settled.</Verdict> The theorem says that z and e<sup>z</sup> are not both algebraic, but the older theorems do not say which box {withMath(pretty(source))} belongs to.</>
          ) : now.row === 'transcendental' && now.column === 'transcendental' ? (
            <>Both numbers are transcendental. For one number the conjecture asks only for one free number among the two, and here there may be two.</>
          ) : (
            <>{now.row === 'algebraic' ? <>z is algebraic, so e<sup>z</sup> has to be transcendental.</> : <>e<sup>z</sup> is algebraic, so z has to be transcendental.</>} Exactly one of the two numbers is free.</>
          )}
        </DemoCallout>
        <DemoNote>The case of one number was proved by Lindemann in 1882. Schanuel’s conjecture makes the same kind of statement for any list of numbers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
