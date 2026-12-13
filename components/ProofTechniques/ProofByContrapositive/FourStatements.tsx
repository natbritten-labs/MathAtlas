'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PREDICATES, type Relative, fourWay, holds, relatives } from '@/lib/proofs/implications';
import { INK } from '../shared/palette';

/**
 * Pick two statements P and Q about a positive integer n. The page searches n = 1 … N for
 * counterexamples to P → Q, its converse, its inverse and its contrapositive, and shows that the
 * four split into two pairs that always fail together.
 */

const LIMITS = [100, 1_000, 10_000, 100_000];
const STRIP = 60;
const ORDER: { id: Relative; name: string; form: string }[] = [
  { id: 'implication', name: 'Implication', form: 'P → Q' },
  { id: 'contrapositive', name: 'Contrapositive', form: '¬Q → ¬P' },
  { id: 'converse', name: 'Converse', form: 'Q → P' },
  { id: 'inverse', name: 'Inverse', form: '¬P → ¬Q' },
];

const options = PREDICATES.map((p) => ({ value: p.id, label: p.says }));

export function FourStatements() {
  const [p, setP] = useState('sq-even');
  const [q, setQ] = useState('even');
  const [limitIndex, setLimitIndex] = useState(1);
  const limit = LIMITS[limitIndex];
  const P = PREDICATES.find((x) => x.id === p)!;
  const Q = PREDICATES.find((x) => x.id === q)!;
  const result = useMemo(() => fourWay(p, q, limit), [p, q, limit]);
  const words = relatives(P, Q);
  const { cells, counterexamples } = result;
  const forward = counterexamples.implication;
  const backward = counterexamples.converse;

  const cellBox = (x: number, y: number, count: number, title: string, note: string, broken: boolean) => (
    <g>
      <rect x={x} y={y} width={150} height={58} rx={6} fill={INK.panel} stroke={broken && count > 0 ? INK.fails : INK.grid} strokeWidth={broken && count > 0 ? 2 : 1} />
      <text x={x + 75} y={y + 18} fontSize={10} fill={INK.dim} textAnchor="middle">
        {title}
      </text>
      <text x={x + 75} y={y + 38} fontSize={15} fill={broken && count > 0 ? INK.fails : INK.text} textAnchor="middle" fontFamily="monospace">
        {count.toLocaleString('en-US')}
      </text>
      <text x={x + 75} y={y + 52} fontSize={8} fill={broken && count > 0 ? INK.fails : INK.muted} textAnchor="middle">
        {note}
      </text>
    </g>
  );

  const stripColour = (n: number) => {
    const a = holds(p, n);
    const b = holds(q, n);
    if (a && !b) return INK.fails;
    if (!a && b) return INK.second;
    return a ? INK.object : INK.grid;
  };

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 380 222" width="100%" role="img" aria-label={`Counts of n up to ${limit} by whether P and Q hold. ${cells.pNotQ} have P without Q; ${cells.notPQ} have Q without P.`}>
          <text x={110} y={16} fontSize={10} fill={INK.object} textAnchor="middle">
            Q true
          </text>
          <text x={270} y={16} fontSize={10} fill={INK.dim} textAnchor="middle">
            Q false
          </text>
          <text x={14} y={56} fontSize={10} fill={INK.object} textAnchor="middle" transform="rotate(-90 14 56)">
            P true
          </text>
          <text x={14} y={120} fontSize={10} fill={INK.dim} textAnchor="middle" transform="rotate(-90 14 120)">
            P false
          </text>
          {cellBox(35, 24, cells.pq, 'P and Q', 'fits every statement', false)}
          {cellBox(195, 24, cells.pNotQ, 'P, not Q', 'breaks P → Q and ¬Q → ¬P', true)}
          {cellBox(35, 88, cells.notPQ, 'Q, not P', 'breaks Q → P and ¬P → ¬Q', true)}
          {cellBox(195, 88, cells.neither, 'neither', 'fits every statement', false)}
          <text x={8} y={170} fontSize={9} fill={INK.dim}>
            n = 1 … {STRIP}: teal both, rose P without Q, amber Q without P
          </text>
          {Array.from({ length: STRIP }, (_, i) => (
            <rect key={i} x={8 + i * 6.05} y={178} width={5} height={14} rx={1} fill={stripColour(i + 1)}>
              <title>{`n = ${i + 1}`}</title>
            </rect>
          ))}
          {[1, 10, 20, 30, 40, 50, 60].map((t) => (
            <text key={t} x={8 + (t - 1) * 6.05 + 2.5} y={206} fontSize={8} fill={INK.muted} textAnchor="middle">
              {t}
            </text>
          ))}
        </svg>
      </div>
      <DemoControls>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">P (the hypothesis)</p>
          <OptionGroup aria-label="Hypothesis P" options={options} value={p} onValueChange={setP} />
          <p className="text-xs text-muted-foreground">Q (the conclusion)</p>
          <OptionGroup aria-label="Conclusion Q" options={options} value={q} onValueChange={setQ} />
        </div>
        <LabeledSlider label="Search n = 1 … N" value={limitIndex} min={0} max={LIMITS.length - 1} displayValue={`N = ${limit.toLocaleString('en-US')}`} onValueChange={setLimitIndex} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <tbody>
              {ORDER.map(({ id, name, form }) => {
                const ce = counterexamples[id];
                return (
                  <tr key={id} className="border-t border-border/50 align-top">
                    <td className="py-1.5 pr-2 font-medium">
                      {name}
                      <div className="font-mono text-xs text-muted-foreground">{form}</div>
                    </td>
                    <td className="py-1.5 pr-2">{words[id]}</td>
                    <td className="py-1.5 text-xs" data-accent={ce.length ? 'rose' : 'emerald'}>
                      <span className="text-module">{ce.length ? `false: n = ${ce.slice(0, 4).join(', ')}${ce.length > 4 ? ', …' : ''}` : `no counterexample up to ${limit.toLocaleString('en-US')}`}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DemoCallout tone={forward.length ? 'rose' : undefined}>
          {p === q ? (
            <>P and Q are the same statement, so all four say “if P then P” and none can fail. Pick a different Q.</>
          ) : forward.length && backward.length ? (
            <>
              Both pairs break. n = {forward[0]} has P without Q, refuting the implication and its contrapositive together; n = {backward[0]} has Q without P, refuting the converse
              and the inverse together. Neither statement implies the other.
            </>
          ) : forward.length ? (
            <>
              The implication fails at n = {forward[0]}, and the contrapositive fails at the very same n: a counterexample to one is a counterexample to the other, because both
              say “never P without Q”. The converse and the inverse survive every n up to {limit.toLocaleString('en-US')}, which suggests (but does not prove) that Q → P holds.
            </>
          ) : backward.length ? (
            <>
              No n up to {limit.toLocaleString('en-US')} has P without Q, so the implication and the contrapositive both survive the search. But the converse fails at n ={' '}
              {backward[0]}, and the inverse with it. Proving the implication says nothing about its converse.
            </>
          ) : (
            <>
              No counterexample to any of the four up to {limit.toLocaleString('en-US')}: P and Q hold for exactly the same n so far, which suggests “P if and only if Q”. A search
              never proves it; a proof of P → Q and a proof of Q → P would.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The page tests each n from 1 to N against both statements and sorts it into one of the four boxes. P → Q is false exactly when the rose box is not empty, and so is ¬Q → ¬P;
          the converse and inverse share the other box. Finding no counterexample up to N is evidence, not a proof.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
