'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { assemble } from '@/lib/computers/assembler';
import { callSnapshots, conventionProgram, type ConventionCase } from '@/lib/computers/callstack';
import { INK } from '../shared/palette';

/**
 * The calling convention as a contract. The caller may rely on s registers surviving a call; the
 * callee may freely use t and a registers. The program sums 1² + 2² + 3² + 4² with a square
 * function; break either side of the contract and watch the registers that should have survived.
 */

const CASES: Record<ConventionCase, string> = {
  correct: 'Both keep the rules',
  'callee-clobbers-s0': 'Callee uses s0 without saving it',
  'caller-trusts-t0': 'Caller keeps its counter in t0',
};

const MAX_STEPS = 3000;

export function ConventionDemo() {
  const [c, setC] = useState<ConventionCase>('callee-clobbers-s0');
  const source = useMemo(() => conventionProgram(c), [c]);
  const counter = c === 'caller-trusts-t0' ? 't0' : 's1';
  const result = useMemo(() => callSnapshots(assemble(source), [8, c === 'caller-trusts-t0' ? 5 : 9], MAX_STEPS), [source, c]);
  const shown = result.calls.slice(0, 6);
  const broken = (k: number, reg: string) => shown[k].before[reg] !== shown[k].after[reg];

  let callout: React.ReactNode;
  if (c === 'correct')
    callout = (
      <>
        a0 = <strong style={{ color: INK.good }}>{result.a0}</strong>, which is 1 + 4 + 9 + 16. square uses s0 for its own running sum, but it pushes the caller’s s0 first and pops
        it before returning, so the total survives every call. It uses t0 without saving anything, which is allowed: t registers are the caller’s problem.
      </>
    );
  else if (c === 'callee-clobbers-s0')
    callout = (
      <>
        a0 = <strong style={{ color: INK.fault }}>{result.a0}</strong> instead of 30. square left its own sum in s0, so after each call the total had become{' '}
        {shown.map((s) => s.after.s0).join(', ')}, the square itself, and adding the result doubled it: 2 × 16 = 32. Nothing crashed; the answer is just wrong, which is the worst
        kind of bug.
      </>
    );
  else
    callout = (
      <>
        The program never finishes: after {MAX_STEPS.toLocaleString('en-US')} instructions it has made {result.calls.length} calls. The counter in t0 goes in as{' '}
        {shown[0]?.before.t0} and comes back as {shown[0]?.after.t0}, because square counts down in t0, which it is allowed to do. So i never reaches 5. A caller that needs a value
        after a call must keep it in an s register or save it on the stack itself.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
          <pre className="overflow-x-auto rounded-md p-2 font-mono text-xs leading-snug" style={{ background: INK.panel, color: INK.text }} aria-label="Program">
            {source.split('\n').map((line, i) => {
              const bad =
                (c === 'callee-clobbers-s0' && /li\s+s0, 0\s+# s0 = running/.test(line)) || (c === 'caller-trusts-t0' && /\bt0\b/.test(line) && i < 12 && !/^#/.test(line));
              const good = c !== 'callee-clobbers-s0' && /s0, 0\(sp\)/.test(line);
              return (
                <div
                  key={i}
                  style={{
                    color: bad ? INK.fault : good ? INK.good : undefined,
                  }}
                >
                  {line || ' '}
                </div>
              );
            })}
          </pre>
          <div className="space-y-2">
            <p className="text-xs" style={{ color: INK.dim }}>
              Registers the caller relies on, before and after each call to square
            </p>
            <table className="w-full font-mono text-xs" style={{ color: INK.text }}>
              <thead>
                <tr style={{ color: INK.dim }}>
                  <th className="text-left font-normal">call</th>
                  <th className="text-left font-normal">s0 (total)</th>
                  <th className="text-left font-normal">{counter} (i)</th>
                  <th className="text-left font-normal">result</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((s, k) => (
                  <tr key={k}>
                    <td>square({s.arg})</td>
                    <td style={{ color: broken(k, 's0') ? INK.fault : INK.good }}>
                      {s.before.s0} → {s.after.s0}
                    </td>
                    <td
                      style={{
                        color: broken(k, counter) ? INK.fault : INK.good,
                      }}
                    >
                      {s.before[counter]} → {s.after[counter]}
                    </td>
                    <td>{s.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {result.calls.length > shown.length && (
              <p className="text-xs" style={{ color: INK.dim }}>
                … and {result.calls.length - shown.length} more calls.
              </p>
            )}
            <div className="grid grid-cols-2 gap-x-3 text-xs" style={{ color: INK.dim }}>
              <div>
                <span style={{ color: INK.selected }}>Caller-saved</span>: t0–t6, a0–a7, ra. A function may change them; save them yourself if you need them.
              </div>
              <div>
                <span style={{ color: INK.good }}>Callee-saved</span>: s0–s11, sp. A function must hand them back as it found them.
              </div>
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<ConventionCase>
          aria-label="Version"
          value={c}
          onValueChange={setC}
          options={(Object.keys(CASES) as ConventionCase[]).map((k) => ({
            value: k,
            label: CASES[k],
          }))}
        />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={result.halted ? result.a0 : 'still running'} label="a0 at exit (should be 30)" alarming={!result.halted || result.a0 !== 30} />
          <DemoStat value={result.calls.length} label="calls to square" />
          <DemoStat value={result.steps.toLocaleString('en-US')} label="instructions run" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Each version runs on the simulator, stopping after {MAX_STEPS.toLocaleString('en-US')} instructions. Green: the register survived the call. Rose: it did not.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
