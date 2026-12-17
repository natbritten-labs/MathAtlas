'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { FUNCTIONALS, FriedbergMuchnik, type StageEvent } from '@/lib/computation/priority';
import { INK } from '../shared/palette';

/**
 * The Friedberg–Muchnik priority construction, stage by stage, against a short list of toy oracle
 * procedures: requirements in priority order, their witnesses and restraints, the sets A and B as
 * they are enumerated, and the injuries when a higher requirement acts.
 */

const MAX_STAGES = 60;

export function PriorityDemo() {
  const fm = useRef<FriedbergMuchnik>(new FriedbergMuchnik());
  const [, setVersion] = useState(0);
  const [last, setLast] = useState<StageEvent | null>(null);

  const step = () => {
    const f = fm.current;
    if (f.stage >= MAX_STAGES || f.settled()) return;
    setLast(f.step());
    setVersion((v) => v + 1);
  };
  const runAll = () => {
    const f = fm.current;
    let ev: StageEvent | null = null;
    while (f.stage < MAX_STAGES && !f.settled()) ev = f.step();
    if (ev) setLast(ev);
    setVersion((v) => v + 1);
  };
  const reset = () => {
    fm.current = new FriedbergMuchnik();
    setLast(null);
    setVersion((v) => v + 1);
  };

  const f = fm.current;
  const settled = f.settled();
  const injuries = f.requirements.reduce((s, r) => s + r.injuries, 0);
  const A = [...f.A].sort((a, b) => a - b);
  const B = [...f.B].sort((a, b) => a - b);
  const recent = f.log.filter((e) => e.acted !== null).slice(-5);

  let tone: 'teal' | 'emerald' | 'orange' = 'teal';
  let callout: string;
  if (!last) callout = `${f.requirements.length} requirements, R0 most important: R₂ₑ wants A to differ from what procedure Φₑ computes with B as its oracle, and R₂ₑ₊₁ wants B to differ from Φₑ with oracle A. Press Next stage.`;
  else if (settled) {
    tone = 'emerald';
    callout = `Settled at stage ${f.stage} with ${injuries} injur${injuries === 1 ? 'y' : 'ies'} along the way: every requirement is met, so none of these ${FUNCTIONALS.length} procedures computes A from B or B from A. The real construction runs for ever against every oracle program and gives two sets, each computably enumerable, neither computable from the other.`;
  } else if (last.acted !== null) {
    tone = last.injured.length ? 'orange' : 'teal';
    callout = `${last.text}${last.injured.length ? ' The injured requirements lose their witnesses and start again with fresh, larger ones; numbers already enumerated stay in their sets.' : ''}`;
  } else callout = `Stage ${f.stage}: no requirement needs attention; the procedures are still computing.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs tabular-nums sm:w-auto" aria-label="Requirements">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="px-1.5 text-left font-normal">req.</th>
                <th className="px-1.5 text-left font-normal">wants</th>
                <th className="px-1.5 text-right font-normal">witness</th>
                <th className="px-1.5 text-left font-normal">state</th>
                <th className="px-1.5 text-right font-normal">injuries</th>
              </tr>
            </thead>
            <tbody>
              {f.requirements.map((r) => {
                const fn = FUNCTIONALS[r.functional].name;
                const other = r.target === 'A' ? 'B' : 'A';
                const hit = last?.acted === r.index;
                const hurt = last?.injured.includes(r.index);
                return (
                  <tr key={r.index} style={{ background: hit ? 'rgba(253, 224, 71, 0.12)' : hurt ? 'rgba(251, 146, 60, 0.12)' : undefined }}>
                    <td className="px-1.5 font-mono" style={{ color: INK.machine }}>
                      R{r.index}
                    </td>
                    <td className="px-1.5 font-mono">
                      <span style={{ color: r.target === 'A' ? INK.symbol : INK.stack }}>{r.target}</span> ≠ {fn}
                      <sup>{other}</sup>
                    </td>
                    <td className="px-1.5 text-right font-mono">{r.witness}</td>
                    <td className="px-1.5" style={{ color: r.state === 'acted' ? INK.accept : INK.dim }}>
                      {r.state === 'acted' ? `met, holds ${other} below ${r.restraint}` : f.satisfied(r) ? 'met for now' : 'waiting'}
                    </td>
                    <td className="px-1.5 text-right" style={{ color: r.injuries ? INK.open : INK.dim }}>
                      {r.injuries}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="space-y-1 font-mono text-xs">
          <p className="break-all">
            <span style={{ color: INK.symbol }}>A</span> = {'{'} {A.join(', ')} {'}'}
          </p>
          <p className="break-all">
            <span style={{ color: INK.stack }}>B</span> = {'{'} {B.join(', ')} {'}'}
          </p>
        </div>
        {recent.length > 0 && (
          <ol className="space-y-0.5 text-xs" style={{ color: INK.dim }} aria-label="Recent actions">
            {recent.map((e) => (
              <li key={e.stage}>
                <span style={{ color: INK.text }}>Stage {e.stage}.</span> {e.text}
              </li>
            ))}
          </ol>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={step} disabled={settled || f.stage >= MAX_STAGES}>
            Next stage
          </ActionButton>
          <ActionButton onClick={runAll} disabled={settled || f.stage >= MAX_STAGES}>
            Run until settled
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={f.stage} label="Stage" />
          <DemoStat value={injuries} label="Injuries" tone="orange" />
          <DemoStat value={settled ? 'all met' : `${f.requirements.filter((r) => f.satisfied(r)).length}/${f.requirements.length}`} label="Requirements met" tone={settled ? 'emerald' : undefined} />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          The toy procedures: {FUNCTIONALS.map((fn) => `${fn.name}(x) = ${fn.rule}`).join('; ')}, with X the oracle set, each answering only after a few stages. A witness enters its set only
          when the procedure has answered 0 on it, so the set and the procedure then disagree there.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
