'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { alphaEqual, app, combNormalise, combSize, combStep, fromSKI, LambdaError, normalise, parseLambda, show, showComb, size, toSKI, v, type Comb, type Term } from '@/lib/computation/lambda';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';

/**
 * Bound variables are not needed. Bracket abstraction (Schönfinkel 1924, Curry 1930) turns any
 * λ-term into a combination of S, K and I alone. The demo translates the term, applies the result
 * to fresh variables a, b, c, and reduces using only the three rules
 *     I x → x,   K x y → x,   S x y z → x z (y z),
 * then checks the answer against β-reducing the original term applied to the same variables.
 */

const PRESETS = [
  { id: 'two', term: '2', label: 'the numeral 2' },
  { id: 'swap', term: 'λx y.y x', label: 'swap' },
  { id: 'not', term: 'NOT', label: 'NOT' },
  { id: 'succ', term: 'SUCC 1', label: 'SUCC 1' },
  { id: 'plus', term: 'PLUS 1 2', label: 'PLUS 1 2' },
  { id: 'self', term: 'λx.x x', label: 'λx.x x' },
] as const;

const VARS = ['a', 'b', 'c'];
const CAP = 5000;

const leadingLambdas = (t: Term) => {
  let k = 0;
  while (t.k === 'lam' && k < 3) {
    t = t.body;
    k++;
  }
  return k;
};

function clipText(s: string, max = 600) {
  return s.length > max ? `${s.slice(0, max)}… (${s.length.toLocaleString('en-US')} characters)` : s;
}

export function SkiDemo() {
  const [id, setId] = useState<string>('two');
  const [text, setText] = useState<string>('2');
  const parsed = useMemo(() => {
    try {
      return { term: parseLambda(text), error: null };
    } catch (e) {
      return { term: null, error: e instanceof LambdaError ? `${e.message} (at character ${e.position + 1})` : 'could not read that term' };
    }
  }, [text]);

  const setup = useMemo(() => {
    const t = parsed.term;
    if (!t) return null;
    const lam = normalise(t, 'normal', CAP, 1500);
    const nf = lam.stop === 'normal' ? lam.term : t;
    const k = Math.max(1, leadingLambdas(nf));
    const vars = VARS.slice(0, k);
    const ski = toSKI(t);
    const applied: Comb = vars.reduce<Comb>((c, x) => ({ k: 'app', fn: c, arg: { k: 'var', name: x } }), ski);
    const target = normalise(vars.reduce<Term>((acc, x) => app(acc, v(x)), t), 'normal', CAP, 1500);
    const final = combNormalise(applied, CAP, 1500);
    return { ski, applied, vars, target, final };
  }, [parsed.term]);

  const [trace, setTrace] = useState<{ key: string; comb: Comb; steps: number } | null>(null);
  const key = text;
  const shown = setup ? (trace && trace.key === key ? trace : { key, comb: setup.applied, steps: 0 }) : null;
  const next = shown ? combStep(shown.comb) : null;
  const done = shown !== null && next === null;
  // Past the size cap the buttons stop, rather than appearing to do nothing.
  const blocked = (next !== null && combSize(next) > 1500) || (shown !== null && combSize(shown.comb) > 1500);
  const step = () => {
    if (shown && next && !blocked) setTrace({ key, comb: next, steps: shown.steps + 1 });
  };
  const finish = () => {
    if (!shown) return;
    const r = combNormalise(shown.comb, CAP, 1500);
    setTrace({ key, comb: r.comb, steps: shown.steps + r.steps });
  };

  let callout: string;
  let tone: 'teal' | 'emerald' | 'orange' | 'rose' = 'teal';
  if (!setup || !shown) {
    callout = 'Fix the term to translate it.';
    tone = 'rose';
  } else if (done) {
    const back = fromSKI(shown.comb);
    const same = setup.target.stop === 'normal' && alphaEqual(normalise(back, 'normal', CAP, 1500).term, setup.target.term);
    tone = same ? 'emerald' : 'orange';
    callout = same
      ? `Done in ${shown.steps} combinator steps: ${clipText(showComb(shown.comb), 120)}. β-reducing the original term applied to ${setup.vars.join(', ')} gives the same, ${clipText(show(setup.target.term), 120)}. No variable was ever bound or renamed.`
      : `The combinator term stopped at ${clipText(showComb(shown.comb), 120)}. Its λ-reading does not match the β-normal form here, which can happen when the original is still a function after ${setup.vars.length} arguments.`;
  } else if (shown.steps === 0) {
    callout = `${text.trim() || 'The term'} becomes ${combSize(setup.ski)} symbols of S, K and I (the λ-term has ${size(parsed.term!)} nodes). Applied to ${setup.vars.join(', ')}, step it with the three rules, or run it to the end.`;
  } else if (blocked) {
    callout = `Stopped after ${shown.steps} steps: the term would grow past 1,500 symbols, the demo’s limit.`;
    tone = 'orange';
  } else callout = `Step ${shown.steps}. Every step rewrites the leftmost I x, K x y or S x y z; S copies its third argument to both of the first two, K discards, I passes through.`;
  if (setup && setup.final.stop !== 'normal' && !done && shown && shown.steps === 0) {
    callout +=
      setup.target.stop === 'normal'
        ? ` This one does not finish within the demo’s limits (${CAP.toLocaleString('en-US')} steps or 1,500 symbols), though β-reduction of the original does.`
        : ` This one does not finish within ${CAP.toLocaleString('en-US')} steps, and neither does β-reduction of the original applied to the same letters.`;
    tone = 'orange';
  }

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        {setup && shown && (
          <>
            <div className="text-xs" style={{ color: INK.dim }}>
              in S, K and I
            </div>
            <div className="max-h-28 overflow-y-auto rounded p-2 font-mono text-sm break-all" style={{ background: INK.panel, color: INK.machine }}>
              {clipText(showComb(setup.ski))}
            </div>
            <div className="text-xs" style={{ color: INK.dim }}>
              applied to {setup.vars.join(', ')}, after {shown.steps} step{shown.steps === 1 ? '' : 's'}
            </div>
            <div className="max-h-40 overflow-y-auto rounded p-2 font-mono text-sm break-all" style={{ background: INK.panel, color: done ? INK.accept : INK.current }}>
              {clipText(showComb(shown.comb))}
            </div>
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Term" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={id} onValueChange={(x) => { setId(x); setText(PRESETS.find((p) => p.id === x)!.term); }} />
        <WordField label="λ-term to translate" value={text} onChange={setText} error={parsed.error} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={step} disabled={!shown || done || blocked}>
            Step
          </ActionButton>
          <ActionButton onClick={finish} disabled={!shown || done || blocked}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={() => setTrace(null)}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={parsed.term ? size(parsed.term) : '–'} label="λ-term size" />
          <DemoStat value={setup ? combSize(setup.ski) : '–'} label="S, K, I size" />
          <DemoStat value={shown ? shown.steps : '–'} label="Combinator steps" />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>Translation by bracket abstraction with the usual shortcuts: [x]x = I, [x]M = K M when x is not in M, [x](M x) = M, otherwise [x](M N) = S ([x]M) ([x]N).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
