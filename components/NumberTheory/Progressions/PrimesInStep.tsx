'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { inSieve, oddSieve } from '@/lib/number-theory/landscape';
import { AP27, ap27Term, primeSteps } from '@/lib/number-theory/progressions';
import { showBig } from '@/lib/number-theory/big';
import { Board, Caption, Key, Reading, Readings, Stage, count, list, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const LIMIT = 270_000;
/** Terms of the record needing a primality test each; done one at a time so the page stays quick. */
const RECORD = Array.from({ length: AP27.length + 1 }, (_, k) => k);

/** Even steps through the primes: wrap the numbers at the step and the progression stands upright. */
export function PrimesInStep() {
  const [bits, setBits] = useState<Uint8Array | null>(null);
  useEffect(() => { const id = setTimeout(() => setBits(oddSieve(LIMIT)), 0); return () => clearTimeout(id); }, []);
  const [mode, setMode] = useState<'hunt' | 'record'>('hunt');
  const [length, setLength] = useState(6);
  const [which, setWhich] = useState(0);
  const found = useMemo(() => (bits ? primeSteps((n) => inSieve(bits, n), length, LIMIT) : []), [bits, length]);
  const at = found.length ? which % found.length : 0;
  const ap = found[at];
  const [checked, setChecked] = useState<boolean[]>([]);
  useEffect(() => {
    if (mode !== 'record' || checked.length >= RECORD.length) return;
    const id = setTimeout(() => setChecked((v) => [...v, ap27Term(v.length).prime]), 60);
    return () => clearTimeout(id);
  }, [mode, checked]);
  const wheelOf = useMemo(() => [2, 3, 5, 7, 11].filter((p) => p < length), [length]);
  return (
    <DemoFrame>
      <Board>
        {mode === 'hunt' ? (
          <>
            <Caption>{ap ? `Numbers in rows of ${count(ap.step)}, so that going down adds ${count(ap.step)}. The column of ${ap.start} is the one to watch.` : 'Searching…'}</Caption>
            <Stage
              height="clamp(300px, 48vw, 420px)"
              label={ap ? `${length} primes from ${ap.start} in steps of ${ap.step}.` : 'Searching for primes in even steps.'}
              deps={[ap, bits]}
              draw={(ctx, w, h) => {
                if (!ap || !bits) return;
                const rows = length + 2;
                const s = h / rows;
                // As many columns as fit, with the progression near the middle.
                const cols = Math.min(ap.step, Math.max(5, Math.floor(w / Math.min(s, 46))));
                const cw = w / cols;
                const first = ap.step <= cols ? 0 : ap.start - Math.floor(cols / 2);
                for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
                  // The row above the start may hold numbers below 1.
                  const base = ap.step <= cols ? Math.floor(ap.start / ap.step) * ap.step : 0;
                  const n = base + first + c + (r - 1) * ap.step;
                  if (n < 1) continue;
                  const prime = inSieve(bits, n);
                  const k = (n - ap.start) / ap.step;
                  const on = Number.isInteger(k) && k >= 0 && k < length;
                  const edge = k === -1 || k === length;
                  const [x, y] = [c * cw, r * s];
                  ctx.fillStyle = on ? INK.prime : prime ? alpha(INK.other, 0.45) : INK.panel;
                  ctx.fillRect(x + 1, y + 1, cw - 2, s - 2);
                  if (edge) { ctx.strokeStyle = INK.bad; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y + 2, cw - 4, s - 4); }
                  const str = String(n);
                  const size = Math.min(15, s * 0.5, (cw * 1.5) / str.length);
                  if (size >= 8 || on) text(ctx, str, x + cw / 2, y + s / 2, { size: Math.max(size, on ? 10 : 8), colour: on ? INK.background : prime ? INK.white : INK.dim, mono: true });
                }
              }}
            />
            <Key items={[[INK.prime, 'the progression'], [alpha(INK.other, 0.6), 'other primes'], [INK.bad, 'outlined: where it would continue']]} />
            <Readings>
              <Reading name="First prime" colour={INK.prime}>{ap ? count(ap.start) : '—'}</Reading>
              <Reading name="Step">{ap ? count(ap.step) : '—'}</Reading>
              <Reading name="Last prime">{ap ? count(ap.start + ap.step * (length - 1)) : '—'}</Reading>
              <Reading name={`Found below ${count(LIMIT)}`}>{found.length === 40 ? 'first 40' : found.length}</Reading>
            </Readings>
          </>
        ) : (
          <>
            <Caption>The record: {showBig(AP27.start)} + {showBig(AP27.step)} × k, tested here one by one</Caption>
            <div className="grid gap-x-4 gap-y-0.5 font-mono text-[13px] sm:grid-cols-2">
              {RECORD.map((k) => {
                const done = k < checked.length;
                return <div key={k} className="flex items-baseline gap-2" style={{ color: !done ? INK.dim : checked[k] ? INK.prime : INK.bad }}><span className="w-6 text-right" style={{ color: INK.dim }}>{k}</span><span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{showBig(AP27.start + AP27.step * BigInt(k))}</span><span>{!done ? '…' : checked[k] ? 'prime' : 'not prime'}</span></div>;
              })}
            </div>
            <Readings>
              <Reading name="Primes in a row" colour={INK.prime}>{(checked.indexOf(false) < 0 ? checked.length : checked.indexOf(false))}</Reading>
              <Reading name="Digits in each">18 or 19</Reading>
              <Reading name="Step">{showBig(AP27.step)}</Reading>
              <Reading name="Found">2019</Reading>
            </Readings>
          </>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="What to show" value={mode} options={[{ value: 'hunt', label: 'Hunt for small ones' }, { value: 'record', label: 'Test the record' }]} onValueChange={setMode} />
        {mode === 'hunt' && (
          <>
            <LabeledSlider label="How many primes in even steps" value={length} min={3} max={12} onValueChange={(v) => { setLength(v); setWhich(0); }} />
            <ActionButton primary onClick={() => setWhich(at + 1)} disabled={found.length < 2}>Next one</ActionButton>
          </>
        )}
        <DemoCallout tone={mode === 'record' && checked.length === RECORD.length ? 'emerald' : undefined}>
          {mode === 'record'
            ? checked.length < RECORD.length
              ? `Testing. ${checked.length} of ${RECORD.length} done.`
              : 'All 27 passed, and the next number along is not prime. These numbers are small enough for the test to be a proof.'
            : ap
              ? `${length} primes in steps of ${count(ap.step)}: ${list([ap.start, ap.start + ap.step].map(count), 'then')} and so on. ${ap.start === length ? `Starting from ${length} itself is the one way to manage without a step that ${length} divides.` : `The step has to be a multiple of ${list(wheelOf)}. Otherwise some term would be a larger multiple of one of them.`}`
              : bits ? `There is none below ${count(LIMIT)}.` : 'Searching…'}
        </DemoCallout>
        <DemoNote>Rob Gahan found the first known run of 27 on 23 September 2019, using PrimeGrid’s program. None of 28 was known on 25 December 2026. Ben Green and Terence Tao proved in 2004 that runs of every length exist.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
