'use client';

import React, { useMemo } from 'react';
import { fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { factorial, formatCount, leibnizTerms, type LeibnizTerm } from '@/lib/linear-algebra/determinants';
import { INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { useStepper } from './stepper';

/**
 * The Leibniz formula, term by term: every way to pick one entry from each row with no two in the
 * same column (a placement of n rooks that do not attack each other), multiplied together, with the
 * sign of the permutation (+ for an even number of inversions, − for odd). Stepped through for n ≤ 4;
 * for larger n there are too many terms to show, so they are counted (and summed anyway).
 */

const BEAT = 1.1;
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (i: number) => String(i).replace(/\d/g, (d) => SUB[Number(d)]);
const paren = (x: number) => (x < 0 ? `(${fmt(x, 3)})` : fmt(x, 3));
const signColour = (s: number) => (s < 0 ? INK.negative : INK.positive);

/** A matrix in brackets with the rook placement of one term ringed and tinted. */
function RookMatrix({ matrix, term }: { matrix: Matrix; term: LeibnizTerm | null }) {
  const colour = term ? signColour(term.sign) : undefined;
  return (
    <div className="max-w-full overflow-x-auto">
      <div
        className="inline-flex items-stretch font-mono text-base text-slate-200"
        role="img"
        aria-label={term ? `The matrix with the entries of this term marked: ${term.perm.map((c, i) => `row ${i + 1} column ${c + 1}`).join(', ')}` : 'The matrix'}
      >
        <span aria-hidden className="w-1.5 rounded-l border-y-2 border-l-2 border-slate-400" />
        <table className="border-collapse">
          <tbody>
            {matrix.map((row, i) => (
              <tr key={i}>
                {row.map((x, j) => {
                  const on = term?.perm[i] === j;
                  return (
                    <td
                      key={j}
                      className="px-2.5 py-1 text-right tabular-nums"
                      style={on ? { color: colour, outline: `2px solid ${colour}`, outlineOffset: -2, borderRadius: 4, background: 'rgba(255,255,255,0.06)' } : { opacity: term ? 0.45 : 1 }}
                    >
                      {fmt(x, 3)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <span aria-hidden className="w-1.5 rounded-r border-y-2 border-r-2 border-slate-400" />
      </div>
    </div>
  );
}

function termText(t: LeibnizTerm): string {
  const names = t.perm.map((c, i) => `a${sub(i + 1)}${sub(c + 1)}`).join('');
  return `${t.sign < 0 ? '−' : '+'} ${names} = ${t.sign < 0 ? '−' : '+'}${t.factors.map(paren).join('·')} = ${fmt(t.sign * t.product, 3)}`;
}

function Stepper({ matrix, terms }: { matrix: Matrix; terms: LeibnizTerm[] }) {
  const total = terms.length;
  const { k, running, toggle, step, reset } = useStepper(total, BEAT);
  const current = k > 0 ? terms[k - 1] : null;
  const sum = terms.slice(0, k).reduce((s, t) => s + t.sign * t.product, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start gap-4">
        <RookMatrix matrix={matrix} term={current} />
        <div className="min-h-[4.5rem] min-w-0 flex-1 space-y-1 text-sm" aria-live="polite">
          {current ? (
            <>
              <div className="text-slate-300">
                Term {k} of {total}: columns ({current.perm.map((c) => c + 1).join(', ')}) for rows 1 to {matrix.length}.{' '}
                {current.inversions} inversion{current.inversions === 1 ? '' : 's'} (pairs out of order), so the sign is{' '}
                <span style={{ color: signColour(current.sign) }}>{current.sign < 0 ? 'minus' : 'plus'}</span>.
              </div>
              <div className="font-mono" style={{ color: signColour(current.sign) }}>
                {termText(current)}
              </div>
            </>
          ) : (
            <div className="text-muted-foreground">Press Play or Step: each term picks one entry in every row and every column, like rooks that cannot attack each other.</div>
          )}
          <div className="font-mono text-xs text-slate-300">
            Running total: <span style={{ color: k >= total ? INK.projection : INK.text }}>{fmt(sum, 3)}</span>
            {k >= total && ' = det A'}
          </div>
        </div>
      </div>
      <div className="max-h-[220px] overflow-auto rounded border border-slate-800 p-2 font-mono text-xs leading-relaxed">
        {terms.map((t, i) => (
          <div key={t.perm.join('')} style={{ color: signColour(t.sign), opacity: i < k ? 1 : 0.25 }}>
            {termText(t)}
          </div>
        ))}
      </div>
      <SimButtons running={running} onToggle={toggle} onStep={step} onReset={reset} />
    </div>
  );
}

export function LeibnizPanel({ matrix }: { matrix: Matrix }) {
  const n = matrix.length;
  const terms = useMemo(() => leibnizTerms(matrix), [matrix]);
  const total = terms ? terms.reduce((s, t) => s + t.sign * t.product, 0) : null;
  const zeroTerms = terms ? terms.filter((t) => t.product === 0).length : 0;

  return (
    <div className="space-y-3 rounded-lg border border-slate-700 p-3" style={{ background: INK.background }}>
      <div className="text-xs text-muted-foreground">
        det A = Σ sgn(σ) a<sub>1σ(1)</sub>a<sub>2σ(2)</sub>⋯a<sub>nσ(n)</sub>, a sum over all n! orderings σ of the columns.
      </div>
      {terms && n <= 4 ? (
        <Stepper matrix={matrix} terms={terms} />
      ) : (
        <div className="space-y-2 text-sm text-slate-300">
          <p>
            For n = {n} there are {n}! = <span className="font-mono text-rose-300">{formatCount(factorial(n))}</span> terms, each a product of {n} entries: too many to
            step through. {zeroTerms > 0 && `${formatCount(zeroTerms)} of them contain a zero entry and vanish. `}
          </p>
          <p>
            Their signed sum, computed anyway: det A = <span className="font-mono text-emerald-300">{total === null ? '—' : fmt(total, 0)}</span>. Choose n = 3 to see
            the six terms one at a time.
          </p>
        </div>
      )}
    </div>
  );
}
