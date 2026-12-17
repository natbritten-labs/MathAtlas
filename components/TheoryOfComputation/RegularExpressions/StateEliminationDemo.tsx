'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { accepts, divisibilityDFA, fromTable, stateName, wordsUpTo, type Automaton } from '@/lib/computation/automata';
import { regexMatches, regexSize, regexToString, stateElimination } from '@/lib/computation/regex';
import { StateDiagram, layoutStates } from '../shared/StateDiagram';
import { INK } from '../shared/palette';

/**
 * Kleene's theorem, the other direction: turn an automaton into a regular expression by removing
 * its states one at a time (Brzozowski and McCluskey 1963). Arrows carry expressions; removing
 * state k replaces every path p → k → q by the expression R(p,k) R(k,k)* R(k,q), joined with |
 * to whatever p → q already had. A fresh start S and a fresh end F are added first, so at the end
 * one arrow S → F remains, labelled with the answer.
 */

type PresetId = 'endsab' | 'div3' | 'evenab';

const PRESETS: Record<PresetId, { label: string; automaton: Automaton }> = {
  endsab: { label: 'Ends in ab', automaton: fromTable(['a', 'b'], [{ a: 1, b: 0 }, { a: 1, b: 2 }, { a: 1, b: 0 }], [2]) },
  div3: { label: 'Binary, divisible by 3', automaton: { ...divisibilityDFA(3), names: undefined } },
  evenab: {
    label: 'Even a’s and even b’s',
    automaton: fromTable(['a', 'b'], [{ a: 1, b: 2 }, { a: 0, b: 3 }, { a: 3, b: 0 }, { a: 2, b: 1 }], [0]),
  },
};

const MAX_LABEL = 14;
const short = (s: string) => ([...s].length > MAX_LABEL ? [...s].slice(0, MAX_LABEL - 1).join('') + '…' : s);
const CHECK_LENGTH = 8;

export function StateEliminationDemo() {
  const [preset, setPreset] = useState<PresetId>('endsab');
  const [reverse, setReverse] = useState(false);
  const [step, setStep] = useState(0);
  const a = PRESETS[preset].automaton;
  const n = a.states;
  const order = useMemo(() => Array.from({ length: n }, (_, q) => (reverse ? n - 1 - q : q)), [n, reverse]);
  const { regex, steps } = useMemo(() => stateElimination(a, order), [a, order]);
  const other = useMemo(() => stateElimination(a, [...order].reverse()), [a, order]);
  const shown = Math.min(step, steps.length);
  const S = n;
  const F = n + 1;

  // Labels before any removal: the automaton's own arrows, plus ε from S and to F.
  const initial = useMemo(() => {
    const labels: Record<string, string> = {};
    for (const e of a.edges) {
      const k = `${e.from}>${e.to}`;
      labels[k] = labels[k] ? `${labels[k]}|${e.symbol}` : e.symbol;
    }
    labels[`${S}>${a.start}`] = 'ε';
    a.accepting.forEach((acc, q) => acc && (labels[`${q}>${F}`] = 'ε'));
    return labels;
  }, [a, S, F]);
  const labels = shown === 0 ? initial : steps[shown - 1].labels;
  const removed = new Set(steps.slice(0, shown).map((s) => s.removed));
  const remaining = Array.from({ length: n }, (_, q) => q).filter((q) => !removed.has(q));

  const inner = useMemo(() => {
    const pos = layoutStates(n, a.edges, a.start);
    // A machine laid out in one row would put S, every state and F on one line, with the arrows
    // and their labels piled on top of each other; zigzag the row instead.
    if (pos.length > 1 && pos.every((p) => p.y === pos[0].y)) {
      const order = pos.map((p, q) => ({ x: p.x, q })).sort((u, v) => u.x - v.x);
      order.forEach(({ q }, k) => (pos[q] = { x: pos[q].x, y: k % 2 === 0 ? 0.82 : 0.18 }));
    }
    return pos;
  }, [n, a]);
  const positionOf = (q: number) => (q === S ? { x: 0, y: 0.5 } : q === F ? { x: 1, y: 0.5 } : { x: 0.18 + 0.64 * inner[q].x, y: inner[q].y });
  const nodes = [S, ...remaining, F];
  const index = new Map(nodes.map((q, i) => [q, i]));
  const edges = Object.entries(labels)
    .map(([k, text]) => {
      const [p, q] = k.split('>').map(Number);
      return { from: index.get(p) ?? -1, to: index.get(q) ?? -1, label: short(text), full: text, p, q };
    })
    .filter((e) => e.from >= 0 && e.to >= 0);

  const check = useMemo(() => {
    let agree = 0;
    const words = wordsUpTo(a.alphabet, CHECK_LENGTH);
    for (const w of words) if (regexMatches(regex, w) === accepts(a, w)) agree++;
    return { agree, total: words.length };
  }, [a, regex]);
  const name = (q: number) => (q === S ? 'S' : q === F ? 'F' : stateName(a, q));
  const text = regexToString(regex);

  let callout: React.ReactNode;
  if (shown === 0) callout = 'A fresh start S (ε into the old start) and a fresh end F (ε out of every accepting state). Now remove the original states one at a time with the slider.';
  else if (shown < steps.length) {
    const k = steps[shown - 1].removed;
    callout = `Removed ${name(k)}: every path through it became one arrow, labelled (in) (loop)* (out). ${remaining.length} original state${remaining.length === 1 ? '' : 's'} left.`;
  } else
    callout = (
      <>
        Only S → F is left, and its label is the expression, {[...text].length} characters long. Checked on all {check.total} words up to length {CHECK_LENGTH}: it agrees with the machine
        on {check.agree === check.total ? 'every one' : `${check.agree}`}. Removing the states in the other order gives an expression {[...regexToString(other.regex)].length} characters
        long for the same language.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <StateDiagram
          states={nodes.map((q) => ({ ...positionOf(q), label: name(q), accepting: q === F, colour: q === S || q === F ? INK.stack : undefined }))}
          edges={edges}
          start={0}
          label={`State elimination, step ${shown} of ${steps.length}`}
          aspect={0.5}
          minHeight={230}
        />
        <div className="max-h-48 space-y-0.5 overflow-auto font-mono text-xs" aria-label="Arrow labels in full">
          {edges.map((e) => (
            <div key={`${e.p}>${e.q}`} style={{ color: e.p === S && e.q === F ? INK.accept : INK.text }}>
              <span style={{ color: INK.dim }}>
                {name(e.p)} → {name(e.q)}:
              </span>{' '}
              <span className="break-all">{e.full}</span>
            </div>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup<PresetId>
          aria-label="Automaton"
          value={preset}
          onValueChange={(v) => {
            setPreset(v);
            setStep(0);
          }}
          options={(Object.keys(PRESETS) as PresetId[]).map((id) => ({ value: id, label: PRESETS[id].label }))}
        />
        <OptionGroup<string>
          aria-label="Elimination order"
          value={reverse ? 'rev' : 'fwd'}
          onValueChange={(v) => {
            setReverse(v === 'rev');
            setStep(0);
          }}
          options={[
            { value: 'fwd', label: `Remove ${Array.from({ length: n }, (_, q) => stateName(a, q)).join(', ')}` },
            { value: 'rev', label: `Remove ${Array.from({ length: n }, (_, q) => stateName(a, n - 1 - q)).join(', ')}` },
          ]}
        />
        <LabeledSlider label="States removed" value={shown} min={0} max={steps.length} onValueChange={(v) => setStep(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={remaining.length} label="original states left" />
          <DemoStat value={edges.length} label="arrows" />
          <DemoStat value={shown === steps.length ? regexSize(regex) : '…'} label="size of the expression (symbols and operators)" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Long labels are shortened in the diagram with …; the list gives them in full. S and F are drawn in violet.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
