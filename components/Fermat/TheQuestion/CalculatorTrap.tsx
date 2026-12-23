'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { compareSides, sharedDigits } from '@/lib/fermat/triples';
import { parseWhole } from '@/lib/fermat/input';
import { shortBig } from '@/lib/fermat/text';
import { Board, Ink, NumberField, WRAP_STAT, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

/** A pocket calculator with a chosen number of digits, beside the same sum in exact arithmetic. */
const PRESETS = [
  { label: '3987, 4365, 4472', x: '3987', y: '4365', z: '4472', n: 12 },
  { label: '1782, 1841, 1922', x: '1782', y: '1841', z: '1922', n: 12 },
  { label: '9, 10, 12 cubed', x: '9', y: '10', z: '12', n: 3 },
  { label: '3, 4, 5 squared', x: '3', y: '4', z: '5', n: 2 },
];

function Digits({ value, shared, name }: { value: bigint; shared: number; name: string }) {
  const s = value.toString();
  return (
    <p className="font-mono text-xs leading-relaxed [overflow-wrap:anywhere] sm:text-sm">
      <span style={{ color: INK.dim }}>{name} = </span>
      <Ink c={INK.z}>{s.slice(0, shared)}</Ink>
      <span className="font-bold" style={{ color: shared === s.length ? INK.z : INK.fails }}>
        {s.slice(shared)}
      </span>
    </p>
  );
}

export function CalculatorTrap() {
  const [text, setText] = useState({ x: '3987', y: '4365', z: '4472' });
  const [n, setN] = useState(12);
  const [digits, setDigits] = useState(10);
  const parsed = useMemo(() => {
    const range = { min: 1, max: 999_999 };
    return { x: parseWhole(text.x, range), y: parseWhole(text.y, range), z: parseWhole(text.z, range) };
  }, [text]);
  const { x, y, z } = parsed;
  const r = useMemo(() => (x.ok && y.ok && z.ok ? compareSides(x.value, y.value, z.value, n, digits) : null), [x, y, z, n, digits]);
  const e = superscript(n);

  let callout = 'Type three whole numbers up to 999,999.';
  if (r && x.ok && y.ok && z.ok) {
    const { modulus: m } = r;
    if (r.diff === BigInt(0)) callout = n === 2 ? 'The two sides agree in every digit. This is a real Pythagorean triple.' : 'The two sides agree in every digit.';
    else {
      const proof = m ? ` You need no big numbers to be sure: divided by ${m.m}, the left side leaves ${m.left} and the right side leaves ${m.right}.` : '';
      callout = r.fooled
        ? `A calculator with ${digits} digits says the root is exactly ${z.value}. It is fooled: the real root is ${r.precise}….${proof}`
        : `The calculator shows ${r.display}, so it is not fooled by this one with ${digits} digits.${proof}`;
    }
  }

  return (
    <DemoFrame>
      <Board className="space-y-4">
        <div className="mx-auto max-w-sm rounded-xl border border-slate-600 bg-slate-800 p-4">
          <p className="text-right text-xs" style={{ color: INK.dim }}>
            ({text.x || '?'}{e} + {text.y || '?'}{e})<sup>1/{n}</sup>
          </p>
          <p className="mt-1 overflow-hidden rounded bg-emerald-950 px-3 py-2 text-right font-mono text-2xl tabular-nums" style={{ color: r?.fooled ? INK.data : INK.text }}>
            {r ? r.display : '—'}
          </p>
        </div>
        {r && x.ok && y.ok && (
          <div className="space-y-2">
            <Digits value={r.left} shared={sharedDigits(r.left, r.right)} name={`x${e} + y${e}`} />
            <Digits value={r.right} shared={sharedDigits(r.left, r.right)} name={`z${e}`} />
          </div>
        )}
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                setText({ x: p.x, y: p.y, z: p.z });
                setN(p.n);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {(['x', 'y', 'z'] as const).map((k) => {
            const p = parsed[k];
            return <NumberField key={k} label={k} value={text[k]} error={p.ok ? null : p.error} onChange={(v) => setText((t) => ({ ...t, [k]: v }))} />;
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Exponent n" value={n} min={2} max={20} onValueChange={setN} />
          <LabeledSlider label="Digits the calculator shows" value={digits} min={6} max={16} onValueChange={setDigits} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DemoStat className={WRAP_STAT} value={r ? shortBig(r.diff, 48) : '—'} label="left side minus right side, exactly" tone="rose" />
          <DemoStat value={r ? sharedDigits(r.left, r.right) : '—'} label="leading digits the two sides share" />
        </div>
        <DemoCallout tone={r?.fooled ? 'amber' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>Green digits agree and red digits are where the two sides part. The display is rounded from an exact root, as a calculator with that many digits would show it.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
