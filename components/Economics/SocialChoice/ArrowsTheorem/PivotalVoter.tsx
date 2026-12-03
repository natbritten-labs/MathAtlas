'use client';

import { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import {
  copelandWelfare,
  dictatorWelfare,
  pivotalProfile,
  pivotalSequence,
  placesAbove,
  scoringWelfare,
  type Relation,
  type WelfareFunction,
} from '@/lib/economics/social-choice/arrow';
import { CANDIDATE, letter } from '../shared/palette';

/**
 * The pivotal voter, from John Geanakoplos's short proof of Arrow's
 * theorem. Every voter starts with B at the bottom, so by unanimity
 * society puts B last. Lift B to the top of one ballot at a time. By the
 * end society must put B first. A rule satisfying Arrow's conditions can
 * never leave B stuck in the middle, so B jumps from last to first at a
 * single voter, and that pivotal voter turns out to be a dictator.
 */

const VOTERS = 5;
const ROW = 40;
type RuleKey = 'borda' | 'plurality' | 'copeland' | 'dictator';
const RULES: Record<RuleKey, { name: string; f: WelfareFunction }> = {
  borda: { name: 'Borda count', f: scoringWelfare(0.5) },
  plurality: { name: 'Plurality', f: scoringWelfare(0) },
  copeland: { name: 'Head-to-head wins', f: copelandWelfare() },
  dictator: { name: 'Voter 3 dictates', f: dictatorWelfare(2) },
};

/** A social relation as rows of tied candidates, best first. */
function tiers(R: Relation): number[][] {
  const score = [0, 1, 2].map((c) => R[c].reduce((s, v) => s + v, 0));
  const order = [0, 1, 2].sort((x, y) => score[y] - score[x] || x - y);
  const out: number[][] = [];
  order.forEach((c, i) => {
    if (i > 0 && R[order[i - 1]][c] === 0) out[out.length - 1].push(c);
    else out.push([c]);
  });
  return out;
}

export function PivotalVoter() {
  const [rule, setRule] = useState<RuleKey>('borda');
  // whether each voter ranks C above A (B's moving does not change this)
  const [cFirst, setCFirst] = useState<boolean[]>([true, true, true, true, true]);
  const [k, setK] = useState(0);
  const [playing, setPlaying] = useState(false);
  const base = useMemo(() => cFirst.map((c) => (c ? [2, 0, 1] : [0, 2, 1])), [cFirst]);
  const f = RULES[rule].f;
  const seq = useMemo(() => pivotalSequence(f, base, 1), [f, base]);
  const places = seq.map((R) => placesAbove(R, 1));
  const ballots = pivotalProfile(base, 1, k);
  const social = tiers(seq[k]);
  const pivot = places.findIndex((p) => p === 0);
  const middle = places.some((p) => p === 1);

  useEffect(() => {
    if (!playing) return;
    if (k >= VOTERS) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setK((v) => v + 1), 900);
    return () => clearTimeout(id);
  }, [playing, k]);

  return (
    <DemoFrame>
      <div className="bg-[#0a0a1a] p-4 sm:p-6">
        <div className="flex items-end justify-center gap-3 sm:gap-5">
          {ballots.map((r, v) => (
            <div key={v} className="flex flex-col items-center gap-2">
              <div className="relative w-10" style={{ height: ROW * 3 }}>
                {[0, 1, 2].map((c) => (
                  <div
                    key={c}
                    className={cn(
                      'absolute left-0 flex h-9 w-9 items-center justify-center rounded-full font-bold text-[#0a0a1a] transition-transform duration-700 ease-out',
                      c === 1 && 'ring-2 ring-white/70'
                    )}
                    style={{ backgroundColor: CANDIDATE[c], transform: `translateY(${r.indexOf(c) * ROW}px)`, boxShadow: c === 1 ? `0 0 14px ${CANDIDATE[1]}` : undefined }}
                  >
                    {letter(c)}
                  </div>
                ))}
              </div>
              <button
                type="button"
                className={cn('rounded px-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', v === k - 1 && pivot === k ? 'font-bold text-amber-300' : 'text-muted-foreground')}
                onClick={() => setCFirst(cFirst.map((c, i) => (i === v ? !c : c)))}
                aria-label={`Voter ${v + 1}: swap A and C`}
                title="Swap A and C on this ballot"
              >
                Voter {v + 1}
              </button>
            </div>
          ))}
          <div className="ml-2 flex flex-col items-center gap-2 border-l border-dashed border-border pl-4 sm:ml-4 sm:pl-6">
            <div className="relative w-24" style={{ height: ROW * 3 }}>
              {social.map((tier, t) =>
                tier.map((c, j) => (
                  <div
                    key={c}
                    className="absolute flex h-9 w-9 items-center justify-center rounded-full font-bold text-[#0a0a1a] transition-transform duration-700 ease-out"
                    style={{
                      backgroundColor: CANDIDATE[c],
                      transform: `translate(${j * 40 + (tier.length === 1 ? 26 : 6)}px, ${(t + (3 - social.length) / 2) * ROW}px)`,
                      boxShadow: c === 1 ? `0 0 18px ${CANDIDATE[1]}` : undefined,
                    }}
                  >
                    {letter(c)}
                  </div>
                ))
              )}
            </div>
            <span className="text-xs font-semibold text-foreground">Society</span>
          </div>
        </div>
        <div className="mx-auto mt-5 flex max-w-md items-end justify-between gap-1" aria-hidden="true">
          {places.map((p, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div className="relative h-14 w-full rounded bg-white/5">
                <div
                  className={cn('absolute left-1/2 h-3 w-3 -translate-x-1/2 rounded-full transition-all', i === k ? 'scale-150' : 'opacity-60')}
                  style={{ bottom: `${((2 - p) / 2) * 44 + 2}px`, backgroundColor: CANDIDATE[1], boxShadow: i === k ? `0 0 10px ${CANDIDATE[1]}` : undefined }}
                />
              </div>
              <span className={cn('text-[10px]', i === k ? 'text-foreground' : 'text-muted-foreground')}>{i}</span>
            </div>
          ))}
        </div>
        <p className="mt-1 text-center text-[10px] text-muted-foreground">B’s place in society’s ranking after 0 to 5 voters have lifted it</p>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Rule" options={(Object.keys(RULES) as RuleKey[]).map((r) => ({ value: r, label: RULES[r].name }))} value={rule} onValueChange={setRule} />
        <LabeledSlider label="Voters who have lifted B to the top" value={k} min={0} max={VOTERS} step={1} onValueChange={(v) => { setPlaying(false); setK(v); }} />
        <DemoCallout tone={middle ? 'rose' : 'amber'}>
          {middle ? (
            <>
              Under {RULES[rule].name.toLowerCase()}, B pauses in the middle of society’s ranking. Arrow’s conditions forbid that. If society
              put some X above B and B above some Y, every voter could move Y above X without changing how anyone compares B with X or with Y,
              because B sits at the very top or bottom of every ballot. Independence would keep X above B above Y, so transitivity puts X above
              Y, while unanimity now demands Y above X. So this rule must break independence somewhere.
            </>
          ) : pivot > 0 ? (
            <>
              B jumps from last to first at voter {pivot}: the pivotal voter. Geanakoplos shows that this voter alone decides society’s ranking of
              every pair not involving B, and then of every pair: a dictator.
              {rule !== 'dictator' ? ' Try toggling some voters’ A and C orders to see whether the rule keeps this all-or-nothing jump.' : ''}
            </>
          ) : (
            <>Step through the voters to see where B lands.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { if (k >= VOTERS) setK(0); setPlaying((p) => !p); }}>
            {playing ? 'Pause' : k >= VOTERS ? 'Lift again' : 'Lift B, one voter at a time'}
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setK(0); }}>Start over</ActionButton>
        </div>
        <DemoNote>
          Click a voter’s name to swap A and C on that ballot; only B moves as you step through. A tie in society’s ranking puts candidates
          side by side.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
