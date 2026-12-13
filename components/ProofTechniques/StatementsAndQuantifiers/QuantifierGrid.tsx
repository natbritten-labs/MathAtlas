'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  type QuantifiedStatement,
  type Quantifier,
  type Variable,
  RELATIONS,
  evaluateStatement,
  findRelation,
  formatStatement,
  negateStatement,
  quantifierNegationSteps,
} from '@/lib/proofs/quantifiers';
import { INK } from '../shared/palette';

/**
 * Two quantifiers over {0, 1, …, m − 1}. The grid shows where the relation holds; the page
 * evaluates the statement exactly, marks the witnesses that make it true or the counterexample
 * that makes it false, and pushes the negation through the quantifiers step by step.
 */

const ORDERS: { value: string; label: string; q: [[Quantifier, Variable], [Quantifier, Variable]] }[] = [
  { value: 'AxEy', label: '∀x ∃y', q: [['forall', 'x'], ['exists', 'y']] },
  { value: 'EyAx', label: '∃y ∀x', q: [['exists', 'y'], ['forall', 'x']] },
  { value: 'ExAy', label: '∃x ∀y', q: [['exists', 'x'], ['forall', 'y']] },
  { value: 'AyEx', label: '∀y ∃x', q: [['forall', 'y'], ['exists', 'x']] },
  { value: 'AxAy', label: '∀x ∀y', q: [['forall', 'x'], ['forall', 'y']] },
  { value: 'ExEy', label: '∃x ∃y', q: [['exists', 'x'], ['exists', 'y']] },
];

const CELL = 26;
const LEFT = 26;
const TOP = 26;

export function QuantifierGrid() {
  const [order, setOrder] = useState('AxEy');
  const [relId, setRel] = useState('sum-zero');
  const [m, setM] = useState(6);
  const [view, setView] = useState<'statement' | 'negation'>('statement');
  const spec = ORDERS.find((o) => o.value === order) ?? ORDERS[0];
  const base: QuantifiedStatement = useMemo(
    () => ({ quantifiers: [{ q: spec.q[0][0], v: spec.q[0][1] }, { q: spec.q[1][0], v: spec.q[1][1] }], relation: findRelation(relId), negatedBody: false }),
    [spec, relId],
  );
  const shown = view === 'statement' ? base : negateStatement(base);
  const result = useMemo(() => evaluateStatement(shown, m), [shown, m]);
  const original = useMemo(() => evaluateStatement(base, m), [base, m]);
  const steps = quantifierNegationSteps(base, m);
  const outer = shown.quantifiers[0];
  const inner = shown.quantifiers[1];
  const size = LEFT + m * CELL + 6;
  const values = Array.from({ length: m }, (_, k) => k);
  const holds = (x: number, y: number) => {
    const h = shown.relation.holds(x, y, m);
    return shown.negatedBody ? !h : h;
  };
  // Map an (outer, inner) pair to grid coordinates (x is the row, y the column).
  const at = (o: number, i: number) => (outer.v === 'x' ? { x: o, y: i } : { x: i, y: o });

  return (
    <DemoFrame>
      <div className="flex justify-center p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${size} ${TOP + m * CELL + 6}`} width="100%" style={{ maxWidth: 420 }} role="img" aria-label={`${formatStatement(shown, m)} is ${result.value ? 'true' : 'false'}.`}>
          <text x={LEFT + (m * CELL) / 2} y={11} fontSize={10} fill={INK.dim} textAnchor="middle">
            y →
          </text>
          <text x={8} y={TOP + (m * CELL) / 2} fontSize={10} fill={INK.dim} textAnchor="middle">
            x
          </text>
          {values.map((k) => (
            <React.Fragment key={k}>
              <text x={LEFT + k * CELL + CELL / 2} y={TOP - 5} fontSize={9} fill={INK.muted} textAnchor="middle">
                {k}
              </text>
              <text x={LEFT - 6} y={TOP + k * CELL + CELL / 2 + 3} fontSize={9} fill={INK.muted} textAnchor="end">
                {k}
              </text>
            </React.Fragment>
          ))}
          {result.decisive !== null && (
            <rect
              x={outer.v === 'x' ? LEFT - 2 : LEFT + result.decisive * CELL - 2}
              y={outer.v === 'x' ? TOP + result.decisive * CELL - 2 : TOP - 2}
              width={outer.v === 'x' ? m * CELL + 4 : CELL + 4}
              height={outer.v === 'x' ? CELL + 4 : m * CELL + 4}
              fill="none"
              stroke={result.value ? INK.holds : INK.fails}
              strokeWidth={2.5}
              rx={4}
            />
          )}
          {values.map((x) =>
            values.map((y) => (
              <rect key={`${x}-${y}`} x={LEFT + y * CELL + 2} y={TOP + x * CELL + 2} width={CELL - 4} height={CELL - 4} rx={3} fill={holds(x, y) ? INK.object : INK.panel} opacity={holds(x, y) ? 0.8 : 1} />
            )),
          )}
          {result.inner.map((r) =>
            r.witness === null ? null : (
              <rect
                key={r.outer}
                x={LEFT + at(r.outer, r.witness).y * CELL + 1}
                y={TOP + at(r.outer, r.witness).x * CELL + 1}
                width={CELL - 2}
                height={CELL - 2}
                rx={4}
                fill="none"
                stroke={INK.highlight}
                strokeWidth={2}
              />
            ),
          )}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Quantifiers" options={ORDERS.map(({ value, label }) => ({ value, label }))} value={order} onValueChange={setOrder} />
        <OptionGroup aria-label="Relation" options={RELATIONS.map((r) => ({ value: r.id, label: r.text(m) }))} value={relId} onValueChange={setRel} />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Domain {0, 1, …, m − 1}; m =" value={m} min={2} max={12} onValueChange={(v) => setM(Math.round(v))} />
          <OptionGroup
            aria-label="Show"
            options={[
              { value: 'statement', label: 'The statement' },
              { value: 'negation', label: 'Its negation' },
            ]}
            value={view}
            onValueChange={setView}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DemoStat value={formatStatement(shown, m)} label="Shown on the grid (teal cells: where the relation holds)" />
          <DemoStat value={result.value ? 'true' : 'false'} label="Value, checked on every cell" tone={result.value ? 'emerald' : undefined} alarming={!result.value} />
        </div>
        <ol className="space-y-0.5 rounded-md border p-2 text-xs">
          {steps.map((s, i) => (
            <li key={i} className="flex flex-wrap gap-x-3">
              <span className="font-mono text-foreground">{i ? '≡ ' : ''}{s.text}</span>
              <span className="text-muted-foreground">{s.law}</span>
            </li>
          ))}
        </ol>
        <DemoCallout tone={result.value ? 'emerald' : 'rose'}>
          {inner.q === 'exists' && outer.q === 'forall' && result.value && (
            <>
              True: every {outer.v} has a partner {inner.v}, outlined in yellow. The partner may change from one {outer.v} to the next; that is all “∀{outer.v} ∃{inner.v}”
              asks. {order === 'AxEy' && relId === 'sum-zero' ? 'Now try ∃y ∀x, which asks for one y that works for every x at once.' : ''}
            </>
          )}
          {inner.q === 'exists' && outer.q === 'forall' && !result.value && (
            <>
              False: {outer.v} = {result.decisive} has no partner, so its {outer.v === 'x' ? 'row' : 'column'} (outlined in rose) is a counterexample. That one value
              is all a disproof needs, and it is exactly the witness for the negation {formatStatement(negateStatement(shown), m)}.
            </>
          )}
          {outer.q === 'exists' && inner.q === 'forall' && result.value && (
            <>
              True: {outer.v} = {result.decisive} works against every {inner.v} at once (its {outer.v === 'x' ? 'row' : 'column'} is all teal, outlined in emerald). “∃
              then ∀” is the stronger claim: it implies the “∀ then ∃” statement with the letters the other way round, but not the reverse.
            </>
          )}
          {outer.q === 'exists' && inner.q === 'forall' && !result.value && (
            <>
              False: no single {outer.v} works for every {inner.v}; each {outer.v === 'x' ? 'row' : 'column'} has a gap, outlined in yellow. Compare with the same
              relation under ∀{inner.v} ∃{outer.v}, where each {inner.v} may have its own partner.
            </>
          )}
          {outer.q === inner.q && (
            <>
              {result.value ? 'True' : 'False'}. With two quantifiers of the same kind the order does not matter: ∀x ∀y says every cell is teal, ∃x ∃y that at least one is.
              {view === 'negation' ? '' : ' Switch to the negation and see the quantifiers flip.'}
            </>
          )}
          {view === 'negation' && (
            <> The negation is {result.value ? 'true' : 'false'}, the statement {original.value ? 'true' : 'false'}: exactly one of them holds, for every choice above.</>
          )}
        </DemoCallout>
        <DemoNote>
          Yellow outlines: for each value of the outer letter, the first value of the inner letter that makes an ∃ true or a ∀ false. The domain is finite, so checking
          every cell is a complete proof here; over all integers it would not be.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
