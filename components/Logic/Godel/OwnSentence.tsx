'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ALPHABET, codeOfSymbol, decideByCounting, decodeSymbols, encode, selfReference, strict, symbols } from '@/lib/logic/godel';
import { freeVars, show, size, walk, type Formula } from '@/lib/logic/formula';
import { Board, Caption, FormulaField, INK, Presets, plural, reduced, useFormula } from '../shared/kit';

const refuse = (f: Formula): string | null => {
  const free = [...freeVars(f)];
  if (free.length !== 1 || free[0] !== 'x') return 'the property must be about x, with no other loose letter';
  if (size(f) > 24) return 'a shorter property is needed here';
  let odd: string | null = null;
  walk(f, (g) => {
    if (g.k === 'atom' && !['=', '<', '≤', 'Even', 'Prime', 'Prov', 'Long'].includes(g.p)) odd ??= `${g.p} is not known here; use Even, Prime, Long, Prov, =, < or ≤`;
    if (g.k === 'atom' && ['Even', 'Prime', 'Prov', 'Long'].includes(g.p) && g.args.length !== 1) odd ??= `${g.p} takes one number`;
  });
  if (odd) return odd;
  try {
    symbols(strict(f));
    encode(f);
    return null;
  } catch {
    return 'some sign here has no code; use the signs offered below';
  }
};
const SAYS: Record<string, string> = {
  'Even(x)': 'My code is an even number.',
  '¬Even(x)': 'My code is an odd number.',
  'Prime(x)': 'My code is a prime number.',
  '¬Prime(x)': 'My code is not a prime number.',
  'Long(x)': 'My code has more than a hundred digits.',
  '¬Prov(x)': 'The formula with my code has no proof. In short: I have no proof.',
  'Prov(x)': 'The formula with my code has a proof. In short: I have a proof.',
};

/** Signs above, their two-digit codes below. */
function Ribbon({ text, from = -1, to = -1, upTo, label }: { text: string; from?: number; to?: number; upTo?: number; label: string }) {
  return (
    <div className="flex flex-wrap gap-y-1.5" role="img" aria-label={label}>
      {symbols(text).slice(0, upTo).map((s, i) => {
        const inside = i >= from && i < to;
        const x = s === 'x' && from < 0;
        return (
          <span key={i} className="flex flex-col items-center px-[1px]">
            <span className="flex h-7 min-w-[1.35rem] items-center justify-center rounded-t px-0.5 font-mono text-base font-semibold" style={{ background: inside ? '#4a2154' : x ? '#4a4410' : '#1d3557', color: INK.text }}>{s}</span>
            <span className="min-w-[1.35rem] rounded-b text-center font-mono text-[11px] leading-5" style={{ background: 'rgba(148,163,184,0.16)', color: inside ? INK.pink : INK.dim }}>{codeOfSymbol(s)}</span>
          </span>
        );
      })}
    </div>
  );
}

export function OwnSentence() {
  const input = useFormula('¬Even(x)', 'first-order', refuse);
  const made = useMemo(() => selfReference(input.formula), [input.formula]);
  const [step, setStep] = useState(1);
  const [typed, setTyped] = useState<number | null>(null);
  const half = strict(made.half);
  const whole = strict(made.sentence);
  const m = String(made.m);
  const place = useMemo(() => {
    // The number sits where the first free x of the half was.
    const a = symbols(half);
    const b = symbols(whole);
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return i;
  }, [half, whole]);
  const total = symbols(whole).length;
  useEffect(() => {
    if (typed === null) return;
    if (typed >= total) {
      const t = setTimeout(() => setTyped(null), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setTyped(typed + 1), 45);
    return () => clearTimeout(t);
  }, [typed, total]);
  const go = (n: number) => {
    setStep(n);
    setTyped(n === 3 && !reduced() ? place : null);
  };
  const verdict = useMemo(() => decideByCounting(made.sentence), [made.sentence]);
  const text = show(input.formula);
  const says = SAYS[text] ?? `My code has the property ${text}, with my code in place of x.`;
  const code = String(made.code);
  const change = (t: string) => {
    input.setText(t);
    setTyped(null);
  };
  const box = (n: number, title: string, body: React.ReactNode) =>
    step >= n && (
      <li className="space-y-2 rounded-lg p-3" style={{ background: INK.panel, border: `1px solid ${step === n ? INK.picked : 'transparent'}` }}>
        <Caption><strong>{n}.</strong> {title}</Caption>
        {body}
      </li>
    );
  return (
    <DemoFrame>
      <Board>
        <ol className="space-y-3">
          {box(1, 'Your property φ of a number x. Put D(x) in place of x: “the number D(x) has the property”.', <><Ribbon text={strict(made.property)} label={`The property ${strict(made.property)}`} /><p className="text-sm" style={{ color: INK.dim }}>↓</p><Ribbon text={half} label={`The property of D of x: ${half}`} /></>)}
          {box(2, 'This is a text, so it has a code. Read the small digits in a row and call the number m.', <p className="font-mono text-lg [overflow-wrap:anywhere]" style={{ color: INK.pink }}>{m}</p>)}
          {box(3, 'Now write this very number into the text, in place of x.', <Ribbon text={whole} from={place} to={place + m.length} upTo={typed ?? undefined} label={`The sentence ${whole}`} />)}
          {box(4, 'What is D? It takes the code of a text about x, and puts that same code in for x. We did just that to m. So D(m) should be the code of the sentence.', (
            <div className="grid gap-3 text-sm md:grid-cols-2">
              <div><p style={{ color: INK.dim }}>D(m), worked out from the number m alone</p><p className="font-mono text-base [overflow-wrap:anywhere]" style={{ color: INK.yes }}>{String(made.value)}</p></div>
              <div><p style={{ color: INK.dim }}>The code of the sentence, read off its signs</p><p className="font-mono text-base [overflow-wrap:anywhere]" style={{ color: INK.yes }}>{code}</p></div>
              <p className="md:col-span-2">{made.value === made.code ? <><strong style={{ color: INK.good }}>✓ The same number.</strong> The sentence speaks about D(m), and D(m) is its own code. It says: <strong>{says}</strong></> : 'These differ, which would be a fault in this page.'}</p>
            </div>
          ))}
        </ol>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={step >= 4} onClick={() => go(step + 1)}>Next step</ActionButton>
          <ActionButton disabled={step <= 1} onClick={() => go(step - 1)}>Back</ActionButton>
          <ActionButton disabled={step >= 4} onClick={() => go(4)}>All steps</ActionButton>
        </div>
        <FormulaField label="A property of a number x" input={{ ...input, setText: change }} language="first-order" signs={['¬', '∧', '∨', '→', '∀', '∃', '(', ')', '<', '=', '·', '+']} />
        <Presets items={[['¬Even(x)', 'odd'], ['Prime(x)', 'prime'], ['Long(x)', 'over 100 digits'], ['¬Prov(x)', 'has no proof'], ['Prov(x)', 'has a proof']]} onPick={change} />
        <div className="grid grid-cols-3 gap-4">
          <DemoStat value={total} label="signs in the sentence" />
          <DemoStat value={code.length} label="digits in its code" />
          <DemoStat value={decodeSymbols(code).includes(null) ? 'no' : 'yes'} label="the code can be read back" />
        </div>
        <DemoCallout tone={step < 4 ? undefined : verdict === true ? 'emerald' : verdict === false ? 'rose' : undefined}>
          {step < 4 ? <>No sentence can contain its own code, since the code is longer than the sentence. The way round is to contain a recipe for it.</> : verdict === true ? <>The sentence is about itself, and what it says is <strong>true</strong>. Its code ends in {code.slice(-2)} and has {plural(code.length, 'digit')}, and the page has checked.</> : verdict === false ? <>The sentence is about itself, and what it says is <strong>false</strong>, as the page has checked. The construction does not care whether a sentence is right.</> : text === '¬Prov(x)' ? <>This is Gödel’s sentence. Whether it is true cannot be read off its digits: “has no proof” speaks about all numbers that might be proofs.</> : text === 'Prov(x)' ? <>This one says “I have a proof”. You may think it could go either way. For Peano arithmetic, Martin Löb showed in 1955 that it does have a proof, so it is true.</> : <>The sentence is about itself. The page cannot settle it by calculating, because it speaks about all numbers.</>}
        </DemoCallout>
        <DemoNote>Every sign has a code of two digits, from {codeOfSymbol(ALPHABET[0])} to {codeOfSymbol(ALPHABET[ALPHABET.length - 1])}. D, Even, Prime, Long and Prov stand for formulas that arithmetic can write out in full with +, · and quantifiers. Written out, they would be long. For large codes, “prime” is tested in a way that errs with a chance too small to matter.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
