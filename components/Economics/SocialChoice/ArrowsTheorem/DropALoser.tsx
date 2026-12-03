'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { makeProfile, pairwiseMatrix, permutations, restrictProfile } from '@/lib/economics/social-choice/profiles';
import { RANKED_RULES, RULE_NAMES, bordaScores, firstChoices, type RankedRuleId } from '@/lib/economics/social-choice/rules';
import { CANDIDATE, letter } from '../shared/palette';
import { CandidateChip } from '../shared/Chips';
import { ProfileEditor } from '../shared/ProfileEditor';

/**
 * Independence of irrelevant alternatives, tested the blunt way: count the
 * ballots, then strike one losing candidate from every ballot and count
 * again. The voters' opinions of the two remaining candidates have not
 * changed, so a rule satisfying IIA must keep the same winner. Most rules
 * do not.
 */

const RANKINGS = permutations(3);
const RULES: RankedRuleId[] = ['plurality', 'irv', 'borda', 'condorcet'];
const PRESETS: { name: string; rule: RankedRuleId; counts: number[] }[] = [
  // orders: ABC, ACB, BAC, BCA, CAB, CBA
  { name: 'Plurality spoiler', rule: 'plurality', counts: [8, 0, 0, 7, 0, 6] },
  { name: 'Borda spoiler', rule: 'borda', counts: [3, 0, 0, 2, 0, 0] },
  { name: 'A Condorcet winner', rule: 'condorcet', counts: [5, 0, 4, 0, 0, 3] },
  { name: 'A cycle', rule: 'condorcet', counts: [4, 0, 0, 3, 2, 0] },
];

export function DropALoser() {
  const [counts, setCounts] = useState<number[]>(PRESETS[0].counts);
  const [rule, setRule] = useState<RankedRuleId>('plurality');
  const profile = useMemo(() => makeProfile(3, RANKINGS.map((r, i) => [r, counts[i]] as const)), [counts]);
  const n = counts.reduce((a, b) => a + b, 0);
  const M = pairwiseMatrix(profile);
  const winner = n ? RANKED_RULES[rule](profile) : -1;
  const scores = rule === 'borda' ? bordaScores(profile) : firstChoices(profile);
  const drops = [0, 1, 2].map((gone) => {
    const keep = [0, 1, 2].filter((c) => c !== gone);
    const w = n ? keep[RANKED_RULES[rule](restrictProfile(profile, keep))] : -1;
    return { gone, keep, w, spoiler: n > 0 && gone !== winner && w !== winner };
  });
  const spoilers = drops.filter((d) => d.spoiler);

  return (
    <DemoFrame>
      <div className="space-y-4 bg-[#0a0a1a] p-4 sm:p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">All three on the ballot · {RULE_NAMES[rule]}</span>
          <div className="flex items-end gap-4">
            {[0, 1, 2].map((c) => (
              <div key={c} className="flex flex-col items-center gap-1">
                <div
                  className={cn('flex items-center justify-center rounded-full font-bold text-[#0a0a1a] transition-all duration-300', c === winner ? 'h-16 w-16 text-2xl' : 'h-10 w-10 text-base opacity-60')}
                  style={{ backgroundColor: CANDIDATE[c], boxShadow: c === winner ? `0 0 28px ${CANDIDATE[c]}` : undefined }}
                >
                  {letter(c)}
                </div>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {rule === 'condorcet' ? `${[0, 1, 2].filter((b) => b !== c && M[c][b] > M[b][c]).length} wins` : `${scores[c]} ${rule === 'borda' ? 'pts' : 'first'}`}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {drops.map(({ gone, keep, w, spoiler }) => (
            <div key={gone} className={cn('rounded-lg border p-3 transition-colors', spoiler ? 'border-rose-500/70 bg-rose-500/10' : 'border-border')}>
              <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  Strike <CandidateChip c={gone} dim className="h-5 w-5 text-[10px] line-through" />
                </span>
                {gone === winner ? <span>removes the winner</span> : spoiler ? <span className="font-semibold text-rose-300">winner changes</span> : <span>no change</span>}
              </div>
              <div className="flex items-center justify-center gap-3">
                {keep.map((c, i) => (
                  <span key={c} className="flex items-center gap-3">
                    {i === 1 && <span className="font-mono text-sm tabular-nums">{M[keep[0]][keep[1]]}–{M[keep[1]][keep[0]]}</span>}
                    <span
                      className={cn('flex items-center justify-center rounded-full font-bold text-[#0a0a1a] transition-all', c === w ? 'h-11 w-11 text-lg' : 'h-8 w-8 text-sm opacity-50')}
                      style={{ backgroundColor: CANDIDATE[c], boxShadow: c === w ? `0 0 16px ${CANDIDATE[c]}` : undefined }}
                    >
                      {letter(c)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Voting rule" options={RULES.map((r) => ({ value: r, label: RULE_NAMES[r] }))} value={rule} onValueChange={setRule} />
        <ProfileEditor rankings={RANKINGS} counts={counts} onChange={setCounts} />
        <DemoCallout tone={spoilers.length ? 'rose' : 'indigo'}>
          {n === 0 ? (
            <>Add some voters.</>
          ) : spoilers.length ? (
            <>
              {spoilers.map((d) => (
                <span key={d.gone}>
                  <strong>{letter(d.gone)}</strong> loses, yet striking {letter(d.gone)} from the ballots changes the winner from{' '}
                  <strong style={{ color: CANDIDATE[winner] }}>{letter(winner)}</strong> to <strong style={{ color: CANDIDATE[d.w] }}>{letter(d.w)}</strong>.{' '}
                </span>
              ))}
              Nobody changed their mind about {letter(winner)} versus {letter(spoilers[0].w)}; an irrelevant alternative decided between them.
            </>
          ) : (
            <>Striking any loser leaves the winner in place here. Try the other presets, or shift voters until a loser starts to matter.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.name}
              onClick={() => {
                setCounts(p.counts);
                setRule(p.rule);
              }}
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          With two candidates left, every rule here reduces to majority rule, so each card shows the head-to-head count. Ties go to the earlier
          letter. With a cycle, even the Condorcet rule has to break it somehow, and then striking a loser can matter.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
