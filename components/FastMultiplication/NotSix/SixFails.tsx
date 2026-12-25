'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { PAIRS, PRODUCTS, pairAt, table, tryExtras } from '@/lib/fast-multiplication/six';
import { Board, Caption, Key, useLoop, whole } from '../shared/Kit';
import { MaskGrid } from '../shared/MaskGrid';
import { INK } from '../shared/palette';

/** Four buttons in a 2 × 2 grid that switch entries of a sum on and off. */
function SumPicker({ mask, onChange, colour, letter }: { mask: number; onChange: (m: number) => void; colour: string; letter: string }) {
  return (
    <div className="inline-grid grid-cols-2 gap-1" role="group" aria-label={`Entries of ${letter} in the sum`}>
      {[0, 1, 2, 3].map((i) => {
        const on = (mask >> i) & 1;
        return (
          <button
            key={i}
            type="button"
            aria-pressed={!!on}
            aria-label={`${letter}${Math.floor(i / 2) + 1}${(i % 2) + 1}`}
            onClick={() => onChange(mask ^ (1 << i) || mask)}
            className="h-9 w-9 rounded font-mono text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
            style={{ background: on ? colour : INK.panel, color: on ? '#0a0a1a' : INK.dim }}
          >
            {letter}
            <sub>
              {Math.floor(i / 2) + 1}
              {(i % 2) + 1}
            </sub>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Could six products do a 2 × 2 product? Pick two products to add to the four answers, and see whether the space
 * they make is spanned by products. Then try every pair.
 */
export function SixFails() {
  const [p, setP] = useState<[number, number, number, number]>([0b1001, 0b1001, 0b0011, 0b0100]);
  const [checked, setChecked] = useState(0);
  const [found, setFound] = useState(0);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const report = tryExtras([table(p[0], p[1]), table(p[2], p[3])]);
  useLoop(box, running, () => {
    let k = checked;
    let f = found;
    const end = Math.min(PAIRS, k + 600);
    for (; k < end; k++) {
      const [i, j] = pairAt(k);
      const r = tryExtras([PRODUCTS[i].t, PRODUCTS[j].t]);
      if (r.space <= 6 && r.reach === r.space) f++;
    }
    setChecked(k);
    setFound(f);
    if (k >= PAIRS) setRunning(false);
  });
  const set = (i: number) => (m: number) => setP((q) => q.map((x, t) => (t === i ? m : x)) as typeof p);
  const works = report.space <= 6 && report.reach === report.space;

  return (
    <DemoFrame>
      <div ref={box}>
        <Board>
          <Caption>
            Suppose six products did the job, working modulo 2. Together they span a space holding the four entries of the answer, so two of them complete the four answers to that whole space. Choose those two: each is a sum of
            entries of A, in blue, times a sum of entries of B, in amber.
          </Caption>
          <div className="flex flex-wrap gap-6">
            {[0, 1].map((t) => (
              <div key={t} className="flex items-center gap-2">
                <span className="text-xs" style={{ color: INK.product }}>Product {t + 1}</span>
                <SumPicker mask={p[2 * t]} onChange={set(2 * t)} colour={INK.a} letter="a" />
                <span>×</span>
                <SumPicker mask={p[2 * t + 1]} onChange={set(2 * t + 1)} colour={INK.b} letter="b" />
              </div>
            ))}
          </div>
          <div className="rounded p-2 text-xs" style={{ background: INK.panel }}>
            <p>
              The four answers and these two span a space of <strong>{report.space}</strong> dimensions, holding {whole(2 ** report.space)} sums. Of those, {report.inside.length} are themselves products, and together they span only{' '}
              <strong>{report.reach}</strong> dimension{report.reach === 1 ? '' : 's'}.
            </p>
            <div className="mt-2 flex flex-wrap gap-2" aria-label="Products inside the space">
              {report.inside.slice(0, 24).map((t) => (
                <MaskGrid key={t} mask={t} rows={4} columns={4} colour={INK.product} size={5} />
              ))}
            </div>
            <p className="mt-1" style={{ color: INK.dim }}>Each small grid is one product inside the space: row = entry of A, column = entry of B, lit where it contains a·b.</p>
          </div>
          <Key items={[[INK.a, 'entries of A summed'], [INK.b, 'entries of B summed'], [INK.product, 'products inside the space']]} />
        </Board>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { setChecked(0); setFound(0); setRunning(true); }} disabled={running}>Try all {whole(PAIRS)} pairs</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(checked)} label="pairs tried" />
          <DemoStat value={found} label="pairs that would allow six products" tone={found ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout tone={works ? 'rose' : undefined}>
          {checked >= PAIRS
            ? `Every one of the ${whole(PAIRS)} pairs fails${found ? '' : ''}. That is not a sample: it is every possibility, so no scheme with six products exists modulo 2, and so none with whole-number coefficients either.`
            : works
              ? 'These products span the space, so six would work here.'
              : `This pair fails: the products in the space reach only ${report.reach} of its ${report.space} dimensions, so the space cannot be spanned by ${report.space} products.${report.space > 6 ? ' The space is too big anyway.' : ''}`}
        </DemoCallout>
        <DemoNote>
          A whole-number scheme with six products would still work after reducing every number modulo 2, so this exhaustive check rules it out too. Shmuel Winograd, and John Hopcroft and Leslie Kerr, proved in 1971 that seven products are
          needed whatever numbers the coefficients are.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
