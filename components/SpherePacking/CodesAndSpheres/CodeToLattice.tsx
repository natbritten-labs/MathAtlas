'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { golayCodewords, golayOctads, popcount, support } from '@/lib/sphere-packing/golay';
import { LEECH_KISSING_NUMBER, LEECH_SHAPES } from '@/lib/sphere-packing/leech';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Code to Lattice
// ---------------------------------------------------------------------------
// The payoff: the Golay code, read as coordinates instead of as bits, is the
// Leech lattice. Each of the three shapes of minimal vector is assembled here
// from its ingredients — a pair of positions, an octad with even signs, or a
// codeword with one coordinate tripled — and every one of them comes out with
// squared length 32, which is 4 after the 1/√8 scaling. The counts add up to
// 196,560, the kissing number in 24 dimensions.
// ---------------------------------------------------------------------------

const DIMENSION = 24;

const EVEN_SIGN_MASKS: number[] = (() => {
  const out: number[] = [];
  for (let m = 0; m < 256; m++) if (popcount(m) % 2 === 0) out.push(m);
  return out;
})();

type ShapeId = 0 | 1 | 2;

const SHAPE_ARITHMETIC = [
  { factors: '276 pairs × 4 signs', from: 'geometry alone — no code needed yet' },
  { factors: '759 octads × 128 even sign patterns', from: 'the weight-8 codewords' },
  { factors: '4,096 codewords × 24 positions', from: 'the whole code, once per coordinate' },
];

function randomInt(n: number): number {
  return Math.floor(Math.random() * n);
}

function cellClass(value: number): string {
  const magnitude = Math.abs(value);
  if (magnitude === 0) return 'bg-secondary text-gray-400 dark:text-gray-600';
  if (magnitude === 1) return 'bg-primary/10 text-module';
  if (magnitude === 2) return 'bg-primary text-primary-foreground';
  if (magnitude === 3) return 'bg-amber-500 text-amber-950';
  return 'bg-rose-500 text-white';
}

export function CodeToLattice() {
  const octads = useMemo(() => golayOctads(), []);
  const codewords = useMemo(() => golayCodewords(), []);

  const [shape, setShape] = useState<ShapeId>(1);

  // Shape (±4², 0²²)
  const [pairA, setPairA] = useState(3);
  const [pairB, setPairB] = useState(14);
  const [signA, setSignA] = useState(1);
  const [signB, setSignB] = useState(-1);

  // Shape (±2⁸, 0¹⁶)
  const [octadIndex, setOctadIndex] = useState(0);
  const [signIndex, setSignIndex] = useState(0);

  // Shape (∓3, ±1²³)
  const [codewordIndex, setCodewordIndex] = useState(1);
  const [triplePosition, setTriplePosition] = useState(0);

  const vector = useMemo<number[]>(() => {
    const v = new Array<number>(DIMENSION).fill(0);
    if (shape === 0) {
      v[pairA] = 4 * signA;
      v[pairB] = 4 * signB;
      return v;
    }
    if (shape === 1) {
      const positions = support(octads[octadIndex]);
      const mask = EVEN_SIGN_MASKS[signIndex];
      positions.forEach((p, k) => {
        v[p] = mask & (1 << k) ? -2 : 2;
      });
      return v;
    }
    const codeword = codewords[codewordIndex];
    for (let i = 0; i < DIMENSION; i++) v[i] = codeword & (1 << i) ? -1 : 1;
    v[triplePosition] = -3 * v[triplePosition];
    return v;
  }, [
    shape,
    pairA,
    pairB,
    signA,
    signB,
    octads,
    octadIndex,
    signIndex,
    codewords,
    codewordIndex,
    triplePosition,
  ]);

  const norm2 = vector.reduce((s, x) => s + x * x, 0);
  const total = LEECH_SHAPES.reduce((s, entry) => s + entry.count, 0);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      {/* The three shapes, and the sum */}
      <div className="p-4 border-b border-border">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {LEECH_SHAPES.map((entry, i) => (
            <button
              key={entry.name}
              type="button"
              onClick={() => setShape(i as ShapeId)}
              className={`text-left rounded-lg border p-3 transition-colors ${
                shape === i
                  ? 'border-violet-500 bg-primary/10'
                  : 'border-border hover:border-violet-300 dark:hover:border-violet-700'
              }`}
            >
              <div className="font-mono text-sm text-module">
                {entry.name}
              </div>
              <div className="font-mono text-lg font-semibold text-foreground">
                {entry.count.toLocaleString()}
              </div>
              <div className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                {SHAPE_ARITHMETIC[i].factors}
              </div>
              <div className="text-[11px] text-muted-foreground leading-snug mt-1">
                {entry.description}
              </div>
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-sm text-foreground/80">
          <span>1,104</span>
          <span className="text-gray-400">+</span>
          <span>97,152</span>
          <span className="text-gray-400">+</span>
          <span>98,304</span>
          <span className="text-gray-400">=</span>
          <span className="text-lg font-semibold text-module">
            {total.toLocaleString()}
          </span>
          <span className="font-sans text-xs text-muted-foreground">
            spheres touching one sphere in 24 dimensions
            {total === LEECH_KISSING_NUMBER ? '' : ' (mismatch)'}
          </span>
        </div>
      </div>

      {/* Controls for the selected shape */}
      <div className="p-4 space-y-3 border-b border-border bg-muted/50">
        {shape === 0 && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton
                primary
                onClick={() => {
                  const a = randomInt(DIMENSION);
                  let b = randomInt(DIMENSION);
                  while (b === a) b = randomInt(DIMENSION);
                  setPairA(Math.min(a, b));
                  setPairB(Math.max(a, b));
                }}
              >
                Random pair
              </ActionButton>
              <ActionButton onClick={() => setSignA((s) => -s)} className="font-mono">
                position {pairA}: {signA > 0 ? '+4' : '−4'}
              </ActionButton>
              <ActionButton onClick={() => setSignB((s) => -s)} className="font-mono">
                position {pairB}: {signB > 0 ? '+4' : '−4'}
              </ActionButton>
            </div>
            <p className="text-xs text-muted-foreground">
              The only shape that owes nothing to the code. Two coordinates carry
              ±4 and the other 22 are zero: 4² + 4² = 32.
            </p>
          </>
        )}

        {shape === 1 && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton primary onClick={() => setOctadIndex((i) => (i + 1) % octads.length)}>
                Next octad
              </ActionButton>
              <ActionButton
                onClick={() => {
                  setOctadIndex(randomInt(octads.length));
                  setSignIndex(randomInt(EVEN_SIGN_MASKS.length));
                }}
              >
                Random octad and signs
              </ActionButton>
              <span className="font-mono text-xs text-muted-foreground">
                octad {octadIndex + 1}/759 · signs {signIndex + 1}/128
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-muted-foreground">Octad</span>
                <RangeInput
                  min={0}
                  max={octads.length - 1}
                  value={octadIndex}
                  onChange={(e) => setOctadIndex(Number(e.target.value))}
                  className="w-full"
                />
              </label>
              <label className="block">
                <span className="text-xs text-muted-foreground">
                  Sign pattern (even number of minus signs)
                </span>
                <RangeInput
                  min={0}
                  max={EVEN_SIGN_MASKS.length - 1}
                  value={signIndex}
                  onChange={(e) => setSignIndex(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              The eight ±2 entries sit exactly on the support of a Golay octad —{' '}
              <span className="font-mono text-module">
                {support(octads[octadIndex]).join(', ')}
              </span>
              . Eight copies of 2² make 32. Half of the 256 sign patterns are
              admissible, which is where the 128 comes from.
            </p>
          </>
        )}

        {shape === 2 && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <ActionButton
                primary
                onClick={() => {
                  setCodewordIndex(randomInt(codewords.length));
                  setTriplePosition(randomInt(DIMENSION));
                }}
              >
                Random codeword and position
              </ActionButton>
              <span className="font-mono text-xs text-muted-foreground">
                codeword {codewordIndex + 1}/4096 · weight{' '}
                {popcount(codewords[codewordIndex])} · tripled position {triplePosition}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-muted-foreground">Codeword</span>
                <RangeInput
                  min={0}
                  max={codewords.length - 1}
                  value={codewordIndex}
                  onChange={(e) => setCodewordIndex(Number(e.target.value))}
                  className="w-full"
                />
              </label>
              <label className="block">
                <span className="text-xs text-muted-foreground">
                  Position carrying the ∓3
                </span>
                <RangeInput
                  min={0}
                  max={DIMENSION - 1}
                  value={triplePosition}
                  onChange={(e) => setTriplePosition(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            </div>
            <p className="text-xs text-muted-foreground">
              Here the code is used in full: the codeword says which coordinates
              are negative, and one chosen coordinate is stretched to ∓3. That
              gives 3² + 23 × 1² = 32, and the codeword condition is exactly what
              keeps the coordinate sum in the right class mod 8.
            </p>
          </>
        )}
      </div>

      {/* The vector */}
      <div className="p-4">
        <div className="grid grid-cols-12 sm:grid-cols-[repeat(24,minmax(0,1fr))] gap-[2px]">
          {vector.map((value, i) => (
            <div
              key={i}
              className={`text-center font-mono text-[10px] sm:text-[11px] leading-7 rounded-sm ${cellClass(value)}`}
              title={`coordinate ${i}`}
            >
              {value === 0 ? '0' : value > 0 ? `+${value}` : `−${-value}`}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
          <span className="font-mono text-foreground/80">
            Σxᵢ² ={' '}
            <span
              className={
                norm2 === 32
                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'text-rose-600 dark:text-rose-400 font-semibold'
              }
            >
              {norm2}
            </span>
          </span>
          <span className="text-muted-foreground">
            scaled by 1/√8 that is a squared length of 4, so every one of these
            vectors sits at distance 2 from the origin — touching, never
            overlapping.
          </span>
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground leading-relaxed">
          Nothing in this construction is tuned or fitted. Choose the ingredients
          however you like and the squared length comes out 32 every single time,
          because the Golay code&rsquo;s weights are all multiples of four and any
          two codewords overlap in an even number of places. The code is not an
          analogy for the lattice; it is the lattice, written in bits.{' '}
          <span className="text-foreground/80">See also:</span>{' '}
          <Link
            href="/sphere-packing/e8-and-leech"
            className="text-module hover:underline"
          >
            E8 and the Leech Lattice
          </Link>{' '}
          for what this lattice looks like once it is built, and why 196,560 is
          provably the end of the line.
        </p>
      </div>
    </div>
  );
}
