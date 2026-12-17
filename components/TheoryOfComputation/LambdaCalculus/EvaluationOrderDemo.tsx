'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { alphaEqual, describeValue, LambdaError, normalise, parseLambda, show, type NormaliseResult } from '@/lib/computation/lambda';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';

/**
 * Normal order (leftmost outermost redex first) against applicative order (arguments first), on
 * the same terms. Normal order finds a normal form whenever one exists (the standardisation
 * theorem); applicative order can loop on an argument that is never used, as in K 1 Ω, but can
 * also save work by reducing an argument once before it is copied. When both finish, the
 * Church–Rosser theorem says they agree, and the demo checks it.
 */

const EXAMPLES = [
  { id: 'k', term: 'K 1 OMEGA', note: 'K throws its second argument away. Normal order never touches Ω; applicative order tries to reduce Ω first and never stops.' },
  { id: 'double', term: '(λx.PLUS x x) (MULT 2 3)', note: 'The argument is used twice. Applicative order reduces MULT 2 3 once, then copies the answer; normal order copies the unreduced argument and reduces both copies.' },
  { id: 'mult', term: 'MULT 3 3', note: 'Both orders get there, by different routes and in different numbers of steps.' },
  { id: 'fact', term: 'FACT 2', note: 'Y unfolds for ever under applicative order, which reduces Y g before ever applying it. Normal order applies first and stops when the recursion bottoms out.' },
  { id: 'pow', term: 'POW 2 3', note: 'Exponentiation: e b applies b e times.' },
  { id: 'pred', term: 'PRED 2', note: 'Kleene’s predecessor, which builds pairs to count down.' },
] as const;

const CAP = 4000;
/** Applicative order on Y-terms grows without bound; a modest size cap keeps typing responsive. */
const SIZE_CAP = 1200;

function parse(text: string) {
  try {
    return { term: parseLambda(text), error: null };
  } catch (e) {
    return { term: null, error: e instanceof LambdaError ? `${e.message} (at character ${e.position + 1})` : 'could not read that term' };
  }
}

const outcome = (r: NormaliseResult) => (r.stop === 'normal' ? `${r.steps} steps` : r.stop === 'steps' ? `no normal form in ${CAP.toLocaleString('en-US')} steps` : 'term grew too large');

export function EvaluationOrderDemo() {
  const [id, setId] = useState<string>('k');
  const [text, setText] = useState<string>(EXAMPLES[0].term);
  const example = EXAMPLES.find((e) => e.id === id && e.term === text);
  const { term, error } = useMemo(() => parse(text), [text]);
  const results = useMemo(() => (term ? { normal: normalise(term, 'normal', CAP, SIZE_CAP), applicative: normalise(term, 'applicative', CAP, SIZE_CAP) } : null), [term]);
  const table = useMemo(
    () =>
      EXAMPLES.map((e) => {
        const t = parseLambda(e.term);
        return { id: e.id, term: e.term, normal: normalise(t, 'normal', CAP, SIZE_CAP), applicative: normalise(t, 'applicative', CAP, SIZE_CAP) };
      }),
    [],
  );
  const rows = example ? table : results ? [...table, { id: 'yours', term: text, ...results }] : table;
  const maxSteps = Math.max(1, ...rows.flatMap((r) => [r.normal, r.applicative].filter((x) => x.stop === 'normal').map((x) => x.steps)));

  let callout: string;
  let tone: 'teal' | 'emerald' | 'orange' | 'rose' = 'teal';
  if (!results) {
    callout = 'Fix the term to compare the two orders.';
    tone = 'rose';
  } else {
    const { normal, applicative } = results;
    const both = normal.stop === 'normal' && applicative.stop === 'normal';
    const value = normal.stop === 'normal' ? describeValue(normal.term) : null;
    const lead = example ? `${example.note} ` : '';
    if (both) {
      const same = alphaEqual(normal.term, applicative.term);
      tone = same ? 'emerald' : 'rose';
      callout = `${lead}Normal order: ${normal.steps} steps. Applicative order: ${applicative.steps}. Both reach ${same ? 'the same normal form' : 'different normal forms (which the Church–Rosser theorem rules out)'}${value ? `, ${value}` : ''}.`;
    } else if (normal.stop === 'normal') {
      tone = 'orange';
      callout = `${lead}Normal order reaches ${value ?? 'a normal form'} in ${normal.steps} steps; applicative order ${applicative.stop === 'steps' ? 'is still going after ' + CAP.toLocaleString('en-US') + ' steps' : 'blew up in size'}. When a normal form exists, normal order always finds it.`;
    } else {
      tone = 'orange';
      callout = `${lead}Neither order reached a normal form within the limits. If normal order does not find one, there is none to find.`;
    }
  }

  return (
    <DemoFrame>
      <div className="overflow-x-auto p-3" style={{ background: INK.background, color: INK.text }}>
        <table className="w-full text-xs" aria-label="Steps to normal form under each order">
          <thead>
            <tr style={{ color: INK.dim }}>
              <th className="py-1 pr-2 text-left font-normal">term</th>
              <th className="py-1 pr-2 text-left font-normal">normal order</th>
              <th className="py-1 text-left font-normal">applicative order</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const on = r.id === id || (r.id === 'yours' && !example);
              return (
                <tr key={r.id} className="border-t align-top" style={{ borderColor: INK.grid, background: on ? 'rgba(253, 224, 71, 0.08)' : undefined }}>
                  <td className="py-1.5 pr-2 font-mono break-all" style={{ color: on ? INK.current : INK.text, minWidth: 90 }}>
                    {r.term}
                  </td>
                  {[r.normal, r.applicative].map((x, k) => (
                    <td key={k} className="py-1.5 pr-2" style={{ width: '36%' }}>
                      <div className="h-2 rounded" style={{ width: x.stop === 'normal' ? `${Math.max(3, (100 * x.steps) / maxSteps)}%` : '100%', background: x.stop === 'normal' ? (k === 0 ? INK.machine : INK.stack) : INK.reject, opacity: x.stop === 'normal' ? 0.85 : 0.5 }} />
                      <div className="mt-0.5" style={{ color: x.stop === 'normal' ? INK.text : INK.reject }}>
                        {x.stop === 'normal' ? `${x.steps} steps` : x.stop === 'steps' ? 'never stops' : 'blows up'}
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {results && results.normal.stop === 'normal' && (
          <div className="mt-2 truncate font-mono text-xs" style={{ color: INK.dim }}>
            normal form: {show(results.normal.term).slice(0, 200)}
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Example" options={EXAMPLES.map((e) => ({ value: e.id, label: e.term }))} value={id} onValueChange={(v) => { setId(v); setText(EXAMPLES.find((e) => e.id === v)!.term); }} />
        <WordField label="Or type a term" value={text} onChange={setText} error={error} />
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Teal bars: normal order. Violet bars: applicative order. Rose: no normal form within {CAP.toLocaleString('en-US')} steps (or the term grew too large). Your term: {results ? `${outcome(results.normal)} / ${outcome(results.applicative)}` : '–'}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
