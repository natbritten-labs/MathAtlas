'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { applyRealRule, fmtReal, formatRealSet, realSetEmpty, type RealRule, type RealSet, type RuleResult } from '@/lib/set-theory/choice';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Demo 1, fourth tab: rules that try to choose from sets of real numbers. Each set is drawn on its own
 * number line; the rule ("least element" or "midpoint") marks its choice in blue, or a rose cross where
 * the choice should have been, with the reason. The last card is an interval the reader builds.
 */

const PRESETS: RealSet[] = [
  { lo: 0, hi: 1, loClosed: true, hiClosed: true },
  { lo: 0, hi: 1, loClosed: false, hiClosed: false },
  { lo: 2, hi: 5, loClosed: true, hiClosed: false },
  { lo: 0, hi: 1, loClosed: false, hiClosed: false, removed: [0.5] },
  { lo: 0, hi: 1, loClosed: true, hiClosed: true, only: 'irrationals' },
  { lo: 0, hi: Infinity, loClosed: true, hiClosed: false },
  { lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false, only: 'rationals', removed: [0] },
  { lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false },
];

const LW = 300;
const LH = 46;
const PAD = 22;

function windowOf(s: RealSet): [number, number] {
  const finiteLo = Number.isFinite(s.lo);
  const finiteHi = Number.isFinite(s.hi);
  let a = finiteLo ? s.lo : finiteHi ? s.hi - 3 : -2;
  let b = finiteHi ? s.hi : finiteLo ? s.lo + 3 : 2;
  if (b < a) [a, b] = [b, a];
  if (b - a < 1) {
    a -= 0.5;
    b += 0.5;
  }
  const pad = (b - a) * 0.12;
  return [a - (finiteLo ? pad : 0), b + (finiteHi ? pad : 0)];
}

function NumberLine({ set, result, rule }: { set: RealSet; result: RuleResult; rule: RealRule }) {
  const [a, b] = windowOf(set);
  const X = (v: number) => PAD + ((v - a) / (b - a)) * (LW - 2 * PAD);
  const y = 22;
  const empty = realSetEmpty(set);
  const x1 = Number.isFinite(set.lo) ? X(set.lo) : 4;
  const x2 = Number.isFinite(set.hi) ? X(set.hi) : LW - 4;
  const ticks: number[] = [];
  for (let t = Math.ceil(a); t <= Math.floor(b); t++) ticks.push(t);
  // Where the rule looked: the left end, or the midpoint.
  const target =
    rule === 'least' ? (Number.isFinite(set.lo) ? set.lo : null) : Number.isFinite(set.lo) && Number.isFinite(set.hi) ? (set.lo + set.hi) / 2 : null;
  const dotted = set.only !== undefined;

  return (
    <svg viewBox={`0 0 ${LW} ${LH}`} className="block w-full" aria-hidden>
      <line x1={4} x2={LW - 4} y1={y} y2={y} stroke={INK.grid} strokeWidth={1} />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={X(t)} x2={X(t)} y1={y + 4} y2={y + 8} stroke={INK.axis} />
          <text x={X(t)} y={y + 19} textAnchor="middle" fontSize={9} fill={INK.muted}>
            {fmtReal(t)}
          </text>
        </g>
      ))}
      {!empty && (
        <line
          x1={x1}
          x2={x2}
          y1={y}
          y2={y}
          stroke={INK.a}
          strokeWidth={5}
          strokeLinecap={dotted ? 'round' : 'butt'}
          strokeDasharray={dotted ? (set.only === 'rationals' ? '0.1 6' : '0.1 3.2') : undefined}
          opacity={0.9}
        />
      )}
      {!Number.isFinite(set.lo) && <polygon points={`2,${y} 10,${y - 5} 10,${y + 5}`} fill={INK.a} />}
      {!Number.isFinite(set.hi) && <polygon points={`${LW - 2},${y} ${LW - 10},${y - 5} ${LW - 10},${y + 5}`} fill={INK.a} />}
      {Number.isFinite(set.lo) && !empty && (
        <circle cx={x1} cy={y} r={4.5} fill={set.loClosed && set.only !== 'irrationals' ? INK.a : INK.background} stroke={INK.a} strokeWidth={2} />
      )}
      {Number.isFinite(set.hi) && !empty && set.hi !== set.lo && (
        <circle cx={x2} cy={y} r={4.5} fill={set.hiClosed && set.only !== 'irrationals' ? INK.a : INK.background} stroke={INK.a} strokeWidth={2} />
      )}
      {(set.removed ?? []).map((r) =>
        r >= a && r <= b ? <circle key={r} cx={X(r)} cy={y} r={4.5} fill={INK.background} stroke={INK.a} strokeWidth={2} /> : null,
      )}
      {result.ok ? (
        <g>
          <circle cx={X(result.value)} cy={y} r={6.5} fill={INK.result} stroke={INK.text} strokeWidth={1.5} />
          <line x1={X(result.value)} x2={X(result.value)} y1={2} y2={y - 7} stroke={INK.result} strokeWidth={1.5} />
        </g>
      ) : (
        target !== null &&
        target >= a &&
        target <= b && (
          <g stroke={INK.bad} strokeWidth={2.2} strokeLinecap="round">
            <line x1={X(target) - 5} x2={X(target) + 5} y1={y - 12} y2={y - 2} />
            <line x1={X(target) - 5} x2={X(target) + 5} y1={y - 2} y2={y - 12} />
          </g>
        )
      )}
    </svg>
  );
}

export function RealsPanel() {
  const [rule, setRule] = useState<RealRule>('least');
  const [lo, setLo] = useState(-1);
  const [hi, setHi] = useState(2);
  const [loClosed, setLoClosed] = useState(false);
  const [hiClosed, setHiClosed] = useState(true);

  // The slider ends stand for −∞ and ∞.
  const custom: RealSet = {
    lo: lo <= -4 ? -Infinity : lo,
    hi: hi >= 4 ? Infinity : hi,
    loClosed: lo > -4 && loClosed,
    hiClosed: hi < 4 && hiClosed,
  };
  const sets = [...PRESETS, custom];
  const results = sets.map((s) => applyRealRule(rule, s));
  const worked = results.filter((r) => r.ok).length;

  return (
    <>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="The rule"
          options={[
            { value: 'least', label: 'Rule: the least element' },
            { value: 'midpoint', label: 'Rule: the midpoint' },
          ]}
          value={rule}
          onValueChange={setRule}
        />
      </div>
      <div className="grid gap-2 p-3 sm:grid-cols-2" style={{ background: INK.background }}>
        {sets.map((s, i) => {
          const r = results[i];
          const isCustom = i === sets.length - 1;
          return (
            <div
              key={i}
              className="rounded-xl border p-2"
              style={{ borderColor: isCustom ? INK.handle : r.ok ? 'rgba(52, 211, 153, 0.45)' : 'rgba(251, 113, 133, 0.45)' }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
                <span className="font-mono" style={{ color: INK.a }}>
                  {isCustom ? 'yours: ' : ''}
                  {formatRealSet(s)}
                </span>
                <span className="font-mono text-xs" style={{ color: r.ok ? INK.result : INK.bad }}>
                  {r.ok ? `chooses ${fmtReal(r.value)}` : 'chooses nothing'}
                </span>
              </div>
              <NumberLine set={s} result={r} rule={rule} />
              {!r.ok && (
                <p className="text-xs" style={{ color: INK.bad }}>
                  {r.reason}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Your set: left end"
            value={lo}
            displayValue={lo <= -4 ? '−∞' : fmtReal(lo)}
            min={-4}
            max={3}
            step={0.5}
            onValueChange={setLo}
          />
          <LabeledSlider label="Your set: right end" value={hi} displayValue={hi >= 4 ? '∞' : fmtReal(hi)} min={-3} max={4} step={0.5} onValueChange={setHi} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={loClosed} onPressedChange={setLoClosed} disabled={lo <= -4}>
            Left end included
          </ToggleButton>
          <ToggleButton pressed={hiClosed} onPressedChange={setHiClosed} disabled={hi >= 4}>
            Right end included
          </ToggleButton>
        </div>
        <DemoCallout tone="amber">
          {`This rule chooses from ${worked} of these ${sets.length} sets. ${
            rule === 'least'
              ? 'The least-element rule fails on every set with an open left end, such as (0, 1): whatever point you name, a smaller one is still in the set.'
              : 'The midpoint rescues bounded intervals, but not unbounded sets, nor a set with its midpoint missing.'
          } Patching the rule for one kind of set leaves another uncovered: no one has ever written down a rule that picks a point from every non-empty set of reals, and the other axioms of set theory cannot prove that one exists. The axiom of choice simply asserts it.`}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${worked} of ${sets.length}`} label="sets the rule chooses from" tone={worked === sets.length ? 'emerald' : undefined} />
          <DemoStat value={sets.length - worked} label="sets where it fails" alarming={worked < sets.length} />
        </div>
        <Legend>
          <Key colour={INK.a}>the set (dotted: only its rational, or only its irrational, points)</Key>
          <Key colour={INK.result}>the rule’s choice</Key>
          <Key colour={INK.bad}>where the rule looked and found nothing</Key>
        </Legend>
        <DemoNote>
          A filled end belongs to the set and a hollow one does not; an arrow means the set goes on for ever. Slide an end of your set all the way out for −∞ or ∞.
        </DemoNote>
      </DemoControls>
    </>
  );
}
