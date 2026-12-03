'use client';

import React, { useEffect, useRef, useState } from 'react';
import { C4_IMPOSTOR, MONSTER_DIMS, MOONSHINE_ROWS, decompositionSum, jCoefficients } from '@/lib/simple-groups/moonshine';
import { formatBigInt } from '@/lib/simple-groups/sporadic';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';

const DIM_COLORS = ['#e2e8f0', '#f59e0b', '#38bdf8', '#f43f5e', '#34d399', '#a78bfa', '#fb923c'];
const DIM_NAMES = ['χ₁', 'χ₂', 'χ₃', 'χ₄', 'χ₅', 'χ₆', 'χ₇'];
const J = jCoefficients(7);
const SEG_MS = 520;

interface Segment {
  dim: number;
  copy: number;
}

const segmentsOf = (mult: number[]): Segment[] =>
  mult.flatMap((m, dim) => Array.from({ length: m }, (_, copy) => ({ dim, copy }))).reverse(); // biggest first

/** One row: the coefficient as a full-width bar, filled by Monster representations. */
function StackRow({
  n,
  coefficient,
  multiplicities,
  shown,
  impostor = false,
}: {
  n: number;
  coefficient: bigint;
  multiplicities: number[];
  shown: number;
  impostor?: boolean;
}) {
  const segs = segmentsOf(multiplicities);
  const total = Number(coefficient);
  const visible = segs.slice(0, shown);
  const sum = visible.reduce((s, x) => s + MONSTER_DIMS[x.dim], BigInt(0));
  const done = shown >= segs.length;
  // Widths in percent: true proportions, except that tiny representations still get a visible sliver.
  const MIN = 0.9;
  const raw = segs.map((g) => Math.max(MIN, (Number(MONSTER_DIMS[g.dim]) / total) * 100));
  const norm = raw.reduce((a, b) => a + b, 0) / 100;
  const widths = raw.map((w) => w / Math.max(1, norm));
  let x = 0;
  return (
    <div className={impostor ? 'opacity-90' : ''}>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 font-mono text-xs">
        <span className="text-muted-foreground">
          {impostor ? 'Also adds up' : `q${n === 1 ? '' : ['', '', '²', '³', '⁴'][n]} coefficient`}
        </span>
        <span className="tabular-nums">
          <span className={done ? 'text-module font-bold' : 'text-foreground'}>{formatBigInt(sum)}</span>
          <span className="text-muted-foreground"> / {formatBigInt(coefficient)}</span>
        </span>
      </div>
      <div className="relative h-9 overflow-hidden rounded-md border bg-muted/40">
        {visible.map((s, i) => {
          const pct = widths[i];
          const left = x;
          x += pct;
          return (
            <div
              key={`${s.dim}-${s.copy}`}
              className="absolute inset-y-0 border-r border-[#0a0a1a] transition-all duration-500"
              style={{ left: `${left}%`, width: `${pct}%`, background: DIM_COLORS[s.dim] }}
              title={`${DIM_NAMES[s.dim]} = ${formatBigInt(MONSTER_DIMS[s.dim])}`}
            >
              {pct > 9 && (
                <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-semibold text-[#0a0a1a]">
                  {formatBigInt(MONSTER_DIMS[s.dim])}
                </span>
              )}
              {i === visible.length - 1 && !done && <span className="absolute inset-0 animate-pulse bg-white/30" />}
            </div>
          );
        })}
      </div>
      <div className="mt-1 font-mono text-[11px] leading-relaxed text-muted-foreground">
        {formatBigInt(coefficient)} ={' '}
        {multiplicities
          .map((m, d) => (m === 0 ? null : `${m > 1 ? `${m}·` : ''}${formatBigInt(MONSTER_DIMS[d])}`))
          .filter(Boolean)
          .join(' + ')}
      </div>
    </div>
  );
}

/**
 * The coefficients of j − 744, built up from dimensions of irreducible
 * representations of the Monster, one representation at a time.
 */
export function MoonshineStack() {
  const rows = MOONSHINE_ROWS;
  const counts = rows.map((r) => segmentsOf(r.multiplicities).length);
  const totalSegs = counts.reduce((a, b) => a + b, 0);
  const [step, setStep] = useState(0);
  const [showImpostor, setShowImpostor] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const play = () => {
    if (timer.current) clearInterval(timer.current);
    setStep(0);
    timer.current = setInterval(() => {
      setStep((s) => {
        if (s + 1 >= totalSegs && timer.current) clearInterval(timer.current);
        return Math.min(totalSegs, s + 1);
      });
    }, SEG_MS);
  };
  useEffect(() => {
    play();
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let before = 0;
  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="rounded-lg bg-[#0a0a1a] p-3 font-mono text-xs leading-relaxed text-white/85 sm:text-sm">
          j(τ) = q⁻¹ + 744 + <span style={{ color: DIM_COLORS[1] }}>{formatBigInt(J[2])}</span> q +{' '}
          <span style={{ color: DIM_COLORS[2] }}>{formatBigInt(J[3])}</span> q² +{' '}
          <span style={{ color: DIM_COLORS[3] }}>{formatBigInt(J[4])}</span> q³ +{' '}
          <span style={{ color: DIM_COLORS[5] }}>{formatBigInt(J[5])}</span> q⁴ + …
        </div>
        {rows.map((r, i) => {
          const shown = Math.max(0, Math.min(counts[i], step - before));
          before += counts[i];
          return <StackRow key={r.n} n={r.n} coefficient={r.coefficient} multiplicities={r.multiplicities} shown={shown} />;
        })}
        {showImpostor && (
          <StackRow
            n={4}
            coefficient={MOONSHINE_ROWS[3].coefficient}
            multiplicities={C4_IMPOSTOR.multiplicities}
            shown={99}
            impostor
          />
        )}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {MONSTER_DIMS.slice(0, 6).map((d, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border" style={{ background: DIM_COLORS[i] }} />
              {DIM_NAMES[i]} = {formatBigInt(d)}
            </span>
          ))}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={play}>
            Stack again
          </ActionButton>
          <ActionButton onClick={() => setStep(totalSegs)}>Show all</ActionButton>
          <ToggleButton pressed={showImpostor} onPressedChange={setShowImpostor}>
            A second way to make q⁴
          </ToggleButton>
        </div>
        <DemoCallout>
          {showImpostor ? (
            <>
              {formatBigInt(decompositionSum(C4_IMPOSTOR))} = 3·1 + 3·196,883 + 21,296,876 + 2·842,609,326 + 18,538,750,076
              adds up too. Dimensions alone cannot tell the two apart. What decides it is how other elements of the Monster
              act: the traces of an element g on each graded piece are the coefficients of its own McKay–Thompson series
              T<sub>g</sub>, and only the first decomposition fits all 194 of them.
            </>
          ) : (
            <>
              Each coefficient of j − 744 is the dimension of a piece of one infinite-dimensional representation of the
              Monster, so it splits into irreducible pieces. The trivial representation, 1, is the sliver at the right.
              McKay noticed the first line in 1978; Thompson checked the next ones.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Coefficients computed exactly from E₄³/Δ. Dimensions are the first irreducible degrees of the Monster from the
          ATLAS of Finite Groups. Every sum on this card is checked in the test suite.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
