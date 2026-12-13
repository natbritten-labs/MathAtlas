'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CONDITIONS, checkForms, findCondition } from '@/lib/proofs/quantifiers';
import { INK } from '../shared/palette';

/**
 * Compose “for every integer n, if P(n) then Q(n)”. The page writes out its converse, inverse,
 * contrapositive and negation, and checks each on every integer in a window, listing the n that
 * break it.
 */

const OPTIONS = CONDITIONS.map((c) => ({ value: c.id, label: c.text }));
const SHOW = 8;
const int = (n: number) => String(n).replace('-', '−');

export function StatementForms() {
  const [pId, setP] = useState('square-even');
  const [qId, setQ] = useState('even');
  const [radius, setRadius] = useState(50);
  const p = findCondition(pId);
  const q = findCondition(qId);
  const forms = useMemo(() => checkForms(p, q, radius), [p, q, radius]);
  const [statement, converse] = forms;
  const statementFails = statement.cases.length > 0;
  const converseFails = converse.cases.length > 0;

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        {forms.map((f) => {
          const isForall = f.id !== 'negation';
          const bad = isForall ? f.cases.length > 0 : f.cases.length === 0;
          const pairColour = f.id === 'statement' || f.id === 'contrapositive' || f.id === 'negation' ? INK.object : INK.second;
          return (
            <div key={f.id} className="rounded-md border p-2" style={{ borderColor: pairColour, borderLeftWidth: 4 }}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-sm font-semibold" style={{ color: pairColour }}>
                  {f.name} <span className="font-mono font-normal" style={{ color: INK.dim }}>{f.shape}</span>
                </span>
                <span className="text-xs font-semibold" style={{ color: bad ? INK.fails : INK.holds }}>
                  {f.verdict}
                </span>
              </div>
              <p className="text-sm">{f.text}</p>
              {f.cases.length > 0 && (
                <p className="font-mono text-xs [overflow-wrap:anywhere]" style={{ color: isForall ? INK.fails : INK.holds }}>
                  {isForall ? 'fails at' : 'witnesses'} n = {f.cases.slice(0, SHOW).map(int).join(', ')}
                  {f.cases.length > SHOW ? `, … (${f.cases.length} in all)` : ''}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <DemoControls>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">If… (P)</p>
          <OptionGroup aria-label="Hypothesis P" options={OPTIONS} value={pId} onValueChange={setP} />
        </div>
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">then… (Q)</p>
          <OptionGroup aria-label="Conclusion Q" options={OPTIONS} value={qId} onValueChange={setQ} />
        </div>
        <LabeledSlider label="Check every n from −r to r; r =" value={radius} min={5} max={2000} step={5} onValueChange={(v) => setRadius(Math.round(v))} />
        <DemoCallout tone={statementFails ? 'rose' : undefined}>
          {pId === qId ? (
            <>P and Q are the same condition, so all four implications say “if P then P”, which is always true. Pick a different conclusion.</>
          ) : statementFails ? (
            <>
              The statement fails at n = {int(statement.cases[0])}, and so does its contrapositive, at exactly the same n: a statement and its contrapositive are true or
              false together. A single counterexample settles a “for every” claim, and it is also a witness for the negation, “there is an n with P and not Q”.
            </>
          ) : converseFails ? (
            <>
              No counterexample to the statement between −{radius} and {radius}, but the converse fails at n = {int(converse.cases[0])}. A statement and its converse are
              different claims; the converse and the inverse fail together. Checking a window proves nothing about all integers: a proof of the statement is still
              needed, and proving the contrapositive is often the easiest way.
            </>
          ) : (
            <>
              Neither the statement nor its converse fails between −{radius} and {radius}. If both are true, P and Q are equivalent: “P if and only if Q”. The window
              cannot show this by itself; it takes a proof of each direction.
              {[pId, qId].sort().join() === 'even,square-even' && (
                <>
                  {' '}
                  For “n² is even” and “n is even” both directions have short proofs; see{' '}
                  <Link href="/proof-techniques/proof-by-contrapositive" className="text-module hover:underline">
                    Proof by Contrapositive
                  </Link>
                  .
                </>
              )}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Teal frames: the statement, its contrapositive and its negation, which share their counterexamples. Amber frames: the converse and the inverse, which are
          contrapositives of each other. Every n in the window is tested.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
