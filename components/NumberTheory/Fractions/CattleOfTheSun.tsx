'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { isSquareB, showBig } from '@/lib/number-theory/big';
import { CATTLE, HERD, HERD_TOTAL, cattleMultiple, type Beast } from '@/lib/number-theory/pell';
import { Board, Caption, Key, Reading, Readings, Stage, clamp, count, text } from '../shared/Kit';
import { INK } from '../shared/palette';

type Size = 'one' | 'square' | 'full';
const NAMES: Record<Beast, string> = {
  whiteBulls: 'White bulls', blackBulls: 'Black bulls', dappledBulls: 'Dappled bulls', yellowBulls: 'Yellow bulls',
  whiteCows: 'White cows', blackCows: 'Black cows', dappledCows: 'Dappled cows', yellowCows: 'Yellow cows',
};
const COAT: Record<string, string> = { white: INK.white, black: '#64748b', dappled: '#fb923c', yellow: INK.prime };
const BEASTS = Object.keys(HERD) as Beast[];
const coat = (b: Beast) => COAT[b.replace(/Bulls|Cows/, '')];
/** Shades for the digits 0 to 9: dark blue through violet and rose to pale yellow. */
const SHADES = ['#1e1b4b', '#312e81', '#4c1d95', '#6d28d9', '#a21caf', '#db2777', '#f43f5e', '#fb923c', '#fbbf24', '#fef9c3'];
const EIGHT = BigInt(8);
const ONE = BigInt(1);

/** Archimedes' cattle: nine conditions, and an answer with 206,545 digits. */
export function CattleOfTheSun() {
  const [size, setSize] = useState<Size>('one');
  const [beast, setBeast] = useState<Beast | 'all'>('all');
  const [at, setAt] = useState(0);
  const [full, setFull] = useState<bigint | null>(null);
  useEffect(() => {
    if (size !== 'full' || full !== null) return;
    // Let the button show that it was pressed before the arithmetic starts.
    const id = setTimeout(() => setFull(cattleMultiple()), 30);
    return () => clearTimeout(id);
  }, [size, full]);
  const multiple = size === 'one' ? ONE : size === 'square' ? BigInt(CATTLE.squareFree) : full;
  const share = beast === 'all' ? HERD_TOTAL : HERD[beast];
  const digits = useMemo(() => (multiple === null ? '' : (multiple * BigInt(share)).toString()), [multiple, share]);
  const checks = useMemo(() => {
    if (multiple === null) return null;
    const of = (b: Beast) => multiple * BigInt(HERD[b]);
    const [W, X, D, Y, w, x, d, y] = BEASTS.map(of);
    // First number, and the fraction top ⁄ bottom of the second, plus a third.
    const part = (left: bigint, top: number, bottom: number, of1: bigint, plus = BigInt(0)) => left * BigInt(bottom) === BigInt(top) * of1 + plus * BigInt(bottom);
    return [
      { name: 'white bulls = 5⁄6 of black bulls + yellow bulls', ok: part(W, 5, 6, X, Y) },
      { name: 'black bulls = 9⁄20 of dappled bulls + yellow bulls', ok: part(X, 9, 20, D, Y) },
      { name: 'dappled bulls = 13⁄42 of white bulls + yellow bulls', ok: part(D, 13, 42, W, Y) },
      { name: 'white cows = 7⁄12 of the black herd', ok: part(w, 7, 12, X + x) },
      { name: 'black cows = 9⁄20 of the dappled herd', ok: part(x, 9, 20, D + d) },
      { name: 'dappled cows = 11⁄30 of the yellow herd', ok: part(d, 11, 30, Y + y) },
      { name: 'yellow cows = 13⁄42 of the white herd', ok: part(y, 13, 42, W + w) },
      { name: 'white and black bulls fill a square', ok: isSquareB(W + X) },
      { name: 'dappled and yellow bulls fill a triangle', ok: isSquareB(EIGHT * (D + Y) + ONE) },
    ];
  }, [multiple]);
  const long = digits.length > 100;
  const grid = (w: number) => { const across = Math.max(1, Math.ceil(Math.sqrt(digits.length * 2))); return { across, s: w / across }; };
  const place = clamp(at, 0, Math.max(0, digits.length - 1));
  const from = clamp(place - 14, 0, Math.max(0, digits.length - 30));
  const solved = checks?.every((c) => c.ok);
  return (
    <DemoFrame>
      <Board>
        <Caption>The eight herds, in the only proportions that satisfy the first seven conditions. Touch one to read its number.</Caption>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {BEASTS.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={beast === b}
              onClick={() => { setBeast(beast === b ? 'all' : b); setAt(0); }}
              className="rounded-lg border p-2 text-left text-xs focus-visible:outline-2 focus-visible:outline-yellow-300"
              style={{ background: INK.panel, borderColor: beast === b ? INK.white : 'transparent', opacity: beast === 'all' || beast === b ? 1 : 0.55, color: INK.text }}
            >
              {NAMES[b]}
              <span className="mt-1.5 block h-3 rounded" style={{ background: coat(b), width: `${(100 * HERD[b]) / HERD.whiteBulls}%` }} />
            </button>
          ))}
        </div>
        <ul className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2" aria-label="The nine conditions">
          {(checks ?? []).map((c) => <li key={c.name} style={{ color: c.ok ? INK.good : INK.bad }}>{c.ok ? '✓' : '✗'} {c.name}</li>)}
        </ul>
        {digits === '' ? <Caption>Working…</Caption> : long ? (
          <div>
            <Caption>Every digit of the answer as one small square, dark for 0 and pale for 9. Drag over it to read.</Caption>
            <Stage
              height="calc(min(100vw, 860px) * 0.45)"
              label={`${digits.length} digits. Around place ${place + 1}: ${digits.slice(from, from + 30)}.`}
              deps={[digits]}
              onDrag={(e) => { const { across, s } = grid(e.w); setAt(clamp(Math.floor(e.y / s), 0, 1e6) * across + clamp(Math.floor(e.x / s), 0, across - 1)); }}
              onNudge={(r, u) => setAt(clamp(place + r - u * grid(1).across, 0, digits.length - 1))}
              draw={(ctx, w, h) => {
                const { across, s } = grid(w);
                const k = Math.min(s, h / Math.ceil(digits.length / across));
                for (let v = 0; v < 10; v++) {
                  ctx.fillStyle = SHADES[v];
                  for (let i = digits.indexOf(String(v)); i >= 0; i = digits.indexOf(String(v), i + 1)) ctx.fillRect((i % across) * s, Math.floor(i / across) * k, s, k);
                }
              }}
            />
            <p className="mt-2 break-all font-mono text-base" aria-live="off">{from > 0 && '…'}{digits.slice(from, from + 30).split('').map((v, i) => <span key={i} style={{ color: from + i === place ? INK.background : INK.text, background: from + i === place ? INK.prime : undefined }}>{v}</span>)}{from + 30 < digits.length && '…'}</p>
          </div>
        ) : (
          <Stage
            height={92}
            label={`${showBig(BigInt(digits))} cattle.`}
            deps={[digits]}
            draw={(ctx, w, h) => { const s = showBig(BigInt(digits)); text(ctx, s, w / 2, h / 2, { size: Math.min(44, (w - 16) / s.length / 0.62), mono: true, colour: INK.prime }); }}
          />
        )}
        <Key items={[[INK.good, 'condition met'], [INK.bad, 'condition failed']]} />
        <Readings>
          <Reading name="Counting">{beast === 'all' ? 'the whole herd' : NAMES[beast].toLowerCase()}</Reading>
          <Reading name="Digits" colour={INK.prime}>{digits ? count(digits.length) : '…'}</Reading>
          <Reading name="Conditions met">{checks ? `${checks.filter((c) => c.ok).length} of 9` : '…'}</Reading>
          <Reading name={long ? 'Looking at digit' : 'Smallest herd times'}>{long ? count(place + 1) : multiple === null ? '…' : count(Number(multiple))}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="How far to solve" value={size} options={[{ value: 'one', label: 'Seven conditions' }, { value: 'square', label: 'Add the square' }, { value: 'full', label: 'All nine' }]} onValueChange={(v) => { setSize(v); setAt(0); }} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setBeast('all')} disabled={beast === 'all'}>Count the whole herd</ActionButton>
          <ActionButton onClick={() => setAt(digits.length - 1)} disabled={!long}>Go to the last digit</ActionButton>
        </div>
        <DemoCallout tone={solved ? 'emerald' : undefined}>
          {size === 'one'
            ? `The first seven conditions fix the proportions. The smallest herd has ${count(HERD_TOTAL)} head, and any multiple will do.`
            : size === 'square'
              ? 'Multiply by 4,456,749 and the white and black bulls stand in a perfect square. The multiples that work are this number times any square. One condition is left.'
              : solved
                ? `All nine conditions hold, and your device has just checked them exactly. This is the smallest herd, and its size has 206,545 digits. The sum of its digits is ${count(digits.split('').reduce((s, v) => s + Number(v), 0))} for the number shown.`
                : 'Working out the answer from Pell’s equation.'}
        </DemoCallout>
        <DemoNote>The last condition turns into u² − 4,729,494v² = 1, with v a multiple of 9,314. The 2,329th solution is the first that qualifies. August Amthor saw in 1880 how long the answer must be. Hugh Williams, Gus German and Bob Zarnke computed it in 1965 at the University of Waterloo.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
