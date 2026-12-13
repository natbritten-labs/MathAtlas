'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { checkSumFormula, formatExpPoly, formatRational, parseExpression } from '@/lib/proofs/inductionAlgebra';
import { SUM_PRESETS } from '@/lib/proofs/induction';
import { INK } from '../shared/palette';

/**
 * State a summation formula, f(a) + f(a + 1) + … + f(n) = g(n), and the page checks it by
 * induction: the base case exactly, and the inductive step g(k) + f(k + 1) = g(k + 1) as an
 * identity between formulas in k (polynomials and exponentials), not on samples. When both hold
 * it writes out the proof; when one fails it shows where.
 */

const OPTIONS = [...SUM_PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: 'custom', label: 'your own' }];

const inputClass = 'w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground';

function Mark({ ok }: { ok: boolean }) {
  return <span style={{ color: ok ? INK.holds : INK.fails }}>{ok ? '✓' : '✗'}</span>;
}

export function InductionChecker() {
  const [preset, setPreset] = useState('naturals');
  const [summand, setSummand] = useState(SUM_PRESETS[0].summand);
  const [closed, setClosed] = useState(SUM_PRESETS[0].closed);
  const [start, setStart] = useState(SUM_PRESETS[0].start);

  const choose = (id: string) => {
    setPreset(id);
    const p = SUM_PRESETS.find((q) => q.id === id);
    if (p) {
      setSummand(p.summand);
      setClosed(p.closed);
      setStart(p.start);
    }
  };

  const f = useMemo(() => parseExpression(summand), [summand]);
  const g = useMemo(() => parseExpression(closed), [closed]);
  const check = useMemo(() => (f.ok && g.ok ? checkSumFormula(f.expr, g.expr, start) : null), [f, g, start]);
  const note = SUM_PRESETS.find((p) => p.id === preset)?.note;
  const fv = f.ok && f.variable ? f.variable : 'i';
  const gv = g.ok && g.variable ? g.variable : 'n';
  const fText = f.ok ? formatExpPoly(f.expr, fv) : '';
  const gText = g.ok ? formatExpPoly(g.expr, 'n') : '';

  let tone: 'emerald' | 'rose' | 'amber' | undefined;
  if (check) tone = check.baseHolds && check.stepHolds ? 'emerald' : check.baseHolds || check.stepHolds ? 'amber' : 'rose';

  return (
    <DemoFrame>
      <div className="space-y-3 p-4 text-sm" style={{ background: INK.background, color: INK.text }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs" style={{ color: INK.dim }}>
              Each term f({fv})
            </span>
            <input
              className={inputClass}
              value={summand}
              spellCheck={false}
              aria-label="Each term of the sum"
              onChange={(e) => {
                setPreset('custom');
                setSummand(e.target.value);
              }}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs" style={{ color: INK.dim }}>
              Claimed total g({gv})
            </span>
            <input
              className={inputClass}
              value={closed}
              spellCheck={false}
              aria-label="Claimed total"
              onChange={(e) => {
                setPreset('custom');
                setClosed(e.target.value);
              }}
            />
          </label>
        </div>
        {!f.ok && <p style={{ color: INK.fails }}>Each term: {f.error}.</p>}
        {!g.ok && <p style={{ color: INK.fails }}>Claimed total: {g.error}.</p>}
        {check && (
          <div className="space-y-3">
            <p className="text-center font-serif text-base [overflow-wrap:anywhere]">
              P(n): <MathText>{`f(${start}) + … + f(n) = ${gText}`}</MathText>
              <span style={{ color: INK.dim }}>, where f({fv}) = </span>
              <MathText>{fText}</MathText>
            </p>
            <div className="rounded-md p-3" style={{ background: INK.panel }}>
              <p className="font-semibold" style={{ color: INK.object }}>
                Base case, n = {start} <Mark ok={check.baseHolds} />
              </p>
              <p className="[overflow-wrap:anywhere]">
                The sum has one term, f({start}) = {formatRational(check.baseRight)}, and g({start}) = {formatRational(check.baseLeft)}.{' '}
                {check.baseHolds ? 'They agree.' : 'They differ, so P(' + start + ') is false.'}
              </p>
            </div>
            <div className="rounded-md p-3" style={{ background: INK.panel }}>
              <p className="font-semibold" style={{ color: INK.step }}>
                Inductive step, k → k + 1 <Mark ok={check.stepHolds} />
              </p>
              <p className="[overflow-wrap:anywhere]">
                Assume P(k). Then f({start}) + … + f(k + 1) = g(k) + f(k + 1) = <MathText>{formatExpPoly(check.stepLeft)}</MathText>.
              </p>
              <p className="[overflow-wrap:anywhere]">
                The claim needs g(k + 1) = <MathText>{formatExpPoly(check.stepRight)}</MathText>.
              </p>
              <p className="[overflow-wrap:anywhere]" style={{ color: check.stepHolds ? INK.holds : INK.fails }}>
                {check.stepHolds ? (
                  'The two are the same formula, term by term, so the step holds for every k.'
                ) : (
                  <>
                    They differ by <MathText>{formatExpPoly(check.residual)}</MathText>
                    {check.stepZeros.length
                      ? `, which happens to be zero at k = ${check.stepZeros.slice(0, 6).join(', ')}${check.stepZeros.length > 6 ? ', …' : ''} but not for every k.`
                      : ', which is not zero, so P(k) does not give P(k + 1).'}
                  </>
                )}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr style={{ color: INK.dim }}>
                    <th className="pr-3">n</th>
                    <th className="pr-3">f({start}) + … + f(n)</th>
                    <th className="pr-3">g(n)</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {check.rows.map((r) => (
                    <tr key={r.n}>
                      <td className="pr-3">{r.n}</td>
                      <td className="max-w-[10rem] pr-3 [overflow-wrap:anywhere]">{formatRational(r.sum)}</td>
                      <td className="max-w-[10rem] pr-3 [overflow-wrap:anywhere]">{formatRational(r.closed)}</td>
                      <td>
                        <Mark ok={r.equal} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Formula" options={OPTIONS} value={preset} onValueChange={choose} />
        <LabeledSlider label="First index a" value={start} min={0} max={3} onValueChange={setStart} />
        <DemoCallout tone={tone}>
          {!check ? (
            'Fix the formula above to check it. Use the variable i (or n), numbers, + − * / ^ and brackets, as in n(n+1)/2 or 2^(n+1) − 1.'
          ) : check.baseHolds && check.stepHolds ? (
            <>
              Both parts hold, so the formula is proved for every n ≥ {start}. Written out: P({start}) is true because both sides equal {formatRational(check.baseLeft)}. If P(k)
              holds for some k ≥ {start}, adding f(k + 1) to both sides gives the sum up to k + 1 on the left and g(k) + f(k + 1) on the right, which simplifies to
              g(k + 1). So P(k + 1) holds, and by induction P(n) holds for all n ≥ {start}. {note ?? ''}
            </>
          ) : check.stepHolds ? (
            <>
              The step is perfect, and the formula is still false: the base case fails, so every n inherits the same error from n = {start}. A valid step only carries truth
              forward; it cannot create it. {note ?? ''}
            </>
          ) : check.baseHolds ? (
            <>
              The base case holds{check.firstFailure !== null ? ` but the formula breaks at n = ${check.firstFailure}` : ''}: the step fails, so nothing carries P from one n to
              the next.{check.stepZeros.length ? ' The step happens to hold at a few k, which is why the first rows of the table agree; it is not an identity, so it proves nothing.' : ''}{' '}
              {note ?? ''}
            </>
          ) : (
            <>Neither the base case nor the step holds. Compare the two columns of the table to find a better formula for the total.</>
          )}
        </DemoCallout>
        <DemoNote>
          The step is checked exactly: both sides are expanded as sums of terms c·kʲ·bᵏ with rational coefficients, and two such formulas agree for every whole number k
          only when their coefficients agree. Polynomials up to degree 12 and exponentials such as <code>3^n</code> are accepted; anything else is refused with a reason.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
