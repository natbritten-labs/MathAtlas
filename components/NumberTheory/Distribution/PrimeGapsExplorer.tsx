'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { factorB, isPrimeB, parseBig, showBig } from '@/lib/number-theory/big';
import { RECORD_GAPS, factorialB, lnB, primeAfter, primesFrom } from '@/lib/number-theory/gaps';
import { Board, Caption, Factors, Key, Reading, Readings, Stage, TextField, clamp, count } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const LENGTH = 1500;
const PLACES = [
  { value: '1', label: '1' }, { value: '10^6', label: '10^6' }, { value: '10^12', label: '10^12' }, { value: '10^24', label: '10^24' }, { value: '10^50', label: '10^50' },
];

/** Fifteen hundred neighbours anywhere on the number line, with the primes lit and the longest desert marked. */
export function PrimeGapsExplorer() {
  const [typed, setTyped] = useState('10^12');
  const [from, setFrom] = useState(BigInt(10) ** BigInt(12));
  const [pick, setPick] = useState<number | null>(null);
  const [k, setK] = useState(24);
  const read = parseBig(typed, 60);
  const problem = 'error' in read ? read.error : read.value < BigInt(1) ? 'use 1 or more' : null;
  const go = (n: bigint) => { setFrom(n); setPick(null); };
  const type = (t: string) => { setTyped(t); const r = parseBig(t, 60); if ('value' in r && r.value > BigInt(0)) go(r.value); };
  const jump = (n: bigint) => { setTyped(n.toString()); go(n); };
  const lit = useMemo(() => primesFrom(from, LENGTH), [from]);
  const places = useMemo(() => lit.flatMap((p, i) => (p ? [i] : [])), [lit]);
  // The longest run of composites between two primes in view.
  const desert = useMemo(() => {
    let best: [number, number] = [0, 0];
    for (let i = 1; i < places.length; i++) if (places[i] - places[i - 1] > best[1] - best[0]) best = [places[i - 1], places[i]];
    return best;
  }, [places]);
  const middle = from + BigInt(LENGTH / 2);
  const ln = lnB(middle);
  const expected = from < BigInt(1000) ? null : LENGTH / ln;
  const chosen = pick === null ? null : from + BigInt(pick);
  const factors = useMemo(() => (chosen && chosen > BigInt(1) ? factorB(chosen, 25_000) : null), [chosen]);
  const grid = (w: number, h: number) => { const per = Math.max(20, Math.round(Math.sqrt((LENGTH * w) / h))); return { per, cw: w / per, ch: h / Math.ceil(LENGTH / per) }; };
  const gap = desert[1] - desert[0];
  return (
    <DemoFrame>
      <Board>
        <Caption>{count(LENGTH)} numbers in rows, starting from {showBig(from)}. Touch one.</Caption>
        <Stage
          height="clamp(300px, 42vw, 380px)"
          label={`${places.length} primes among ${LENGTH} numbers from ${from}. The longest gap is ${gap}.`}
          deps={[lit, desert, pick]}
          onDrag={(p) => { const { per, cw, ch } = grid(p.w, p.h); setPick(clamp(Math.floor(p.y / ch) * per + clamp(Math.floor(p.x / cw), 0, per - 1), 0, LENGTH - 1)); }}
          onNudge={(r, u) => setPick((v) => clamp((v ?? 0) + r - 10 * u, 0, LENGTH - 1))}
          draw={(ctx, w, h) => {
            const { per, cw, ch } = grid(w, h);
            for (let i = 0; i < LENGTH; i++) {
              const [x, y] = [(i % per) * cw, Math.floor(i / per) * ch];
              const dry = gap > 0 && i > desert[0] && i < desert[1];
              ctx.fillStyle = lit[i] ? INK.prime : dry ? alpha(INK.bad, 0.5) : INK.panel;
              ctx.fillRect(x + 0.6, y + (dry ? ch * 0.3 : 0.6), cw - 1.2, dry ? ch * 0.4 : ch - 1.2);
            }
            if (pick !== null) {
              ctx.strokeStyle = INK.white;
              ctx.lineWidth = 2.5;
              ctx.strokeRect((pick % per) * cw, Math.floor(pick / per) * ch, cw, ch);
            }
          }}
        />
        <Key items={[[INK.prime, 'prime'], [INK.bad, 'the longest gap in view (thin bars)'], ['#2a2f45', 'other composites']]} />
        <Readings>
          <Reading name="Primes in view" colour={INK.prime}>{places.length}</Reading>
          <Reading name="Expected, 1500 / ln n">{expected ? expected.toFixed(1) : 'n is too small'}</Reading>
          <Reading name="Average gap to expect">{expected ? ln.toFixed(1) : '—'}</Reading>
          <Reading name="Longest gap in view" colour={INK.bad}>{gap || 'no two primes'}</Reading>
        </Readings>
        {chosen !== null && (
          <p className="font-mono text-sm [overflow-wrap:anywhere]">{showBig(chosen, 60)} {factors === null ? 'is neither prime nor composite' : isPrimeB(chosen) ? <span style={{ color: INK.prime }}>is prime</span> : <>= <Factors of={factors.factors} colour={INK.other} />{factors.left > BigInt(1) && <span style={{ color: INK.dim }}>{factors.factors.length ? ' · ' : ''}a composite number of {factors.left.toString().length} digits, not split here</span>}</>}</p>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Where to look" value={typed} options={PLACES} onValueChange={type} />
        <TextField label="Or start anywhere, up to 60 digits" value={typed} onChange={type} error={problem} />
        <div className="flex flex-wrap items-end gap-2">
          <ActionButton onClick={() => jump(primeAfter(from + BigInt(desert[1] || LENGTH)))} disabled={from.toString().length > 58}>Move on</ActionButton>
          {RECORD_GAPS.slice(-3).map((r) => <ActionButton key={r.gap} onClick={() => jump(r.from)}>Record gap {count(r.gap)}</ActionButton>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <LabeledSlider label="Make a desert after k!, with k" value={k} min={5} max={45} onValueChange={setK} />
          <ActionButton primary onClick={() => jump(factorialB(k) + BigInt(2))}>Go to {k}! + 2</ActionButton>
        </div>
        <DemoCallout>
          {from === factorialB(k) + BigInt(2)
            ? `The first ${k - 1} numbers here cannot be prime: ${k}! + 2 is divisible by 2, ${k}! + 3 by 3, and so on up to ${k}! + ${k}. Choose a larger k for a longer desert. There is no limit.`
            : `${expected ? `Near ${showBig(from, 24)} about one number in ${ln.toFixed(ln < 10 ? 1 : 0)} is prime. ` : ''}${gap ? `The longest gap in view runs from ${showBig(from + BigInt(desert[0]), 30)} to the next prime, ${count(gap)} further on.` : 'No two primes are in view, so the gap here is longer than this window.'}`}
        </DemoCallout>
        <DemoNote>Numbers above 3.3 × 10<sup>24</sup> count as prime here if they pass the Miller–Rabin test for the first thirteen prime bases. A record gap is longer than every gap before it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
