'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { evalRec, parseRecursive, RecError, RECURSIVE_PRESET, showRec, type RecProgram } from '@/lib/computation/recursive';
import { CodeField, WordField } from '../shared/CodeField';
import { INK } from '../shared/palette';

/**
 * μ-recursive functions written as equations. Each definition compiles to a term built from zero,
 * successor, projections, composition, primitive recursion and μ; the reader picks a function,
 * types its arguments, and sees the value, the step count and how often each function was called.
 */

const STEP_CAP = 2_000_000;

function parse(text: string): { prog: RecProgram | null; error: string | null } {
  try {
    return { prog: parseRecursive(text), error: null };
  } catch (e) {
    return { prog: null, error: e instanceof RecError ? `line ${e.line}: ${e.message}` : 'could not read the definitions' };
  }
}

const KIND: Record<string, string> = {
  Pr: 'primitive recursion',
  Mn: 'minimisation (μ)',
  Cn: 'composition',
  P: 'a projection',
  Z: 'zero',
  S: 'successor',
  name: 'another function',
};

export function MuRecursionDemo() {
  const [text, setText] = useState(RECURSIVE_PRESET);
  const [chosen, setChosen] = useState('isqrt');
  const [argText, setArgText] = useState('50');
  const { prog, error } = useMemo(() => parse(text), [text]);
  const fn = prog?.functions.find((f) => f.name === chosen) ?? prog?.functions[prog.functions.length - 1] ?? null;

  const parsedArgs = argText.trim() === '' ? [] : argText.split(/[\s,]+/).filter(Boolean);
  let argError: string | null = null;
  const args = parsedArgs.map(Number);
  if (fn && args.length !== fn.arity) argError = `${fn.name} takes ${fn.arity} argument${fn.arity === 1 ? '' : 's'}, separated by commas`;
  else if (parsedArgs.some((s) => !/^\d+$/.test(s))) argError = 'arguments are whole numbers';
  else if (args.some((v) => v > 10_000)) argError = 'arguments up to 10,000';

  const argKey = argError ? null : args.join(',');
  const result = useMemo(() => {
    if (!fn || !prog || argKey === null) return null;
    return evalRec(prog.byName.get(fn.name)!, argKey === '' ? [] : argKey.split(',').map(Number), STEP_CAP);
  }, [fn, prog, argKey]);
  const calls = result ? Object.entries(result.calls).sort((p, q) => q[1] - p[1]) : [];
  const maxCalls = Math.max(1, ...calls.map(([, c]) => c));

  let callout: string;
  let tone: 'teal' | 'emerald' | 'orange' | 'rose' = 'teal';
  if (!prog || !fn) {
    callout = 'Fix the definitions to evaluate them. A function is one equation, or a pair f(x, 0) = … and f(x, y+1) = … on consecutive lines, or f(x) = μy[ … ].';
    tone = 'rose';
  } else if (!result) {
    callout = `Type ${fn.arity === 0 ? 'nothing: ' + fn.name + ' takes no arguments' : `${fn.arity} whole number${fn.arity === 1 ? '' : 's'} for ${fn.name}`}.`;
    tone = 'rose';
  } else if (result.stop === 'steps') {
    tone = 'orange';
    callout =
      fn.term.k === 'Mn' || JSON.stringify(fn.term).includes('"Mn"')
        ? `No answer after ${STEP_CAP.toLocaleString('en-US')} steps. μ searches y = 0, 1, 2, … for a zero, and if there is none it searches for ever: ${fn.name}(${args.join(', ')}) may be undefined. Allowing μ is what makes partial functions, and with them every computable function, possible.`
        : `No answer within ${STEP_CAP.toLocaleString('en-US')} steps. Primitive recursive functions always halt, but some halt very late: these steps count every use of zero, successor and a projection.`;
  } else {
    tone = 'emerald';
    callout = `${fn.name}(${args.join(', ')}) = ${result.value}, after ${result.steps.toLocaleString('en-US')} uses of zero, successor and projections. ${fn.name} is ${KIND[fn.term.k]}${fn.term.k === 'Mn' ? ': it tried y = 0, 1, 2, … until the inside was 0' : fn.term.k === 'Pr' ? ': the step equation ran once for each value below the last argument' : ''}.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {fn && (
          <div>
            <div className="text-xs" style={{ color: INK.dim }}>
              {fn.name} as a formal term
            </div>
            <div className="mt-1 overflow-x-auto rounded p-2 font-mono text-sm" style={{ background: INK.panel, color: INK.machine }}>
              {fn.name} = {showRec(fn.term)}
            </div>
          </div>
        )}
        {calls.length > 0 && (
          <div className="space-y-1">
            <div className="text-xs" style={{ color: INK.dim }}>
              calls of each function during this evaluation
            </div>
            {calls.map(([name, c]) => (
              <div key={name} className="flex items-center gap-2 text-xs">
                <span className="w-14 shrink-0 font-mono" style={{ color: INK.text }}>
                  {name}
                </span>
                <div className="h-2.5 rounded" style={{ width: `${Math.max(1, (70 * c) / maxCalls)}%`, background: INK.machine, opacity: 0.75 }} />
                <span className="font-mono tabular-nums" style={{ color: INK.dim }}>
                  {c.toLocaleString('en-US')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      <DemoControls>
        {prog && <OptionGroup aria-label="Function to evaluate" options={prog.functions.map((f) => ({ value: f.name, label: f.name }))} value={fn?.name ?? ''} onValueChange={(name) => {
              setChosen(name);
              const arity = prog.functions.find((f) => f.name === name)?.arity ?? 1;
              setArgText(arity === 0 ? '' : arity === 1 ? (name === 'isqrt' ? '50' : '5') : Array.from({ length: arity }, (_, i) => String(3 + i)).join(', '));
            }} />}
        <div className="grid gap-3 md:grid-cols-[3fr_2fr]">
          <CodeField label="Definitions" value={text} onChange={setText} error={error} rows={12} />
          <div className="space-y-3">
            <WordField label={fn ? `Arguments of ${fn.name}` : 'Arguments'} value={argText} onChange={setArgText} error={fn ? argError : null} placeholder="3, 4" />
            <div className="grid grid-cols-2 gap-3">
              <DemoStat value={result?.value ?? '–'} label="Value" tone={result?.value !== null && result ? 'emerald' : undefined} />
              <DemoStat value={result ? result.steps.toLocaleString('en-US') : '–'} label="Steps" />
            </div>
          </div>
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Variables on the left are the projections; nesting calls is composition; a pair of equations for 0 and y+1 is primitive recursion (the recursive call must be f(x, y));
          μy[ e ] is the least y making e zero. Evaluation stops after {STEP_CAP.toLocaleString('en-US')} steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
