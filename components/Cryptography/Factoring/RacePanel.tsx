'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import {
  digitCount,
  fermat,
  formatDuration,
  makeSemiprime,
  parseNumber,
  pollardPMinus1,
  pollardRho,
  quadraticSieve,
  trialDivision,
  type Factorer,
  type QuadraticSieve,
  type SemiprimeKind,
} from '@/lib/crypto/factoring';
import { INK, useAnimationLoop } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { Dark, EveSees, Line, METHODS, Num, formatCount, formatMs, ordinal } from './shared';

/**
 * Five factoring methods race on the same n. Every frame the unfinished methods share about 10 ms
 * of computer time equally, so the race is fair in time; the lanes count their own
 * operations. A lane's bar is the fraction of the work a typical balanced n of this size needs;
 * the estimate under a slow lane is that fraction extrapolated at its measured speed.
 */

const MIN_DIGITS = 8;
const MAX_DIGITS = 34;
/** Largest typed number: the quadratic sieve here takes about a second of computer time at 36 digits. */
const TYPED_MAX = 36;
const SLICE_MS = 2.5;
const FRAME_MS = 10;
/** The race stops after this many seconds of running, whatever is still going. */
const RACE_LIMIT_S = 30;
const P_MINUS_1_BOUND = 50000;
const CHUNK: Record<Factorer['method'], number> = { trial: 4096, fermat: 4096, rho: 256, pminus1: 4, qs: 1 };

type Mode = 'make' | 'type';

interface Lane {
  f: Factorer;
  /** Computer time this lane has used, ms. */
  ms: number;
}

interface Race {
  lanes: Lane[];
  /** Seconds of running so far. */
  wall: number;
}

function newRace(n: bigint, seed: number): Race {
  const fs = [trialDivision(n), fermat(n), pollardRho(n, seed), pollardPMinus1(n, P_MINUS_1_BOUND), quadraticSieve(n)];
  return { lanes: fs.map((f) => ({ f, ms: 0 })), wall: 0 };
}

/** Give every running lane the same time slice: about 10 ms per frame shared out, at least 2.5 ms each. */
function runSlice(race: Race): void {
  const active = race.lanes.filter((l) => l.f.status === 'running').length;
  const slice = Math.max(SLICE_MS, FRAME_MS / Math.max(1, active));
  for (const lane of race.lanes) {
    if (lane.f.status !== 'running') continue;
    const t0 = performance.now();
    let now = t0;
    do {
      lane.f.step(CHUNK[lane.f.method]);
      now = performance.now();
    } while (lane.f.status === 'running' && now - t0 < slice);
    lane.ms += now - t0;
  }
}

const KINDS: { value: SemiprimeKind; label: string }[] = [
  { value: 'balanced', label: 'balanced primes' },
  { value: 'close', label: 'close primes' },
  { value: 'smooth', label: 'smooth p − 1' },
];

export function RacePanel() {
  const [mode, setMode] = useState<Mode>('make');
  const [digits, setDigits] = useState(16);
  const [kind, setKind] = useState<SemiprimeKind>('balanced');
  const [seed, setSeed] = useState(1);
  const [typed, setTyped] = useState('1000000016000000063');
  const [generation, setGeneration] = useState(0);
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  const made = useMemo(() => makeSemiprime(seededRng(seed * 97 + digits * 7 + kind.length), digits, kind), [seed, digits, kind]);
  const typedN = useMemo(() => parseNumber(typed), [typed]);
  const typedError =
    typed.trim() === ''
      ? 'Type a whole number.'
      : typedN === null
        ? 'Digits only, please (spaces and commas are ignored).'
        : typedN < BigInt(4)
          ? 'Type a number of at least 4.'
          : digitCount(typedN) > TYPED_MAX
            ? `Up to ${TYPED_MAX} digits: beyond that even the quadratic sieve here needs minutes, and the others far longer.`
            : null;
  const n: bigint | null = mode === 'make' ? made.n : typedError ? null : typedN;
  const truth = mode === 'make' ? made : null;

  const race = useMemo(() => (n === null ? null : newRace(n, seed)), [n, seed, generation]); // eslint-disable-line react-hooks/exhaustive-deps

  const allDone = !!race && race.lanes.every((l) => l.f.status !== 'running');
  const timedOut = !!race && race.wall >= RACE_LIMIT_S;

  useAnimationLoop(
    (dt) => {
      if (!race) return;
      race.wall += dt;
      runSlice(race);
      setTick((t) => (t + 1) % 1_000_000);
      if (race.lanes.every((l) => l.f.status !== 'running') || race.wall >= RACE_LIMIT_S) setRunning(false);
    },
    running && !!race,
  );

  const restart = (play: boolean) => {
    setGeneration((g) => g + 1);
    setRunning(play);
  };

  // Places: the found lanes, ordered by the computer time they needed.
  const found = race ? race.lanes.filter((l) => l.f.status === 'found').sort((a, b) => a.ms - b.ms) : [];
  const winner = found[0] ?? null;
  const factor = winner?.f.factor ?? null;
  const winnerName = winner && race ? METHODS[race.lanes.indexOf(winner)].name : null;

  return (
    <>
      <Dark>
        <EveSees>
          <Line name={n !== null ? `n (${digitCount(n)} digits) =` : 'n ='}>
            <Num value={n} colour={INK.public} max={80} />
          </Line>
          <div className="text-[11px] text-slate-400">Nothing else: the race has to find a factor from n alone.</div>
        </EveSees>

        <div className="space-y-2">
          {METHODS.map((m, i) => {
            const lane = race?.lanes[i] ?? null;
            const f = lane?.f ?? null;
            const progress = f ? f.progress() : 0;
            const place = lane ? found.indexOf(lane) : -1;
            let status: React.ReactNode = <span className="text-slate-500">waiting for Play</span>;
            if (f && lane) {
              if (f.status === 'found') {
                status = (
                  <span style={{ color: INK.attack }}>
                    {ordinal(place)}: found <span className="break-all font-mono">{f.factor?.toString()}</span>
                  </span>
                );
              } else if (f.status === 'failed') {
                status = <span className="text-slate-400">Gave up. {f.note}</span>;
              } else if (lane.ms > 0 && m.id !== 'qs' && f.ops >= f.expected) {
                status = (
                  <span className="text-slate-300">
                    {timedOut || allDone ? 'stopped' : 'running'}; already past the typical work for this size: this n is an unlucky one for this method
                  </span>
                );
              } else if (lane.ms > 0) {
                const remaining = progress > 0 && lane.ms > 30 ? (lane.ms * (1 - progress)) / progress : null;
                const eta = remaining !== null ? formatDuration(Math.log10(Math.max(remaining, 1) / 1000)) : null;
                status = (
                  <span className="text-slate-300">
                    {timedOut || allDone ? 'stopped' : 'running'}
                    {eta ? `; at this speed a typical n this size needs about ${eta} more` : ''}
                  </span>
                );
              }
            }
            const qs = m.id === 'qs' && f ? (f as QuadraticSieve) : null;
            const detail = !f
              ? ''
              : qs && qs.state.needed > 0
                ? `${formatCount(f.ops)} ${f.unit}, ${qs.state.relations.length} of ${qs.state.needed} relations`
                : `${formatCount(f.ops)} of about ${formatCount(f.expected)} ${f.unit}`;
            return (
              <div key={m.id} className="rounded-md border p-2" style={{ borderColor: f?.status === 'found' ? m.colour : 'rgba(148, 163, 184, 0.25)' }}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
                  <span className="font-semibold" style={{ color: m.colour }}>
                    {m.name}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {detail}
                    {lane && lane.ms > 0 ? ` · ${formatMs(lane.ms)}` : ''}
                  </span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded bg-slate-800" role="progressbar" aria-label={`${m.name} progress`} aria-valuenow={Math.round(progress * 100)}>
                  <div className="h-full rounded" style={{ width: `${Math.max(progress > 0 ? 1 : 0, progress * 100)}%`, background: m.colour, opacity: f?.status === 'failed' ? 0.35 : 1 }} />
                </div>
                <div className="mt-1 text-[11px] leading-snug">{status}</div>
              </div>
            );
          })}
        </div>

        {factor !== null && n !== null && (
          <div className="space-y-1 rounded-lg border p-3 text-xs" style={{ borderColor: INK.attack }}>
            <div className="font-semibold" style={{ color: INK.attack }}>
              {winnerName} split n first:
            </div>
            <Line name="n =">
              <Num value={factor} colour={INK.attack} /> <span className="text-slate-400">×</span> <Num value={n / factor} colour={INK.attack} />
            </Line>
            {truth && (
              <Line name="true primes (revealed):">
                <Num value={truth.p} colour={INK.secret} /> <span className="text-slate-400">and</span> <Num value={truth.q} colour={INK.secret} />
                <span className="text-slate-400"> {factor === truth.p || factor === truth.q ? '✓ the same' : ''}</span>
              </Line>
            )}
          </div>
        )}
        {mode === 'type' && typedError && <div className="text-xs text-rose-300">{typedError}</div>}
      </Dark>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!race) return;
            if (!running && (allDone || timedOut)) restart(true);
            else setRunning((r) => !r);
          }}
          onStep={() => {
            if (!race || allDone) return;
            setRunning(false);
            race.wall += 1 / 60;
            runSlice(race);
            setTick((t) => (t + 1) % 1_000_000);
          }}
          onReset={() => restart(false)}
        >
          {mode === 'make' && (
            <ActionButton
              onClick={() => {
                setSeed(freshSeed());
                restart(true);
              }}
            >
              New number
            </ActionButton>
          )}
        </SimButtons>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Mode>
            aria-label="Where n comes from"
            options={[
              { value: 'make', label: 'make a semiprime' },
              { value: 'type', label: 'type a number' },
            ]}
            value={mode}
            onValueChange={(v) => {
              setMode(v);
              restart(false);
            }}
          />
          {mode === 'make' && (
            <OptionGroup<SemiprimeKind>
              aria-label="Kind of primes"
              options={KINDS}
              value={kind}
              onValueChange={(k) => {
                setKind(k);
                restart(true);
              }}
            />
          )}
        </div>
        {mode === 'make' ? (
          <LabeledSlider
            label="Digits in n"
            value={digits}
            min={MIN_DIGITS}
            max={MAX_DIGITS}
            onValueChange={(d) => {
              setDigits(d);
              restart(false);
            }}
          />
        ) : (
          <label className="block text-xs text-muted-foreground">
            <span className="mb-1 block">A whole number of 4 to {TYPED_MAX} digits</span>
            <input
              value={typed}
              maxLength={60}
              inputMode="numeric"
              onChange={(e) => {
                setTyped(e.target.value);
                setRunning(false);
              }}
              className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
              aria-label="Number to factor"
            />
          </label>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n !== null ? `${digitCount(n)}` : '—'} label="digits in n" />
          <DemoStat value={winnerName ?? '—'} label="first to factor" tone="rose" />
          <DemoStat value={winner ? formatMs(winner.ms) : '—'} label="its computer time" />
          <DemoStat value={race ? `${race.wall.toFixed(1)} s` : '—'} label={`race time (stops at ${RACE_LIMIT_S} s)`} />
        </div>
        <DemoCallout>
          {kind === 'close' && mode === 'make'
            ? 'With p and q this close, (p + q)/2 is barely above √n, so Fermat’s very first candidates hit it. Real key generation picks p and q independently, which makes them far apart.'
            : kind === 'smooth' && mode === 'make'
              ? 'Here p − 1 was built from primes below 1,000, so Pollard’s p − 1 finishes within its first 200 or so primes. Random primes almost never have p − 1 this smooth.'
              : 'For balanced primes, trial division and Fermat need about √n steps and fall hopelessly behind; rho needs about n^(1/4), and the quadratic sieve pulls ahead as n grows. An RSA-2048 modulus has 617 digits.'}
        </DemoCallout>
        <DemoNote>
          Every frame, the unfinished methods share about 10 ms of computer time equally. Bars show the share of the work a typical balanced n of this size needs
          (for the sieve: relations collected). p − 1 tries primes up to B = 50,000. Places go by computer time used; the semiprimes come from a seeded
          generator, while real keys come from a secure one.
        </DemoNote>
      </DemoControls>
    </>
  );
}
