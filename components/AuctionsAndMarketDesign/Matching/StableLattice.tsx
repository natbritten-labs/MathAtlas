'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import {
  allStableMatchings,
  blockingPairs,
  choiceRank,
  deferredAcceptance,
  oneToOne,
  receiverOptimal,
  type Market,
} from '@/lib/auctions-and-market-design/matching';
import { mulberry32 } from '@/lib/auctions-and-market-design/random';
import { INK } from '../shared/ink';
import { RECEIVER_COLORS, RECEIVER_NAMES, STUDENT_NAMES, dealRankings, range } from './people';

/**
 * Build a one-to-one matching by hand, see its blocking pairs, and compare
 * it with every stable matching of the market, from the proposers' best to
 * the receivers' best.
 */

const N = 5;

/** Deal rankings until the market has at least three stable matchings, so the lattice is interesting. */
function dealInteresting(seed: number): { market: Market; seed: number } {
  for (let s = seed; s < seed + 400; s++) {
    const rand = mulberry32(s * 7919 + 13);
    const m = oneToOne(dealRankings(rand, N, N), dealRankings(rand, N, N));
    if (allStableMatchings(m).length >= 3) return { market: m, seed: s };
  }
  const rand = mulberry32(seed);
  return { market: oneToOne(dealRankings(rand, N, N), dealRankings(rand, N, N)), seed };
}

const same = (a: readonly number[], b: readonly number[]) => a.every((x, i) => x === b[i]);

export function StableLattice() {
  const [{ market, seed }, setDeal] = useState(() => dealInteresting(1));
  const [mine, setMine] = useState<number[]>(() => range(N).map(() => -1));

  const stable = useMemo(() => allStableMatchings(market), [market]);
  const pOpt = useMemo(() => deferredAcceptance(market).assignment, [market]);
  const rOpt = useMemo(() => receiverOptimal(market), [market]);
  const complete = mine.every((c) => c >= 0);
  // blocking pairs are judged once everyone has a partner
  const blockers = complete ? blockingPairs(market, mine) : [];
  const isStable = complete && blockers.length === 0;
  const blockSet = new Set(blockers.map(([p, r]) => `${p}-${r}`));

  // total ranks (0 = everyone's first choice) for each side
  const pScore = (a: readonly number[]) => a.reduce((s, r, p) => s + choiceRank(market, p, r), 0);
  const rScore = (a: readonly number[]) =>
    a.reduce((s, r, p) => s + (r < 0 ? N : market.schoolPriorities[r].indexOf(p)), 0);

  const assign = (p: number, r: number) => {
    setMine((m) => m.map((x, i) => (i === p ? (x === r ? -1 : r) : x === r ? -1 : x)));
  };

  const W = 300;
  const H = 180;
  const ps = stable.map(pScore);
  const rs = stable.map(rScore);
  const xr = [Math.min(...ps) - 1, Math.max(...ps) + 1];
  const yr = [Math.min(...rs) - 1, Math.max(...rs) + 1];
  const clampTo = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const sx = (v: number) => clampTo(44 + ((v - xr[0]) / (xr[1] - xr[0])) * (W - 64), 40, W - 10);
  const sy = (v: number) => clampTo(H - 36 - ((v - yr[0]) / (yr[1] - yr[0])) * (H - 60), 14, H - 32);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 md:grid-cols-[auto_1fr]" style={{ background: INK.background }}>
        <div className="overflow-x-auto">
          <div className="mb-2 text-xs text-slate-400">Click a cell to pair a proposer (row) with a receiver (column)</div>
          <table className="border-separate" style={{ borderSpacing: 3 }}>
            <thead>
              <tr>
                <th />
                {range(N).map((r) => (
                  <th key={r} className="px-1 text-xs font-semibold" style={{ color: RECEIVER_COLORS[r] }}>
                    {RECEIVER_NAMES[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {range(N).map((p) => (
                <tr key={p}>
                  <td className="pr-1 text-xs font-semibold" style={{ color: INK.you }}>
                    {STUDENT_NAMES[p]}
                  </td>
                  {range(N).map((r) => {
                    const on = mine[p] === r;
                    const block = blockSet.has(`${p}-${r}`);
                    const pr = market.studentPrefs[p].indexOf(r) + 1;
                    const rr = market.schoolPriorities[r].indexOf(p) + 1;
                    return (
                      <td key={r}>
                        <button
                          type="button"
                          onClick={() => assign(p, r)}
                          className="h-10 w-12 rounded text-[11px] tabular-nums"
                          style={{
                            background: on ? 'rgba(52,211,153,0.3)' : block ? 'rgba(244,63,94,0.25)' : 'rgba(148,163,184,0.07)',
                            border: `1px solid ${on ? INK.good : block ? INK.bad : 'rgba(148,163,184,0.18)'}`,
                            color: INK.text,
                          }}
                          aria-label={`Pair ${STUDENT_NAMES[p]} with ${RECEIVER_NAMES[r]}: ranked ${pr} and ${rr}`}
                        >
                          {pr}·{rr}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-1 text-[11px] text-slate-400">
            Each cell: where the receiver sits in the proposer’s list · where the proposer sits in the receiver’s
          </div>
        </div>
        <div>
          <div className="mb-1 text-xs text-slate-400">Every stable matching, by how well each side does (lower is better)</div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md" role="img" aria-label={`${stable.length} stable matchings plotted by the two sides' total ranks`}>
            <line x1={34} y1={H - 26} x2={W - 10} y2={H - 26} stroke={INK.muted} />
            <line x1={34} y1={10} x2={34} y2={H - 26} stroke={INK.muted} />
            <text x={(W + 34) / 2} y={H - 8} fill={INK.muted} fontSize="10" textAnchor="middle">
              proposers’ total rank →
            </text>
            <text x={10} y={(H - 26) / 2} fill={INK.muted} fontSize="10" textAnchor="middle" transform={`rotate(-90 10 ${(H - 26) / 2})`}>
              receivers’ total →
            </text>
            {stable.map((a, k) => {
              const tag = same(a, pOpt) ? 'proposers’ best' : same(a, rOpt) ? 'receivers’ best' : '';
              return (
                <g key={k} onClick={() => setMine(a.slice())} style={{ cursor: 'pointer' }}>
                  <circle cx={sx(pScore(a))} cy={sy(rScore(a))} r={same(a, mine) ? 8 : 6} fill={tag ? INK.price : INK.rival} stroke={same(a, mine) ? INK.good : 'none'} strokeWidth={2.5} />
                  {tag && (
                    <text x={sx(pScore(a))} y={sy(rScore(a)) + (same(a, pOpt) ? -12 : 18)} fill={INK.price} fontSize="10" textAnchor="middle">
                      {tag}
                    </text>
                  )}
                </g>
              );
            })}
            {complete && !isStable && <circle cx={sx(pScore(mine))} cy={sy(rScore(mine))} r={6} fill="none" stroke={INK.bad} strokeWidth={2} />}
          </svg>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {stable.map((a, k) => (
              <ActionButton key={k} onClick={() => setMine(a.slice())} className="h-7 px-2 text-xs">
                Load #{k + 1}
              </ActionButton>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={stable.length} label="stable matchings in this market" tone="amber" />
          <DemoStat value={mine.filter((c) => c >= 0).length} label="pairs you have made" />
          <DemoStat value={blockers.length} label="blocking pairs" alarming={blockers.length > 0} />
        </div>
        <DemoCallout>
          {mine.every((c) => c < 0) ? (
            <>
              Make a matching by clicking one cell in each row, or load a stable matching from the plot. A cell turns rose when its
              two people would both rather be with each other than with their partners.
            </>
          ) : isStable && same(mine, pOpt) ? (
            <>
              Stable, and it is the one deferred acceptance finds when proposers propose: every proposer has her best partner in
              any stable matching, and every receiver her worst. It sits at the left of the plot.
            </>
          ) : isStable && same(mine, rOpt) ? (
            <>
              Stable, and the mirror image: the matching receivers would get if they proposed. Every receiver does as well as any
              stable matching allows, every proposer as badly. Between the two ends, one side’s gain is the other’s loss.
            </>
          ) : isStable ? (
            <>
              Stable, and in between: some proposers do better here than in the receivers’ best matching, some receivers better
              than in the proposers’ best. Stable matchings form a lattice ordered by this tug of war.
            </>
          ) : blockers.length > 0 ? (
            <>
              {blockers.length} blocking {blockers.length === 1 ? 'pair' : 'pairs'}: for example {STUDENT_NAMES[blockers[0][0]]} and{' '}
              {RECEIVER_NAMES[blockers[0][1]]} prefer each other to their current partners, so this matching would unravel.
            </>
          ) : (
            <>Give every proposer a partner and the matching will be tested for blocking pairs.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setMine(range(N).map(() => -1))}>Clear</ActionButton>
          <ActionButton
            onClick={() => {
              setDeal(dealInteresting(seed + 1));
              setMine(range(N).map(() => -1));
            }}
          >
            Deal a new market
          </ActionButton>
        </div>
        <DemoNote>
          All stable matchings are found by checking every possible matching for blocking pairs. Markets are dealt until there
          are at least three, so the two ends differ; many random markets have only one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
