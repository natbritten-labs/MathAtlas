'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { grouped } from '@/lib/abc/bigint';
import { checkAdmissible } from '@/lib/twin-primes/admissible';
import { constellationPrediction, singularSeries } from '@/lib/twin-primes/constellations';
import { primeTable } from '@/lib/twin-primes/sieve';
import { INK } from '../shared/canvas';

/**
 * Type a tuple of offsets and see, prime by prime, which residue classes it occupies. If some prime
 * has every class covered, one of n + h₁, …, n + h_k is always divisible by it; otherwise the
 * tuple is admissible, and the demo counts how often it is all prime below a million.
 */

const PRESETS: { label: string; text: string }[] = [
  { label: 'twins', text: '0, 2' },
  { label: 'cousins', text: '0, 4' },
  { label: 'sexy', text: '0, 6' },
  { label: 'triplet', text: '0, 2, 6' },
  { label: '0, 2, 4', text: '0, 2, 4' },
  { label: 'quadruplet', text: '0, 2, 6, 8' },
  { label: 'quintuplet', text: '0, 2, 6, 8, 12' },
  { label: '0, 2, 6, 8, 12, 14', text: '0, 2, 6, 8, 12, 14' },
  { label: 'width-16 sextuplet', text: '0, 4, 6, 10, 12, 16' },
];

const MAX_SIZE = 60;
const MAX_OFFSET = 1000;
const COUNT_TO = 1_000_000;
let table: Uint8Array | null = null;
const primality = () => (table ??= primeTable(COUNT_TO + MAX_OFFSET + 2));
const SHOWN_PRIMES = 12;

function parse(text: string): { tuple: number[]; error?: string } {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n))) return { tuple: [], error: 'Use whole numbers separated by commas.' };
  if (nums.some((n) => n < 0 || n > MAX_OFFSET)) return { tuple: [], error: `Keep offsets between 0 and ${MAX_OFFSET}.` };
  const tuple = [...new Set(nums)].sort((a, b) => a - b);
  if (tuple.length > MAX_SIZE) return { tuple: [], error: `At most ${MAX_SIZE} offsets.` };
  if (tuple.length === 0) return { tuple: [], error: 'Type at least one offset.' };
  const base = tuple[0];
  return { tuple: tuple.map((h) => h - base) };
}

export function TupleChecker() {
  const [text, setText] = useState('0, 2, 6, 8');
  const { tuple, error } = useMemo(() => parse(text), [text]);
  const report = useMemo(() => (tuple.length ? checkAdmissible(tuple) : null), [tuple]);
  const hits = useMemo(() => {
    if (!tuple.length) return { count: 0, first: [] as number[] };
    const TABLE = primality();
    let count = 0;
    const first: number[] = [];
    outer: for (let n = 1; n <= COUNT_TO; n++) {
      for (const h of tuple) if (!TABLE[n + h]) continue outer;
      count++;
      if (first.length < 6) first.push(n);
    }
    return { count, first };
  }, [tuple]);
  const admissible = report?.admissible ?? false;
  const predicted = useMemo(() => (admissible && tuple.length <= 12 ? constellationPrediction(tuple, COUNT_TO, singularSeries(tuple, 100_000)) : null), [admissible, tuple]);
  const coverage = report ? report.coverage.slice(0, SHOWN_PRIMES) : [];

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <label className="block text-xs text-muted-foreground">
          offsets h₁, h₂, … (the tuple n + h₁, n + h₂, …)
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-1 w-full rounded border border-border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            spellCheck={false}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton key={p.label} onClick={() => setText(p.text)}>
              {p.label}
            </ActionButton>
          ))}
        </div>
      </DemoControls>
      <div className="space-y-2 overflow-x-auto p-4">
        {error && <p className="text-sm text-rose-400">{error}</p>}
        {coverage.map((c) => {
          const full = c.free.length === 0;
          return (
            <div key={c.p} className="flex items-center gap-2">
              <span className="w-10 shrink-0 text-right font-mono text-xs text-muted-foreground">mod {c.p}</span>
              <div className="flex flex-wrap gap-0.5">
                {c.occupied.map((o, r) => (
                  <span
                    key={r}
                    title={`${r} mod ${c.p}`}
                    className="inline-flex h-5 w-5 items-center justify-center rounded-sm font-mono text-[9px]"
                    style={{
                      background: o ? (full ? INK.claim : INK.twinSoft) : 'transparent',
                      border: `1px solid ${o ? (full ? INK.claim : INK.twin) : 'rgba(148,163,184,0.35)'}`,
                      color: o ? '#fff' : INK.dim,
                    }}
                  >
                    {c.p <= 13 ? r : ''}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
        {report && report.coverage.length > SHOWN_PRIMES && (
          <p className="text-xs text-muted-foreground">
            …and {report.coverage.length - SHOWN_PRIMES} more primes up to {report.coverage[report.coverage.length - 1].p}, checked but not drawn.
          </p>
        )}
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={tuple.length} label="offsets" />
          <DemoStat value={report ? report.width : '—'} label="width" />
          <DemoStat value={grouped(hits.count)} label={`n ≤ ${grouped(COUNT_TO)} with every n + h prime`} tone={admissible ? 'purple' : 'rose'} />
          <DemoStat value={predicted !== null ? grouped(Math.round(predicted)) : '—'} label="Hardy–Littlewood prediction" tone="amber" />
        </div>
        <DemoCallout tone={admissible ? 'purple' : 'rose'}>
          {!report
            ? 'Type a tuple.'
            : admissible
              ? `Admissible: every prime has at least one free class (empty squares); a prime larger than the number of offsets can never be covered, so only the small ones need checking. ${hits.count ? `It is all prime ${grouped(hits.count)} times below a million, first at n = ${hits.first.join(', ')}.` : 'It is never all prime below a million, but nothing rules it out.'}${predicted !== null && hits.count ? ` Hardy and Littlewood predict about ${grouped(Math.round(predicted))}, a ratio of ${(hits.count / predicted).toFixed(3)}.` : ''} The k-tuple conjecture says this keeps happening forever; not one admissible tuple with two or more offsets is proved to.`
              : `Not admissible: the offsets cover every class mod ${report.blocker} (red), so one of the numbers n + h is always a multiple of ${report.blocker}. ${hits.count ? `That allows only the cases where the multiple is ${report.blocker} itself: ${hits.first.join(', ')}${hits.count > hits.first.length ? ', …' : ''}.` : 'Below a million the pattern is never all prime.'}`}
        </DemoCallout>
        <DemoNote>Offsets are shifted to start at 0. The prediction uses the singular series 𝔖(H) = ∏(1 − ν<sub>p</sub>/p)(1 − 1/p)<sup>−k</sup> and the integral of 1/(log t)<sup>k</sup>.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
