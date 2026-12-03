'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { gcd, inverseMod, mod, operationTable, representativeCheck, signed, zeroDivisorPair, type ModOp } from '@/lib/set-theory/quotients';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { classColour } from './classColour';
import { Stepper } from './Stepper';

/**
 * Clock arithmetic, part two: the table of ℤ/nℤ for + or ×, and well-definedness tested live. Pick a
 * cell (two classes), then pick any representatives x and y of them: x + y (or x × y) is computed as
 * ordinary integers and reduced, and it always lands in the class the table predicts. In the × table,
 * zero divisors (non-zero classes whose product is 0) are shaded rose and products equal to 1
 * (inverse pairs) emerald.
 */

const SYMBOL: Record<ModOp, string> = { add: '+', mul: '×' };
const MAX_SHIFT = 8;

export function TablePanel({ n }: { n: number }) {
  const [op, setOp] = useState<ModOp>('add');
  const [cell, setCell] = useState<[number, number]>([5, 8]);
  // Representatives are stored as multiples of n added to the class: x = a + kx·n.
  const [kx, setKx] = useState(1);
  const [ky, setKy] = useState(-1);

  const table = useMemo(() => operationTable(n, op), [n, op]);
  const a = mod(cell[0], n);
  const b = mod(cell[1], n);
  const x = a + kx * n;
  const y = b + ky * n;
  const check = representativeCheck(op, x, y, n);
  const zd = useMemo(() => zeroDivisorPair(n), [n]);
  const prime = zd === null;

  const pick = (i: number, j: number) => setCell([i, j]);
  const randomise = () => {
    const rng = seededRng(freshSeed());
    setKx(randomInt(rng, 2 * MAX_SHIFT + 1) - MAX_SHIFT);
    setKy(randomInt(rng, 2 * MAX_SHIFT + 1) - MAX_SHIFT);
  };

  const sym = SYMBOL[op];
  const paren = (v: number) => (v < 0 ? `(${signed(v)})` : signed(v));
  const inv = inverseMod(a, n);

  return (
    <>
      <div className="space-y-3 p-3 md:p-4">
        <div className="max-h-[26rem] overflow-auto rounded-lg border" style={{ background: INK.background }}>
          <table className="border-separate font-mono text-xs" style={{ borderSpacing: 2 }} aria-label={`The ${op === 'add' ? 'addition' : 'multiplication'} table of the integers mod ${n}`}>
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-20 h-7 w-7 text-center" style={{ background: INK.background, color: INK.muted }}>
                  {sym}
                </th>
                {table.map((_, j) => (
                  <th key={j} scope="col" className="sticky top-0 z-10 h-7 w-7 text-center" style={{ background: INK.background, color: classColour(j, n), textDecoration: j === b ? 'underline' : undefined }}>
                    {j}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map((row, i) => (
                <tr key={i}>
                  <th scope="row" className="sticky left-0 z-10 w-7 text-center" style={{ background: INK.background, color: classColour(i, n), textDecoration: i === a ? 'underline' : undefined }}>
                    {i}
                  </th>
                  {row.map((v, j) => {
                    const selected = i === a && j === b;
                    const inLine = i === a || j === b;
                    const zeroDiv = op === 'mul' && v === 0 && i !== 0 && j !== 0;
                    const unit = op === 'mul' && v === 1;
                    return (
                      <td key={j} className="p-0">
                        <button
                          type="button"
                          onClick={() => pick(i, j)}
                          aria-pressed={selected}
                          aria-label={`${i} ${sym} ${j} = ${v} mod ${n}${zeroDiv ? ', zero divisors' : ''}${unit ? ', inverses' : ''}`}
                          className="block h-7 w-7 rounded text-center font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                          style={{
                            color: classColour(v, n),
                            background: zeroDiv ? INK.badSoft : unit ? INK.goodSoft : inLine ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.04)',
                            boxShadow: selected ? `0 0 0 2px ${INK.handle}` : undefined,
                          }}
                        >
                          {v}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border bg-muted/30 p-3">
          <div className="mb-2 text-xs text-muted-foreground">
            Pick any representatives of the classes <span style={{ color: classColour(a, n) }}>[{a}]</span> and <span style={{ color: classColour(b, n) }}>[{b}]</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-2 text-sm">
              x = <Stepper label={`Representative x of the class ${a}`} value={x} min={a - MAX_SHIFT * n} max={a + MAX_SHIFT * n} step={n} onChange={(v) => setKx((v - a) / n)} colour={classColour(a, n)} />
            </span>
            <span className="inline-flex items-center gap-2 text-sm">
              y = <Stepper label={`Representative y of the class ${b}`} value={y} min={b - MAX_SHIFT * n} max={b + MAX_SHIFT * n} step={n} onChange={(v) => setKy((v - b) / n)} colour={classColour(b, n)} />
            </span>
            <ActionButton onClick={randomise}>Random representatives</ActionButton>
          </div>
          <div className="mt-3 font-mono text-sm leading-relaxed">
            <div>
              {paren(x)} {sym} {paren(y)} = {signed(check.raw)} ≡ <span style={{ color: classColour(check.cls, n) }}>{check.cls}</span> (mod {n})
            </div>
            <div className="text-muted-foreground">
              table: [{a}] {sym} [{b}] = <span style={{ color: classColour(check.tableCls, n) }}>[{check.tableCls}]</span>
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Choose the operation"
          options={[
            { value: 'add', label: 'Addition +' },
            { value: 'mul', label: 'Multiplication ×' },
          ]}
          value={op}
          onValueChange={setOp}
        />
        <DemoCallout tone={check.agrees ? 'emerald' : 'rose'}>
          {check.agrees
            ? `Same class: ${signed(x)} and ${signed(y)} gave [${check.cls}], exactly what [${a}] ${sym} [${b}] predicts. Changing x by ${n} changes the answer by a multiple of ${n}, so the class never moves: the operation is well defined.`
            : 'The representatives disagree with the table.'}
        </DemoCallout>
        {op === 'mul' && (
          <DemoCallout tone={prime ? 'emerald' : 'rose'}>
            {prime
              ? `${n} is prime: every non-zero row contains a 1, so every non-zero class has an inverse${inv !== null && a !== 0 ? `, here [${a}] × [${inv}] = [1]` : ''}.`
              : `${n} is composite, so there are zero divisors: [${zd![0]}] × [${zd![1]}] = [0] although neither is [0]${n === 12 ? ', and [3] × [4] = [0] too' : ''}. ${
                  a === 0 ? '[0] has no inverse.' : inv !== null ? `[${a}] has the inverse [${inv}].` : `[${a}] has no inverse, because ${a} and ${n} share the factor ${gcd(a, n)}.`
                }`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.handle}>chosen cell</Key>
          {op === 'mul' && <Key colour={INK.bad}>zero divisors: non-zero classes with product 0</Key>}
          {op === 'mul' && <Key colour={INK.good}>product 1: inverse pairs</Key>}
        </Legend>
        <DemoNote>
          Each number is coloured by its class, as on the clock. Tap a cell to choose two classes, then step x and y by {n} at a time: they stay in their classes while
          their {op === 'add' ? 'sum' : 'product'} changes. Wide tables scroll inside their box.
        </DemoNote>
      </DemoControls>
    </>
  );
}
