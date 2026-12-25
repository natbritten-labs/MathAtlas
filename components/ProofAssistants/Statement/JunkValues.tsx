'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { NAT_OPS, PREDICATES, RULES, sides, test } from '@/lib/proof-assistants/evaluate';
import { parseExpr } from '@/lib/proof-assistants/parser';
import { Board, Caption, Stat, Stats } from '../shared/Kit';
import { INK } from '../shared/palette';

const PARSED = RULES.map((r) => {
  const e = parseExpr(r.text);
  return { ...r, e, found: test(e, { bound: 12, reach: 12, predicates: PREDICATES }) };
});

export function JunkValues() {
  const [at, setAt] = useState(0);
  const [a, setA] = useState(3);
  const [b, setB] = useState(5);
  const [c, setC] = useState(1);
  const rule = PARSED[at];
  const now = useMemo(() => sides(rule.e, { a, b, c }), [rule, a, b, c]);
  const broken = now && now.met && now.left !== now.right;
  const where = rule.found.breaks && Object.entries(rule.found.breaks).map(([k, v]) => `${k} = ${v}`).join(', ');
  const junk = (bad: boolean) => (bad ? INK.axiom : undefined);
  return (
    <DemoFrame>
      <Board>
        <Stats>
          <Stat value={`${a} − ${b} = ${NAT_OPS['-'](a, b)}`} label={a < b ? 'cut off at 0' : 'as at school'} tone={junk(a < b)} />
          <Stat value={`${a} / ${b} = ${NAT_OPS['/'](a, b)}`} label={b === 0 ? 'a made-up answer' : a % b ? 'the remainder is dropped' : 'as at school'} tone={junk(b === 0 || a % b !== 0)} />
          <Stat value={`${a} % ${b} = ${NAT_OPS['%'](a, b)}`} label={b === 0 ? 'a made-up answer' : 'the remainder'} tone={junk(b === 0)} />
          <Stat value={`${a} * ${b} = ${a * b}`} label="as at school" />
        </Stats>
        <Caption>Rules you may have learned. Press one to try it on these numbers.</Caption>
        <ul className="space-y-1.5">
          {PARSED.map((r, i) => (
            <li key={r.text}>
              <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="flex min-h-9 w-full items-baseline justify-between gap-3 rounded-md px-3 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: INK.panel, border: `1px solid ${i === at ? INK.picked : 'transparent'}` }}>
                <code className="min-w-0 font-mono text-xs" style={{ overflowWrap: 'anywhere' }}>{r.text}</code>
                <span className="shrink-0 text-xs font-semibold" style={{ color: r.found.ok ? INK.good : INK.bad }}>{r.found.ok ? '✓ true' : '✕ false'}</span>
              </button>
            </li>
          ))}
        </ul>
      </Board>
      <DemoControls>
        <LabeledSlider label="a" value={a} min={0} max={12} onValueChange={setA} />
        <LabeledSlider label="b" value={b} min={0} max={12} onValueChange={setB} />
        {rule.text.includes(' c ') && <LabeledSlider label="c" value={c} min={0} max={12} onValueChange={setC} />}
        <DemoCallout tone={broken ? 'rose' : rule.found.ok ? 'emerald' : 'amber'}>
          {now && (now.met ? `At these numbers one side is ${now.left} and the other ${now.right}. ` : 'At these numbers the condition is not met, so the rule claims nothing. ')}
          {rule.note}{where && !broken ? ` It fails, for example, at ${where}.` : ''}
        </DemoCallout>
        <DemoNote>Lean’s whole numbers behave exactly like this. In Mathlib the real number 1 / 0 is 0 as well, and so is the square root of −1. Nothing becomes contradictory, because the useful theorems carry their conditions. But a statement that forgets one may say something you did not intend.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
