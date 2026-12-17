'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { divisibilityDFA, runDFA } from '@/lib/computation/automata';
import { StateDiagram, circleLayout } from '../shared/StateDiagram';
import { WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';
import { WordStrip } from './WordStrip';

/**
 * The divisibility machine: reading a numeral left to right, the only thing worth remembering is
 * the remainder so far, because appending a digit d turns remainder r into (base · r + d) mod k.
 * So k states suffice. In base 2 the machine is drawn; in base 10 its table is shown instead,
 * since ten arrows per state make an unreadable picture.
 */

const MAX_DIGITS = 40;
const DIAGRAM_MAX = 8;

export function DivisibilityDemo() {
  const [base, setBase] = useState<2 | 10>(2);
  const [k, setK] = useState(3);
  const [text, setText] = useState('1011');
  const [read, setRead] = useState(0);
  const a = useMemo(() => divisibilityDFA(k, base), [k, base]);
  const digits = base === 2 ? /^[01]*$/ : /^[0-9]*$/;
  const error =
    text.length === 0 ? 'type a number' : text.length > MAX_DIGITS ? `keep it to ${MAX_DIGITS} digits` : !digits.test(text) ? (base === 2 ? 'use only 0 and 1' : 'use only the digits 0 to 9') : null;
  const run = useMemo(() => (error ? null : runDFA(a, text)), [a, text, error]);
  const steps = Math.min(read, text.length);
  const r = run ? (run.trace[steps] as number) : 0;
  const prev = run && steps > 0 ? (run.trace[steps - 1] as number) : null;
  const finished = run !== null && steps === text.length;
  const value = error ? null : BigInt(base === 2 ? '0b' + text : text);
  const prefixValue = error || steps === 0 ? BigInt(0) : BigInt(base === 2 ? '0b' + text.slice(0, steps) : text.slice(0, steps));

  const reset = (f: () => void) => {
    f();
    setRead(0);
  };

  let callout: React.ReactNode;
  if (!run || value === null) callout = 'Type a numeral to feed the machine.';
  else if (steps === 0) callout = `State r0: nothing read yet, remainder 0. Each digit d moves remainder r to (${base}·r + d) mod ${k}. Press Step.`;
  else {
    const d = Number(text[steps - 1]);
    const line = `Read ${d}: (${base}·${prev} + ${d}) mod ${k} = ${r}. So far ${text.slice(0, steps)}${base === 2 ? ` (${prefixValue.toString()} in decimal)` : ''} leaves remainder ${(prefixValue % BigInt(k)).toString()}.`;
    callout = finished ? (
      <>
        {line}{' '}
        {r === 0 ? (
          <strong style={{ color: INK.accept }}>Divisible by {k}: accepted.</strong>
        ) : (
          <strong style={{ color: INK.reject }}>
            Not divisible by {k} (remainder {r}): rejected.
          </strong>
        )}{' '}
        Checked with exact arithmetic: {value.toString()} mod {k} = {(value % BigInt(k)).toString()}.
      </>
    ) : (
      line
    );
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        {base === 2 && k <= DIAGRAM_MAX ? (
          <StateDiagram
            states={circleLayout(k).map((p, q) => ({ ...p, label: `r${q}`, accepting: q === 0 }))}
            edges={a.edges.map((e) => ({ from: e.from, to: e.to, label: e.symbol }))}
            start={0}
            active={run ? [r] : []}
            activeEdges={prev !== null ? [[prev, r]] : []}
            label={`Divisibility by ${k} machine in base ${base}, current remainder ${r}`}
            aspect={0.7}
            minHeight={260}
            maxHeight={440}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="font-mono text-xs" aria-label={`Transition table: divisibility by ${k} in base ${base}`}>
              <thead>
                <tr style={{ color: INK.dim }}>
                  <th className="px-1 text-left font-normal">state</th>
                  {a.alphabet.map((s) => (
                    <th key={s} className="px-1 font-normal" style={{ color: INK.symbol }}>
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: k }, (_, q) => (
                  <tr key={q} style={{ color: q === r && run ? INK.current : INK.text }}>
                    <td className="px-1" style={{ color: q === 0 ? INK.accept : undefined }}>
                      r{q}
                      {q === 0 ? ' ✓' : ''}
                    </td>
                    {a.alphabet.map((s) => {
                      const t = (q * base + Number(s)) % k;
                      const next = finished || !run ? false : q === r && text[steps] === s;
                      return (
                        <td key={s} className="px-1 text-center" style={{ background: next ? 'rgba(253, 224, 71, 0.2)' : undefined }}>
                          {t}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-xs" style={{ color: INK.dim }}>
              Row r, column d: the next remainder. The yellow row is the current state; the shaded cell is the move the next digit makes.
            </p>
          </div>
        )}
        <WordStrip word={text.slice(0, MAX_DIGITS)} read={steps} label="Numeral" />
      </div>
      <DemoControls>
        <OptionGroup<string>
          aria-label="Base"
          value={String(base)}
          onValueChange={(v) => reset(() => setBase(v === '10' ? 10 : 2))}
          options={[
            { value: '2', label: 'Binary' },
            { value: '10', label: 'Decimal' },
          ]}
        />
        <LabeledSlider label="Divisor k" value={k} min={1} max={12} onValueChange={(v) => reset(() => setK(Math.round(v)))} />
        <WordField label={base === 2 ? 'Binary numeral' : 'Decimal numeral'} value={text} onChange={(v) => reset(() => setText(v.replace(/\s/g, '')))} error={error} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRead((x) => Math.min(text.length, x + 1))} disabled={!run || finished}>
            Step
          </ActionButton>
          <ActionButton onClick={() => setRead(text.length)} disabled={!run || finished}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={() => setRead(0)} disabled={steps === 0}>
            Reset
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={k} label="states (one per remainder)" />
          <DemoStat value={run ? `r${r}` : '–'} label="current state" />
          <DemoStat value={`${steps} / ${error ? 0 : text.length}`} label="digits read" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The numeral can be as long as {MAX_DIGITS} digits, far beyond what the machine could store as a number; it only ever holds one remainder.{' '}
          {base === 2 && k > DIAGRAM_MAX ? `Above ${DIAGRAM_MAX} states the table replaces the diagram.` : ''}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
