'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { blockingPairs, boston, choiceRank, deferredAcceptance, randomSchoolMarket, type Market } from '@/lib/auctions-and-market-design/matching';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';
import { SCHOOL_COLORS, SCHOOL_NAMES, STUDENT_NAMES, ordinal, range } from '../Matching/people';

/**
 * The same six children and three schools (two seats each) run through the
 * Boston mechanism, round by round, and through deferred acceptance,
 * proposal by proposal.
 */

// North is popular; Cai ranks it first and loses her safe choice under Boston
const STARTER: Market = {
  studentPrefs: [
    [0, 1, 2],
    [0, 2, 1],
    [0, 1, 2],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
  ],
  schoolPriorities: [
    [3, 5, 0, 1, 2, 4],
    [0, 2, 1, 4, 3, 5],
    [1, 4, 2, 0, 5, 3],
  ],
  capacities: [2, 2, 2],
};

const N = 6;

export function BostonVersusDA() {
  const [market, setMarket] = useState<Market>(STARTER);
  const [seed, setSeed] = useState(0);
  const [round, setRound] = useState(0);
  const [step, setStep] = useState(0);

  const b = useMemo(() => boston(market), [market]);
  const da = useMemo(() => deferredAcceptance(market), [market]);

  // Boston: seats filled after `round` rounds
  const bostonSeats: number[][] = market.capacities.map(() => []);
  b.rounds.slice(0, round).forEach((r) => r.accepted.forEach(([s, c]) => bostonSeats[c].push(s)));
  const bostonDone = round >= b.rounds.length;

  // DA: seats held after `step` proposals
  const daSeats: number[][] = market.capacities.map(() => []);
  for (const e of da.events.slice(0, step)) {
    if (e.result !== 'held') continue;
    daSeats[e.school].push(e.student);
    if (e.bumped !== undefined) daSeats[e.school] = daSeats[e.school].filter((s) => s !== e.bumped);
  }
  const daDone = step >= da.events.length;

  const bEnvy = blockingPairs(market, b.assignment);
  const daEnvy = blockingPairs(market, da.assignment);
  const avgRank = (a: number[]) => a.reduce((s, c, i) => s + choiceRank(market, i, c) + 1, 0) / N;

  const reset = (m: Market) => {
    setMarket(m);
    setRound(0);
    setStep(0);
  };

  const seats = (list: number[][], title: string, done: boolean, final: number[], envy: [number, number][]) => (
    <div className="rounded-lg p-3" style={{ background: 'rgba(148,163,184,0.05)' }}>
      <div className="mb-2 text-sm font-semibold" style={{ color: INK.text }}>
        {title}
      </div>
      {market.capacities.map((cap, c) => (
        <div key={c} className="mb-1.5 flex items-center gap-2">
          <span className="w-12 text-xs font-semibold" style={{ color: SCHOOL_COLORS[c] }}>
            {SCHOOL_NAMES[c]}
          </span>
          {range(cap).map((k) => {
            const s = list[c][k];
            const envious = done && s !== undefined && envy.some(([t, cc]) => cc === c && market.schoolPriorities[c].indexOf(t) < market.schoolPriorities[c].indexOf(s));
            return (
              <span
                key={k}
                className="min-w-12 rounded px-1.5 py-0.5 text-center text-xs"
                style={{
                  background: s !== undefined ? 'rgba(52,211,153,0.18)' : 'rgba(148,163,184,0.08)',
                  color: s !== undefined ? INK.text : INK.muted,
                  border: envious ? `1px solid ${INK.bad}` : '1px solid transparent',
                }}
              >
                {s !== undefined ? STUDENT_NAMES[s] : '—'}
              </span>
            );
          })}
        </div>
      ))}
      {done && (
        <div className="mt-2 text-[11px] text-slate-400">
          {range(N)
            .map((s) => `${STUDENT_NAMES[s]}: ${final[s] < 0 ? 'none' : ordinal(choiceRank(market, s, final[s]))}`)
            .join(' · ')}
        </div>
      )}
    </div>
  );

  const lastBoston = round > 0 ? b.rounds[round - 1] : null;
  const lastDA = step > 0 ? da.events[step - 1] : null;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4" style={{ background: INK.background }}>
        <div className="grid gap-1 text-xs sm:grid-cols-2">
          {range(N).map((s) => (
            <div key={s} className="text-slate-300">
              <span className="inline-block w-10 font-semibold" style={{ color: INK.you }}>
                {STUDENT_NAMES[s]}
              </span>
              {market.studentPrefs[s].map((c) => SCHOOL_NAMES[c]).join(' › ')}
            </div>
          ))}
        </div>
        <div className="text-[11px] text-slate-400">
          Priorities: {market.capacities.map((_, c) => `${SCHOOL_NAMES[c]} ${market.schoolPriorities[c].map((s) => STUDENT_NAMES[s]).join(' › ')}`).join('; ')}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-2">
            {seats(bostonSeats, `Boston: round ${round} of ${b.rounds.length}`, bostonDone, b.assignment, bEnvy)}
            <div className="flex gap-2">
              <ActionButton primary onClick={() => setRound((r) => Math.min(b.rounds.length, r + 1))} disabled={bostonDone}>
                Next round
              </ActionButton>
              <ActionButton onClick={() => setRound(b.rounds.length)} disabled={bostonDone}>
                Finish
              </ActionButton>
            </div>
          </div>
          <div className="space-y-2">
            {seats(daSeats, `Deferred acceptance: proposal ${step} of ${da.events.length}`, daDone, da.assignment, daEnvy)}
            <div className="flex gap-2">
              <ActionButton primary onClick={() => setStep((k) => Math.min(da.events.length, k + 1))} disabled={daDone}>
                Next proposal
              </ActionButton>
              <ActionButton onClick={() => setStep(da.events.length)} disabled={daDone}>
                Finish
              </ActionButton>
            </div>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={bostonDone ? avgRank(b.assignment).toFixed(2) : '—'} label="Boston: average choice won" />
          <DemoStat value={bostonDone ? bEnvy.length : '—'} label="Boston: justified envy" alarming={bostonDone && bEnvy.length > 0} />
          <DemoStat value={daDone ? avgRank(da.assignment).toFixed(2) : '—'} label="DA: average choice won" />
          <DemoStat value={daDone ? daEnvy.length : '—'} label="DA: justified envy" />
        </div>
        <DemoCallout>
          {bostonDone && daDone ? (
            bEnvy.length > 0 ? (
              <>
                Both are finished. Under Boston, {STUDENT_NAMES[bEnvy[0][0]]} has justified envy: she would rather be at{' '}
                {SCHOOL_NAMES[bEnvy[0][1]]} and has higher priority there than a child who got a seat (outlined in rose), but she
                ranked it too low and its seats went in an earlier round. Deferred acceptance leaves no such case, because no
                seat is final until the end.
              </>
            ) : (
              <>
                Both are finished, and in this market Boston happens to leave no justified envy. Deal a new city: it usually
                does, because Boston rewards ranking a school first more than having priority at it.
              </>
            )
          ) : lastBoston && !bostonDone ? (
            <>
              Boston round {lastBoston.round}: every child still without a seat applies to her {ordinal(lastBoston.round - 1)}{' '}
              choice, and schools fill their remaining seats for good, in priority order. A child who loses her first choice
              finds her second choice may already be full of children who ranked it first.
            </>
          ) : lastDA ? (
            <>
              Deferred acceptance: {STUDENT_NAMES[lastDA.student]} applies to {SCHOOL_NAMES[lastDA.school]}, which{' '}
              {lastDA.result === 'rejected' ? 'turns her down' : lastDA.bumped !== undefined ? `holds her and bumps ${STUDENT_NAMES[lastDA.bumped]}` : 'holds her for now'}.
              Nothing is final until no one is rejected.
            </>
          ) : (
            <>Step each mechanism. Boston accepts permanently in every round; deferred acceptance only ever holds seats.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              const s = seed + 1;
              setSeed(s);
              reset(randomSchoolMarket(mulberry32(s * 31 + 5), N, [2, 2, 2], [1, 0.4, 0], 0.7, 3));
            }}
          >
            Deal a new city
          </ActionButton>
          <ActionButton onClick={() => reset(STARTER)}>The first city</ActionButton>
        </div>
        <DemoNote>
          Every child ranks all three schools truthfully. Schools rank children by walk zone and then a lottery. Justified envy
          counts child–school pairs where the child prefers the school and outranks someone placed there.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
