'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { legendre } from '@/lib/number-theory/reciprocity';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { Board, Caption, Key, Panels, Reading, Readings, Stage, clamp, dot, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const PRIMES = sieveOfEratosthenes(110).slice(1);
const ALL = sieveOfEratosthenes(260).slice(1);
const FIXED = [-1, 2, -3, 5] as const;
const RULES: Record<number, { period: number; says: string }> = {
  [-1]: { period: 4, says: '−1 is a square exactly when p leaves 1 on division by 4' },
  2: { period: 8, says: '2 is a square exactly when p leaves 1 or 7 on division by 8' },
  [-3]: { period: 3, says: '−3 is a square exactly when p leaves 1 on division by 3' },
  5: { period: 5, says: '5 is a square exactly when p leaves 1 or 4 on division by 5' },
};
const sign = (a: number) => (a < 0 ? `−${-a}` : String(a));

/** Squaring on a clock folds the hours in two; then ask on which clocks one fixed number is a square. */
export function QuadraticResidueGrid() {
  const [i, setI] = useState(5);
  const [x, setX] = useState(5);
  const [a, setA] = useState<number>(-1);
  const p = PRIMES[i];
  const at = clamp(x, 0, p - 1);
  const square = (at * at) % p;
  const squares = useMemo(() => new Set(Array.from({ length: p }, (_, k) => (k * k) % p)), [p]);
  const half = (p - 1) / 2;
  const move = (k: number) => { setI(k); setX((v) => Math.min(v, PRIMES[k] - 1)); };
  const { period, says } = RULES[a];
  const lanes = period === 3 ? [1, 2] : Array.from({ length: period }, (_, k) => k).filter((k) => ALL.some((q) => q > 5 && q % period === k));
  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div>
            <Caption>Each hour of a {p}-hour clock is joined to its square. Drag round the rim.</Caption>
            <Stage
              height="clamp(280px, 44vw, 400px)"
              label={`Squares modulo ${p}. ${at} squared is ${square}.`}
              deps={[p, at]}
              onDrag={(q) => { const t = Math.atan2(q.x - q.w / 2, q.h / 2 - q.y) / (2 * Math.PI); setX(((Math.round(t * p) % p) + p) % p); }}
              onNudge={(r, u) => setX((((at + r + u) % p) + p) % p)}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) / 2 - 24;
                const spot = (k: number, r = R) => [w / 2 + r * Math.sin((k / p) * 2 * Math.PI), h / 2 - r * Math.cos((k / p) * 2 * Math.PI)] as const;
                for (let k = 1; k < p; k++) {
                  const s = (k * k) % p;
                  const mine = k === at || k === p - at;
                  ctx.beginPath();
                  ctx.moveTo(...spot(k));
                  ctx.quadraticCurveTo(w / 2, h / 2, ...spot(s));
                  ctx.strokeStyle = mine ? INK.prime : alpha(INK.other, 0.22);
                  ctx.lineWidth = mine ? 2.6 : 1;
                  ctx.stroke();
                }
                const size = clamp((2 * Math.PI * R) / p / 2.4, 3, 11);
                for (let k = 0; k < p; k++) {
                  const hit = squares.has(k);
                  dot(ctx, ...spot(k), k === square ? size + 3 : size, hit ? (k === square ? INK.prime : INK.good) : INK.background, hit ? INK.background : INK.bad);
                  if (size >= 8) text(ctx, String(k), ...spot(k), { size: 11, colour: hit ? INK.background : INK.text, mono: true });
                  else if (p <= 71) text(ctx, String(k), ...spot(k, R + 14), { size: 10, colour: k === at ? INK.white : INK.dim });
                }
                if (at) { text(ctx, `${at}² = ${square}`, w / 2, h / 2 - 9, { size: 16, halo: true, colour: INK.prime, mono: true }); text(ctx, `${p - at}² = ${square}`, w / 2, h / 2 + 13, { size: 16, halo: true, colour: INK.prime, mono: true }); }
              }}
            />
            <Key items={[[INK.good, `filled: a square (${half} besides 0)`], [INK.bad, `hollow: not a square (${half})`]]} />
          </div>
          <div>
            <Caption>Is {sign(a)} a square on the clock of p? Primes in columns by remainder on division by {period}.</Caption>
            <Stage
              height="clamp(280px, 44vw, 400px)"
              label={`Primes to 257 sorted by remainder modulo ${period}, marked by whether ${sign(a)} is a square.`}
              deps={[a, p]}
              draw={(ctx, w, h) => {
                const cw = w / lanes.length;
                lanes.forEach((r, k) => {
                  const row = ALL.filter((q) => q % period === r && q > 5);
                  const per = Math.max(1, Math.floor((cw - 8) / 34));
                  const rows = Math.ceil(row.length / per);
                  const tall = Math.min(24, (h - 40) / rows);
                  text(ctx, `leaves ${r}`, (k + 0.5) * cw, 12, { size: 12, colour: INK.dim });
                  row.forEach((q, j) => {
                    const [cx, cy] = [k * cw + (cw - per * 34) / 2 + ((j % per) + 0.5) * 34, 32 + (Math.floor(j / per) + 0.5) * tall];
                    const yes = legendre(a, q) === 1;
                    ctx.fillStyle = yes ? INK.good : 'transparent';
                    ctx.strokeStyle = yes ? INK.good : INK.bad;
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.rect(cx - 15, cy - tall / 2 + 1.5, 30, tall - 3);
                    ctx.fill();
                    ctx.stroke();
                    text(ctx, String(q), cx, cy + 0.5, { size: Math.min(12, tall * 0.68), colour: yes ? INK.background : INK.text, mono: true });
                    if (q === p) { ctx.strokeStyle = INK.white; ctx.lineWidth = 2.5; ctx.strokeRect(cx - 16, cy - tall / 2, 32, tall); }
                  });
                });
                segment(ctx, 0, 22, w, 22, INK.faint);
              }}
            />
          </div>
        </Panels>
        <Readings>
          <Reading name="p">{p}</Reading>
          <Reading name={`Square roots of ${square}`} colour={INK.prime}>{at === 0 ? '0' : `${Math.min(at, p - at)} and ${Math.max(at, p - at)}`}</Reading>
          <Reading name={`${sign(a)} to the power ${half}`}>{p === Math.abs(a) ? '0' : legendre(a, p) === 1 ? '1' : '−1'}</Reading>
          <Reading name={`Is ${sign(a)} a square?`} colour={legendre(a, p) === 1 ? INK.good : INK.bad}>{legendre(a, p) === 0 ? 'it is 0 here' : legendre(a, p) === 1 ? 'yes' : 'no'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="The clock, a prime p" value={i} displayValue={p} min={0} max={PRIMES.length - 1} onValueChange={move} />
        <OptionGroup aria-label="Number to ask about" value={a} options={FIXED.map((v) => ({ value: v as number, label: sign(v) }))} onValueChange={setA} />
        <div className="flex flex-wrap gap-2"><ActionButton onClick={() => setX((at + 1) % p)}>Next hour</ActionButton><ActionButton onClick={() => move((i + 1) % PRIMES.length)}>Next prime</ActionButton></div>
        <DemoCallout>{`Opposite hours x and ${p} − x have the same square, so squaring folds the clock in two. Besides 0, ${half} hours are squares and ${half} are not. In the columns, whole blocks agree: ${says}.`}</DemoCallout>
        <DemoNote>Euler’s test: raise a number to the power (p − 1) / 2. The result is 1 for a square and −1 for a non-square.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
