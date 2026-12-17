'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { inputValue, REDUCTION_PROGRAMS, RICE_PROPERTIES, riceProgram, runToy } from '@/lib/computation/toy';
import { ToyCode } from '../HaltingProblem/ToyCode';
import { INK } from '../shared/palette';

/**
 * Rice's construction. Pick a property of what programs do, and a program W that has it (the
 * program that loops on every input does not). For any P and x, the program R = “run P on x, then
 * behave like W” has the property exactly when P halts on x. The demo builds R, runs it on inputs
 * 0 to 5 beside W, and contrasts a property of the text, which can simply be read off.
 */

const BUDGET = 20_000;
const YS = [0, 1, 2, 3, 4, 5];

export function RiceDemo() {
  const [propId, setPropId] = useState<string>('double');
  const [pid, setPid] = useState<string>('collatz');
  const prop = RICE_PROPERTIES.find((p) => p.id === propId)!;
  const P = REDUCTION_PROGRAMS.find((p) => p.id === pid)!;
  const x = inputValue(P.input);
  const R = riceProgram(P.source, x, prop.witness);
  const rows = useMemo(
    () =>
      YS.map((y) => {
        const r = runToy(R, y, BUDGET);
        const w = runToy(prop.witness, y, BUDGET);
        return { y, r: r.status === 'halted' ? r.output.replace(/\n$/, '') : null, w: w.output.replace(/\n$/, ''), work: r.work };
      }),
    [R, prop.witness],
  );
  const has = prop.holds(rows.map((t) => t.r));
  const pHalts = runToy(P.source, x, BUDGET, {}, true).status === 'halted';
  const textual = /\bprint\b/.test(R);

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="grid gap-3 md:grid-cols-2">
          <ToyCode source={R} label="R = run P on x, then behave like W" colour={INK.stack} maxHeight={220} />
          <div className="overflow-x-auto">
            <table className="w-full text-xs" aria-label="R and W on inputs 0 to 5">
              <thead>
                <tr style={{ color: INK.dim }}>
                  <th className="py-1 text-left font-normal">input</th>
                  <th className="py-1 text-left font-normal">W prints</th>
                  <th className="py-1 text-left font-normal">R prints</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.y} className="border-t" style={{ borderColor: INK.grid }}>
                    <td className="py-1 font-mono">{t.y}</td>
                    <td className="py-1 font-mono" style={{ color: INK.machine }}>
                      {t.w || '(nothing)'}
                    </td>
                    <td className="py-1 font-mono" style={{ color: t.r === null ? INK.open : INK.accept }}>
                      {t.r === null ? `no answer in ${t.work.toLocaleString('en-US')} steps` : t.r || '(nothing)'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Property" options={RICE_PROPERTIES.map((p) => ({ value: p.id, label: p.label }))} value={propId} onValueChange={setPropId} />
        <OptionGroup aria-label="Program P" options={REDUCTION_PROGRAMS.map((p) => ({ value: p.id, label: `${p.label}, x = ${p.input}` }))} value={pid} onValueChange={setPid} />
        <DemoCallout tone={has ? 'emerald' : 'orange'}>
          {`P ${pHalts ? 'halts' : 'does not halt'} on x = ${P.input}, so R ${pHalts ? 'gets past its first line and then does exactly what W does' : 'never gets past its first line, on any input, just like the program that always loops'}. On the inputs tried, R ${has ? 'has' : 'lacks'} the property “${prop.label}”. Deciding whether R ${prop.label} would decide whether P halts on x, and the construction works for every P, x and every property that some programs have and others lack.`}
        </DemoCallout>
        <DemoCallout tone="teal">
          {`By contrast, “the text contains the word print” is a property of the program, not of what it does. Reading R answers it at once: ${textual ? 'yes' : 'no'}, whether or not P halts. Rice’s theorem is only about behaviour.`}
        </DemoCallout>
        <DemoNote>Each run of R stops after {BUDGET.toLocaleString('en-US')} steps. A finite table can only sample the property; for P that never halts, no finite run could ever confirm it fails.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
