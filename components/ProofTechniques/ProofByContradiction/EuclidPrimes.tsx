'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  EUCLID_MULLIN_KNOWN,
  EUCLID_MULLIN_TERMS_KNOWN,
  type FactorState,
  continueFactoring,
  euclidNumber,
  groupFactors,
  primesBelow,
  startFactoring,
} from '@/lib/proofs/euclidPrimes';
import { INK } from '../shared/palette';
import { useChunkedRun } from '../shared/useChunkedRun';

/**
 * Euclid's argument run on numbers. Pick a finite list of primes; their product plus one is
 * factored live, and every prime factor it has is missing from the list. The second mode iterates:
 * the Euclid–Mullin sequence adds the smallest new prime each time, as far as the browser can factor.
 */

const CHOICES = primesBelow(100);
const CHUNK = 20_000;
const LIST_CAP = 3_000_000;
const MULLIN_CAP = 20_000_000;

const advance = (s: FactorState) => continueFactoring(s, CHUNK);
const running = (s: FactorState) => s.status === 'running';

type Mode = 'list' | 'mullin';

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (k: number) => [...String(k)].map((d) => SUP[Number(d)]).join('');
const power = (p: bigint, e: number) => `${p}${e > 1 ? sup(e) : ''}`;

function shortNumber(x: bigint) {
  const s = x.toString();
  return s.length <= 40 ? s : `${s.slice(0, 18)}…${s.slice(-18)} (${s.length} digits)`;
}

export function EuclidPrimes() {
  const [mode, setMode] = useState<Mode>('list');
  const [chosen, setChosen] = useState<number[]>([2, 3, 5, 7, 11, 13]);
  const [terms, setTerms] = useState<bigint[]>([]);
  const [requested, setRequested] = useState(0);

  const toggle = (p: number) => setChosen((xs) => (xs.includes(p) ? xs.filter((x) => x !== p) : [...xs, p].sort((a, b) => a - b)));

  // The number being factored, and the run that factors it.
  const listNumber = chosen.length ? euclidNumber(chosen) : null;
  const mullinProduct = useMemo(() => terms.reduce((acc, t) => acc * t, BigInt(1)), [terms]);
  const wantMullin = mode === 'mullin' && requested > terms.length;
  const target = mode === 'list' ? listNumber : wantMullin ? mullinProduct + BigInt(1) : null;
  const start = useMemo(
    () =>
      target === null || target < BigInt(2)
        ? null
        : mode === 'list'
          ? startFactoring(target, { cap: LIST_CAP })
          : startFactoring(target, { cap: MULLIN_CAP, trialLimit: 2_000_000, smallestOnly: true }),
    [mode, target],
  );
  // A finished Euclid–Mullin run supplies the next term, if it was factoring product + 1 of the current terms.
  const settled = useCallback((s: FactorState) => {
    if (!s.smallestOnly || s.status !== 'done' || s.smallest === null) return;
    const next = s.smallest;
    setTerms((ts) => (ts.reduce((acc, t) => acc * t, BigInt(1)) + BigInt(1) === s.n ? [...ts, next] : ts));
  }, []);
  const state = useChunkedRun(start, advance, running, settled);

  const capped = state?.status === 'capped';
  const working = start !== null && (!state || state.status === 'running');
  const factors = state ? groupFactors(state.primes) : [];
  const allNew = mode === 'list' && factors.every(({ p }) => !chosen.includes(Number(p)));
  const listDone = mode === 'list' && state?.status === 'done';
  const scaleMax = Math.log10(Math.max(100, ...factors.map(({ p }) => Number(p)))) || 2;
  const xOf = (v: number) => 16 + (Math.log10(Math.max(2, v)) / scaleMax) * 360;

  const matchesKnown = terms.every((t, i) => t === EUCLID_MULLIN_KNOWN[i]);

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        {mode === 'list' ? (
          <svg viewBox="0 0 400 110" width="100%" role="img" aria-label={`Your primes on a logarithmic scale, with the prime factors of their product plus one marked in amber.`}>
            <text x={8} y={16} fontSize={10} fill={INK.dim}>
              teal: your primes · amber: prime factors of N · log scale
            </text>
            <line x1={16} x2={376} y1={62} y2={62} stroke={INK.grid} strokeWidth={2} />
            {chosen.map((p) => (
              <line key={p} x1={xOf(p)} x2={xOf(p)} y1={50} y2={74} stroke={INK.object} strokeWidth={2} />
            ))}
            {factors.map(({ p }) => (
              <circle key={p.toString()} cx={xOf(Number(p))} cy={62} r={6} fill={INK.second} />
            ))}
            {[1, 2, 3, 6, 9, 12, 18, 24, 30, 36].filter((e) => e <= scaleMax).map((e) => (
              <text key={e} x={xOf(10 ** e)} y={92} fontSize={8} fill={INK.muted} textAnchor="middle">
                10{e === 1 ? '' : sup(e)}
              </text>
            ))}
          </svg>
        ) : (
          <div className="flex flex-wrap gap-1.5 p-2 font-mono text-xs">
            {EUCLID_MULLIN_KNOWN.map((t, i) => {
              const live = i < terms.length;
              return (
                <span
                  key={i}
                  className="rounded px-1.5 py-0.5 [overflow-wrap:anywhere]"
                  style={{ background: INK.panel, color: live ? INK.object : INK.data, opacity: live ? 1 : 0.55 }}
                  title={live ? 'computed in your browser' : 'cited from OEIS A000945'}
                >
                  {t.toString()}
                </span>
              );
            })}
            <span className="px-1.5 py-0.5" style={{ color: INK.dim }}>
              … {EUCLID_MULLIN_TERMS_KNOWN} terms known
            </span>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Mode"
          options={[
            { value: 'list', label: 'Your list of primes' },
            { value: 'mullin', label: 'Euclid–Mullin sequence' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        {mode === 'list' ? (
          <>
            <div className="flex flex-wrap gap-1">
              {CHOICES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => toggle(p)}
                  aria-pressed={chosen.includes(p)}
                  className={`h-7 min-w-8 rounded border px-1.5 font-mono text-xs ${chosen.includes(p) ? 'border-teal-400 bg-teal-400/20 text-teal-200' : 'text-muted-foreground'}`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => setChosen(CHOICES.slice(0, 6))}>First six</ActionButton>
              <ActionButton onClick={() => setChosen(CHOICES)}>All 25 below 100</ActionButton>
              <ActionButton onClick={() => setChosen([])}>Clear</ActionButton>
            </div>
            <div className="space-y-1 text-sm">
              <p className="[overflow-wrap:anywhere]">
                <span className="text-muted-foreground">N = </span>
                {chosen.length ? `${chosen.join(' × ')} + 1 = ${listNumber!.toString()}` : 'pick at least one prime'}
              </p>
              {listNumber && (
                <p className="font-mono text-xs [overflow-wrap:anywhere]">
                  <span className="text-muted-foreground">N = </span>
                  {factors.map(({ p, e }) => power(p, e)).join(' × ') || '…'}
                  {working ? ' × …' : ''}
                  {capped && state ? ` × ${state.pending.map((x) => shortNumber(x)).join(' × ')} (not split within the cap)` : ''}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap gap-2">
            <ActionButton primary onClick={() => setRequested((r) => Math.max(r, terms.length) + 1)} disabled={working || capped}>
              Next term
            </ActionButton>
            <ActionButton onClick={() => setRequested(19)} disabled={working || capped || terms.length >= 19}>
              Run to term 19
            </ActionButton>
            <ActionButton
              onClick={() => {
                setTerms([]);
                setRequested(0);
              }}
            >
              Restart
            </ActionButton>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {mode === 'list' ? (
            <>
              <DemoStat value={chosen.length} label="Primes in your list" />
              <DemoStat value={listNumber ? listNumber.toString().length : '—'} label="Digits of N" />
              <DemoStat value={working ? `working (${((state?.work ?? 0) / 1000).toFixed(0)}k steps)` : listDone ? factors.length : capped ? 'capped' : '—'} label="Distinct prime factors of N" />
            </>
          ) : (
            <>
              <DemoStat value={terms.length} label="Terms computed in your browser (teal)" />
              <DemoStat value={terms.length ? terms[terms.length - 1].toString() : '—'} label="Latest term" />
              <DemoStat value={working ? `${(((state?.work ?? 0) / MULLIN_CAP) * 100).toFixed(1)}% of cap` : capped ? 'cap reached' : 'idle'} label="Factoring" alarming={capped} />
            </>
          )}
        </div>
        <DemoCallout tone={capped ? 'amber' : mode === 'list' && listDone && allNew ? 'emerald' : undefined}>
          {mode === 'list' ? (
            !chosen.length ? (
              <>With no primes the product is 1 and N = 2, itself a new prime. Pick a few primes.</>
            ) : listDone ? (
              <>
                {factors.length === 1 && factors[0].e === 1
                  ? `N is itself prime, and it is not in your list.`
                  : `N is not prime: it factors as ${factors.map(({ p, e }) => power(p, e)).join(' × ')}. Each factor is a prime missing from your list.`}{' '}
                That is no accident: N leaves remainder 1 when divided by every prime you picked (checked: {chosen.every((p) => listNumber! % BigInt(p) === BigInt(1)) ? 'yes' : 'no'}), so none of them
                divides it. Whatever finite list you start from, the primes dividing N are new.
              </>
            ) : capped ? (
              <>
                The factoring hit its cap before N split completely. The argument does not need the factors: N leaves remainder 1 on division by each of your primes, so whatever its
                prime factors are, all of them are new.
              </>
            ) : (
              <>Factoring N…</>
            )
          ) : capped ? (
            <>
              Term {terms.length + 1} needs the smallest prime factor of a {(mullinProduct + BigInt(1)).toString().length}-digit number, and the browser’s factoring cap ran out. The known value is{' '}
              {EUCLID_MULLIN_KNOWN[terms.length]?.toString() ?? 'not known'} (OEIS A000945). The remaining terms shown faded were found by others with far stronger methods; only{' '}
              {EUCLID_MULLIN_TERMS_KNOWN} are known in all.
            </>
          ) : terms.length === 0 ? (
            <>Start from the empty list: the product is 1, and 1 + 1 = 2. Press “Next term” to keep adding the smallest new prime.</>
          ) : (
            <>
              {terms.length} term{terms.length === 1 ? '' : 's'} computed, the last {terms[terms.length - 1].toString()}.{' '}
              {matchesKnown ? 'Each agrees with the published sequence.' : 'These disagree with the published sequence, which should not happen.'} The terms jump about: small primes like 5
              arrive late, and nobody knows whether every prime eventually appears, which Shanks conjectured in 1991.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Factoring runs in your browser in chunks: trial division first, then Pollard’s rho method, with primality checked by Miller–Rabin (a proof below 3.3 × 10²⁴, a strong probable-prime
          test above). The work is capped ({(LIST_CAP / 1e6).toFixed(0)} million steps for your list, {(MULLIN_CAP / 1e6).toFixed(0)} million per Euclid–Mullin term). Terms faded in orange
          are cited from OEIS A000945.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
