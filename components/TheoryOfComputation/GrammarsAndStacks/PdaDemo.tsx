'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { PDA_PRESETS, ruleLabel, runPDA } from '@/lib/computation/pda';
import { StateDiagram } from '../shared/StateDiagram';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { WordStrip } from '../FiniteAutomata/WordStrip';

/**
 * A pushdown automaton: a finite control plus a stack. The run is found by a breadth-first search
 * over configurations (state, position, stack), since the machine may guess (w wᴿ must guess the
 * middle). For an accepted word, step along the accepting run and watch the violet stack grow
 * and shrink.
 */

const SHORT: Record<string, string> = { start: 'q0', push: 'push', pop: 'pop', read: 'read', accept: 'acc' };
const MAX_WORD = 20;
const EXAMPLES = ['aaabbb', '(()(()))', 'abbaabba'];

export function PdaDemo() {
  const [k, setK] = useState(0);
  const m = PDA_PRESETS[k];
  const [word, setWord] = useState(EXAMPLES[0]);
  const [at, setAt] = useState(0);
  const bad = [...word].find((c) => !m.alphabet.includes(c));
  const error = word.length > MAX_WORD ? `keep the word to ${MAX_WORD} symbols` : bad !== undefined ? `“${bad}” is not in the alphabet {${m.alphabet.join(', ')}}` : null;
  const run = useMemo(() => (error ? null : runPDA(m, word)), [m, word, error]);
  const path = run?.path ?? [];
  const i = Math.min(at, Math.max(0, path.length - 1));
  const conf = path[i];
  const rule = conf && conf.via >= 0 ? m.rules[conf.via] : null;
  // Start low at the left, the reading states high with room for their loops. With two reading
  // states the accept state sits low between them, so the arrows into it from both stay apart.
  const positions = useMemo(() => {
    const n = m.states;
    return Array.from({ length: n }, (_, q) => {
      if (q === 0) return { x: 0, y: 0.9 };
      if (q === n - 1) return { x: n === 4 ? 0.6 : 1, y: 0.9 };
      if (n === 4) return { x: q === 1 ? 0.22 : 0.98, y: 0.3 };
      return { x: n === 3 ? 0.5 : 0.25 + (0.5 * (q - 1)) / Math.max(1, n - 3), y: 0.3 };
    });
  }, [m]);
  const label = (q: number) => SHORT[m.names[q]] ?? m.names[q].slice(0, 4);

  const choose = (next: number) => {
    setK(next);
    setWord(EXAMPLES[next]);
    setAt(0);
  };

  let callout: React.ReactNode;
  if (!run) callout = 'Fix the word to run the machine.';
  else if (!run.accepted)
    callout = (
      <>
        <strong style={{ color: INK.reject }}>Rejected.</strong> The search tried {run.explored.toLocaleString('en-US')} configurations, with the stack at most {run.maxStack} deep, and none
        reads the whole word and ends in an accepting state.{run.capped ? ' (It stopped at its cap.)' : ''}
      </>
    );
  else if (i === 0) callout = `An accepting run exists, ${path.length - 1} moves long. Step along it: the machine starts in state ${label(m.start)} with an empty stack.`;
  else
    callout = (
      <>
        Move {i}: rule <span className="font-mono">{rule ? ruleLabel(rule) : ''}</span> (read {rule?.read || 'nothing'}, pop {rule?.pop || 'nothing'}, push {rule?.push || 'nothing'}). Now in{' '}
        {label(conf.state)} with {conf.stack.length} symbol{conf.stack.length === 1 ? '' : 's'} on the stack.
        {i === path.length - 1 && (
          <>
            {' '}
            The whole word is read and the state accepts: <strong style={{ color: INK.accept }}>accepted</strong>.
          </>
        )}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <StateDiagram
          states={positions.map((p, q) => ({ ...p, label: label(q), accepting: m.accepting.includes(q) }))}
          edges={m.rules.map((r) => ({ from: r.from, to: r.to, label: ruleLabel(r) }))}
          start={m.start}
          active={conf ? [conf.state] : []}
          activeEdges={rule ? [[rule.from, rule.to]] : []}
          label={`Pushdown automaton for ${m.name}`}
          aspect={0.5}
          minHeight={250}
        />
        <WordStrip word={word} read={conf ? conf.pos : 0} label="Input" />
        <div className="flex items-center gap-2" aria-label={`Stack, bottom to top: ${conf?.stack || 'empty'}`} role="img">
          <span className="w-12 shrink-0 text-xs leading-tight" style={{ color: INK.stack }}>
            stack
            <br />
            <span style={{ color: INK.dim }}>top →</span>
          </span>
          <div className="flex min-h-9 flex-1 flex-wrap items-center gap-0.5 rounded border-y-2 border-l-2 p-1" style={{ borderColor: INK.stack }}>
            {(conf?.stack.length ?? 0) > 24 && (
              <span className="px-1 text-xs" style={{ color: INK.dim }}>
                {conf!.stack.length - 24} more…
              </span>
            )}
            {[...(conf?.stack ?? '')].slice(-24).map((c, j, all) => (
              <span
                key={j}
                className="inline-flex h-6 w-6 items-center justify-center rounded font-mono text-sm"
                style={{ background: 'rgba(167, 139, 250, 0.25)', color: INK.stack, outline: j === all.length - 1 ? `1.5px solid ${INK.stack}` : undefined }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<number> aria-label="Machine" value={k} onValueChange={choose} options={PDA_PRESETS.map((p, j) => ({ value: j, label: p.name }))} />
        <WordField
          label={`Word over {${m.alphabet.join(', ')}}`}
          value={word}
          onChange={(v) => {
            setWord(v.replace(/\s/g, ''));
            setAt(0);
          }}
          error={error}
        />
        {path.length > 1 && <LabeledSlider label="Move along the accepting run" value={i} min={0} max={path.length - 1} onValueChange={(v) => setAt(Math.round(v))} />}
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setAt((x) => Math.min(path.length - 1, x + 1))} disabled={path.length === 0 || i >= path.length - 1}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setAt(0)} disabled={i === 0}>
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={conf ? conf.stack.length : 0} label="stack height" tone="violet" />
          <DemoStat value={run ? run.maxStack : '–'} label="deepest stack explored" />
          <DemoStat value={run ? (run.accepted ? 'accept' : 'reject') : '–'} label="verdict" tone={run ? (run.accepted ? 'emerald' : 'rose') : undefined} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Arrows read “input, pop → push”, with ε for nothing; $ marks the bottom of the stack. The w wᴿ machine guesses where the middle is: the search tries every guess. Words up to{' '}
          {MAX_WORD} symbols.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
