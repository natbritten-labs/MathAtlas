'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { countExponentSolutions } from '@/lib/diophantine/approx';
import { NUMBERS, numberCF, numberValue, type NumberId } from '@/lib/diophantine/numbers';
import { coefficientNorm, ridoutThreshold, rothLog2TExact, rothThreshold, subspaceThreshold, tripleLog10 } from '@/lib/diophantine/status';
import { Frac, NumberPicker } from '../shared/NumberPicker';
import { INK, superscript } from '../shared/canvas';

/**
 * EffectiveRoth.lean, read with numbers in it. Pick an algebraic number and ε = 1/(n+1); the proved
 * threshold beyond which |α − x/y| > y^(−2−ε) always holds is computed from the Lean definition, and
 * a live search finds the actual exceptions out to 10^L. The two are set side by side on a scale of
 * log₁₀ log₁₀ log₁₀, the only scale on which both fit.
 */

const OPTIONS: readonly NumberId[] = ['cbrt2', 'cbrt3', 'plastic', 'root4of2', 'sqrt2'];
const AXIS_MAX = 32;
/** Enough digits to judge convergents out to 10⁴⁰⁰, computed once per number. */
const DIGITS = 840;

function sci(x: number): string {
  if (!Number.isFinite(x)) return '∞';
  if (Math.abs(x) < 1e6) return x.toFixed(x < 10 ? 2 : 0);
  const e = Math.floor(Math.log10(x));
  return `${(x / 10 ** e).toFixed(2)} × 10${superscript(e)}`;
}

export function ReadingTheClaim() {
  const [id, setId] = useState<NumberId>('cbrt2');
  const [n, setN] = useState(0);
  const [L, setL] = useState(100);
  const info = NUMBERS[id];
  const d = info.degree ?? 2;
  const poly = info.poly ?? [0, 1];
  const norm = coefficientNorm(poly);
  const eps = 1 / (n + 1);
  const mu = 2 + eps;

  const roth = rothThreshold(d, n, norm);
  const log2T = rothLog2TExact(d, n);
  const ridout = ridoutThreshold(d, n);
  const subspace = subspaceThreshold(2, 2, d, n);

  const search = useMemo(() => {
    return countExponentSolutions(numberValue(id, DIGITS), numberCF(id, DIGITS), mu, L);
  }, [id, mu, L]);
  const largest = search.solutions[search.solutions.length - 1];

  // Positions on the triple-log axis.
  const rows: { label: string; value: string; x: number; colour: string; off?: boolean }[] = [
    {
      label: 'largest exception found',
      value: largest ? `q has ${Math.floor(largest.log10q) + 1} digit${Math.floor(largest.log10q) === 0 ? '' : 's'}` : 'none found',
      x: largest ? tripleLog10(largest.log10q) : -1,
      colour: INK.convergent,
    },
    { label: 'how far the search went', value: `q up to 10${superscript(Math.round(L))}`, x: tripleLog10(L), colour: INK.target },
    { label: 'atoms in the observable universe', value: 'about 10⁸⁰', x: tripleLog10(80), colour: INK.muted },
    {
      label: 'the Roth threshold in the statement',
      value: `log₁₀ log₁₀ y ≥ ${sci(roth.log10Digits)}`,
      x: Math.log10(roth.log10Digits),
      colour: INK.claim,
    },
  ];

  return (
    <DemoFrame>
      <div className="space-y-4 p-4">
        <div className="rounded-lg border bg-muted/30 p-3 font-mono text-xs leading-relaxed text-foreground/90 break-words">
          T(d, n) = 2<sup>2⁶⁴·(n+1)⁶·(⌊log₂(d(n+1))⌋ + 2)⁵</sup> · if log y ≥ T·(1 + log‖f‖₁) then |α − x/y| &gt; y<sup>−2 − 1/(n+1)</sup>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${info.label}, d = ${d}`} label="the number and its degree" />
          <DemoStat value={`ε = 1/${n + 1}`} label={`exponent μ = ${mu.toFixed(3)}`} />
          <DemoStat value={`2⁶⁴ × ${(log2T / BigInt(2) ** BigInt(64)).toLocaleString('en-US')}`} label="log₂ T, exactly" tone="cyan" />
          <DemoStat value={search.solutions.length} label={`exceptions with q ≤ 10${superscript(Math.round(L))}`} tone="teal" />
        </div>

        <div className="space-y-2" role="img" aria-label="Sizes on a log log log scale">
          {rows.map((r) => {
            const pct = Math.max(1, Math.min(100, ((r.x + 1) / (AXIS_MAX + 1)) * 100));
            return (
              <div key={r.label} className="text-xs">
                <div className="flex flex-wrap justify-between gap-x-3 text-muted-foreground">
                  <span>{r.label}</span>
                  <span className="font-mono text-foreground/90">{r.value}</span>
                </div>
                <div className="mt-1 h-2.5 w-full rounded bg-muted/40">
                  <div className="h-2.5 rounded" style={{ width: `${pct}%`, backgroundColor: r.colour }} />
                </div>
              </div>
            );
          })}
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>log₁₀ log₁₀ log₁₀ of the size: below 0</span>
            <span>{AXIS_MAX}</span>
          </div>
        </div>

        {search.solutions.length > 0 && (
          <div className="text-xs text-muted-foreground">
            Exceptions found:{' '}
            {search.solutions.slice(-6).map((s, i) => (
              <span key={`${s.p}/${s.q}`}>
                {i > 0 && ', '}
                <Frac p={s.p} q={s.q} className="text-foreground/90" /> (exponent {s.exponent.toFixed(3)})
              </span>
            ))}
            {search.solutions.length > 6 && ' and smaller ones'}
          </div>
        )}
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="n, with ε = 1/(n + 1)" min={0} max={9} value={n} displayValue={`n = ${n}`} onValueChange={(v) => setN(Math.round(v))} />
        <LabeledSlider label="search out to q = 10^L" min={10} max={400} step={10} value={L} displayValue={`L = ${L}`} onValueChange={setL} />
        <ClaimCallout found={search.solutions.length} largestDigits={largest ? Math.floor(largest.log10q) + 1 : 0} L={L} complete={search.complete} eps={eps} />
        <DemoNote>
          The bounds in the other two statements are larger still: EffectiveRidout.lean’s constant C(d, t) has log₂ log₂ log₂ C ≈ {ridout.log2log2log2C.toFixed(1)} for
          this d and t = n, and EffectiveSubspace.lean’s bound for two variables and two forms has log₁₀ log₂ ≈ {subspace.log10log2.toFixed(1)}. The
          search finds every exception with q ≤ 10<sup>L</sup>: below 2<sup>1/ε</sup> every q is tried, and above it only convergents can qualify (Legendre). The
          formula is transcribed from the statements published on 7 December 2026. The Lean proof followed on 12 December and passed independent checks; it is not yet refereed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function ClaimCallout({ found, largestDigits, L, complete, eps }: { found: number; largestDigits: number; L: number; complete: boolean; eps: number }) {
  if (!complete) {
    return <DemoCallout>The search ran out of precision before 10{superscript(L)}; the count is a lower bound.</DemoCallout>;
  }
  if (found === 0) {
    return (
      <DemoCallout tone="teal">
        No fraction beats q<sup>−2−{eps === 1 ? '1' : eps.toFixed(2)}</sup> at all out to 10{superscript(L)}. Roth already said there are only finitely many; an effective
        version says where to stop looking, so that in principle a search could be declared complete for ever.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="cyan">
      {found} exception{found === 1 ? '' : 's'}, the largest with {largestDigits} digit{largestDigits === 1 ? '' : 's'}, and nothing more out to 10{superscript(L)}. Roth’s proof cannot say there
      is nothing beyond. The effective version says there is nothing beyond its threshold, but that threshold is a number whose digit count
      itself has more than a billion trillion digits: it settles the question in principle, and no computer could finish the search.
    </DemoCallout>
  );
}
