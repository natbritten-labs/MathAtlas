'use client';

import React, { useMemo } from 'react';
import { logTable, readFraction } from '@/lib/schanuel/logs';
import { ratText, type Rat } from '@/lib/schanuel/rational';
import { ActionButton, Board, Chips, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, plural, Stat, withMath, useList } from '../shared/Kit';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { INK } from '../shared/palette';

const SETS = [
  ['2', '3', '6', '9/8', '10'],
  ['2', '4', '8', '1/2', '32'],
  ['6', '10', '15', '30', '7'],
  ['3/2', '4/3', '9/8', '2', '5/4'],
];
const signed = (v: bigint | number) => String(v).replace('-', '−');

/** Read off which logarithms are combinations of earlier ones. */
export function WhichLogsAreNew() {
  const [list, edit, setAll] = useList(SETS[0]);
  const read = useMemo(() => list.map(readFraction), [list]);
  const good = useMemo(() => read.map((r, i) => ({ r, i })).filter((x): x is { r: Rat; i: number } => typeof x.r !== 'string'), [read]);
  const t = useMemo(() => logTable(good.map((x) => x.r)), [good]);
  const top = Math.max(1, ...t.exponents.flat().map(Math.abs));
  const hidden = t.primes.length > 6;
  const relation = (m: readonly bigint[]) => {
    const last = m.reduce((b, v, k) => (v ? k : b), 0);
    const flip = m[last] < BigInt(0) ? BigInt(1) : BigInt(-1);
    const terms = m.map((v, k) => ({ v: v * flip, k })).filter((x) => x.v && x.k !== last);
    const lead = m[last] * -flip;
    const text = terms.map(({ v, k }, j) => `${v < BigInt(0) ? (j ? ' − ' : '−') : j ? ' + ' : ''}${v === BigInt(1) || v === BigInt(-1) ? '' : `${v < BigInt(0) ? -v : v}·`}log ${ratText(good[k].r)}`).join('');
    return `${lead === BigInt(1) ? '' : `${lead}·`}log ${ratText(good[last].r)} = ${text || '0'}`;
  };
  return (
    <DemoFrame>
      <Board>
        <div className="overflow-x-auto">
          <table className="w-full table-fixed border-separate text-center font-mono text-sm" style={{ borderSpacing: 3 }}>
            <thead>
              <tr>
                <th className="text-left text-xs font-normal" style={{ color: INK.dim }}>power of</th>
                {t.primes.slice(0, 6).map((p) => <th key={String(p)} className="font-semibold" style={{ color: INK.algebraic }}>{String(p)}</th>)}
                <th className="text-xs font-normal" style={{ color: INK.dim }}>logarithm</th>
              </tr>
            </thead>
            <tbody>
              {good.map((g, i) => {
                const fresh = t.fresh.includes(i);
                return (
                  <tr key={g.i}>
                    <td className="text-left" style={{ color: INK.text }}>{ratText(g.r)}</td>
                    {t.exponents[i].slice(0, 6).map((e, k) => (
                      <td key={k} className="h-9 rounded" style={{ background: e === 0 ? INK.panel : `rgba(${e > 0 ? '56,189,248' : '244,114,182'},${(0.25 + 0.6 * Math.abs(e) / top).toFixed(2)})`, color: e ? INK.white : INK.dim }}>{signed(e)}</td>
                    ))}
                    <td className="rounded px-1 font-sans text-xs font-semibold" style={{ color: fresh ? INK.background : INK.dim, background: fresh ? INK.free : 'transparent' }}>{fresh ? 'new' : 'not new'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {hidden && <p className="text-xs" style={{ color: INK.dim }}>The table shows the first 6 of {t.primes.length} primes. All of them are used.</p>}
        <Key items={[[INK.algebraic, 'prime on top'], [INK.other, 'prime below'], [INK.free, 'a logarithm not built from the ones above']]} />
      </Board>
      <DemoControls>
        <Chips label="Lists to try" options={SETS.map((s, i) => ({ value: i, label: s.join(', ') }))} value={SETS.findIndex((s) => s.join() === list.join())} onPick={(i) => setAll(SETS[i])} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {list.map((v, i) => <TextField key={i} label={`Number ${i + 1}`} value={v} maxLength={19} onChange={(x) => edit(i, x)} error={typeof read[i] === 'string' ? (read[i] as string) : null} />)}
        </div>
        <ActionButton onClick={() => setAll(SETS[0])}>Reset</ActionButton>
        <Stat value={`${t.rank} of ${good.length}`} label="logarithms are independent, with fractions as coefficients" />
        <DemoCallout>
          {!good.length ? (
            <>Type at least one positive fraction.</>
          ) : t.relations.length === 0 ? (
            <>No product of powers of your {plural(good.length, 'number')} equals 1, because every whole number factors into primes in only one way. So {good.length === 1 ? 'the logarithm is' : 'the logarithms are'} independent. Alan Baker’s theorem says more: no combination with algebraic coefficients, such as √2 or <i>i</i>, can be 0 either.</>
          ) : (
            <>{t.relations.length === 1 ? 'One link' : `${t.relations.length} links`}: {t.relations.map((m, k) => <React.Fragment key={k}>{k ? '; ' : ''}{withMath(relation(m))}</React.Fragment>)}. {t.rank ? `Leave out the linked ones and ${t.rank === 1 ? 'one logarithm remains' : `${t.rank} logarithms remain`}, independent even with algebraic coefficients, by Alan Baker’s theorem.` : ''}</>
          )}
        </DemoCallout>
        <DemoNote>Taking logarithms turns products into sums. So the table of prime powers holds everything there is to know about links with fraction coefficients.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
