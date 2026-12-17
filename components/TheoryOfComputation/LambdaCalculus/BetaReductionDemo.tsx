'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { describeValue, findRedex, LambdaError, normalise, parseLambda, printParts, size, type Term } from '@/lib/computation/lambda';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';

/**
 * β-reduction step by step. The reader types a term (or picks one); the redex about to be
 * contracted, in normal order, is highlighted in yellow. Church numerals and booleans are read
 * back when a normal form is reached; Y g unfolds into g (g (g …)); Ω reduces to itself.
 */

const PRESETS = [
  { id: 'plus', label: 'PLUS 2 3', term: 'PLUS 2 3' },
  { id: 'mult', label: 'MULT 2 3', term: 'MULT 2 3' },
  { id: 'and', label: 'AND TRUE FALSE', term: 'AND TRUE FALSE' },
  { id: 'pred', label: 'PRED 3', term: 'PRED 3' },
  { id: 'y', label: 'Y g', term: 'Y g' },
  { id: 'fact', label: 'FACT 3', term: 'FACT 3' },
  { id: 'omega', label: 'Ω', term: 'OMEGA' },
] as const;

const MAX_HISTORY = 400;
const RUN_CAP = 3000;
const SIZE_CAP = 1600;
const SHOW = 700;

function clip(parts: [string, string, string], max = SHOW): [string, string, string] {
  let [a, r, b] = parts;
  if (r.length > max) r = `${r.slice(0, max)}…`;
  const room = Math.max(60, Math.floor((max - r.length) / 2));
  if (a.length > room) a = `…${a.slice(-room)}`;
  if (b.length > room) b = `${b.slice(0, room)}…`;
  return [a, r, b];
}

function parse(text: string): { term: Term | null; error: string | null } {
  try {
    return { term: parseLambda(text), error: null };
  } catch (e) {
    return { term: null, error: e instanceof LambdaError ? `${e.message} (at character ${e.position + 1})` : 'could not read that term' };
  }
}

function TermView({ term, highlight = true }: { term: Term; highlight?: boolean }) {
  const path = highlight ? findRedex(term, 'normal') : null;
  const [a, r, b] = clip(printParts(term, path));
  return (
    <div className="max-h-56 overflow-y-auto rounded p-2 font-mono text-sm break-all" style={{ background: INK.panel, color: INK.text }}>
      {a}
      {r && (
        <span className="rounded" style={{ background: 'rgba(253, 224, 71, 0.22)', color: INK.current, outline: `1px solid ${INK.current}` }}>
          {r}
        </span>
      )}
      {b}
    </div>
  );
}

export function BetaReductionDemo() {
  const [presetId, setPresetId] = useState<string>('mult');
  const [text, setText] = useState('MULT 2 3');
  const { term, error } = useMemo(() => parse(text), [text]);
  const [history, setHistory] = useState<{ source: string; items: { term: Term; steps: number }[]; note: 'steps' | 'size' | null }>({ source: '', items: [], note: null });
  const items = history.source === text && term ? history.items : term ? [{ term, steps: 0 }] : [];
  const current = items[items.length - 1]?.term ?? null;
  const totalSteps = items[items.length - 1]?.steps ?? 0;
  const steps = totalSteps;
  const isNormal = current !== null && findRedex(current, 'normal') === null;
  const value = isNormal && current ? describeValue(current) : null;

  const step = () => {
    if (!current || isNormal) return;
    const next = normalise(current, 'normal', 1, SIZE_CAP);
    setHistory({ source: text, items: [...items, { term: next.term, steps: totalSteps + next.steps }].slice(-MAX_HISTORY), note: next.stop === 'size' ? 'size' : null });
  };
  const runAll = () => {
    if (!current) return;
    const r = normalise(current, 'normal', RUN_CAP, SIZE_CAP);
    setHistory({ source: text, items: [...items, { term: r.term, steps: totalSteps + r.steps }].slice(-MAX_HISTORY), note: r.stop === 'normal' ? null : r.stop });
  };
  const choose = (id: string) => {
    setPresetId(id);
    setText(PRESETS.find((p) => p.id === id)!.term);
  };
  const terms = items.map((i) => i.term);

  let callout: string;
  let tone: 'teal' | 'emerald' | 'orange' | 'rose' = 'teal';
  if (!current) {
    callout = 'Fix the term to reduce it. Write λx.M or \\x.M, apply by writing terms side by side, and use capital names such as PLUS, TRUE or Y for the definitions listed below.';
    tone = 'rose';
  } else if (history.source === text && (history.note === 'steps' || history.note === 'size')) {
    tone = 'orange';
    callout = `No normal form after ${history.note === 'steps' ? `${totalSteps.toLocaleString('en-US')} steps` : 'the term grew past the size limit'}. ${presetId === 'y' && text === 'Y g' ? 'Each step of Y g adds another g in front: Y g = g (Y g) = g (g (Y g)) = …, a fixed point of g. Give Y a function that stops recursing, as FACT does, and the unfolding stops.' : presetId === 'omega' && text === 'OMEGA' ? 'Ω reduces to itself for ever.' : 'Some terms have no normal form, and no algorithm can tell in general which ones.'}`;
  } else if (isNormal) {
    tone = 'emerald';
    callout = `Normal form reached after ${totalSteps} step${totalSteps === 1 ? '' : 's'}: no redex is left.${value ? ` It is ${value}.` : ''}${presetId === 'fact' && value === 'the numeral 6' ? ' Y gave FACT a way to call itself, though nothing in the λ-calculus has a name.' : ''}`;
  } else if (steps === 0) {
    callout =
      presetId === 'omega' && text === 'OMEGA'
        ? 'Ω = (λx.x x)(λx.x x): a function that applies its argument to itself, applied to itself. Step it.'
        : `The yellow part is the redex reduced next: a λ applied to an argument, (λx.M) N, which becomes M with N substituted for x. Normal order always picks the leftmost, outermost one.`;
  } else if (presetId === 'omega' && text === 'OMEGA') {
    callout = `After ${steps} step${steps === 1 ? '' : 's'}, Ω is exactly where it started: (λx.x x)(λx.x x) reduces to itself. It has no normal form.`;
    tone = 'orange';
  } else if (presetId === 'y' && text === 'Y g') {
    // Step 1 unpacks Y; every step after that puts one more g in front.
    callout = `After ${steps} step${steps === 1 ? '' : 's'}: ${'g ('.repeat(Math.min(40, Math.max(0, steps - 1)))}…: each step produces one more g. Y g behaves like g (Y g), which is how λ-terms get recursion.`;
  } else callout = `Step ${steps}: substituting the argument for the bound variable. Size ${size(current)} nodes.`;

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        {current ? <TermView term={current} highlight={!isNormal} /> : <div className="p-2 text-sm" style={{ color: INK.dim }}>No term yet.</div>}
        {terms.length > 1 && (
          <div className="max-h-28 space-y-0.5 overflow-y-auto">
            {terms
              .slice(-6, -1)
              .reverse()
              .map((t, k) => (
                <div key={k} className="truncate font-mono text-xs" style={{ color: INK.dim }}>
                  {printParts(t, null)[0].slice(0, 160)}
                </div>
              ))}
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Term" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={presetId} onValueChange={choose} />
        <WordField label="Term" value={text} onChange={setText} error={error} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={step} disabled={!current || isNormal}>
            β-step
          </ActionButton>
          <ActionButton onClick={runAll} disabled={!current || isNormal}>
            Reduce to normal form
          </ActionButton>
          <ActionButton onClick={() => setHistory({ source: text, items: items.slice(0, -1), note: null })} disabled={items.length < 2}>
            Back
          </ActionButton>
          <ActionButton onClick={() => setHistory({ source: '', items: [], note: null })}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={totalSteps} label="β-steps" />
          <DemoStat value={current ? size(current) : '–'} label="Size (nodes)" />
          <DemoStat value={isNormal ? (value ?? 'normal form') : 'reducing'} label="Value" tone={isNormal ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Definitions: TRUE, FALSE, NOT, AND, OR, IF, SUCC, PLUS, MULT, POW, PRED, SUB, ISZERO, PAIR, FST, SND, I, K, S, Y, OMEGA, FACT; a number n is the Church numeral λf x.fⁿ x.
          Reduction to normal form stops after {RUN_CAP.toLocaleString('en-US')} steps or when the term grows too large.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
