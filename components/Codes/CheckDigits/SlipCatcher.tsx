'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { SCHEMES, randomValid, schemeOf, trySlips, type SchemeId } from '@/lib/codes/check-digits';
import { makeRng } from '@/lib/codes/random';
import { Board, Key, PixelSvg, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const SURVEY = 200;

/** Every single-character slip and every swap of neighbours, tried one by one. */
export function SlipCatcher() {
  const [id, setId] = useState<SchemeId>('luhn');
  const [seed, setSeed] = useState(0);
  const scheme = schemeOf(id);
  const number = useMemo(() => (seed === 0 ? (id === 'luhn' ? '40921785' : scheme.sample) : randomValid(scheme, makeRng(1000 + seed))), [id, scheme, seed]);
  const shown = useMemo(() => scheme.valid(number) ? number : randomValid(scheme, makeRng(7)), [number, scheme]);
  const report = useMemo(() => trySlips(scheme, shown), [scheme, shown]);
  const survey = useMemo(() => {
    const rng = makeRng(99);
    const t = { changes: 0, missed: 0, swaps: 0, missedSwaps: 0 };
    for (let k = 0; k < SURVEY; k++) {
      const r = trySlips(scheme, randomValid(scheme, rng));
      t.changes += r.changes;
      t.missed += r.missedChangeCount;
      t.swaps += r.swapCount;
      t.missedSwaps += r.missedSwapCount;
    }
    return t;
  }, [scheme]);
  const symbols = id === 'iban' ? '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ' : id === 'isbn10' ? '0123456789X' : '0123456789';
  const n = shown.length;
  const rowHeight = id === 'iban' ? 13 : 20;
  const caught = 'rgba(52, 211, 153, 0.42)';

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={symbols.length * rowHeight + 62} label={`Every slip on ${shown}. ${report.missedChangeCount} of ${report.changes} single changes and ${report.missedSwapCount} of ${report.swapCount} swaps go unnoticed.`}>
          {(w) => {
            const cell = Math.min(id === 'iban' ? 34 : 40, (w - 22) / n);
            const left = 22 + Math.max(0, (w - 22 - cell * n) / 2);
            const top = 26;
            const foot = top + symbols.length * rowHeight + 6;
            return (
              <>
                {Array.from(shown, (c, i) => (
                  <text key={i} x={left + (i + 0.5) * cell} y={17} textAnchor="middle" fontSize={Math.min(15, cell * 0.85)} fontFamily="monospace" fontWeight={700} fill={INK.data}>{c}</text>
                ))}
                {Array.from(symbols, (s, r) => (
                  <g key={s}>
                    <text x={left - 8} y={top + (r + 0.5) * rowHeight + 4} textAnchor="end" fontSize={11} fill={INK.dim}>{s}</text>
                    {Array.from(shown, (c, i) => {
                      const allowed = scheme.alphabet(i, n).includes(s);
                      if (!allowed) return null;
                      const fill = c === s ? INK.data : report.missedChanges[i].includes(s) ? INK.hit : caught;
                      return <rect key={i} x={left + i * cell + 1} y={top + r * rowHeight + 1} width={cell - 2} height={rowHeight - 2} rx={2} fill={fill} />;
                    })}
                  </g>
                ))}
                {report.swaps.map((s, i) => {
                  const x0 = left + (i + 0.6) * cell;
                  const x1 = left + (i + 1.4) * cell;
                  return <path key={i} d={`M${x0},${foot + 2} Q${(x0 + x1) / 2},${foot + 20} ${x1},${foot + 2}`} fill="none" strokeWidth={s === 'missed' ? 4 : 2.5} stroke={s === null ? INK.faint : s === 'missed' ? INK.hit : INK.fixed} />;
                })}
                <text x={left} y={foot + 28} fontSize={11} fill={INK.dim}>swapping each pair of neighbours</text>
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.data, 'the right character'], [INK.fixed, 'slip caught'], [INK.hit, 'slip missed'], [INK.faint, 'the same twice, or a swap that cannot be written']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Scheme" value={id} onValueChange={(v) => { setId(v); setSeed(0); }} options={SCHEMES.map((s) => ({ value: s.id, label: s.name }))} />
        <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Another made-up number</ActionButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${report.missedChangeCount} of ${report.changes}`} label="wrong characters missed" tone={report.missedChangeCount ? 'rose' : 'emerald'} />
          <DemoStat value={`${report.missedSwapCount} of ${report.swapCount}`} label="swaps missed" tone={report.missedSwapCount ? 'rose' : 'emerald'} />
          <DemoStat value={percent(survey.missed / survey.changes)} label={`characters missed over ${SURVEY} numbers`} />
          <DemoStat value={percent(survey.missedSwaps / survey.swaps)} label={`swaps missed over ${SURVEY} numbers`} />
        </div>
        <DemoCallout tone={report.missedChangeCount + report.missedSwapCount ? 'amber' : 'emerald'}>
          {report.missedChangeCount + report.missedSwapCount === 0
            ? `On this number ${scheme.name} catches every wrong character and every swap of neighbours.`
            : `On this number ${report.missedChangeCount ? plural(report.missedChangeCount, 'wrong character') : 'no wrong character'} and ${report.missedSwapCount ? plural(report.missedSwapCount, 'swap') : 'no swap'} would slip through.`}{' '}
          {{
            isbn10: 'It always does: 11 is prime, so no product of two smaller numbers divides by it.',
            isbn13: 'A swap is missed exactly when the two digits differ by 5, because the weights 1 and 3 differ by 2, and 2 × 5 is 10.',
            luhn: 'The only swap Luhn misses is 09 for 90. Every single wrong digit is caught.',
            damm: 'The table was built so that no wrong digit and no swap ever ends on 0.',
            iban: 'Any wrong digit, or a letter mistaken for another letter, is always caught. A digit typed for a letter also shifts the rest of the long number, and about 1 in 97 of those get by.',
          }[id]}
        </DemoCallout>
        <DemoNote>Each column is a place, each row a character that might be written there by mistake. Every square was tested by making that slip and running the check. The numbers are generated at random.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
