'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Key, Legend, SimButtons } from '@/components/Mechanics/Rotation/shared';
import { primesUpTo, factorNumber } from '@/lib/abc/factor';
import { partialRadicalSieve } from '@/lib/abc/radical';
import { INK, pointerPos, primeColour, useAnimationLoop, useCanvas } from '../shared/canvas';

/**
 * The radical sieve on 1..400: every number starts at 1; each prime p multiplies all of its
 * multiples by p, once. When the sieve is done each cell holds rad(n), and its shade is rad(n)/n.
 */

const COLS = 20;
const N = 400;
const PRIMES = primesUpTo(N);
const SECONDS_PER_PRIME = 0.45;

function shade(ratio: number): string {
  const t = Math.max(0, Math.min(1, ratio));
  return `rgba(167, 139, 250, ${0.08 + 0.85 * t})`;
}

export function RadicalSieve() {
  // step = how many primes have been sieved (0 … PRIMES.length)
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  const [selected, setSelected] = useState(72);
  const done = step >= PRIMES.length;
  const current = step > 0 ? PRIMES[step - 1] : null;
  const table = useMemo(() => partialRadicalSieve(N, current ?? 1), [current]);

  useAnimationLoop((dt) => {
    // Small primes slowly, then faster: the large ones touch only a cell or two.
    const pace = step < 10 ? SECONDS_PER_PRIME : SECONDS_PER_PRIME / 6;
    const t = clock + dt;
    if (t >= pace) {
      setClock(0);
      const next = Math.min(PRIMES.length, step + 1);
      setStep(next);
      if (next >= PRIMES.length) setRunning(false);
    } else setClock(t);
  }, running);

  const ref = useCanvas(
    (ctx, width) => {
      const size = width / COLS;
      ctx.font = `${Math.max(8, Math.min(11, size * 0.38))}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let n = 1; n <= N; n++) {
        const col = (n - 1) % COLS;
        const row = Math.floor((n - 1) / COLS);
        const x = col * size;
        const y = row * size;
        const isMultiple = current !== null && n % current === 0;
        ctx.fillStyle = shade(table[n] / n);
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        if (isMultiple) {
          ctx.strokeStyle = primeColour(current!);
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
        }
        if (n === selected) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
        }
        if (size > 15) {
          ctx.fillStyle = table[n] === n ? 'rgba(15, 23, 42, 0.9)' : INK.text;
          ctx.fillText(String(n), x + size / 2, y + size / 2);
        }
      }
    },
    [table, current, selected]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const size = e.currentTarget.getBoundingClientRect().width / COLS;
    const n = Math.floor(py / size) * COLS + Math.floor(px / size) + 1;
    if (n >= 1 && n <= N) setSelected(n);
  };

  const touched = current === null ? 0 : Math.floor(N / current);
  const squarefree = useMemo(() => {
    let k = 0;
    for (let n = 1; n <= N; n++) if (table[n] === n) k++;
    return k;
  }, [table]);
  const fs = factorNumber(selected);
  const radSel = fs.reduce((a, [p]) => a * p, 1);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
        <canvas
          ref={ref}
          className="aspect-square w-full max-w-[560px] cursor-pointer touch-none rounded"
          onPointerDown={onPointer}
          role="img"
          aria-label="The numbers 1 to 400 shaded by rad(n)/n as the sieve proceeds"
        />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={current ?? '—'} label="prime being sieved" />
            <DemoStat value={`${step} / ${PRIMES.length}`} label="primes done" />
            <DemoStat value={touched} label="multiples it touched" />
            <DemoStat value={squarefree} label="cells with value n so far" />
          </div>
          <div className="rounded border border-border p-3 text-sm">
            <div className="font-mono">
              n = {selected} ={' '}
              {fs.length === 0
                ? '1'
                : fs.map(([p, e], k) => (
                    <React.Fragment key={p}>
                      {k > 0 && '·'}
                      {p}
                      {e > 1 && <sup>{e}</sup>}
                    </React.Fragment>
                  ))}
            </div>
            <div className="mt-1 font-mono text-muted-foreground">
              value so far {table[selected]} {done ? `= rad(${selected})` : `(rad = ${radSel})`}
            </div>
            <div className="mt-1 font-mono text-muted-foreground">rad(n)/n = {(radSel / selected).toFixed(3)}</div>
          </div>
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (done) setStep(0);
            setRunning((r) => !r);
          }}
          onStep={() => setStep((s) => Math.min(PRIMES.length, s + 1))}
          onReset={() => {
            setRunning(false);
            setStep(0);
          }}
        />
        <Legend>
          <Key colour={shade(1)}>value = n (squarefree so far)</Key>
          <Key colour={shade(0.15)}>value much smaller than n</Key>
          <Key colour={current ? primeColour(current) : INK.muted}>multiples of the current prime</Key>
        </Legend>
        <SieveCallout step={step} current={current} squarefree={squarefree} selected={selected} radSel={radSel} />
        <DemoNote>
          Unlike the sieve of Eratosthenes, every multiple of p is multiplied by p exactly once, whatever power of p divides it. Tap any cell to read
          it. Bright cells are squarefree: rad(n) = n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SieveCallout({ step, current, squarefree, selected, radSel }: { step: number; current: number | null; squarefree: number; selected: number; radSel: number }) {
  if (step === 0) {
    return <DemoCallout>Every cell starts at 1. Press Play or Step: the prime 2 will multiply all 200 even numbers by 2.</DemoCallout>;
  }
  if (step >= PRIMES.length) {
    return (
      <DemoCallout tone="emerald">
        Done: every cell holds its radical. {squarefree} of the 400 numbers are squarefree, {((squarefree / N) * 100).toFixed(1)}%, close to 6/π² ≈
        60.8%. The darkest cells are high powers of 2 and 3 and their multiples, such as 256, 243 and 384, where rad(n) is a small fraction of n. Cell {selected}: rad ={' '}
        {radSel}.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      The prime {current} multiplies its {Math.floor(N / current!)} multiples by {current}, once each.
      {current === 2 ? ' 4, 8 and 16 get the same single factor 2 as 6 does: that is what makes this the radical rather than n itself.' : ''}
      {current! > 20 ? ' From here on each prime touches only a few cells, mostly itself and small multiples.' : ''}
    </DemoCallout>
  );
}
