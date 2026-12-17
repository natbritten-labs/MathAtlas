'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { blankInputProgram, echoAfterProgram, ECHO, inputValue, parseToy, printsOneProgram, REDUCTION_PROGRAMS, runToy, ToyError, type ToyResult } from '@/lib/computation/toy';
import { CodeField, WordField } from '../shared/CodeField';
import { ToyCode } from '../HaltingProblem/ToyCode';
import { INK } from '../shared/palette';

/**
 * Reductions, built live. Given a program P and an input x, the page writes a new program whose
 * answer to another question (does it print 1? does it halt on blank input? does it agree with
 * `print input`?) is yes exactly when P halts on x. A decider for that question would therefore
 * decide halting, so there is none.
 */

const QUESTIONS = [
  { id: 'one', label: 'Does it ever print 1?' },
  { id: 'blank', label: 'Does it halt on blank input?' },
  { id: 'agree', label: 'Do two programs agree?' },
] as const;
type QuestionId = (typeof QUESTIONS)[number]['id'];

const BUDGET = 30_000;
const TEST_INPUTS = [0, 1, 7, 'abc'] as const;

const fate = (r: ToyResult) => (r.status === 'halted' || r.status === 'error' ? `halts after ${r.steps.toLocaleString('en-US')} steps` : r.status === 'loops' ? 'loops for ever (a configuration repeats)' : `is still running after ${BUDGET.toLocaleString('en-US')} steps`);

export function ReductionDemo() {
  const [q, setQ] = useState<QuestionId>('one');
  const [pid, setPid] = useState<string>('collatz');
  const preset = REDUCTION_PROGRAMS.find((p) => p.id === pid);
  const [source, setSource] = useState<string>(REDUCTION_PROGRAMS[1].source);
  const [xText, setXText] = useState<string>(REDUCTION_PROGRAMS[1].input);
  const x = inputValue(xText);
  const parsed = useMemo(() => {
    try {
      parseToy(source);
      return null;
    } catch (e) {
      return e instanceof ToyError ? `line ${e.line}: ${e.message}` : 'could not read the program';
    }
  }, [source]);
  const xError = xText.length > 60 ? 'keep the input under 60 characters' : null;

  const result = useMemo(() => {
    if (parsed || xError) return null;
    const direct = runToy(source, x, BUDGET, {}, true);
    if (q === 'one') {
      const prog = printsOneProgram(source, x);
      return { direct, prog, runs: [{ label: 'Q on blank input', r: runToy(prog, '', BUDGET + 10) }] };
    }
    if (q === 'blank') {
      const prog = blankInputProgram(source, x);
      return { direct, prog, runs: [{ label: 'Q on blank input', r: runToy(prog, '', BUDGET + 10) }] };
    }
    const prog = echoAfterProgram(source, x);
    return {
      direct,
      prog,
      runs: TEST_INPUTS.map((y) => ({ label: `y = ${typeof y === 'string' ? `"${y}"` : y}`, r: runToy(prog, y, BUDGET + 10), echo: runToy(ECHO, y, 100) })),
    };
  }, [parsed, xError, source, x, q]);

  const halts = result ? result.direct.status === 'halted' || result.direct.status === 'error' : false;
  let callout: string;
  let tone: 'teal' | 'emerald' | 'rose' | 'orange' = 'teal';
  if (!result) {
    callout = 'Fix the program P (or its input) to build the reduction.';
    tone = 'rose';
  } else {
    const yes = q === 'one' ? result.runs[0].r.output === '1\n' : q === 'blank' ? result.runs[0].r.status === 'halted' : result.runs.every((t) => t.r.status === 'halted' && t.r.output === (t as { echo?: ToyResult }).echo?.output);
    const qText = q === 'one' ? 'Q prints 1' : q === 'blank' ? 'Q halts on blank input' : 'Q agrees with print input on every input tried';
    tone = yes ? 'emerald' : result.direct.status === 'budget' ? 'orange' : 'rose';
    callout = `P on x ${fate(result.direct)}, and ${yes ? qText : `${qText.replace('Q prints', 'Q does not print').replace('Q halts', 'Q does not halt').replace('Q agrees', 'Q does not agree')}${result.direct.status === 'budget' ? ' within the budget' : ''}`}. Q answers yes exactly when P halts on x, because Q starts by running P on x and only then does anything. So a program that answered “${QUESTIONS.find((t) => t.id === q)!.label.toLowerCase()}” for every program would answer every halting question: there is none.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        {result && (
          <>
            <ToyCode source={result.prog} label={q === 'agree' ? 'Q1, built from P and x (Q2 is just: print input)' : 'Q, built from P and x'} colour={INK.stack} maxHeight={220} />
            <div className="space-y-1 text-sm">
              <div>
                <span style={{ color: INK.dim }}>P on x: </span>
                <span style={{ color: halts ? INK.accept : result.direct.status === 'loops' ? INK.reject : INK.open }}>{fate(result.direct)}</span>
              </div>
              {result.runs.map((t) => (
                <div key={t.label}>
                  <span style={{ color: INK.dim }}>{t.label}: </span>
                  <span style={{ color: t.r.status === 'halted' ? INK.accept : INK.open }}>
                    {t.r.status === 'halted' ? `halts, printing ${t.r.output.replace(/\n$/, '') ? `“${t.r.output.replace(/\n$/, '').slice(0, 40)}”` : 'nothing'}` : `no answer after ${t.r.work.toLocaleString('en-US')} steps`}
                  </span>
                  {'echo' in t && t.echo && <span style={{ color: INK.dim }}>; print input prints “{t.echo.output.replace(/\n$/, '')}”</span>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
      <DemoControls>
        <OptionGroup aria-label="Question" options={QUESTIONS.map((t) => ({ value: t.id, label: t.label }))} value={q} onValueChange={setQ} />
        <OptionGroup aria-label="Program P" options={REDUCTION_PROGRAMS.map((p) => ({ value: p.id, label: p.label }))} value={pid} onValueChange={(v) => { const p = REDUCTION_PROGRAMS.find((t) => t.id === v)!; setPid(v); setSource(p.source); setXText(p.input); }} />
        <div className="grid gap-3 md:grid-cols-[3fr_1fr]">
          <CodeField label={preset && preset.source === source ? `P: ${preset.label.toLowerCase()}` : 'P (your edit)'} value={source} onChange={setSource} error={parsed} rows={5} />
          <WordField label="Input x" value={xText} onChange={setXText} error={xError} />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          exec(p, x) runs program text p on input x and returns what it printed. Every run here shares a budget of {BUDGET.toLocaleString('en-US')} steps; a budget running out is not a
          proof of looping, and that gap is the whole point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
