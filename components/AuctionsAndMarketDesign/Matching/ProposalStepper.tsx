'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { blockingPairs, deferredAcceptance, type Market } from '@/lib/auctions-and-market-design/matching';
import { INK } from '../shared/ink';
import { SCHOOL_COLORS, SCHOOL_NAMES, STUDENT_NAMES, dealMarket, ordinal, promote, range } from './people';

/**
 * Many-to-one deferred acceptance, one proposal at a time: six doctors apply
 * to three hospitals with two posts each. Click a hospital in a doctor's list
 * to move it to the top and the whole run is recomputed.
 */

const CAPS = [2, 2, 2];
const N = 6;

/** Replay the first `k` events to get who is held where. */
function heldAfter(m: Market, k: number) {
  const { events } = deferredAcceptance(m);
  const held: number[][] = m.capacities.map(() => []);
  const rejectedBy: Set<number>[] = range(N).map(() => new Set());
  for (const e of events.slice(0, k)) {
    if (e.result === 'held') {
      held[e.school].push(e.student);
      if (e.bumped !== undefined) {
        held[e.school] = held[e.school].filter((s) => s !== e.bumped);
        rejectedBy[e.bumped].add(e.school);
      }
    } else rejectedBy[e.student].add(e.school);
  }
  return { held, rejectedBy, events };
}

export function ProposalStepper() {
  const [seed, setSeed] = useState(4);
  const [market, setMarket] = useState<Market>(() => dealMarket(4, N, CAPS));
  const [step, setStep] = useState(0);
  const { held, rejectedBy, events } = useMemo(() => heldAfter(market, step), [market, step]);
  const total = events.length;
  const done = step >= total;
  const last = step > 0 ? events[step - 1] : null;
  const final = deferredAcceptance(market).assignment;
  const envy = done ? blockingPairs(market, final).length : 0;

  const reset = (m: Market) => {
    setMarket(m);
    setStep(0);
  };

  const studentOf = (s: number) => held.findIndex((list) => list.includes(s));

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 md:grid-cols-[1.3fr_1fr]" style={{ background: INK.background }}>
        <div>
          <div className="mb-2 text-xs text-slate-400">Doctors and their rankings (click a hospital to move it up)</div>
          <div className="space-y-1.5">
            {range(N).map((s) => {
              const at = studentOf(s);
              const active = last?.student === s;
              return (
                <div
                  key={s}
                  className="flex flex-wrap items-center gap-1.5 rounded-md px-2 py-1"
                  style={{ background: active ? 'rgba(251,191,36,0.14)' : 'rgba(148,163,184,0.06)' }}
                >
                  <span className="w-12 text-sm font-semibold" style={{ color: INK.you }}>
                    {STUDENT_NAMES[s]}
                  </span>
                  {market.studentPrefs[s].map((c) => {
                    const rejected = rejectedBy[s].has(c);
                    const holding = at === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          reset({ ...market, studentPrefs: market.studentPrefs.map((p, i) => (i === s ? promote(p, c) : p)) })
                        }
                        className="rounded px-1.5 py-0.5 text-xs"
                        style={{
                          border: `1px solid ${SCHOOL_COLORS[c]}`,
                          color: rejected ? INK.muted : holding ? '#0a0a1a' : INK.text,
                          background: rejected ? 'transparent' : holding ? SCHOOL_COLORS[c] : `${SCHOOL_COLORS[c]}22`,
                          textDecoration: rejected ? 'line-through' : 'none',
                        }}
                        aria-label={`Move ${SCHOOL_NAMES[c]} to the top of ${STUDENT_NAMES[s]}'s list`}
                      >
                        {SCHOOL_NAMES[c]}
                      </button>
                    );
                  })}
                  <span className="ml-auto text-[11px]" style={{ color: at >= 0 ? INK.good : INK.muted }}>
                    {at >= 0 ? `held by ${SCHOOL_NAMES[at]}` : done ? 'unmatched' : 'free'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div>
          <div className="mb-2 text-xs text-slate-400">Hospitals: priority order, and the two posts</div>
          <div className="space-y-2">
            {CAPS.map((cap, c) => (
              <div key={c} className="rounded-md p-2" style={{ border: `1px solid ${SCHOOL_COLORS[c]}55` }}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold" style={{ color: SCHOOL_COLORS[c] }}>
                    {SCHOOL_NAMES[c]}
                  </span>
                  <span className="flex gap-1">
                    {range(cap).map((k) => (
                      <span
                        key={k}
                        className="min-w-10 rounded px-1.5 py-0.5 text-center text-xs"
                        style={{
                          background: held[c][k] !== undefined ? 'rgba(52,211,153,0.2)' : 'rgba(148,163,184,0.08)',
                          color: held[c][k] !== undefined ? INK.good : INK.muted,
                        }}
                      >
                        {held[c][k] !== undefined ? STUDENT_NAMES[held[c][k]] : 'empty'}
                      </span>
                    ))}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {market.schoolPriorities[c].map((s) => STUDENT_NAMES[s]).join(' › ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${step} / ${total}`} label="proposals made" tone="amber" />
          <DemoStat value={events.slice(0, step).filter((e) => e.result === 'rejected' || e.bumped !== undefined).length} label="rejections so far" />
          <DemoStat value={done ? envy : '—'} label="blocking pairs at the end" alarming={done && envy > 0} />
        </div>
        <DemoCallout>
          {!last ? (
            <>Every doctor is free. Press Next proposal: the first free doctor applies to the top hospital on her list.</>
          ) : done ? (
            <>
              Nobody is free who still has a hospital left to try, so the held offers become final. The matching is stable: no
              doctor and hospital both prefer each other to what they got. {STUDENT_NAMES[last.student]}’s last proposal ended it
              after {total} proposals.
            </>
          ) : last.result === 'rejected' ? (
            <>
              {STUDENT_NAMES[last.student]} proposed to {SCHOOL_NAMES[last.school]}, which is full of doctors it ranks higher, so it
              said no. She will try the next hospital on her list.
            </>
          ) : last.bumped !== undefined ? (
            <>
              {SCHOOL_NAMES[last.school]} was full, but it ranks {STUDENT_NAMES[last.student]} above {STUDENT_NAMES[last.bumped]}, so
              it holds her and sends {STUDENT_NAMES[last.bumped]} back into the market. Holding is not accepting: that is why the
              algorithm is called deferred acceptance.
            </>
          ) : (
            <>
              {SCHOOL_NAMES[last.school]} had a free post and holds {STUDENT_NAMES[last.student]}, her{' '}
              {ordinal(market.studentPrefs[last.student].indexOf(last.school))} choice, for now.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setStep((k) => Math.min(total, k + 1))} disabled={done}>
            Next proposal
          </ActionButton>
          <ActionButton onClick={() => setStep(total)} disabled={done}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={() => setStep(0)}>Start again</ActionButton>
          <ActionButton
            onClick={() => {
              const s = seed + 1;
              setSeed(s);
              reset(dealMarket(s, N, CAPS));
            }}
          >
            Deal new rankings
          </ActionButton>
        </div>
        <DemoNote>
          Doctor-proposing deferred acceptance as in the computation: the lowest-numbered free doctor proposes next. The final
          matching does not depend on that order. A filled chip is the hospital holding her; a struck-out one has rejected her.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
