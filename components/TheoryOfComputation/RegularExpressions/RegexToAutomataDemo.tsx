'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { acceptedWords, accepts, minimiseDFA, subsetConstruction, type Automaton } from '@/lib/computation/automata';
import { RegexError, parseRegex, regexMatches, thompson, type Regex } from '@/lib/computation/regex';
import { StateDiagram, circleLayout, layoutStates } from '../shared/StateDiagram';
import { edgeLabel } from '../shared/AutomatonEditor';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { letterName } from '../FiniteAutomata/WordStrip';

/**
 * Kleene's theorem, one direction, computed: a regular expression becomes an ε-NFA by Thompson's
 * construction, the NFA a DFA by the subset construction, and the DFA its minimal form. The
 * Thompson NFA is drawn wide (scroll sideways on a phone); the minimal DFA is usually tiny.
 */

const PRESETS = ['(a|b)*abb', '(ab|ba)*', 'a(b|c)*a', '(0|1)*1(0|1)(0|1)'];
const NFA_DRAW_MAX = 24;
const DFA_DRAW_MAX = 12;
const SUBSET_CAP = 512;

interface Built {
  regex: Regex;
  nfa: Automaton;
  dfaStates: number;
  truncated: boolean;
  minimal: Automaton;
}

function build(text: string): { built: Built | null; error: string | null } {
  try {
    const regex = parseRegex(text);
    const nfa = thompson(regex);
    const { dfa, truncated } = subsetConstruction(nfa, SUBSET_CAP);
    const minimal = truncated ? dfa : minimiseDFA(dfa).dfa;
    return { built: { regex, nfa, dfaStates: dfa.states, truncated, minimal }, error: null };
  } catch (e) {
    if (e instanceof RegexError) return { built: null, error: `${e.message} (at position ${e.position + 1})` };
    return { built: null, error: e instanceof Error ? e.message : 'could not read that expression' };
  }
}

/** A diagram wide enough for its layers: about 64px per layer, scrolling sideways if need be. */
function WideDiagram({ a, names, label }: { a: Automaton; names: (q: number) => string; label: string }) {
  const positions = layoutStates(a.states, a.edges, a.start);
  const layers = new Set(positions.map((p) => p.x.toFixed(4))).size;
  const tallest = Math.max(1, ...[...new Set(positions.map((p) => p.x.toFixed(4)))].map((x) => positions.filter((p) => p.x.toFixed(4) === x).length));
  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: Math.max(280, layers * 64) }}>
        <StateDiagram
          states={positions.map((p, q) => ({ ...p, label: names(q), accepting: a.accepting[q] }))}
          edges={a.edges.map((e) => ({ from: e.from, to: e.to, label: edgeLabel(e.symbol) }))}
          start={a.start}
          label={label}
          aspect={0.3 + 0.08 * tallest}
          minHeight={160 + 30 * Math.min(4, tallest - 1)}
          maxHeight={460}
        />
      </div>
    </div>
  );
}

export function RegexToAutomataDemo() {
  const [text, setText] = useState(PRESETS[0]);
  const [word, setWord] = useState('babb');
  const { built, error } = useMemo(() => build(text), [text]);
  const words = useMemo(() => (built && !built.truncated ? acceptedWords(built.minimal, 6, 14) : []), [built]);
  const wordError = word.length > 30 ? 'keep the word to 30 symbols' : null;
  const verdict = built && !wordError ? { nfa: regexMatches(built.regex, word), dfa: accepts(built.minimal, word) } : null;

  let callout: React.ReactNode;
  if (!built) callout = 'Fix the expression to build its machines.';
  else if (built.truncated) callout = `The subset construction passed ${SUBSET_CAP} states and stopped. Try a shorter expression.`;
  else {
    const m = built.minimal.states;
    callout = (
      <>
        Thompson’s construction gives {built.nfa.states} states, mostly joined by ε-arrows. Determinising gives {built.dfaStates}, and minimising leaves {m}.{' '}
        {verdict && (
          <>
            “{word || 'ε'}” is{' '}
            {verdict.nfa ? <strong style={{ color: INK.accept }}>matched</strong> : <strong style={{ color: INK.reject }}>not matched</strong>}
            {verdict.nfa === verdict.dfa ? ', and both machines agree.' : ', but the machines disagree (a bug).'}
          </>
        )}
      </>
    );
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        {built && (
          <>
            <div className="text-xs" style={{ color: INK.dim }}>
              Thompson NFA ({built.nfa.states} states)
            </div>
            {built.nfa.states <= NFA_DRAW_MAX ? (
              <WideDiagram a={built.nfa} names={(q) => String(q)} label={`Thompson NFA with ${built.nfa.states} states`} />
            ) : (
              <p className="text-xs" style={{ color: INK.dim }}>
                Too many states to draw legibly; the counts below still come from the real construction.
              </p>
            )}
            <div className="text-xs" style={{ color: INK.dim }}>
              Minimal DFA ({built.minimal.states} states)
            </div>
            {built.minimal.states <= DFA_DRAW_MAX && !built.truncated ? (
              <StateDiagram
                states={(built.minimal.states === 1 ? [{ x: 0.5, y: 0.5 }] : circleLayout(built.minimal.states)).map((p, q) => ({
                  ...p,
                  label: letterName(q),
                  accepting: built.minimal.accepting[q],
                }))}
                edges={built.minimal.edges.map((e) => ({ from: e.from, to: e.to, label: e.symbol }))}
                start={built.minimal.start}
                label={`Minimal DFA with ${built.minimal.states} states`}
                aspect={0.7}
                minHeight={240}
                maxHeight={420}
              />
            ) : (
              <p className="text-xs" style={{ color: INK.dim }}>
                Too many states to draw.
              </p>
            )}
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup<string> aria-label="Example expressions" value={PRESETS.includes(text) ? text : ''} onValueChange={setText} options={PRESETS.map((p) => ({ value: p, label: p }))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <WordField label="Regular expression ( | * + ? and brackets)" value={text} onChange={setText} error={error} />
          <WordField label="Test a word" value={word} onChange={(v) => setWord(v.replace(/\s/g, ''))} error={wordError} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={built ? built.nfa.states : '–'} label="Thompson NFA states" />
          <DemoStat value={built ? built.dfaStates : '–'} label="subset DFA states" />
          <DemoStat value={built && !built.truncated ? built.minimal.states : '–'} label="minimal DFA states" tone="emerald" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        {built && !built.truncated && (
          <div className="text-xs text-muted-foreground">
            Matched words up to length 6{words.length >= 14 ? ' (first 14)' : ''}:{' '}
            {words.length === 0
              ? 'none'
              : words.map((w, i) => (
                  <span key={i} className="mr-1.5 inline-block font-mono" style={{ color: INK.accept }}>
                    {w === '' ? 'ε' : w}
                  </span>
                ))}
          </div>
        )}
        <DemoNote>
          Symbols are single letters or digits; | means or, * repeats zero or more times, + one or more, ? optional; ε is the empty word. Up to 80 characters, and the subset construction
          stops at {SUBSET_CAP} states. Minimal DFA states are named A, B, C…; a missing arrow means rejection.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
