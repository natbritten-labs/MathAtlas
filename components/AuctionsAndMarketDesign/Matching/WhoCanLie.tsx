'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import {
  proposerManipulation,
  receiverManipulation,
  receiversPartners,
} from '@/lib/auctions-and-market-design/matching';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';
import { RECEIVER_NAMES, STUDENT_NAMES, dealRankings, ordinal } from './people';

/**
 * For every person in a one-to-one market, search all the rankings they
 * could report (every ordering of every sublist) and find the best partner
 * a lie can get them under proposer-proposing deferred acceptance.
 */

interface Deal {
  proposers: number[][];
  receivers: number[][];
}

// a three-a-side market in which a receiver gains by leaving a name off her list
const CLASSIC: Deal = {
  proposers: [
    [0, 1, 2],
    [1, 0, 2],
    [0, 1, 2],
  ],
  receivers: [
    [1, 0, 2],
    [0, 1, 2],
    [0, 1, 2],
  ],
};

function deal(seed: number): Deal {
  const rand = mulberry32(seed * 104729 + 7);
  return { proposers: dealRankings(rand, 4, 4), receivers: dealRankings(rand, 4, 4) };
}

export function WhoCanLie() {
  const [seed, setSeed] = useState(0);
  const [d, setD] = useState<Deal>(CLASSIC);
  const [focus, setFocus] = useState<string>('r0');
  const n = d.proposers.length;

  const rows = useMemo(() => {
    const out: { key: string; side: 'proposer' | 'receiver'; i: number; name: string; truthRank: number; bestRank: number; report: number[]; prefs: number[] }[] = [];
    const rank = (list: number[], x: number) => (x < 0 ? list.length : list.indexOf(x));
    for (let p = 0; p < n; p++) {
      const g = proposerManipulation(d.proposers, d.receivers, p, n);
      out.push({ key: `p${p}`, side: 'proposer', i: p, name: STUDENT_NAMES[p], truthRank: rank(d.proposers[p], g.truthful), bestRank: rank(d.proposers[p], g.best), report: g.report, prefs: d.proposers[p] });
    }
    for (let r = 0; r < n; r++) {
      const g = receiverManipulation(d.proposers, d.receivers, r, n);
      out.push({ key: `r${r}`, side: 'receiver', i: r, name: RECEIVER_NAMES[r], truthRank: rank(d.receivers[r], g.truthful), bestRank: rank(d.receivers[r], g.best), report: g.report, prefs: d.receivers[r] });
    }
    return out;
  }, [d, n]);

  const row = rows.find((x) => x.key === focus) ?? rows[0];
  const otherName = (side: 'proposer' | 'receiver', j: number) => (side === 'proposer' ? RECEIVER_NAMES[j] : STUDENT_NAMES[j]);
  const gainers = rows.filter((x) => x.bestRank < x.truthRank);
  const partners = receiversPartners(d.proposers, d.receivers);
  const label = (k: number, len: number) => (k >= len ? 'nobody' : ordinal(k));

  return (
    <DemoFrame>
      <div className="overflow-x-auto p-4" style={{ background: INK.background }}>
        <table className="w-full min-w-[340px] text-left text-xs">
          <thead className="text-slate-400">
            <tr>
              <th className="py-1 pr-2">Person</th>
              <th className="pr-2">True ranking</th>
              <th className="pr-2">Honest</th>
              <th className="pr-2">Best lie</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => {
              const gain = x.bestRank < x.truthRank;
              return (
                <tr
                  key={x.key}
                  onClick={() => setFocus(x.key)}
                  className="cursor-pointer"
                  style={{ background: x.key === focus ? 'rgba(251,191,36,0.12)' : 'transparent' }}
                >
                  <td className="py-1 pr-2 font-semibold" style={{ color: x.side === 'proposer' ? INK.you : INK.rival }}>
                    {x.name}
                  </td>
                  <td className="pr-2 text-slate-300">{x.prefs.map((j) => otherName(x.side, j)).join(' › ')}</td>
                  <td className="pr-2 tabular-nums text-slate-300">{label(x.truthRank, x.prefs.length)}</td>
                  <td className="pr-2 tabular-nums" style={{ color: gain ? INK.good : INK.muted }}>
                    {gain ? `${label(x.bestRank, x.prefs.length)} ✓` : 'no gain'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={gainers.filter((x) => x.side === 'proposer').length} label="proposers who gain by lying" />
          <DemoStat value={gainers.filter((x) => x.side === 'receiver').length} label="receivers who gain by lying" tone="cyan" />
          <DemoStat value={rows.length} label="people whose every possible report was tried" />
        </div>
        <DemoCallout>
          {row.side === 'proposer' ? (
            <>
              {row.name} proposes. Every report she could make, {row.prefs.length} names in any order or fewer, does no better than
              the truth: her honest partner is her {label(row.truthRank, row.prefs.length)} choice. Deferred acceptance is
              strategy-proof for the side that proposes.
            </>
          ) : row.bestRank < row.truthRank ? (
            <>
              {row.name} receives proposals. Honest, she ends with {otherName('receiver', partners[row.i])}, her{' '}
              {label(row.truthRank, row.prefs.length)} choice. Reporting <strong>{row.report.map((j) => STUDENT_NAMES[j]).join(' › ')}</strong>{' '}
              instead gets her {label(row.bestRank, row.prefs.length)} choice: by turning down a proposer she would really
              accept, she sets off a chain of new proposals that brings her someone better.
            </>
          ) : (
            <>
              {row.name} receives proposals but cannot gain here: her honest partner is already her{' '}
              {label(row.truthRank, row.prefs.length)} choice, or no lie sets off a chain that helps her. Try another receiver or
              deal a new market.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Who to inspect"
            value={focus}
            onValueChange={setFocus}
            options={rows.map((x) => ({ value: x.key, label: x.name }))}
          />
          <ActionButton
            onClick={() => {
              const s = seed + 1;
              setSeed(s);
              setD(deal(s));
              setFocus('r0');
            }}
          >
            Deal a four-a-side market
          </ActionButton>
          <ActionButton
            onClick={() => {
              setD(CLASSIC);
              setFocus('r0');
            }}
          >
            The classic example
          </ActionButton>
        </div>
        <DemoNote>
          Gold names propose, sky names receive. For each person the search tries every ordering of every non-empty sublist of
          their true ranking (up to {n} names), holding everyone else to the truth, and judges the result by their
          true ranking.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
