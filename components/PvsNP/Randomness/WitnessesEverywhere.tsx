'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  FERMAT_PASSES,
  MILLER_RABIN_PASSES,
  baseVerdict,
  countProbablyPrime,
  millerRabinErrorBound,
  millerRabinRun,
  randomBase,
  witnessCensus,
  type ChainReason,
} from '@/lib/pnp/randomized';
import { INK, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { duration, fromLog10, grouped, groupedBig, probability } from './shared';

/**
 * Primality by random witnesses. Every base a is asked two questions about N:
 * the Fermat test and the Miller–Rabin test. The grid shows what each base
 * says, the chain underneath shows one Miller–Rabin computation in full, and
 * the last panel runs the randomised algorithm many times and counts errors.
 */

const MAX_BASES = 400;
/** Below this, every base from 2 to N − 2 is counted; above it, only the bases drawn. */
const CENSUS_CAP = 2_000_000;
const SMALL = 1 << 26;
const UNKNOWN = 255;
const ONE = BigInt(1);
const TWO = BigInt(2);

interface Preset {
  label: string;
  value: string;
  note: string;
  /** Known primes too large for this page to confirm by trial division. */
  provedPrime?: boolean;
}

const PRESETS: readonly Preset[] = [
  { label: '561', value: '561', note: '561 = 3 × 11 × 17, the smallest Carmichael number.' },
  { label: '1,729', value: '1729', note: '1,729 = 7 × 13 × 19, a Carmichael number.' },
  { label: '294,409', value: '294409', note: '294,409 = 37 × 73 × 109, a Carmichael number.' },
  { label: '1,763', value: '1763', note: '1,763 = 41 × 43, an ordinary composite.' },
  { label: '2,147,483,647', value: '2147483647', note: '2³¹ − 1, a prime.' },
  { label: 'A 30-digit prime', value: '360000000000185400000000022879', note: 'A 30-digit prime.', provedPrime: true },
  {
    label: 'Two 15-digit primes multiplied',
    value: '85397342226758191544988547813',
    note: '314,159,265,359,057 × 271,828,182,845,909, a product of two 15-digit primes.',
  },
  { label: '2¹²⁷ − 1', value: '170141183460469231731687303715884105727', note: '2¹²⁷ − 1, a 39-digit prime.', provedPrime: true },
];

function readNumber(text: string): bigint | string {
  const cleaned = text.replace(/[\s,]/g, '');
  if (!/^\d+$/.test(cleaned)) return 'Type a whole number.';
  if (cleaned.length > 40) return 'Keep it to 40 digits.';
  const n = BigInt(cleaned);
  if (n < BigInt(5)) return 'Choose a number of at least 5.';
  if (n % TWO !== ONE) return 'That is even, so it is not prime. The tests are for odd numbers.';
  return n;
}

type Status = { kind: 'composite'; witness: bigint | null } | { kind: 'prime' } | { kind: 'probable' };

/** What N really is: a Miller–Rabin witness proves "composite"; trial division proves "prime" below 10¹². */
function classify(n: bigint, provedPrime: boolean): Status {
  for (let a = TWO; a <= n - TWO && a <= BigInt(41); a++) {
    if (!(baseVerdict(n, a) & MILLER_RABIN_PASSES)) return { kind: 'composite', witness: a };
  }
  if (provedPrime) return { kind: 'prime' };
  if (n < BigInt(1e12)) {
    const value = Number(n);
    for (let d = 3; d * d <= value; d += 2) if (value % d === 0) return { kind: 'composite', witness: null };
    return { kind: 'prime' };
  }
  return { kind: 'probable' };
}

interface Tally {
  runs: number;
  fermat: number;
  millerRabin: number;
}

interface Job {
  n: bigint;
  count: number;
  verdicts: Uint8Array;
  next: number;
  /** Next base of the full census, or 0 when N is too large for one. */
  censusFrom: number;
  census: { bases: number; fermat: number; millerRabin: number };
  /** Milliseconds for 20 Miller–Rabin bases. */
  ms: number | null;
  k: number;
  target: number;
  tally: Tally;
  rng: () => number;
}

function newJob(n: bigint, k: number): Job {
  const span = n - BigInt(3);
  const count = span > BigInt(MAX_BASES) ? MAX_BASES : Number(span);
  const small = n <= BigInt(CENSUS_CAP);
  return {
    n,
    count,
    verdicts: new Uint8Array(count).fill(UNKNOWN),
    next: 0,
    censusFrom: small ? 2 : 0,
    census: { bases: 0, fermat: 0, millerRabin: 0 },
    ms: null,
    k,
    target: n < BigInt(SMALL) ? 2000 : 300,
    tally: { runs: 0, fermat: 0, millerRabin: 0 },
    rng: mulberry32(1976),
  };
}

interface Snapshot {
  verdicts: Uint8Array;
  next: number;
  censusDone: boolean;
  census: { bases: number; fermat: number; millerRabin: number };
  ms: number | null;
  target: number;
  tally: Tally;
}

const snapshotOf = (job: Job): Snapshot => ({
  verdicts: job.verdicts,
  next: job.next,
  censusDone: job.censusFrom === 0 || job.censusFrom > Number(job.n) - 2,
  census: { ...job.census },
  ms: job.ms,
  target: job.target,
  tally: { ...job.tally },
});

/** One slice of work; false when the job is complete. */
function advance(job: Job, budgetMs: number): boolean {
  const start = performance.now();
  const within = () => performance.now() - start < budgetMs;
  while (job.next < job.count && within()) {
    job.verdicts[job.next] = baseVerdict(job.n, BigInt(job.next + 2));
    job.next++;
  }
  if (job.next < job.count) return true;
  if (job.censusFrom > 0) {
    const n = Number(job.n);
    while (job.censusFrom <= n - 2 && within()) {
      const to = Math.min(n - 1, job.censusFrom + 4000);
      const part = witnessCensus(n, job.censusFrom, to);
      job.census.bases += part.bases;
      job.census.fermat += part.fermatPasses;
      job.census.millerRabin += part.millerRabinPasses;
      job.censusFrom = to;
    }
    if (job.censusFrom <= n - 2) return true;
  }
  if (job.ms === null) {
    const rng = mulberry32(7);
    const began = performance.now();
    let rounds = 0;
    do {
      for (let i = 0; i < 20; i++) baseVerdict(job.n, randomBase(job.n, rng));
      rounds++;
    } while (performance.now() - began < 3);
    job.ms = (performance.now() - began) / rounds;
    return true;
  }
  while (job.tally.runs < job.target && within()) {
    const batch = Math.min(10, job.target - job.tally.runs);
    job.tally.millerRabin += countProbablyPrime(job.n, job.k, batch, job.rng, 'miller-rabin');
    job.tally.fermat += countProbablyPrime(job.n, job.k, batch, job.rng, 'fermat');
    job.tally.runs += batch;
  }
  return job.tally.runs < job.target;
}

function gridLayout(width: number, height: number, count: number) {
  const pad = 10;
  const w = width - 2 * pad;
  const h = height - 2 * pad;
  let cell = Math.min(34, Math.floor(Math.sqrt((w * h) / Math.max(1, count))));
  while (cell > 4 && Math.floor(w / cell) * Math.floor(h / cell) < count) cell--;
  const cols = Math.max(1, Math.min(count, Math.floor(w / cell)));
  return { cell, cols, x0: (width - cols * cell) / 2, y0: pad };
}

const REASONS: Record<ChainReason, string> = {
  'starts-at-one': 'The chain starts at 1, so every square after it is 1 too. Nothing suspicious: this base says “probably prime”.',
  'reaches-minus-one':
    'The chain reaches −1 and then 1. The only square root of 1 it passes through is −1, exactly as a prime requires: this base says “probably prime”.',
  'hidden-root':
    'The highlighted value squares to 1 but is neither 1 nor −1. Modulo a prime, 1 has only those two square roots, so N is certainly composite.',
  'never-one': 'The chain never reaches 1, so the last entry, a to the power N − 1, is not 1. Fermat’s little theorem fails: N is certainly composite.',
};

export function WitnessesEverywhere() {
  const [text, setText] = useState('561');
  const [n, setN] = useState(BigInt(561));
  const [note, setNote] = useState<string | null>(PRESETS[0].note);
  const [provedPrime, setProvedPrime] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [baseIndex, setBaseIndex] = useState(0);
  const [k, setK] = useState(2);

  const jobRef = useRef<Job | null>(null);
  if (jobRef.current === null) jobRef.current = newJob(n, k);
  const [snap, setSnap] = useState<Snapshot>(() => snapshotOf(newJob(n, k)));
  const [running, setRunning] = useState(true);

  const begin = (job: Job) => {
    jobRef.current = job;
    setSnap(snapshotOf(job));
    setRunning(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const job = jobRef.current;
      if (!job) return false;
      const more = advance(job, budgetMs);
      setSnap(snapshotOf(job));
      return more;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const choose = (value: string, preset: Preset | null) => {
    setText(preset ? groupedBig(BigInt(preset.value)) : value);
    const parsed = readNumber(value);
    if (typeof parsed === 'string') {
      setError(parsed);
      return;
    }
    setError(null);
    setN(parsed);
    setNote(preset ? preset.note : null);
    setProvedPrime(preset?.provedPrime === true);
    setBaseIndex(0);
    begin(newJob(parsed, k));
  };

  const changeK = (value: number) => {
    setK(value);
    const job = jobRef.current;
    if (!job) return;
    job.k = value;
    job.tally = { runs: 0, fermat: 0, millerRabin: 0 };
    job.rng = mulberry32(1976);
    setSnap(snapshotOf(job));
    setRunning(true);
  };

  const status = useMemo(() => classify(n, provedPrime), [n, provedPrime]);
  const count = snap.verdicts.length;
  const index = Math.min(baseIndex, count - 1);
  const base = index + 2;
  const run = useMemo(() => millerRabinRun(n, BigInt(base)), [n, base]);
  const digits = n.toString().length;

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const { cell, cols, x0, y0 } = gridLayout(width, height, count);
      const gap = cell >= 12 ? 1.5 : 1;
      for (let i = 0; i < count; i++) {
        const x = x0 + (i % cols) * cell;
        const y = y0 + Math.floor(i / cols) * cell;
        const verdict = snap.verdicts[i];
        const half = (cell - gap) / 2;
        if (verdict === UNKNOWN) {
          ctx.fillStyle = INK.grid;
          ctx.fillRect(x, y, cell - gap, cell - gap);
        } else {
          ctx.fillStyle = verdict & FERMAT_PASSES ? INK.easySoft : INK.witness;
          ctx.fillRect(x, y, half, cell - gap);
          ctx.fillStyle = verdict & MILLER_RABIN_PASSES ? INK.easySoft : INK.witness;
          ctx.fillRect(x + half, y, half, cell - gap);
        }
        if (i === index) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x - 1.5, y - 1.5, cell - gap + 3, cell - gap + 3);
        }
      }
    },
    [snap, index, count],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const { cell, cols, x0, y0 } = gridLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight, count);
    const col = Math.floor((px - x0) / cell);
    const row = Math.floor((py - y0) / cell);
    const i = row * cols + col;
    if (col >= 0 && col < cols && row >= 0 && i < count) setBaseIndex(i);
  };

  // Witness shares: over every base when N is small, otherwise over the bases drawn.
  const full = n <= BigInt(CENSUS_CAP);
  let bases = 0;
  let fermatPasses = 0;
  let strongPasses = 0;
  if (full) {
    bases = snap.census.bases;
    fermatPasses = snap.census.fermat;
    strongPasses = snap.census.millerRabin;
  } else {
    for (let i = 0; i < snap.next; i++) {
      bases++;
      if (snap.verdicts[i] & FERMAT_PASSES) fermatPasses++;
      if (snap.verdicts[i] & MILLER_RABIN_PASSES) strongPasses++;
    }
  }
  const counted = full ? snap.censusDone : snap.next >= count;
  const share = (passes: number) => (bases > 0 ? probability((bases - passes) / bases) : '…');
  const scope = full ? `all ${grouped(Number(n) - 3)} bases from 2 to N − 2` : `the first ${grouped(count)} bases`;
  const fermatFooled = counted && status.kind === 'composite' && fermatPasses > bases / 2;

  const log10Root = Math.log10(Number(n)) / 2;
  const trialSeconds = 10 ** (log10Root - 9);
  const tally = snap.tally;
  const trialsDone = tally.runs >= snap.target;
  const errorBound = millerRabinErrorBound(k);

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          onPointerDown={pick}
          className="block h-[360px] w-full cursor-pointer sm:h-[260px]"
          role="img"
          aria-label={`What each of ${scope} says about ${groupedBig(n)}. ${
            counted ? `${share(fermatPasses)} are witnesses under the Fermat test and ${share(strongPasses)} under the Miller–Rabin test.` : 'Still computing.'
          }`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-0 flex-1 basis-64 text-xs text-muted-foreground">
            Number to test: N (odd, up to 40 digits)
            <input
              type="text"
              inputMode="numeric"
              value={text}
              onChange={(e) => choose(e.target.value, null)}
              spellCheck={false}
              className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <ActionButton key={preset.value} onClick={() => choose(preset.value, preset)} primary={BigInt(preset.value) === n}>
              {preset.label}
            </ActionButton>
          ))}
        </div>
        {error && (
          <p className="text-xs" style={{ color: INK.hard }} role="alert">
            {error} Still showing {groupedBig(n)}.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={status.kind === 'composite' ? 'composite' : status.kind === 'prime' ? 'prime' : 'probably prime'}
            label={`what N is (${digits} ${digits === 1 ? 'digit' : 'digits'})`}
            tone={status.kind === 'composite' ? 'amber' : 'cyan'}
          />
          <DemoStat value={share(fermatPasses)} label="of bases are witnesses under the Fermat test" tone="amber" />
          <DemoStat value={share(strongPasses)} label="of bases are witnesses under Miller–Rabin" tone="amber" />
          <DemoStat value={counted ? grouped(bases) : '…'} label={full ? 'bases counted: every one from 2 to N − 2' : 'bases counted: those drawn'} tone="indigo" />
        </div>
        <DemoCallout tone={status.kind === 'composite' ? (fermatFooled ? 'rose' : 'amber') : 'cyan'}>
          {status.kind === 'composite' ? (
            fermatFooled ? (
              <>
                {groupedBig(n)} is composite, yet the Fermat test is fooled by {probability(fermatPasses / bases)} of
                bases: the left halves are almost all sky. The Miller–Rabin halves are amber: it still finds witnesses
                among {share(strongPasses)} of them, comfortably above the three quarters Rabin’s theorem guarantees.
              </>
            ) : (
              <>
                {groupedBig(n)} is composite, and it is easy to catch: among {scope},{' '}
                {counted ? `${share(fermatPasses)} are witnesses under the Fermat test and ${share(strongPasses)} under Miller–Rabin` : 'counting…'}.
                A single random base would almost always do.
              </>
            )
          ) : status.kind === 'prime' ? (
            <>
              {groupedBig(n)} is prime, and no base can say otherwise: every cell is sky under both tests. The tests are
              never wrong about a prime.
            </>
          ) : (
            <>
              None of the bases from 2 to 41 is a witness. If N were composite, 40 bases would all miss with chance
              below 4<sup>−40</sup>, so N is prime beyond reasonable doubt. That is strong evidence, not a proof, and
              this page has not proved it.
            </>
          )}{' '}
          {note && <span className="text-muted-foreground">{note}</span>}
        </DemoCallout>
        <DemoNote>
          One cell for each base a = 2, 3, 4, … in reading order{count === MAX_BASES ? ` (the first ${MAX_BASES})` : ''}.
          The left half of a cell is the Fermat test, the right half the Miller–Rabin test. Amber: this base is a
          witness, a proof that N is composite. Pale sky: this base says “probably prime”. Tap a cell to see its
          computation below. Every base is counted when N is at most {grouped(CENSUS_CAP)}; for larger N only the bases
          drawn are.
        </DemoNote>
      </DemoControls>

      <DemoControls>
        <LabeledSlider label="Base a" value={base} min={2} max={count + 1} onValueChange={(value) => setBaseIndex(value - 2)} />
        <div className="rounded-md border p-3 font-mono text-xs" style={{ background: INK.background, color: INK.text }}>
          <div className="mb-2 break-all" style={{ color: INK.dim }}>
            N − 1 = 2<sup>{run.s}</sup> × d, with d = {run.d.toString()}
          </div>
          <ol className="max-h-64 space-y-1 overflow-y-auto">
            {run.chain.map((value, i) => {
              const marked =
                (run.reason === 'hidden-root' && i === run.index) ||
                (run.reason === 'reaches-minus-one' && i === run.index) ||
                (run.reason === 'never-one' && i === run.s) ||
                (run.reason === 'starts-at-one' && i === 0);
              const colour = !marked ? INK.text : run.passes ? INK.easy : INK.witness;
              return (
                <li
                  key={i}
                  className="flex gap-2 rounded px-1.5 py-1"
                  style={{ background: marked ? (run.passes ? INK.easySoft : INK.witnessSoft) : 'transparent' }}
                >
                  <span className="w-14 shrink-0" style={{ color: INK.dim }}>
                    a
                    <sup>
                      {i === 0 ? 'd' : i <= 10 ? `${2 ** i}d` : <>2<sup>{i}</sup>d</>}
                    </sup>
                    {i === run.s && ' ='}
                  </span>
                  <span className="min-w-0 break-all" style={{ color: colour }}>
                    {value === ONE ? '1' : value === n - ONE ? `−1 (that is, N − 1)` : value.toString()}
                    {i === run.s && <span style={{ color: INK.dim }}> ← a to the power N − 1, the Fermat test</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <DemoCallout tone={run.passes ? 'cyan' : 'amber'}>
          Base {base}: each line is the square of the line above, modulo N. {REASONS[run.reason]}
          {run.factor !== null && (
            <>
              {' '}
              It even gives a factor away: the greatest common divisor of that value minus 1 and N is{' '}
              <strong>{groupedBig(run.factor)}</strong>.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <DemoControls>
        <LabeledSlider
          label="The algorithm: try k random bases, and say “prime” if none is a witness"
          aria-label="Number of random bases k"
          value={k}
          displayValue={`k = ${k}`}
          min={1}
          max={20}
          onValueChange={changeK}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={probability(errorBound)} label="Rabin’s bound on the error for a composite: 4 to the power −k" tone="cyan" />
          <DemoStat
            value={tally.runs > 0 ? `${grouped(tally.millerRabin)} / ${grouped(tally.runs)}` : '…'}
            label="runs in which Miller–Rabin said “prime”"
            tone="cyan"
            alarming={status.kind === 'composite' && tally.millerRabin / Math.max(1, tally.runs) > errorBound}
          />
          <DemoStat
            value={tally.runs > 0 ? `${grouped(tally.fermat)} / ${grouped(tally.runs)}` : '…'}
            label="runs in which the Fermat test said “prime”"
            tone="cyan"
            alarming={status.kind === 'composite' && tally.fermat > tally.runs / 4}
          />
          <DemoStat value={snap.ms === null ? '…' : `${snap.ms < 0.1 ? snap.ms.toFixed(3) : snap.ms.toFixed(2)} ms`} label="for 20 Miller–Rabin bases, measured on this device" tone="cyan" />
        </div>
        <DemoCallout tone={status.kind === 'composite' && tally.fermat > tally.runs / 4 ? 'rose' : 'indigo'}>
          {status.kind === 'composite' ? (
            <>
              N is composite, so every “prime” above is an error. Over {grouped(tally.runs)} runs with k = {k},
              Miller–Rabin erred {grouped(tally.millerRabin)} {tally.millerRabin === 1 ? 'time' : 'times'}
              {trialsDone && <> (a rate of {probability(tally.millerRabin / tally.runs)}, against a bound of {probability(errorBound)})</>}
              , and the Fermat test {grouped(tally.fermat)} {tally.fermat === 1 ? 'time' : 'times'}.
            </>
          ) : (
            <>
              N is {status.kind === 'prime' ? 'prime' : 'almost surely prime'}, and both tests said so in every run. The
              error is one-sided: a prime is never rejected, and a composite slips through k Miller–Rabin bases with
              chance at most {probability(errorBound)}.
            </>
          )}{' '}
          Trial division would need up to about {fromLog10(log10Root)} divisions to settle this N: at a billion a second,{' '}
          {duration(trialSeconds)}.
        </DemoCallout>
        <DemoNote>
          Each run draws k fresh bases uniformly from 2 to N − 2. The measured counts come from {grouped(snap.target)}{' '}
          runs (2,000 for N below 67 million, 300 above, to keep the page responsive), so they are estimates. The bound 4
          <sup>−k</sup> is a theorem about Miller–Rabin for every odd composite N; the Fermat test has no such bound,
          which is what Carmichael numbers show.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
