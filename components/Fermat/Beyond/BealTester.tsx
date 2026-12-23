'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { buildBeal, checkBeal } from '@/lib/fermat/beyond';
import { parseWhole, type Parsed } from '@/lib/fermat/input';
import { num, shortBig } from '@/lib/fermat/text';
import { Board, Ink, NumberField, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const BASE = { min: 1, max: BigInt(10) ** BigInt(40) };
const POWER = { min: 1, max: 20 };
const PRESETS: { label: string; t: string[] }[] = [
  { label: '3³ + 6³ = 3⁵', t: ['3', '3', '6', '3', '3', '5'] },
  { label: '7³ + 7⁴ = 14³', t: ['7', '3', '7', '4', '14', '3'] },
  { label: '2⁵ + 7² = 3⁴', t: ['2', '5', '7', '2', '3', '4'] },
  { label: '9³ + 10³ and 12³', t: ['9', '3', '10', '3', '12', '3'] },
];
const NAMES = ['A', 'x', 'B', 'y', 'C', 'z'];
const TRIPLES = [
  { value: 0, label: '3, 3, 4', e: [3, 3, 4] },
  { value: 1, label: '3, 3, 5', e: [3, 3, 5] },
  { value: 2, label: '4, 4, 3', e: [4, 4, 3] },
  { value: 3, label: '3, 5, 4', e: [3, 5, 4] },
] as const;
const value = (p: Parsed) => (p.ok ? p.value : BigInt(0));

/** Try to break Beal’s conjecture, by hand or with a recipe that always gives a true equation. */
export function BealTester() {
  const [mode, setMode] = useState<'type' | 'recipe'>('type');
  const [text, setText] = useState(PRESETS[0].t);
  const [a, setA] = useState(1);
  const [b, setB] = useState(2);
  const [triple, setTriple] = useState<0 | 1 | 2 | 3>(0);
  const parsed = useMemo(() => text.map((t, i) => parseWhole(t, i % 2 ? POWER : BASE)), [text]);
  const [ex, ey, ez] = TRIPLES[triple].e;
  const made = useMemo(() => buildBeal(a, ex, b, ey, ez)!, [a, b, ex, ey, ez]);
  const typed = parsed.every((p) => p.ok);
  const ready = mode === 'recipe' || typed;
  const [A, x, B, y, C, z] =
    mode === 'recipe' ? [made.A, ex, made.B, ey, made.C, ez] : [value(parsed[0]), Number(value(parsed[1])), value(parsed[2]), Number(value(parsed[3])), value(parsed[4]), Number(value(parsed[5]))];
  const r = useMemo(() => (ready ? checkBeal(A, x, B, y, C, z) : null), [ready, A, x, B, y, C, z]);
  const s = BigInt(a) ** BigInt(ex) + BigInt(b) ** BigInt(ey);

  return (
    <DemoFrame>
      <Board>
        <p className="text-center font-serif text-xl">
          <Ink c={INK.x}>A</Ink>ˣ + <Ink c={INK.y}>B</Ink>ʸ = <Ink c={INK.z}>C</Ink>ᶻ
        </p>
        {r ? (
          <div className="space-y-1 font-mono text-xs [overflow-wrap:anywhere] sm:text-sm">
            {([[A, x, INK.x], [B, y, INK.y], [C, z, INK.z]] as const).map(([base, e, colour], i) => (
              <p key={i}>
                <Ink c={colour}>{shortBig(base, 22)}{superscript(e)}</Ink> = {shortBig(base ** BigInt(e), 22)}
              </p>
            ))}
            <p className="border-t pt-1" style={{ borderColor: INK.faint, color: r.holds ? INK.z : INK.fails }}>
              {r.holds ? 'The two sides are equal.' : `The left side is ${r.difference > BigInt(0) ? 'larger' : 'smaller'} by ${shortBig(r.difference > BigInt(0) ? r.difference : -r.difference, 22)}.`}
            </p>
          </div>
        ) : (
          <p className="py-6 text-center" style={{ color: INK.fails }}>Fill in all six numbers.</p>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="How to choose the numbers" options={[{ value: 'type', label: 'Type your own' }, { value: 'recipe', label: 'Use the recipe' }]} value={mode} onValueChange={setMode} />
        {mode === 'type' ? (
          <>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <ActionButton key={p.label} onClick={() => setText(p.t)}>
                  {p.label}
                </ActionButton>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              {NAMES.map((name, i) => {
                const p = parsed[i];
                return <NumberField key={name} label={i % 2 ? `exponent ${name}` : name} value={text[i]} error={p.ok ? null : p.error} onChange={(v) => setText((t) => t.map((q, j) => (j === i ? v : q)))} />;
              })}
            </div>
          </>
        ) : (
          <>
            <LabeledSlider label="Start from a" value={a} min={1} max={9} onValueChange={setA} />
            <LabeledSlider label="and b" value={b} min={1} max={9} onValueChange={setB} />
            <OptionGroup aria-label="Exponents x, y, z" options={TRIPLES} value={triple} onValueChange={setTriple} />
            <p className="text-sm text-muted-foreground">
              s = {a}{superscript(ex)} + {b}{superscript(ey)} = {num(s)}. Multiply everything by s{superscript(made.k)}. The left side stays a sum of two powers, and the right side becomes s{superscript(made.k + 1)}, a perfect power with exponent {ez}.
            </p>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={r ? (r.holds ? 'yes' : 'no') : '—'} label="equation holds" alarming={!!r && !r.holds} />
          <DemoStat value={r ? shortBig(r.common, 9) : '—'} label="greatest common factor of A, B, C" tone="amber" />
        </div>
        <DemoCallout tone={r?.verdict === 'shares a factor' ? 'emerald' : 'amber'}>
          {!r
            ? 'Beal’s conjecture is about six numbers. Give all of them a value.'
            : r.verdict === 'not equal'
              ? 'Not a solution, so it says nothing about the conjecture. Exact arithmetic settles near misses that a calculator might not.'
              : r.verdict === 'exponent too small'
                ? 'A true equation, but with an exponent below 3. The conjecture says nothing about these. With an exponent of 2 the bases need not share a factor, as 3² + 4² = 5² shows.'
                : r.verdict === 'shares a factor'
                  ? `A true equation with all exponents 3 or more, and the three bases share the factor ${shortBig(r.common, 12)}. This is what the conjecture predicts.`
                  : 'A true equation, exponents 3 or more, and no common factor. That would be a counterexample to Beal’s conjecture.'}
        </DemoCallout>
        <DemoNote>The recipe turns any starting pair into a solution, so solutions with a common factor are easy to come by. That is why the conjecture is about the common factor. Testing examples can only refute it, never prove it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
