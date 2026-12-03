'use client';

/**
 * The same sequence, reached from opposite directions.
 *
 * One route slices a lattice: keep the points inside an irrational strip and read
 * off the gaps. The other never mentions geometry at all — start with L and
 * repeatedly rewrite L as LS and S as L. That these agree is the bridge between
 * "slice a periodic thing" and "substitute forever", and it is the reason a
 * quasicrystal can be described either way.
 *
 * The agreement is checked here character by character rather than asserted, and
 * the length of the agreement is reported.
 */

import React, { useMemo, useState } from 'react';

import {
  PHI,
  countLetters,
  cutAndProjectLine,
  fibonacciWord,
} from '@/lib/aperiodic/cutandproject';
import { RangeInput } from '@/components/shared/DemoControls';

const MAX_ITERATIONS = 12;

export function TwoRoutesOneWord() {
  const [iterations, setIterations] = useState(8);

  const substituted = useMemo(() => fibonacciWord(iterations), [iterations]);
  // The offset says where in the window the chain starts, which is which letter
  // of the sequence you begin at. Starting 1/phi of the way across gives the
  // canonical word — any other offset gives the same word read from elsewhere.
  const projected = useMemo(
    () => cutAndProjectLine(substituted.length + 4, 1 / PHI, 1 / PHI).word,
    [substituted.length],
  );

  const agreement = useMemo(() => {
    let i = 0;
    while (i < substituted.length && i < projected.length && substituted[i] === projected[i]) i++;
    return i;
  }, [substituted, projected]);

  const counts = countLetters(substituted);
  const fullMatch = agreement >= substituted.length;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        rewrites applied
        <RangeInput
          min={0}
          max={MAX_ITERATIONS}
          value={iterations}
          onChange={(event) => setIterations(Number(event.target.value))}
          className="w-40"
        />
        <span className="w-6 font-mono text-foreground">{iterations}</span>
      </label>

      <div className="space-y-2">
        <Row label="by rewriting" word={substituted} agreement={agreement} />
        <Row label="by projecting" word={projected.slice(0, substituted.length)} agreement={agreement} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat value={substituted.length.toLocaleString()} label="letters" />
        <Stat value={counts.L.toLocaleString()} label="long" />
        <Stat value={counts.S.toLocaleString()} label="short" />
        <Stat
          value={counts.S > 0 ? (counts.L / counts.S).toFixed(6) : '—'}
          label="long ÷ short, tending to φ"
        />
      </div>

      <div
        className={`rounded-lg p-3 text-sm ${
          fullMatch
            ? 'bg-lime-50 dark:bg-lime-900/20 text-lime-800 dark:text-lime-200'
            : 'bg-rose-50 dark:bg-rose-900/20 text-rose-800 dark:text-rose-200'
        }`}
      >
        {fullMatch ? (
          <>
            <strong>Identical for all {substituted.length.toLocaleString()} letters.</strong> The
            two constructions have nothing in common except their answer.
          </>
        ) : (
          <>
            <strong>They diverge at letter {agreement + 1}.</strong>
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Each rewrite multiplies the length by roughly φ, so the letter counts are consecutive
        Fibonacci numbers and their ratio walks to φ = {PHI.toFixed(9)}. Both routes are ways of
        writing down an irrational number: the strip does it by slope, the rewriting by the ratio of
        successive lengths, and it is the same irrational number either way. The projection is
        started 1/φ of the way across the window, which is what puts it at the same letter of the
        sequence the rewriting starts from; another offset gives the same word read from elsewhere.
      </p>
    </div>
  );
}

function Row({
  label,
  word,
  agreement,
}: {
  label: string;
  word: readonly string[];
  agreement: number;
}) {
  const shown = word.slice(0, 240);
  return (
    <div>
      <div className="mb-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="font-mono text-[11px] leading-relaxed break-all">
        <span className="text-lime-600 dark:text-lime-400">
          {shown.slice(0, Math.min(agreement, shown.length)).join('')}
        </span>
        <span className="text-rose-600 dark:text-rose-400">
          {shown.slice(Math.min(agreement, shown.length)).join('')}
        </span>
        {word.length > shown.length && (
          <span className="text-muted-foreground">
            {' '}
            … {(word.length - shown.length).toLocaleString()} more
          </span>
        )}
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
