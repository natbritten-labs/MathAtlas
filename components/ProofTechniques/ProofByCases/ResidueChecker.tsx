'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import {
  type DivisibilityCheck,
  MAX_MODULUS,
  type IntPoly,
  continueDivisibilityCheck,
  evalPoly,
  fixedDivisor,
  formatPoly,
  parsePoly,
  startDivisibilityCheck,
} from '@/lib/proofs/residues';
import { INK } from '../shared/palette';
import { useChunkedRun } from '../shared/useChunkedRun';

/**
 * A claim about every integer, "d divides f(n) for all n", reduced to d cases and checked by
 * computer. f(n) mod d depends only on n mod d, so the d remainders are all the cases there are.
 */

const PRESETS: { f: string; d: string }[] = [
  { f: 'n^3 - n', d: '6' },
  { f: 'n^5 - n', d: '30' },
  { f: 'n^13 - n', d: '2730' },
  { f: 'n^4 + 6n^3 + 11n^2 + 6n', d: '24' },
  { f: 'n^2 + n + 1', d: '3' },
  { f: 'n^2 - 1', d: '8' },
];
const CHUNK = 25_000;
const GRID = 400;

type Job = { poly: IntPoly; check: DivisibilityCheck };
const advance = (job: Job): Job => ({ ...job, check: continueDivisibilityCheck(job.poly, job.check, CHUNK) });
const running = (job: Job) => !job.check.done;

export function ResidueChecker() {
  const [fText, setFText] = useState('n^3 - n');
  const [dText, setDText] = useState('6');
  const parsed = parsePoly(fText);
  const dTrim = dText.trim().replace(/[,_\s]/g, '');
  const dValid = /^\d+$/.test(dTrim) && dTrim.length <= 7 && Number(dTrim) >= 2 && Number(dTrim) <= MAX_MODULUS;
  const d = dValid ? Number(dTrim) : null;
  const polyKey = 'poly' in parsed ? parsed.poly.join(',') : null;
  const start = useMemo<Job | null>(
    () => (polyKey !== null && d !== null ? { poly: polyKey.split(',').map((c) => BigInt(c)), check: startDivisibilityCheck(d) } : null),
    [polyKey, d],
  );
  const job = useChunkedRun(start, advance, running);
  const check = job?.check ?? null;
  const poly = 'poly' in parsed ? parsed.poly : null;
  const fixed = useMemo(() => (polyKey !== null ? fixedDivisor(polyKey.split(',').map((c) => BigInt(c))) : null), [polyKey]);
  const error = 'error' in parsed ? parsed.error : !dValid ? `The divisor d must be a whole number from 2 to ${MAX_MODULUS.toLocaleString('en-US')}.` : null;
  const proved = check?.done && check.failure === null;
  const failure = check?.failure ?? null;
  const shown = d === null ? 0 : Math.min(d, GRID);
  const cols = shown <= 40 ? Math.min(shown, 20) : 40;
  const rows = Math.max(1, Math.ceil(shown / Math.max(1, cols)));
  const cell = Math.min(18, 380 / Math.max(1, cols));
  const height = 34 + rows * cell + 20;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 400 ${height}`} width="100%" role="img" aria-label={`Residue cases checked for the claim: ${d ?? 'd'} divides f(n) for every n.`}>
          <text x={10} y={16} fontSize={9} fill={INK.dim}>
            {d === null ? 'enter a divisor' : `the ${d.toLocaleString('en-US')} cases n ≡ 0, 1, …, ${d - 1} (mod ${d})${d > GRID ? `; first ${GRID} drawn` : ''}`}
          </text>
          {Array.from({ length: shown }, (_, i) => {
            const done = check ? i < check.checked : false;
            const bad = failure === i;
            return (
              <rect
                key={i}
                x={10 + (i % cols) * cell}
                y={26 + Math.floor(i / cols) * cell}
                width={cell - 2}
                height={cell - 2}
                rx={2}
                fill={bad ? INK.fails : done ? INK.holds : INK.panel}
                opacity={bad || done ? 0.85 : 1}
              >
                <title>{`n ≡ ${i}`}</title>
              </rect>
            );
          })}
          {d !== null && check && (
            <rect x={10} y={height - 14} width={380 * (check.checked / d)} height={5} rx={2} fill={failure !== null ? INK.fails : INK.holds} />
          )}
        </svg>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs text-muted-foreground">
            f(n)
            <input
              type="text"
              value={fText}
              onChange={(e) => setFText(e.target.value)}
              className="mt-1 block h-9 w-56 max-w-full rounded-md border bg-background px-2 font-mono text-sm text-foreground"
              aria-label="Polynomial f(n)"
            />
          </label>
          <label className="text-xs text-muted-foreground">
            divisor d
            <input
              type="text"
              inputMode="numeric"
              value={dText}
              onChange={(e) => setDText(e.target.value)}
              className="mt-1 block h-9 w-28 rounded-md border bg-background px-2 font-mono text-sm text-foreground"
              aria-label="Divisor d"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={`${p.f}|${p.d}`}
              onClick={() => {
                setFText(p.f);
                setDText(p.d);
              }}
            >
              {p.d} | {p.f}
            </ActionButton>
          ))}
        </div>
        {error && <p className="text-xs text-rose-400">{error}</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={poly ? formatPoly(poly) : '—'} label="f(n)" />
          <DemoStat value={d !== null && check ? `${check.checked.toLocaleString('en-US')} / ${d.toLocaleString('en-US')}` : '—'} label="Cases checked" />
          <DemoStat value={failure !== null && poly ? `n = ${failure}` : proved ? 'none' : '—'} label="Counterexample" alarming={failure !== null} />
          <DemoStat value={fixed === null ? '—' : fixed === BigInt(0) ? 'every integer' : fixed.toString()} label="Largest number dividing every f(n)" />
        </div>
        <DemoCallout tone={proved ? 'emerald' : failure !== null ? 'rose' : undefined}>
          {error ? (
            <>Fix the input above; nothing is checked until both f(n) and d are readable.</>
          ) : !check || !check.done ? (
            <>Checking the {d?.toLocaleString('en-US')} cases…</>
          ) : proved ? (
            <>
              Proved: in every one of the {d!.toLocaleString('en-US')} cases f(n) leaves remainder 0 on division by {d}. Every integer falls into exactly one case, so {d} divides {formatPoly(poly!)}{' '}
              for every integer n, negative ones included. A finite check settled an infinite claim because the split into remainders is complete.
            </>
          ) : (
            <>
              False: n = {failure} gives f({failure}) = {evalPoly(poly!, BigInt(failure!)).toString().slice(0, 60)}, which leaves remainder {(((evalPoly(poly!, BigInt(failure!)) % BigInt(d!)) + BigInt(d!)) % BigInt(d!)).toString()}{' '}
              on division by {d}. One failing case is a counterexample, and a counterexample ends the claim.{' '}
              {fixed !== null && fixed > BigInt(1) ? `The largest divisor that does work for every n is ${fixed}.` : ''}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each case is f(r) mod d for one remainder r, computed with every step reduced mod d; the run goes in chunks of {CHUNK.toLocaleString('en-US')} so large d stay responsive (d is capped at{' '}
          {MAX_MODULUS.toLocaleString('en-US')}). The last column is the gcd of f(0), f(1), …, f(k) for a polynomial of degree k, which divides every value.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
