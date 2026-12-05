'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import {
  bestManipulation,
  bostonAssignment,
  choiceRank,
  daAssignment,
  randomSchoolMarket,
  type Market,
} from '@/lib/auctions-and-market-design/matching';
import { mulberry32, permutations } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';
import { SCHOOL_COLORS, SCHOOL_NAMES, ordinal, promote } from '../Matching/people';

/**
 * You are one family among twelve applying to four schools with three seats
 * each. Your true ranking is fixed; choose the ranking you submit and see
 * what each mechanism gives you, with everyone else reporting truthfully.
 */

const TRUE = [0, 1, 2, 3];
const CAPS = [3, 3, 3, 3];
const STUDENTS = 12;
const ALL_REPORTS = permutations(TRUE);
const RANK_COLORS = [INK.good, '#a3e635', INK.price, '#fb923c', INK.bad];

function city(seed: number): Market {
  const m = randomSchoolMarket(mulberry32(seed * 977 + 3), STUDENTS, CAPS, [1, 0.7, 0.35, 0], 0.5, 4);
  return { ...m, studentPrefs: m.studentPrefs.map((p, i) => (i === 0 ? TRUE.slice() : p)) };
}

export function FamilyStrategy() {
  const [seed, setSeed] = useState(6);
  const [report, setReport] = useState<number[]>(TRUE);
  const market = useMemo(() => city(seed), [seed]);

  const withReport = (r: number[]): Market => ({ ...market, studentPrefs: market.studentPrefs.map((p, i) => (i === 0 ? r : p)) });
  // judged by the true list, which is market.studentPrefs[0] = TRUE
  const rankOf = (c: number) => choiceRank(market, 0, c);

  const bTruth = bostonAssignment(market)[0];
  const dTruth = daAssignment(market)[0];
  const bMine = bostonAssignment(withReport(report))[0];
  const dMine = daAssignment(withReport(report))[0];
  const bBest = useMemo(() => bestManipulation(bostonAssignment, market, 0, 4), [market]);
  const dBest = useMemo(() => bestManipulation(daAssignment, market, 0, 4), [market]);
  const grid = useMemo(
    () => ALL_REPORTS.map((r) => ({ r, b: bostonAssignment(withReport(r))[0], d: daAssignment(withReport(r))[0] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [market]
  );

  const name = (c: number) => (c < 0 ? 'no school' : SCHOOL_NAMES[c]);
  const honest = report.every((c, i) => c === TRUE[i]);
  const bostonPunishes = rankOf(bBest.best) < rankOf(bTruth);

  const cell = (c: number, key: string, current: boolean) => (
    <span
      key={key}
      className="inline-block h-5 w-full rounded-sm"
      style={{ background: RANK_COLORS[Math.min(4, rankOf(c))], outline: current ? `2px solid ${INK.value}` : 'none', outlineOffset: 1 }}
      title={name(c)}
    />
  );

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background }}>
        <div>
          <div className="mb-1 text-xs text-slate-400">Your true ranking: {TRUE.map((c) => SCHOOL_NAMES[c]).join(' › ')}</div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">The ranking you submit (click to move up):</span>
            {report.map((c, k) => (
              <button
                key={c}
                type="button"
                onClick={() => setReport(promote(report, c))}
                className="rounded px-2 py-1 text-xs font-semibold"
                style={{ background: `${SCHOOL_COLORS[c]}33`, border: `1px solid ${SCHOOL_COLORS[c]}`, color: INK.text }}
              >
                {k + 1}. {SCHOOL_NAMES[c]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-xs text-slate-400">What each of the 24 possible rankings gets you (colour = how you rank the school you get)</div>
          <div className="grid gap-1" style={{ gridTemplateColumns: '64px repeat(24, minmax(0, 1fr))' }}>
            <span className="text-[11px] text-slate-300">Boston</span>
            {grid.map((g, k) => cell(g.b, `b${k}`, g.r.every((c, i) => c === report[i])))}
            <span className="text-[11px] text-slate-300">DA</span>
            {grid.map((g, k) => cell(g.d, `d${k}`, g.r.every((c, i) => c === report[i])))}
          </div>
          <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-slate-400">
            {['1st choice', '2nd', '3rd', '4th', 'none'].map((l, k) => (
              <span key={l} className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: RANK_COLORS[k] }} />
                {l}
              </span>
            ))}
            <span>The outlined column is the ranking you submitted; the first column is the truth.</span>
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={name(bMine)} label="Boston gives you" />
          <DemoStat value={name(dMine)} label="deferred acceptance gives you" />
          <DemoStat value={name(bBest.best)} label="best Boston can give, any ranking" alarming={bostonPunishes} />
          <DemoStat value={name(dBest.best)} label="best DA can give, any ranking" />
        </div>
        <DemoCallout>
          {honest ? (
            bostonPunishes ? (
              <>
                Honest, Boston gives you {name(bTruth)}. Yet submitting{' '}
                <strong>{bBest.report.map((c) => SCHOOL_NAMES[c]).join(' › ')}</strong> would get you {name(bBest.best)}, your{' '}
                {ordinal(rankOf(bBest.best))} choice. Ranking a popular school first wastes your first round there; under Boston the
                truth can cost you. Deferred acceptance gives you {name(dTruth)} and no ranking does better.
              </>
            ) : (
              <>
                Honest, Boston gives you {name(bTruth)} and deferred acceptance {name(dTruth)}, and in this city no other ranking
                beats the truth under either. Deal another city: often under Boston it does.
              </>
            )
          ) : rankOf(dMine) > rankOf(dTruth) ? (
            <>
              Your submitted ranking costs you under deferred acceptance: {name(dMine)} instead of {name(dTruth)}. Under DA the
              truth is always at least as good as any lie, so families need no strategy at all.
            </>
          ) : rankOf(bMine) < rankOf(bTruth) ? (
            <>
              This lie works under Boston: {name(bMine)} instead of {name(bTruth)}. A family that knows how popular each school is
              can game the system, and a family that reports honestly pays for it. Under DA your lie gets {name(dMine)}: no gain.
            </>
          ) : (
            <>
              Under this ranking Boston gives {name(bMine)} and DA {name(dMine)}. Compare the two rows: the DA row is never better
              anywhere than in its first column, the truth.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setReport(TRUE)}>Report the truth</ActionButton>
          <ActionButton onClick={() => setReport(bBest.report.length === 4 ? bBest.report : [...bBest.report, ...TRUE.filter((c) => !bBest.report.includes(c))])}>
            Use Boston’s best lie
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setReport(TRUE);
            }}
          >
            Deal another city
          </ActionButton>
        </div>
        <DemoNote>
          Eleven other families, who mostly agree North is best, report truthfully. Schools rank by walk zone, then a lottery.
          The best lie is found by trying every ordering of every sublist of your four schools, 64 reports in all, under
          each mechanism.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
