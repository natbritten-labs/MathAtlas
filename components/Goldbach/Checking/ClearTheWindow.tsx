'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/abc/factor';
import { checkWindow, type WindowCheck } from '@/lib/goldbach/partitions';
import { splitWindow } from '@/lib/goldbach/window';
import { Board, Key, plural, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const CELLS = 400;
const PRIMES = primesUpTo(3000).slice(1);
const TO_CHECK = 2e18;

/** Knock out a window of even numbers with a few small primes, then time a real check. */
export function ClearTheWindow() {
  const [e, setE] = useState(12);
  const [k, setK] = useState(6);
  const [run, setRun] = useState<(WindowCheck & { ms: number }) | null>(null);
  const start = 10 ** e;
  const firsts = useMemo(() => splitWindow(BigInt(start), CELLS).map((s) => s.p), [start]);
  const need = PRIMES.indexOf(Math.max(...firsts)) + 1;
  const used = Math.min(k, need);
  const top = PRIMES[used - 1];
  const open = firsts.filter((p) => p > top).length;
  const time = () => {
    const t0 = performance.now();
    const r = checkWindow(start, 300_000);
    setRun({ ...r, ms: Math.max(1, performance.now() - t0) });
  };
  const years = run ? (TO_CHECK / (run.checked / (run.ms / 1000))) / 31_557_600 : 0;

  return (
    <DemoFrame>
      <Board>
        <p>{CELLS} even numbers from {whole(start)} on, tried with the primes 3 to {top}.</p>
        <div className="grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(12px, 1fr))' }} role="img" aria-label={`${CELLS - open} of ${CELLS} even numbers split; ${open} left.`}>
          {firsts.map((p, i) => {
            const at = PRIMES.indexOf(p);
            return <div key={i} title={`${whole(start + 2 * i)}: ${p}`} className="aspect-square rounded-[2px]" style={{ background: p > top ? INK.bad : at === used - 1 ? INK.picked : INK.good, opacity: p > top || at === used - 1 ? 1 : Math.max(0.3, 0.85 - at * 0.03) }} />;
          })}
        </div>
        <Key items={[[INK.good, 'already split'], [INK.picked, `split by ${top}`], [INK.bad, 'still waiting']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Window" value={e} onValueChange={(v) => { setE(v); setRun(null); }} options={[6, 9, 12].map((v) => ({ value: v, label: { 6: 'From a million', 9: 'From a billion', 12: 'From a trillion' }[v] }))} />
        <LabeledSlider label="Small primes used" value={used} displayValue={`${used}, up to ${top}`} min={1} max={need} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${CELLS - open} of ${CELLS}`} label="split so far" tone="emerald" />
          <DemoStat value={PRIMES[need - 1]} label="largest first prime this window needs" />
        </div>
        <ActionButton primary onClick={time}>Check 300,000 numbers and time it</ActionButton>
        {run && (
          <p className="text-sm">
            All {whole(run.checked - run.missed)} split in {(run.ms / 1000).toFixed(2)} seconds. The hardest was {whole(run.hardest.n)}, which needed {whole(run.hardest.p)}. At this speed your device would need about {years < 100 ? years.toFixed(0) : whole(Number(years.toPrecision(2)))} years to reach 4 × 10<sup>18</sup>.
          </p>
        )}
        <DemoCallout>
          {open === 0
            ? `${plural(used, 'prime')}, and the whole window is done. A computer check works like this, one window after another.`
            : `${top === 3 ? 'The prime 3 alone leaves' : `The primes up to ${top} leave`} ${open} of ${CELLS} numbers waiting. Each further prime clears fewer of them, and the last few numbers take the longest.`}
        </DemoCallout>
        <DemoNote>The real computation used far better code and collected prime gaps on the way. It reached 4 × 10<sup>18</sup> in April 2012.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
