'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { RULES, exceptions, type Rule } from '@/lib/goldbach/exceptions';
import { primeTable } from '@/lib/goldbach/partitions';
import { Board, Caption, Key, Plot, pathThrough, superscript, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 200_000;
const NAMES: Record<Rule, string> = { 'two-primes': 'prime + prime', 'prime-square': 'prime + square', 'prime-twice-square': 'prime + twice a square', 'prime-power-of-two': 'prime + power of 2' };

/** Four rules of the same kind, and how their exceptions pile up. */
export function ExceptionsYouCanSee() {
  const [rule, setRule] = useState<Rule>('prime-square');
  const [e, setE] = useState(45);
  const all = useMemo(() => exceptions(rule, MAX, primeTable(MAX)), [rule]);
  const X = Math.min(MAX, Math.round(10 ** (e / 10)));
  const list = all.filter((n) => n <= X);
  const last = list[list.length - 1];
  const steps = all.map((n, i) => [Math.log10(n), Math.log10(i + 1)] as const);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={310}
          x={[0.6, 5.31]}
          y={[-0.1, 5.3]}
          xTicks={[1, 2, 3, 4, 5]}
          yTicks={[0, 1, 2, 3, 4, 5]}
          formatX={(v) => `10${superscript(v)}`}
          formatY={(v) => (v ? `10${superscript(v)}` : '1')}
          xLabel="X"
          yLabel="exceptions up to X"
          label={`${NAMES[rule]}: ${list.length} exceptions up to ${X}.`}
        >
          {({ x, y, box }) => (
            <>
              {[1, 0.5].map((t) => <path key={t} d={`M${x(0.6)},${y(0.6 * t)}L${x(5.31)},${y(5.31 * t)}`} stroke={INK.model} strokeDasharray="5 4" />)}
              <text x={x(2.6)} y={y(2.6) - 10} fontSize={12} textAnchor="end" fill={INK.model}>X</text>
              <text x={x(2.6)} y={y(1.3) - 8} fontSize={12} textAnchor="end" fill={INK.model}>√X</text>
              {steps.length > 0 && <path d={pathThrough([...steps, [Math.log10(MAX), Math.log10(all.length)] as const].map(([a, b]) => [x(a), y(b)] as const))} fill="none" stroke={INK.bad} strokeWidth={3} />}
              <line x1={x(Math.log10(X))} x2={x(Math.log10(X))} y1={box.top} y2={box.bottom} stroke={INK.picked} strokeDasharray="4 3" />
              {all.length === 0 && <text x={(box.left + box.right) / 2} y={box.bottom - 10} fontSize={13} textAnchor="middle" fill={INK.good}>none at all up to {whole(MAX)}</text>}
            </>
          )}
        </Plot>
        <Caption>{list.length ? `Exceptions up to ${whole(X)}${list.length > 40 ? ', the first 40' : ''}` : `No exceptions up to ${whole(X)}`}</Caption>
        <p className="font-mono text-xs" style={{ color: INK.bad }}>{list.slice(0, 40).join(', ')}{list.length > 40 ? ' …' : ''}</p>
        <Key items={[[INK.bad, 'exceptions counted'], [INK.model, 'for comparison: every number, and √X of them'], [INK.picked, 'your X']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={setRule} options={(Object.keys(NAMES) as Rule[]).map((r) => ({ value: r, label: NAMES[r] }))} />
        <LabeledSlider label="Look up to X" value={e} displayValue={whole(X)} min={10} max={54} onValueChange={setE} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(list.length)} label={list.length === 1 ? 'exception' : 'exceptions'} tone="rose" />
          <DemoStat value={last ? whole(last) : 'none'} label="largest so far" tone="rose" />
        </div>
        <DemoCallout>
          {rule === 'two-primes'
            ? 'Goldbach’s own rule has an empty list as far as anyone has looked. The theorems about “almost all” are about how long this list could be, in case it is not empty.'
            : rule === 'prime-square'
              ? X >= 21_679 ? `This rule misses ${list.length} numbers up to here, and the last is ${whole(last)}. Nobody has proved that the list stops there.` : `This rule has missed ${list.length} numbers up to here, and there are more to come. Look further and the list seems to stop.`
              : rule === 'prime-twice-square'
                ? `Goldbach also suggested this one, in 1752. ${X >= 5993 ? 'It fails at 5777 and 5993, and no other exception is known.' : X >= 5777 ? 'It fails at 5777. Look a little further for the second exception.' : 'It looks perfect up to here. Look past 5,777.'}`
                : 'This list never stops. Exceptions make up at least a fixed share of all odd numbers, as Erdős and van der Corput showed in 1950. A rule can have plenty of chances and still miss forever.'}
        </DemoCallout>
        {rule !== 'two-primes' && <DemoNote>Asked about: {RULES[rule].asks}. {rule === 'prime-twice-square' ? 'Zero counts as a square, so primes pass.' : rule === 'prime-square' ? 'Zero counts as a square.' : 'Powers start at 1.'}</DemoNote>}
      </DemoControls>
    </DemoFrame>
  );
}
