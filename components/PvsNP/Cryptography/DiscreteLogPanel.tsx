'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  advanceDiscreteLog,
  createDiscreteLog,
  modPow,
  primitiveRootOfSafePrime,
  randomBelow,
  randomSafePrime,
  squaringChain,
  type DiscreteLog,
} from '@/lib/pnp/crypto';
import { INK, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Num, SquaringChain, count, grouped } from './shared';

/**
 * Panel 2 of A One-Way Street: g^x mod p is a few dozen multiplications by
 * repeated squaring; getting x back by baby-step giant-step takes about √p.
 */

interface Problem {
  p: bigint;
  g: bigint;
  x: bigint;
  h: bigint;
}

function problemFor(digits: number, seed: number): Problem {
  const rng = mulberry32(seed * 131 + digits);
  const p = randomSafePrime(digits, rng);
  const g = primitiveRootOfSafePrime(p);
  const x = randomBelow(p - BigInt(3), rng) + BigInt(2);
  return { p, g, x, h: modPow(g, x, p) };
}

const viewOf = (state: DiscreteLog) => ({
  phase: state.phase,
  index: state.index,
  ops: state.ops,
  found: state.x,
  done: state.done,
});

export function DiscreteLogPanel() {
  const [digits, setDigits] = useState(8);
  const [seed, setSeed] = useState(1);
  const problem = useMemo(() => problemFor(digits, seed), [digits, seed]);
  const forward = useMemo(() => squaringChain(problem.g, problem.x, problem.p), [problem]);

  const searchRef = useRef<{ problem: Problem; state: DiscreteLog } | null>(null);
  if (searchRef.current === null || searchRef.current.problem !== problem) {
    searchRef.current = { problem, state: createDiscreteLog(problem.g, problem.h, problem.p) };
  }
  const [view, setView] = useState(() => viewOf(createDiscreteLog(problem.g, problem.h, problem.p)));
  const [running, setRunning] = useState(true);

  const restart = (nextDigits: number, nextSeed: number) => {
    setDigits(nextDigits);
    setSeed(nextSeed);
    const next = problemFor(nextDigits, nextSeed);
    searchRef.current = null;
    setView(viewOf(createDiscreteLog(next.g, next.h, next.p)));
    setRunning(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const search = searchRef.current;
      if (!search) return false;
      const began = performance.now();
      // Small problems are slowed down so the two phases can be seen.
      const slice = Math.max(1, Math.min(4096, Math.ceil(search.state.m / 60)));
      let more = true;
      do more = advanceDiscreteLog(search.state, slice);
      while (more && search.state.m > 20000 && performance.now() - began < budgetMs);
      setView(viewOf(search.state));
      return more;
    },
    running,
    { budgetMs: 10, onDone: () => setRunning(false) },
  );

  const m = searchRef.current.state.m;
  const pNumber = Number(problem.p);
  const xNumber = Number(problem.x);
  const babyDone = view.phase === 'baby' ? view.index : m;
  const giantDone = view.phase === 'giant' ? view.index : 0;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const left = 16;
      const right = width - 16;
      const span = right - left;
      const at = (exponent: number) => left + (exponent / pNumber) * span;
      const y = height / 2 + 6;

      // The line of all exponents 0 … p − 2.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      label(ctx, '0', left, y + 22, INK.dim, 'left');
      label(ctx, 'p − 2', right, y + 22, INK.dim, 'right');
      label(ctx, 'every possible exponent', (left + right) / 2, y + 22, INK.dim, 'center');

      // Baby steps: the table covers exponents 0 … m − 1.
      const babyWidth = Math.max(2, at(babyDone) - left);
      ctx.fillStyle = INK.hard;
      ctx.fillRect(left, y - 9, babyWidth, 18);
      label(ctx, `table: ${grouped(babyDone)} of ${grouped(m)} baby steps`, left, y - 24, INK.hard, 'left');

      // Giant steps: starting from the unknown x, each stride moves m exponents towards the table.
      if (giantDone > 0 || view.found !== null) {
        const reached = Math.max(0, xNumber - giantDone * m);
        ctx.fillStyle = INK.hardSoft;
        ctx.fillRect(at(reached), y - 5, Math.max(1, at(xNumber) - at(reached)), 10);
        const strideWidth = (m / pNumber) * span;
        if (strideWidth >= 4) {
          ctx.strokeStyle = INK.hard;
          ctx.lineWidth = 1;
          for (let i = 0; i <= giantDone; i++) {
            const px = at(xNumber - i * m);
            ctx.beginPath();
            ctx.moveTo(px, y - 7);
            ctx.lineTo(px, y + 7);
            ctx.stroke();
          }
        }
      }
      // The secret exponent.
      const sx = at(xNumber);
      ctx.fillStyle = INK.witness;
      ctx.beginPath();
      ctx.moveTo(sx, y - 9);
      ctx.lineTo(sx - 6, y - 20);
      ctx.lineTo(sx + 6, y - 20);
      ctx.closePath();
      ctx.fill();
      const nearRight = sx > width - 150;
      label(ctx, view.found !== null ? `x = ${view.found}` : 'x = ?', sx + (nearRight ? -10 : 10), y - 30, INK.witness, nearRight ? 'right' : 'left');
      if (giantDone > 0) {
        const mid = at(Math.max(0, xNumber - (giantDone * m) / 2));
        label(ctx, `${grouped(giantDone)} giant steps of ${grouped(m)}`, Math.min(Math.max(mid, left + 90), right - 90), y + 40, INK.hard, 'center');
      }
    },
    [pNumber, xNumber, m, babyDone, giantDone, view.found],
  );

  return (
    <div className="border-t">
      <div className="space-y-3 p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
          The same street, a different function: powers modulo a prime
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.easy }}>
              Forwards: raise g to the power x
            </div>
            <div className="text-xs leading-5">
              p = <Num value={problem.p} />, g = <Num value={problem.g} />, secret x = <Num value={problem.x} color={INK.witness} />
            </div>
            <SquaringChain
              base={problem.g}
              exp={problem.x}
              modulus={problem.p}
              caption={
                <>
                  g<sup>x</sup> mod p = <Num value={problem.h} color={INK.easy} />, by repeated squaring
                </>
              }
            />
          </div>
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: INK.hard }}>
              Backwards: find x from g, p and the answer
            </div>
            <div className="text-xs leading-5" aria-live="polite">
              {view.found !== null ? (
                <>
                  Baby-step giant-step found x = <Num value={view.found} color={INK.witness} /> after {count(view.ops)} multiplications.
                </>
              ) : view.phase === 'baby' ? (
                <>
                  Baby steps: writing down g<sup>0</sup>, g<sup>1</sup>, g<sup>2</sup>, … in a table ({count(view.ops)} multiplications so far).
                </>
              ) : (
                <>Giant steps: dividing the answer by g<sup>m</sup> again and again until it lands in the table ({count(view.ops)} multiplications so far).</>
              )}
            </div>
            <canvas
              ref={canvasRef}
              className="block w-full rounded-lg"
              style={{ height: 130 }}
              role="img"
              aria-label={`A line of all possible exponents. A table of ${grouped(m)} baby steps covers its start; giant steps of ${grouped(m)} march from the unknown exponent back towards the table.`}
            />
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Digits in the prime p" value={digits} min={3} max={12} onValueChange={(value) => restart(value, seed)} />
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton primary onClick={() => restart(digits, seed + 1)}>
              New prime and secret
            </ActionButton>
            <ActionButton onClick={() => restart(digits, seed)} disabled={running}>
              Search again
            </ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={forward.multiplications} label="multiplications to compute g^x mod p" tone="cyan" />
          <DemoStat value={view.done ? count(view.ops) : `${count(view.ops)}…`} label="multiplications to recover x" tone="rose" />
          <DemoStat value={grouped(m)} label="table entries stored, about √p" tone="rose" />
          <DemoStat
            value={view.done ? `${grouped(Math.round(view.ops / Math.max(1, forward.multiplications)))}×` : '…'}
            label="how much dearer backwards is than forwards"
            tone="indigo"
          />
        </div>
        <DemoCallout tone="indigo">
          Going forwards, each extra digit of p adds three or four squarings. Going backwards, each extra two digits
          multiply the work, and the memory, by ten. Real systems use a p of 600 digits or more, where a table of √p
          entries could not be stored in the universe; the best known algorithms are much cleverer than this one and
          still far from polynomial. As with factoring, nobody has proved that no fast method exists.
        </DemoCallout>
        <DemoNote>
          Here p is a safe prime (p = 2q + 1 with q prime) and g is its smallest primitive root, so every remainder
          from 1 to p − 1 is a power of g exactly once. Baby-step giant-step (Daniel Shanks) writes x = i·m + j with m
          about √p: it tabulates g<sup>j</sup> for every j below m, then tries i = 0, 1, 2, … Amber marks the secret. The prime
          is capped at 12 digits, a table of a million entries.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
