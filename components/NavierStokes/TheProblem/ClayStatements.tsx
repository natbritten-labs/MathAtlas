'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { CLAY_STATEMENTS, STATUS_DATE, STATUS_ENTRIES } from '@/lib/navier-stokes/status';

/**
 * The four statements of the official problem description, chosen by two switches (where, and
 * which way the answer goes), with the results and claims that bear on the one chosen.
 */

type Domain = 'R3' | 'torus';
type Answer = 'smooth' | 'breakdown';

export function ClayStatements() {
  const [domain, setDomain] = useState<Domain>('R3');
  const [answer, setAnswer] = useState<Answer>('smooth');
  const id = answer === 'smooth' ? (domain === 'R3' ? 'A' : 'B') : domain === 'R3' ? 'C' : 'D';
  const st = CLAY_STATEMENTS.find((s) => s.id === id)!;
  const bearing = STATUS_ENTRIES.filter((e) => e.clay !== 'none' && (answer === 'breakdown' ? e.clay.includes(id) : e.forced === 'unforced'));

  let callout: string;
  if (answer === 'smooth')
    callout = `Statement ${id} asks for a proof that every smooth start stays smooth, with no force. A solution of this one would mean the equations never break down${domain === 'R3' ? ' in all of space' : ' in a periodic box'}. An unforced blow-up example would refute it, and that is what the November 2026 claim below asserts. We found no independent confirmation of it by ${STATUS_DATE}.`;
  else
    callout = `Statement ${id} asks for one smooth start and one smooth force for which no smooth solution lasts for ever. The force is allowed, which is why a forced blow-up construction can address it even though it says nothing about fluids left to themselves. Solving A or B, or C or D, wins the prize: the problem is “prove smoothness or prove breakdown”.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="rounded-md border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-sm text-module">({st.id})</span>
          <h4 className="text-base font-semibold">{st.title}</h4>
        </div>
        <dl className="grid gap-2 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted-foreground">Where</dt>
          <dd>{st.domain}</dd>
          <dt className="text-muted-foreground">Starting velocity</dt>
          <dd>
            <MathText>{st.data}</MathText>
          </dd>
          <dt className="text-muted-foreground">Force</dt>
          <dd>{st.force}</dd>
          <dt className="text-muted-foreground">To win</dt>
          <dd>
            <MathText>{st.asks}</MathText>
          </dd>
        </dl>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bearing on ({st.id}), as of {STATUS_DATE}</p>
          {bearing.length === 0 ? (
            <p className="text-sm text-muted-foreground">No result or claim addresses this statement directly.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {bearing.map((e) => (
                <li key={e.id}>
                  <span className="font-medium">{e.who}</span> ({e.date.slice(0, 10)}): {e.what}{' '}
                  <span className={e.standing === 'theorem' ? 'text-emerald-500' : 'text-amber-500'}>[{e.standing === 'claimed' ? 'claimed, not refereed' : e.standing === 'checked' ? 'Lean proof, re-checked independently, not yet refereed' : e.standing}]</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Where"
          options={[
            { value: 'R3', label: 'All of space ℝ³' },
            { value: 'torus', label: 'Periodic box' },
          ]}
          value={domain}
          onValueChange={setDomain}
        />
        <OptionGroup
          aria-label="Which way"
          options={[
            { value: 'smooth', label: 'Prove smoothness' },
            { value: 'breakdown', label: 'Prove breakdown' },
          ]}
          value={answer}
          onValueChange={setAnswer}
        />
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Paraphrased from Charles Fefferman’s official problem description for the Clay Mathematics Institute (2000), which also fixes the decay conditions and requires
          the solution’s energy to stay bounded. The viscosity is any fixed ν &gt; 0.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
