'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { checkAdmissible } from '@/lib/twin-primes/admissible';
import { NAMED_TUPLES, narrowestWidth } from '@/lib/twin-primes/admissible-data';
import { CLAIM_ANATOMY, type ClaimAnatomy as Anatomy, type InputStatus } from '@/lib/twin-primes/status';
import { INK, useAnimationLoop } from '../shared/canvas';

/**
 * What each bound rests on. Pick 246, 212 or 186, the claims whose inputs are listed in public Lean code: the tuple is rechecked here prime by prime,
 * and every other input is marked as machine-checked in Lean, assumed, or checked separately.
 */

const STATUS_STYLE: Record<InputStatus, { colour: string; label: string }> = {
  'checked-here': { colour: INK.chen, label: 'checked on this page' },
  lean: { colour: INK.proved, label: 'checked in Lean' },
  assumed: { colour: INK.prediction, label: 'assumed (axiom or hypothesis)' },
  separate: { colour: INK.data, label: 'checked by a separate program' },
};

type ClaimId = Anatomy['id'];

export function ClaimAnatomy() {
  const [id, setId] = useState<ClaimId>('openai-186');
  const anatomy = CLAIM_ANATOMY.find((c) => c.id === id)!;
  const tuple = NAMED_TUPLES.find((t) => t.id === id)!.tuple;
  const report = useMemo(() => checkAdmissible(tuple), [tuple]);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const [clock, setClock] = useState(0);
  const total = report.coverage.length;

  useAnimationLoop((dt) => {
    const t = clock + dt;
    if (t > 0.35) {
      setClock(0);
      setShown((n) => {
        const next = Math.min(total, n + 1);
        if (next >= total) setRunning(false);
        return next;
      });
    } else setClock(t);
  }, running);

  const pick = (v: ClaimId) => {
    setId(v);
    setShown(0);
    setRunning(false);
  };

  const done = shown >= total;
  const visible = report.coverage.slice(0, shown);
  const H = narrowestWidth(tuple.length);
  const counts = anatomy.inputs.reduce<Record<InputStatus, number>>(
    (acc, i) => ({ ...acc, [i.status]: acc[i.status] + 1 }),
    { 'checked-here': 0, lean: 0, assumed: 0, separate: 0 }
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="text-sm font-medium">{anatomy.title}: what it rests on</div>
          {anatomy.inputs.map((input) => {
            const st = STATUS_STYLE[input.status];
            const ok = input.status !== 'checked-here' || done;
            return (
              <div key={input.label} className="rounded border p-2 text-sm" style={{ borderLeftWidth: 4, borderLeftColor: ok ? st.colour : INK.muted }}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span>{input.label}</span>
                  <span className="text-[10px] uppercase tracking-wide" style={{ color: ok ? st.colour : INK.muted }}>
                    {input.status === 'checked-here' && !done ? 'not yet checked' : st.label}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">{input.note}</div>
              </div>
            );
          })}
        </div>
        <div className="space-y-3">
          <div className="text-sm font-medium">The tuple, {tuple.length} numbers from 0 to {tuple[tuple.length - 1]}</div>
          <div className="font-mono text-[11px] leading-relaxed text-muted-foreground">{tuple.join(', ')}</div>
          <div className="flex flex-wrap gap-1.5">
            {visible.map((c) => (
              <div key={c.p} className="rounded border px-1.5 py-1 font-mono text-[11px]" style={{ borderColor: c.free.length ? INK.chen : INK.claim }}>
                <div>mod {c.p}</div>
                <div style={{ color: c.free.length ? INK.chen : INK.claim }}>{c.free.length ? `misses ${c.free.slice(0, 3).join(', ')}${c.free.length > 3 ? '…' : ''}` : 'all covered'}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Bound"
          options={[
            { value: 'polymath-246', label: '246 (proved)', tone: 'teal' },
            { value: 'axiom-212', label: '212 (claimed)', tone: 'rose' },
            { value: 'openai-186', label: '186 (claimed)', tone: 'rose' },
          ]}
          value={id}
          onValueChange={pick}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => (done ? setShown(0) : setRunning(true))} disabled={running}>
            {done ? 'Check again' : shown > 0 ? 'Continue' : `Check the ${total} primes up to ${report.coverage[total - 1].p}`}
          </ActionButton>
          <ActionButton onClick={() => setShown(total)} disabled={done}>
            Check all at once
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${shown} / ${total}`} label="primes checked" />
          <DemoStat value={H ?? '—'} label={`narrowest possible width for k = ${tuple.length}`} />
          <DemoStat value={counts.lean} label="inputs checked in Lean" tone="teal" />
          <DemoStat value={counts.assumed + counts.separate} label="inputs assumed or checked outside Lean" tone="amber" />
        </div>
        <DemoCallout tone={done ? (report.admissible ? 'emerald' : 'rose') : undefined}>
          {!done
            ? `Admissible means that for every prime p the ${tuple.length} numbers miss some class mod p. Only the primes up to ${tuple.length} can be covered, so ${total} checks settle it.`
            : report.admissible
              ? `Admissible: every prime up to ${report.coverage[total - 1].p} leaves a class free, and the width ${report.width} equals H(${tuple.length}) = ${H}, the narrowest possible. This part of the claim is certain. ${id === 'polymath-246' ? 'The rest of the 246 proof was refereed in 2014.' : 'What remains open is whether the sieve really works for k = ' + tuple.length + ': that is where the assumed inputs come in.'}`
              : `Not admissible: every class mod ${report.blocker} is covered.`}
        </DemoCallout>
        <DemoNote>
          Read from OpenAI’s README for PrimeGaps186, Appendix A of the draft by Charton et al., and the PrimeGapsLib README, all in December 2026. “Checked in Lean” means the Lean kernel accepted the deduction; the statement still has to say what the paper says, and the inputs listed as assumed are not proved in Lean.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
