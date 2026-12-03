'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { makeProfile, permutations } from '@/lib/economics/social-choice/profiles';
import { RANKED_RULES, RULE_NAMES, type RankedRuleId } from '@/lib/economics/social-choice/rules';
import { groupDeviations } from '@/lib/economics/social-choice/manipulation';
import { CANDIDATE, letter } from '../shared/palette';
import { CandidateChip, RankingChips } from '../shared/Chips';
import { ProfileEditor } from '../shared/ProfileEditor';

/**
 * A manipulation finder. Pick a group of like-minded voters (click their
 * ballot card) and the lab tries every other ballot they could cast
 * together. Ballots that elect someone the group truly prefers to the
 * honest winner glow: lying pays.
 */

const RANKINGS = permutations(3);
const RULES: RankedRuleId[] = ['plurality', 'irv', 'borda', 'condorcet'];
const PRESETS: { name: string; rule: RankedRuleId; counts: number[]; group: number }[] = [
  // orders: ABC, ACB, BAC, BCA, CAB, CBA
  { name: 'Compromise under plurality', rule: 'plurality', counts: [8, 0, 0, 7, 0, 6], group: 5 },
  { name: 'Burying under Borda', rule: 'borda', counts: [3, 0, 2, 0, 0, 0], group: 2 },
  { name: 'Compromise under instant runoff', rule: 'irv', counts: [35, 0, 32, 0, 0, 33], group: 5 },
  { name: 'Breaking a cycle', rule: 'condorcet', counts: [4, 0, 0, 3, 2, 0], group: 3 },
];

export function BallotLab() {
  const [counts, setCounts] = useState<number[]>(PRESETS[0].counts);
  const [rule, setRule] = useState<RankedRuleId>('plurality');
  const [group, setGroup] = useState(5);
  const [cast, setCast] = useState<number[] | null>(null);
  const profile = useMemo(() => makeProfile(3, RANKINGS.map((r, i) => [r, counts[i]] as const)), [counts]);
  const n = counts.reduce((a, b) => a + b, 0);
  const truth = RANKINGS[group];
  const { sincere, outcomes } = useMemo(() => groupDeviations(RANKED_RULES[rule], profile, group), [rule, profile, group]);
  const wins = outcomes.filter((o) => o.better);
  const castOutcome = cast ? outcomes.find((o) => o.ballot.join() === cast.join()) : null;
  const shown = castOutcome?.winner ?? sincere;

  return (
    <DemoFrame>
      <div className="space-y-4 bg-[#0a0a1a] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-center gap-6 text-center">
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs text-muted-foreground">Honest ballots elect</span>
            <span className="flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold text-[#0a0a1a]" style={{ backgroundColor: CANDIDATE[sincere], boxShadow: `0 0 22px ${CANDIDATE[sincere]}` }}>
              {letter(sincere)}
            </span>
          </div>
          <span className="text-2xl text-muted-foreground" aria-hidden="true">→</span>
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs text-muted-foreground">{cast ? 'With the group’s new ballot' : 'Pick a ballot below'}</span>
            <span
              className={cn('flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold text-[#0a0a1a] transition-all duration-300', !cast && 'opacity-30')}
              style={{ backgroundColor: CANDIDATE[shown], boxShadow: castOutcome?.better ? `0 0 30px ${CANDIDATE[shown]}` : undefined }}
            >
              {letter(shown)}
            </span>
          </div>
        </div>
        <div className="mx-auto max-w-2xl rounded-lg border border-primary/40 bg-primary/5 p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">The {counts[group]} voters who truly rank</span>
            <RankingChips ranking={truth} />
            <span className="text-muted-foreground">could instead all cast:</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-5">
            {outcomes.map((o) => (
              <button
                key={o.ballot.join()}
                type="button"
                onClick={() => setCast(cast?.join() === o.ballot.join() ? null : o.ballot)}
                aria-pressed={cast?.join() === o.ballot.join()}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-md border p-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  o.better ? 'border-emerald-400/70 bg-emerald-500/15' : 'border-border',
                  cast?.join() === o.ballot.join() && 'ring-2 ring-white/70'
                )}
              >
                <RankingChips ranking={o.ballot} className="scale-90" />
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  elects <CandidateChip c={o.winner} className="h-4 w-4 text-[9px]" />
                  {o.better && <span className="font-semibold text-emerald-300">better</span>}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Voting rule" options={RULES.map((r) => ({ value: r, label: RULE_NAMES[r] }))} value={rule} onValueChange={(r) => { setRule(r); setCast(null); }} />
        <ProfileEditor rankings={RANKINGS} counts={counts} onChange={(c) => { setCounts(c); setCast(null); }} highlight={group} onSelect={(g) => { setGroup(g); setCast(null); }} />
        <DemoCallout tone={wins.length ? 'emerald' : 'indigo'}>
          {n === 0 || counts[group] === 0 ? (
            <>Select a ballot card that has voters, by clicking its chips.</>
          ) : wins.length ? (
            <>
              Honest voting elects <strong style={{ color: CANDIDATE[sincere] }}>{letter(sincere)}</strong>, their{' '}
              {['first', 'second', 'last'][truth.indexOf(sincere)]} choice. By casting{' '}
              <RankingChips ranking={wins[0].ballot} className="mx-1 align-middle" /> instead they elect{' '}
              <strong style={{ color: CANDIDATE[wins[0].winner] }}>{letter(wins[0].winner)}</strong>, whom they truly prefer.
              {wins[0].ballot[0] !== truth[0] ? ' They betray their favourite to get a better result.' : ' They bury a rival below a candidate they like even less.'}
            </>
          ) : (
            <>No ballot does better for this group than the honest one. Try another group, another rule, or the presets.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.name}
              onClick={() => {
                setCounts(p.counts);
                setRule(p.rule);
                setGroup(p.group);
                setCast(null);
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          Click the chips on any ballot card to make that group the one considering a strategy. All voters in the group switch together; ties go
          to the earlier letter. With three candidates, instant runoff and the two-round runoff are the same rule.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
