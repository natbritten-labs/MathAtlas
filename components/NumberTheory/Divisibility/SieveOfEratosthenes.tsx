'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { Board, Key, Reading, Readings, Stage, clamp, count, plural, text, useLoop, useStill, useWidth } from '../shared/Kit';
import { INK, alpha, piece } from '../shared/palette';

const LIMIT = 1200;
const PRIMES = sieveOfEratosthenes(LIMIT);
/** The prime that crosses each number out: its least factor. */
const LEAST = (() => {
  const out = new Int32Array(LIMIT + 1);
  PRIMES.forEach((p) => { for (let m = p; m <= LIMIT; m += p) if (!out[m]) out[m] = p; });
  return out;
})();

/** Drums on a wall of numbers: each prime beats once every p numbers, and what no drum strikes is prime. */
export function SieveOfEratosthenes() {
  const still = useStill();
  const [box, wide] = useWidth<HTMLDivElement>();
  const [chosen, setChosen] = useState<number | null>(null);
  // Until a width is chosen, rows are short enough on a phone for the numbers to be read.
  const columns = chosen ?? (wide < 480 ? 18 : 30);
  const [used, setUsed] = useState(2);
  const [beat, setBeat] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const rows = columns < 14 ? 26 : columns < 24 ? 20 : 18;
  const last = Math.min(LIMIT, rows * columns);
  const needed = useMemo(() => PRIMES.filter((p) => p * p <= last), [last]);
  const drums = needed.slice(0, Math.min(used, needed.length));
  const active = beat !== null ? needed[used] : undefined;
  useLoop(box, beat !== null, (dt) => setBeat((b) => {
    if (b === null || !active) return null;
    const next = b + dt * Math.max(18, last / active / 0.9);
    if (next * active > last) {
      setUsed((u) => u + 1);
      return null;
    }
    return next;
  }));
  const struckBy = (n: number): number => {
    const p = LEAST[n];
    if (n < 2 || p === n) return 0;
    if (drums.includes(p)) return p;
    return active === p && beat !== null && n <= beat * active ? p : 0;
  };
  let open = 0;
  for (let n = 2; n <= last; n++) if (!struckBy(n)) open++;
  const real = PRIMES.filter((p) => p <= last).length;
  const done = drums.length === needed.length;
  const next = needed[drums.length];

  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Stage
          height={`calc(min(100%, 100vw) * ${rows / Math.max(columns, rows * (wide < 480 ? 0.9 : 1.5))})`}
          label={`Numbers 1 to ${last} in rows of ${columns}. ${open} not struck out.`}
          deps={[columns, used, beat, picked, rows]}
          draw={(ctx, w, h) => {
            const s = Math.min(w / columns, h / rows);
            const [x0, y0] = [(w - s * columns) / 2, (h - s * rows) / 2];
            for (let n = 1; n <= last; n++) {
              const [i, j] = [(n - 1) % columns, Math.floor((n - 1) / columns)];
              const p = struckBy(n);
              const [x, y] = [x0 + i * s, y0 + j * s];
              const at = PRIMES.indexOf(p);
              const fresh = active === p && beat !== null && n > (beat - 6) * active;
              ctx.fillStyle = n === 1 ? INK.panel : p ? alpha(piece(at + 1), fresh ? 0.95 : 0.34) : done ? INK.prime : INK.panel;
              const grow = fresh ? 1.5 : 0;
              ctx.fillRect(x + 1 - grow, y + 1 - grow, s - 2 + 2 * grow, s - 2 + 2 * grow);
              if (s >= 15.5) text(ctx, String(n), x + s / 2, y + s / 2 + 0.5, { size: clamp(s * 0.4, 9, 13), colour: !p && done && n > 1 ? INK.background : p ? INK.dim : INK.text, mono: true });
              if (picked && n % picked === 0 && LEAST[n]) {
                ctx.strokeStyle = INK.white;
                ctx.lineWidth = 1.5;
                ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
              }
            }
          }}
          onDrag={(p) => {
            const s = Math.min(p.w / columns, p.h / rows);
            const [i, j] = [Math.floor((p.x - (p.w - s * columns) / 2) / s), Math.floor((p.y - (p.h - s * rows) / 2) / s)];
            const n = j * columns + i + 1;
            if (i >= 0 && i < columns && j >= 0 && n >= 2 && n <= last) setPicked(n);
          }}
          onNudge={(r, u) => setPicked((n) => clamp((n ?? 1) + r - u * columns, 2, last))}
        />
        <Key items={[...drums.map((p) => [alpha(piece(PRIMES.indexOf(p) + 1), 0.8), `struck by ${p}`] as const), [done ? INK.prime : INK.faint, done ? 'prime' : 'not struck yet']]} />
        <Readings>
          <Reading name="Drums that have played">{drums.length ? drums.join(', ') : 'none'}</Reading>
          <Reading name="Still standing" colour={done ? INK.prime : undefined}>{count(open)}</Reading>
          <Reading name={`Primes up to ${count(last)}`}>{count(real)}</Reading>
          <Reading name="Outlined">{picked ? `multiples of ${picked}` : 'touch a number'}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done || beat !== null} onClick={() => (still ? setUsed(drums.length + 1) : (setUsed(drums.length), setBeat(1)))}>{next ? `Strike out multiples of ${next}` : 'Every drum has played'}</ActionButton>
          <ActionButton onClick={() => { setBeat(null); setUsed(needed.length); }} disabled={done}>Play them all</ActionButton>
          <ActionButton onClick={() => { setBeat(null); setUsed(0); setPicked(null); }}>Start again</ActionButton>
        </div>
        <LabeledSlider label="Numbers in a row" value={columns} min={6} max={40} onValueChange={(v) => { setBeat(null); setChosen(v); }} />
        <DemoCallout tone={done ? 'amber' : undefined}>
          {done
            ? `The last drum needed was ${needed[needed.length - 1] ?? 'none'}. A number up to ${count(last)} that is not prime has a factor no bigger than its square root, ${Math.sqrt(last).toFixed(1)}, so whatever is left standing is prime.`
            : `${plural(open - real, 'number')} still standing ${open - real === 1 ? 'is' : 'are'} not prime. The next drum, ${next}, first strikes something new at ${next * next}.`}
          {columns % 6 === 0 && ' In rows of a multiple of six, the primes past 3 keep to a few columns, because two in every three columns are struck solid.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
