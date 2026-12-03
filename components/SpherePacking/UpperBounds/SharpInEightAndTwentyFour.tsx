'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Sharp In Eight And Twenty-Four
// ---------------------------------------------------------------------------
// The Cohn–Elkies bound is an inequality, and an inequality is only sharp when
// every step in it is an equality. Tracing that back through the argument turns
// into a brutal demand on the function: it has to vanish at *every* distance
// occurring between lattice points, and — since it is already ≤ 0 out there —
// vanishing means touching zero from below, a double root. Viazovska built such
// a function for E₈ in 2016. Nobody has built one anywhere else except the
// Leech lattice, and in dimensions 6, 12, 16, 20, 28 and 32 it is now known
// that none exists (Cohn–Triantafillou 2022; de Courcy-Ireland–Dostert–
// Viazovska for dimension 6). In dimension 3 the method appears to stall
// numerically, but non-sharpness there is not proven.
//
// The curves below are illustrations with the right root structure, not
// Viazovska's functions, which are integral transforms of modular forms.
// ---------------------------------------------------------------------------

/** Sum of the cubes of the divisors of m — the E₈ theta series coefficient. */
function sigma3(m: number): number {
  let total = 0;
  for (let d = 1; d <= m; d++) {
    if (m % d === 0) total += d * d * d;
  }
  return total;
}

interface LatticeCase {
  id: string;
  tab: string;
  name: string;
  dimension: number;
  /** Squared lengths of the first shells, in increasing order. */
  norms: number[];
  /** How many lattice vectors sit in each shell. */
  counts: number[];
  /** Self-dual lattices make f and f̂ share one list of forced roots. */
  selfDual: boolean;
  status: 'sharp' | 'impossible';
  headline: string;
  body: React.ReactNode;
}

const E8_NORMS = [2, 4, 6, 8, 10];
const LEECH_NORMS = [4, 6, 8, 10, 12];
const FCC_NORMS = [2, 4, 6, 8, 10];

const CASES: LatticeCase[] = [
  {
    id: 'e8',
    tab: 'E₈ · dimension 8',
    name: 'E₈',
    dimension: 8,
    norms: E8_NORMS,
    // The theta series of E₈ is the Eisenstein series E₄: the number of vectors
    // of squared length 2m is 240·σ₃(m).
    counts: E8_NORMS.map((n) => 240 * sigma3(n / 2)),
    selfDual: true,
    status: 'sharp',
    headline: 'A function exists — and it was found in 2016',
    body: (
      <>
        <p>
          Maryna Viazovska&apos;s{' '}
          <em>The sphere packing problem in dimension 8</em> is twenty-three
          pages long and constructs the certifying function outright. The two sign
          conditions pull in opposite directions, so she built the two halves
          separately: a +1 eigenfunction of the Fourier transform and a −1
          eigenfunction, each written as an integral transform of a weakly
          holomorphic <strong>modular form</strong>, then combined so that the
          roots land exactly on √2, √4, √6, √8, … and nowhere else.
        </p>
        <p>
          The modular forms are what supply the infinitely many roots for free.
          A quasi-periodicity in the upper half-plane becomes, after the
          transform, a function whose zeros are locked to the norms of an
          integral quadratic form — which is precisely the list of distances in
          E₈. Thirteen years of numerical searching had produced functions that
          came within a fraction of a percent; none of them could be pushed to
          equality by hand.
        </p>
      </>
    ),
  },
  {
    id: 'leech',
    tab: 'Leech · dimension 24',
    name: 'the Leech lattice',
    dimension: 24,
    norms: LEECH_NORMS,
    // Theta series of the Leech lattice: no vectors of norm 2, then 196560 of
    // norm 4, and it explodes from there.
    counts: [196560, 16773120, 398034000, 4629381120, 34417656000],
    selfDual: true,
    status: 'sharp',
    headline: 'Solved within a week, by five people',
    body: (
      <>
        <p>
          Viazovska posted the dimension-8 proof on 14 March 2016. Within days
          she was joined by <strong>Henry Cohn, Abhinav Kumar, Stephen D.
          Miller and Danylo Radchenko</strong>, and the five of them had the
          Leech lattice a week later. The scaffolding transfers: the same modular
          machinery, tuned to the theta series of Λ₂₄ instead of E₈, produces a
          function with a simple root at 2 and double roots at √6, √8, √10, …
        </p>
        <p>
          The shells are enormous — 196,560 minimal vectors, then over 16 million
          in the next one — and every single vector has to sit at equality. That
          is what makes the coincidence so violent: an arbitrary function has no
          reason to vanish at even one of those radii. Viazovska received the{' '}
          <strong>Fields Medal in 2022</strong>, in large part for this.
        </p>
      </>
    ),
  },
  {
    id: 'fcc',
    tab: 'FCC · dimension 3',
    name: 'face-centred cubic',
    dimension: 3,
    norms: FCC_NORMS,
    // Shell counts of the FCC lattice (D₃ ≅ A₃).
    counts: [12, 6, 24, 12, 24],
    selfDual: false,
    status: 'impossible',
    headline: 'No such function has ever been found here',
    body: (
      <>
        <p>
          Face-centred cubic has the same kind of distance list, so the same
          picture can be drawn. It just does not lead anywhere. The best the
          method can do in three dimensions is a ceiling of about{' '}
          <strong>77.98%</strong>, against a true density of{' '}
          <strong>74.05%</strong> — 5.3% too high, and no cleverness with
          coefficients has ever closed it. Nearby the failure is even a theorem:
          Cohn and Triantafillou proved in 2022 that the bound is{' '}
          <strong>provably not sharp in dimensions 12, 16, 20, 28 and 32</strong>.
        </p>
        <p>
          Kepler&apos;s conjecture had to be settled a completely different way:
          Thomas Hales&apos; 1998 proof is an exhaustive case analysis leaning on
          thousands of computer-checked linear programs, and it took until 2014
          to formalise. Two dimensions have a sharp function, three does not, and
          nobody has an explanation for why 8 and 24 are the lucky ones beyond
          the fact that they carry E₈ and Leech.
        </p>
      </>
    ),
  },
];

const W = 740;
const BAND_F = { top: 16, height: 96 };
const BAND_FHAT = { top: 132, height: 96 };
const BAND_SHELLS = { top: 250, height: 84 };
const H = 370;
const PAD_L = 40;
const PAD_R = 18;
const PLOT_W = W - PAD_L - PAD_R;
const SAMPLES = 600;

/** √n, printed as an integer when it is one. */
function radiusLabel(norm: number): string {
  const root = Math.sqrt(norm);
  return Number.isInteger(root) ? `${root}` : `√${norm}`;
}

function formatCount(n: number): string {
  return n.toLocaleString('en-US');
}

export function SharpInEightAndTwentyFour() {
  const [caseIndex, setCaseIndex] = useState(0);
  const [shells, setShells] = useState(3);
  const [compressed, setCompressed] = useState(true);

  const active = CASES[caseIndex];
  const usedNorms = active.norms.slice(0, shells);
  const usedCounts = active.counts.slice(0, shells);
  const forced = usedCounts.reduce((a, b) => a + b, 0);

  const rMax = Math.sqrt(active.norms[shells - 1]) * 1.12;
  const toX = (radius: number) => PAD_L + (radius / rMax) * PLOT_W;

  const curves = useMemo(() => {
    const first = usedNorms[0];
    const rest = usedNorms.slice(1);

    // A radial function with a simple root at the minimum distance and a double
    // root at every longer shell — the root pattern any sharp certificate must
    // have. The Gaussian keeps it integrable.
    const f = (radius: number) => {
      const t = radius * radius;
      let value = (first - t) * Math.exp(-t / 2);
      for (const n of rest) value *= (1 - t / n) * (1 - t / n);
      return value;
    };
    // Its transform must be ≥ 0 with a double root at every shell of the dual —
    // and E₈ and Leech are self-dual, so it is the same list.
    const g = (radius: number) => {
      const t = radius * radius;
      let value = Math.exp(-t / 2);
      for (const n of usedNorms) value *= (1 - t / n) * (1 - t / n);
      return value;
    };

    const fSamples: number[] = [];
    const gSamples: number[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const radius = (i / SAMPLES) * rMax;
      fSamples.push(f(radius));
      gSamples.push(g(radius));
    }
    return {
      fSamples,
      gSamples,
      fMax: Math.max(...fSamples.map(Math.abs)),
      gMax: Math.max(...gSamples.map(Math.abs)),
    };
    // usedNorms is derived from active + shells, which are both in the deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, shells, rMax]);

  const exponent = compressed ? 0.22 : 1;

  const path = (
    samples: number[],
    maxAbs: number,
    band: { top: number; height: number },
    signed: boolean
  ) => {
    const zeroY = signed ? band.top + band.height / 2 : band.top + band.height - 6;
    const span = signed ? band.height / 2 - 6 : band.height - 12;
    const toY = (v: number) => {
      const relative = maxAbs === 0 ? 0 : v / maxAbs;
      const shaped = Math.sign(relative) * Math.pow(Math.abs(relative), exponent);
      return zeroY - shaped * span;
    };
    const d = samples
      .map((v, i) => {
        const x = PAD_L + (i / SAMPLES) * PLOT_W;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${toY(v).toFixed(2)}`;
      })
      .join(' ');
    return { d, zeroY, toY };
  };

  const fPath = path(curves.fSamples, curves.fMax, BAND_F, true);
  const gPath = path(curves.gSamples, curves.gMax, BAND_FHAT, false);

  const maxCount = Math.max(...usedCounts);
  const stemY = (count: number) => {
    const t = Math.log10(count) / Math.log10(maxCount);
    return BAND_SHELLS.top + BAND_SHELLS.height - 18 - t * (BAND_SHELLS.height - 30);
  };

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/50">
        <div className="flex flex-wrap gap-1">
          {CASES.map((c, i) => (
            <ToggleButton
              pressed={i === caseIndex}
              onPressedChange={() => setCaseIndex(i)}
              key={c.id}
            >
              {c.tab}
            </ToggleButton>
          ))}
        </div>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            active.status === 'sharp'
              ? 'bg-violet-600 text-violet-50'
              : 'bg-rose-600 text-rose-50'
          }`}
        >
          {active.status === 'sharp' ? 'sharp' : 'not sharp in practice'}
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ minWidth: 580 }}
          role="img"
          aria-label={`A radial function with a simple root at the minimum distance of ${active.name} and double roots at every longer distance, aligned with the shell counts of the lattice`}
        >
          {/* guide lines through all three bands at every lattice distance */}
          {usedNorms.map((n) => (
            <line
              key={`guide-${n}`}
              x1={toX(Math.sqrt(n))}
              x2={toX(Math.sqrt(n))}
              y1={BAND_F.top}
              y2={BAND_SHELLS.top + BAND_SHELLS.height - 18}
              stroke="#fbbf24"
              strokeWidth={1}
              strokeDasharray="3 4"
              opacity={0.55}
            />
          ))}

          {/* Band 1: f */}
          <rect
            x={PAD_L}
            y={fPath.zeroY}
            width={PLOT_W}
            height={BAND_F.top + BAND_F.height - fPath.zeroY}
            fill="#8b5cf6"
            fillOpacity={0.06}
          />
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={fPath.zeroY}
            y2={fPath.zeroY}
            stroke="currentColor"
            className="text-gray-400 dark:text-gray-600"
            strokeWidth={0.8}
          />
          <path d={fPath.d} fill="none" stroke="#8b5cf6" strokeWidth={2} />
          {usedNorms.map((n, i) => (
            <circle
              key={`fdot-${n}`}
              cx={toX(Math.sqrt(n))}
              cy={fPath.zeroY}
              r={i === 0 ? 3.6 : 4.4}
              fill={i === 0 ? '#ffffff' : '#8b5cf6'}
              stroke="#8b5cf6"
              strokeWidth={1.8}
            />
          ))}
          <text
            x={PAD_L}
            y={BAND_F.top - 4}
            fontSize="10"
            fill="currentColor"
            className="text-foreground/80"
          >
            f — simple root at {radiusLabel(usedNorms[0])}, double root at every longer
            distance, ≤ 0 beyond
          </text>

          {/* Band 2: f-hat */}
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={gPath.zeroY}
            y2={gPath.zeroY}
            stroke="currentColor"
            className="text-gray-400 dark:text-gray-600"
            strokeWidth={0.8}
          />
          <path d={gPath.d} fill="none" stroke="#22d3ee" strokeWidth={2} />
          {usedNorms.map((n) => (
            <circle
              key={`gdot-${n}`}
              cx={toX(Math.sqrt(n))}
              cy={gPath.zeroY}
              r={4.4}
              fill="#22d3ee"
              stroke="#22d3ee"
              strokeWidth={1.8}
            />
          ))}
          <text
            x={PAD_L}
            y={BAND_FHAT.top - 4}
            fontSize="10"
            fill="currentColor"
            className="text-foreground/80"
          >
            {active.selfDual
              ? 'f̂ — never negative, grazing zero at the same list of distances (E₈ and Leech are self-dual)'
              : 'f̂ — never negative; drawn on the same roots, though FCC is not self-dual'}
          </text>

          {/* Band 3: the shells */}
          <text
            x={PAD_L}
            y={BAND_SHELLS.top - 4}
            fontSize="10"
            fill="currentColor"
            className="text-foreground/80"
          >
            distances that actually occur in {active.name}, and how many points sit at
            each one (log scale)
          </text>
          <line
            x1={PAD_L}
            x2={W - PAD_R}
            y1={BAND_SHELLS.top + BAND_SHELLS.height - 18}
            y2={BAND_SHELLS.top + BAND_SHELLS.height - 18}
            stroke="currentColor"
            className="text-gray-300 dark:text-gray-600"
          />
          {usedNorms.map((n, i) => {
            const x = toX(Math.sqrt(n));
            const baseline = BAND_SHELLS.top + BAND_SHELLS.height - 18;
            const y = stemY(usedCounts[i]);
            return (
              <g key={`stem-${n}`}>
                <rect x={x - 9} y={y} width={18} height={baseline - y} fill="#f59e0b" fillOpacity={0.75} />
                <text
                  x={x}
                  y={y - 4}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#d97706"
                  fontWeight={700}
                >
                  {formatCount(usedCounts[i])}
                </text>
                <text
                  x={x}
                  y={baseline + 13}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                  className="text-foreground/80"
                >
                  {radiusLabel(n)}
                </text>
              </g>
            );
          })}
          <text
            x={W - PAD_R}
            y={H - 4}
            textAnchor="end"
            fontSize="9"
            fill="currentColor"
            className="text-muted-foreground"
          >
            distance between lattice points →
          </text>
        </svg>
      </div>

      {/* Controls */}
      <div className="px-4 py-3 border-t border-border flex flex-wrap items-center gap-x-5 gap-y-3">
        <label className="flex items-center gap-3 flex-1 min-w-[220px]">
          <span className="text-xs text-muted-foreground shrink-0">
            Shells matched
          </span>
          <RangeInput
            min={2}
            max={5}
            step={1}
            value={shells}
            onChange={(e) => setShells(parseInt(e.target.value, 10))}
            className="flex-1"
          />
          <span className="text-xs font-mono text-muted-foreground w-4 text-right">
            {shells}
          </span>
        </label>
        <ActionButton onClick={() => setCompressed((c) => !c)}>
          {compressed ? 'Vertical scale: compressed' : 'Vertical scale: linear'}
        </ActionButton>
      </div>

      <div className="px-4 pb-4 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded-lg bg-muted/50 p-3">
            <div className="font-mono text-base text-module">
              {active.dimension}
            </div>
            <div className="text-[10px] text-muted-foreground">dimension</div>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <div className="font-mono text-base text-amber-600 dark:text-amber-400">
              {shells}
            </div>
            <div className="text-[10px] text-muted-foreground">
              distances shown
            </div>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <div className="font-mono text-base text-foreground">
              {formatCount(forced)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              vectors pinned to equality
            </div>
          </div>
          <div className="rounded-lg bg-muted/50 p-3">
            <div className="font-mono text-base text-cyan-600 dark:text-cyan-400">∞</div>
            <div className="text-[10px] text-muted-foreground">
              shells the real function matches
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-muted/50 border border-border p-4">
          <h4 className="text-sm font-semibold text-foreground mb-2">
            {active.headline}
          </h4>
          <div className="space-y-2 text-sm text-foreground/80">
            {active.body}
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Drag the slider to demand more shells and watch the curve acquire
          another tangency it has to hit exactly. The real certificate has to do
          this at <em>every</em> shell, forever, on both the function and its
          Fourier transform at once. The vertical scale is compressed by default
          and the decaying envelope has been loosened deliberately — switch to
          linear and the later lobes all but disappear, which is what they
          genuinely do. These curves have the right roots and nothing else;
          Viazovska&apos;s are not elementary functions at all.
        </p>
      </div>
    </div>
  );
}
