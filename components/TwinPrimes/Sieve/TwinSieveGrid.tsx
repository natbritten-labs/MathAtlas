'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend, SimButtons } from '@/components/Mechanics/Rotation/shared';
import { primesUpTo } from '@/lib/abc/factor';
import { mainTerm, twinPairsAbove, twinSieveCells } from '@/lib/twin-primes/twin-sieve';
import { INK, useAnimationLoop, useCanvas } from '../shared/canvas';

/**
 * The twin sieve on 1..N: each prime p strikes the n with p | n and the n with p | n + 2. After the
 * primes up to √(N + 2), the survivors above that are exactly the smaller members of twin pairs.
 */

const COLS = 20;
const N = 400;
const PRIMES = primesUpTo(Math.floor(Math.sqrt(N + 2)));
const SECONDS_PER_PRIME = 1.1;

export function TwinSieveGrid() {
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  const used = PRIMES.slice(0, step);
  const current = step > 0 ? PRIMES[step - 1] : null;
  const cells = useMemo(() => twinSieveCells(N, used), [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const survivors = cells.filter((c) => !c.struckBy);
  const alive = survivors.length;
  const y = current ?? 1;
  const main = mainTerm(N, y);
  const truthAbove = twinPairsAbove(N, Math.floor(Math.sqrt(N + 2)));
  const done = step >= PRIMES.length;

  useAnimationLoop((dt) => {
    const t = clock + dt;
    if (t >= SECONDS_PER_PRIME) {
      setClock(0);
      const next = Math.min(PRIMES.length, step + 1);
      setStep(next);
      if (next >= PRIMES.length) setRunning(false);
    } else setClock(t);
  }, running);

  const ref = useCanvas(
    (ctx, width) => {
      const size = width / COLS;
      ctx.font = `${Math.max(7, Math.min(11, size * 0.4))}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const c of cells) {
        const col = (c.n - 1) % COLS;
        const row = Math.floor((c.n - 1) / COLS);
        const x = col * size;
        const yy = row * size;
        const fresh = c.struckBy !== 0 && c.struckBy === current;
        if (!c.struckBy) ctx.fillStyle = done ? INK.twin : INK.twinSoft;
        else if (fresh) ctx.fillStyle = c.reason === 'n+2' ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.5)';
        else ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
        ctx.fillRect(x + 1, yy + 1, size - 2, size - 2);
        if (size > 16) {
          ctx.fillStyle = !c.struckBy ? (done ? '#0a0a1a' : INK.text) : fresh ? INK.text : 'rgba(148, 163, 184, 0.4)';
          ctx.fillText(String(c.n), x + size / 2, yy + size / 2);
        }
      }
    },
    [cells, current, done]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas ref={ref} className="aspect-square w-full max-w-[560px] rounded" role="img" aria-label="The twin sieve on the numbers 1 to 400" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={current ?? '—'} label="last prime sieved" />
            <DemoStat value={`${step} / ${PRIMES.length}`} label="primes used" />
            <DemoStat value={alive} label="survivors" />
            <DemoStat value={main.toFixed(1)} label="main term N ∏(1 − ρ(p)/p)" tone="amber" />
          </div>
          <Legend>
            <Key colour={INK.prime}>struck now: p divides n</Key>
            <Key colour={INK.prediction}>struck now: p divides n + 2</Key>
            <Key colour={INK.twin}>survivor</Key>
          </Legend>
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r && !done)}
          onStep={() => setStep((s) => Math.min(PRIMES.length, s + 1))}
          onReset={() => {
            setRunning(false);
            setStep(0);
            setClock(0);
          }}
        />
        <DemoCallout>
          {step === 0
            ? 'Nothing struck yet: all 400 numbers are candidates for the smaller member of a twin pair. Step through the primes.'
            : current === 2
              ? 'p = 2 strikes the even numbers. For 2 the two classes coincide: n is even exactly when n + 2 is, so only half the numbers go.'
              : done
                ? `Every prime up to √402 ≈ 20 has been used. The ${alive} survivors are numbers n with no prime factor up to 19 in n or n + 2; above 19 that forces both to be prime, so they are the ${truthAbove} twin pairs from (${survivors[0]?.n}, ${(survivors[0]?.n ?? 0) + 2}) to (${survivors[alive - 1]?.n}, ${(survivors[alive - 1]?.n ?? 0) + 2}). The main term predicted ${main.toFixed(1)}: close, but not exact, and the gap is what sieve theory fights.`
                : `p = ${current} strikes two classes: the multiples of ${current} (blue) and the numbers ${current} below a multiple (amber). ${alive} survive, against a main term of ${main.toFixed(1)}: each odd prime keeps a fraction 1 − 2/p.`}
        </DemoCallout>
        <DemoNote>The sieve strikes p itself too, since p divides p; so the survivors begin after the primes used. Small twins like (3, 5) are lost this way, and added back by hand.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
