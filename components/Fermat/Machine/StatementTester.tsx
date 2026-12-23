'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { NUMBER_KINDS, isFermat, testStatement, type NumberKind } from '@/lib/fermat/statements';
import { num } from '@/lib/fermat/text';
import { Board, Ink, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

const signed = (v: number) => (v < 0 ? `(−${-v})` : `${v}`);

/** Change one word of the theorem and see whether it is still true. */
export function StatementTester() {
  const [kind, setKind] = useState<NumberKind>('allIntegers');
  const [minN, setMinN] = useState(3);
  const { tried, counterexample: c } = useMemo(() => testStatement(kind, minN), [kind, minN]);
  const label = NUMBER_KINDS.find((k) => k.value === kind)!.label;

  return (
    <DemoFrame>
      <Board>
        <p className="py-2 text-center font-serif text-lg leading-relaxed">
          If x, y, z are <Ink c={INK.picked}>{label}</Ink> and n ≥ <Ink c={INK.picked}>{minN}</Ink>,
          <br />
          then x<sup>n</sup> + y<sup>n</sup> ≠ z<sup>n</sup>.
        </p>
        <p className="text-center font-mono text-base" style={{ color: c ? INK.fails : INK.z }}>
          {c ? `${signed(c.x)}${superscript(c.n)} + ${signed(c.y)}${superscript(c.n)} = ${signed(c.z)}${superscript(c.n)}` : 'no counterexample in the search'}
        </p>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Which numbers" options={NUMBER_KINDS} value={kind} onValueChange={setKind} />
        <LabeledSlider label="Smallest exponent allowed" value={minN} min={1} max={5} onValueChange={setMinN} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={c ? 'false' : isFermat(kind, minN) ? 'a theorem' : 'unknown'} label="this version of the statement" alarming={!!c} />
          <DemoStat value={num(tried)} label="cases tried" tone="amber" />
        </div>
        <DemoCallout tone={c ? 'rose' : 'emerald'}>
          {!c
            ? `${kind === 'positive' ? 'This is' : 'With zero excluded, minus signs can be moved across the equation, so this is'} Fermat’s Last Theorem${minN > 3 ? ` for exponents from ${minN} on` : ''}. The search finds nothing, but it covers a tiny range. What makes the statement true is the proof.`
            : minN < 3
              ? `False, because exponents below 3 are let in. ${c.n === 1 ? 'With exponent 1 this is ordinary addition.' : 'Pythagorean triples break it.'}`
              : 'False, because zero is let in. A checker would refuse every proof of this version, and a careless translation of the theorem could easily say exactly this.'}
        </DemoCallout>
        <DemoNote>The search covers sizes up to 14 and exponents up to 7. The definition in Mathlib, Lean’s library, asks for n ≥ 3 and a, b, c all different from 0.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
