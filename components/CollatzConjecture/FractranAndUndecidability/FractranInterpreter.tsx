'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { ADDITION, MULTIPLICATION, PRIMEGAME, advanceRun, modulus, parseInput, parseProgram, startRun, stateText, type Program } from '@/lib/collatz/fractran';
import { shortNumber } from '@/lib/collatz/input';
import { INK } from '../shared/palette';

/**
 * A FRACTRAN interpreter. The reader writes a program (a list of fractions) and an input such as
 * 2^5 3^4, and the page runs it for up to 200,000 steps, showing the trace and the result. It also
 * shows the program as a generalised Collatz map: on each residue class mod D = lcm(denominators),
 * multiply by a fixed fraction.
 */

const MAX_STEPS = 200_000;
const TRACE = 10;

const PRESETS = [
  { label: 'Addition', program: ADDITION, input: '2^5 3^4', note: 'From 2ᵃ·3ᵇ it halts at 3^(a+b).' },
  { label: 'Multiplication', program: MULTIPLICATION, input: '2^6 3^7', note: 'From 2ᵃ·3ᵇ it halts at 5^(ab).' },
  { label: 'PRIMEGAME', program: PRIMEGAME, input: '2', note: 'It never halts; the powers of 2 it reaches are 2^p for the primes p.' },
  { label: 'Runs for ever', program: '2/1', input: '1', note: 'One fraction with denominator 1 always applies, so this never halts.' },
];

/** Step cap for a program: 200,000, or fewer for large programs so a run stays well under 100 ms. */
const capFor = (program: Program) => Math.min(MAX_STEPS, Math.max(2000, Math.floor(3e7 / (program.fractions.length * Math.max(1, program.primes.length)))));

interface Result {
  program: Program;
  trace: { state: string; fraction: number }[];
  final: string;
  steps: number;
  halted: boolean;
  powers: number[];
}

function execute(program: Program, input: Int32Array): Result {
  const run = startRun(program, input);
  const trace: { state: string; fraction: number }[] = [{ state: stateText(program, run.state), fraction: -1 }];
  for (let k = 0; k < TRACE && !run.halted; k++) {
    advanceRun(program, run, 1);
    if (!run.halted) trace.push({ state: stateText(program, run.state), fraction: run.lastFraction });
  }
  const cap = capFor(program);
  advanceRun(program, run, cap, { maxSteps: cap, maxExponent: 1_000_000 });
  return { program, trace, final: stateText(program, run.state), steps: run.steps, halted: run.halted, powers: run.powersOfTwo.map(([, e]) => e) };
}

export function FractranInterpreter() {
  const [programText, setProgramText] = useState(MULTIPLICATION);
  const [inputText, setInputText] = useState('2^6 3^7');
  const [preset, setPreset] = useState(1);
  const parsedProgram = useMemo(() => parseProgram(programText), [programText]);
  const parsedInput = useMemo(() => (parsedProgram.ok ? parseInput(inputText, parsedProgram.value) : null), [parsedProgram, inputText]);
  const result = useMemo(() => (parsedProgram.ok && parsedInput?.ok ? execute(parsedProgram.value, parsedInput.value) : null), [parsedProgram, parsedInput]);
  const error = !parsedProgram.ok ? parsedProgram.error : parsedInput && !parsedInput.ok ? parsedInput.error : null;
  const D = parsedProgram.ok ? modulus(parsedProgram.value) : null;

  let callout = error ? `${error[0].toUpperCase()}${error.slice(1)}.` : '';
  if (result) {
    callout = result.halted
      ? `Halted after ${result.steps.toLocaleString('en-US')} steps with n = ${result.final}: no fraction gives a whole number any more.`
      : `Still running after ${result.steps.toLocaleString('en-US')} steps, where the page stops (now n = ${result.final.length > 80 ? `${result.final.slice(0, 80)}…` : result.final}). Whether a FRACTRAN program halts cannot be decided in general: FRACTRAN can run any program.`;
    if (result.powers.length && !result.halted) callout += ` Powers of 2 reached: 2 to the ${result.powers.slice(0, 10).join(', ')}${result.powers.length > 10 ? ', …' : ''}.`;
    if (PRESETS[preset] && PRESETS[preset].program === programText) callout += ` ${PRESETS[preset].note}`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <label className="block text-xs" style={{ color: INK.dim }}>
          Program (fractions, in order)
          <textarea
            className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
            rows={2}
            value={programText}
            spellCheck={false}
            aria-label="Program"
            onChange={(e) => {
              setProgramText(e.target.value);
              setPreset(-1);
            }}
          />
        </label>
        <label className="block text-xs" style={{ color: INK.dim }}>
          Input n (for example <code>2^5 3^4</code>)
          <input
            className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
            value={inputText}
            spellCheck={false}
            aria-label="Input"
            onChange={(e) => setInputText(e.target.value)}
          />
        </label>
        {result && (
          <ol className="space-y-0.5 font-mono text-xs [overflow-wrap:anywhere]">
            {result.trace.map((t, i) => (
              <li key={i}>
                <span style={{ color: INK.dim }}>{i === 0 ? 'start' : `× ${result.program.fractions[t.fraction].num}/${result.program.fractions[t.fraction].den}`}</span>{' '}
                → {t.state}
              </li>
            ))}
            {result.steps > TRACE && <li style={{ color: INK.dim }}>… {(result.steps - TRACE).toLocaleString('en-US')} more steps</li>}
            <li style={{ color: result.halted ? INK.holds : INK.open }}>
              {result.halted ? 'halts at' : 'stopped at'} {result.final.length > 120 ? `${result.final.slice(0, 120)}…` : result.final}
            </li>
          </ol>
        )}
        {D !== null && parsedProgram.ok && (
          <p className="text-xs [overflow-wrap:anywhere]" style={{ color: INK.dim }}>
            As a generalised Collatz map: write D = {shortNumber(D, 20)}, the least common multiple of the denominators. Whether a fraction p/q gives a whole number
            depends only on n mod D, so the program is the map g(n) = (p<sub>r</sub>/q<sub>r</sub>)·n on each class r mod D, halting on classes where no fraction applies.
          </p>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p, i) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                setProgramText(p.program);
                setInputText(p.input);
                setPreset(i);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
        </div>
        {result && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <DemoStat value={result.steps.toLocaleString('en-US')} label="Steps" />
            <DemoStat value={result.halted ? 'halted' : 'running'} label="Status" tone={result.halted ? 'emerald' : 'violet'} />
            <DemoStat value={result.program.fractions.length} label="Fractions" />
          </div>
        )}
        <DemoCallout tone={error ? 'rose' : result && !result.halted ? 'violet' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>
          Fractions up to 10¹², at most 60 of them; inputs as products of prime powers using only the program’s primes. Runs stop after {MAX_STEPS.toLocaleString('en-US')} steps
          (fewer for long programs) or when an exponent passes a million.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
