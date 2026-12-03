'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '@/components/SetTheory/shared/canvas';
import {
  analyse,
  explain,
  formatRoster,
  formatRule,
  makeClause,
  RULE_PRESETS,
  sameSet,
  WINDOW,
  type Clause,
  type Join,
  type Rule,
  type Universe,
} from '@/lib/set-theory/membership';
import { RuleClauseRow } from './RuleClauseRow';

const MAX_CLAUSES = 3;

const DEFAULT_RULE: Rule = {
  universe: 'N',
  clauses: [makeClause('even'), makeClause('greater', false, 3)],
  joins: ['and'],
};

const signed = (x: number) => (x < 0 ? `−${-x}` : String(x));
const sameRule = (a: Rule, b: Rule) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Demo 1, "Describe a set": build a set-builder rule from menus and watch its members light up on a strip
 * of integers, with the set written both ways. Tap a number to see the rule checked clause by clause.
 */
export function DescribeASet() {
  const [rule, setRule] = useState<Rule>(DEFAULT_RULE);
  const [probe, setProbe] = useState<number | null>(12);

  const analysis = useMemo(() => analyse(rule), [rule]);
  const memberSet = useMemo(() => new Set(analysis.members), [analysis]);
  const exactPreset = RULE_PRESETS.find((p) => sameRule(p.rule, rule));
  // Another preset describing the same set by a different rule (scans ±20 000, but stops at the first difference).
  const twin = useMemo(() => (exactPreset ? undefined : RULE_PRESETS.find((p) => sameSet(p.rule, rule))), [rule, exactPreset]);

  const { min, max } = WINDOW[rule.universe];
  const strip = useMemo(() => Array.from({ length: max - min + 1 }, (_, i) => min + i), [min, max]);
  const probed = probe !== null && probe >= min && probe <= max ? probe : null;
  const why = probed !== null ? explain(rule, probed) : null;

  const update = (next: Rule) => setRule(next);
  const setClause = (i: number, c: Clause) => update({ ...rule, clauses: rule.clauses.map((old, j) => (j === i ? c : old)) });
  const setJoin = (i: number, j: Join) => update({ ...rule, joins: rule.joins.map((old, k) => (k === i ? j : old)) });
  const addClause = () => update({ ...rule, clauses: [...rule.clauses, makeClause('less', false, 30)], joins: [...rule.joins, 'and'] });
  const removeClause = (i: number) =>
    update({
      ...rule,
      clauses: rule.clauses.filter((_, j) => j !== i),
      // Removing clause i drops the join in front of it (or, for the first clause, the one after it).
      joins: rule.joins.filter((_, k) => k !== Math.max(0, i - 1)),
    });
  const setUniverse = (universe: Universe) => update({ ...rule, universe });

  const roster = formatRoster(analysis);
  const n = analysis.members.length;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="space-y-1 rounded-lg border border-white/10 p-3 font-mono text-sm leading-relaxed">
          <div>
            <span className="mr-2 font-sans text-xs uppercase tracking-wide text-slate-400">rule</span>
            <span className="text-slate-100">S = {formatRule(rule)}</span>
          </div>
          <div className="break-words">
            <span className="mr-2 font-sans text-xs uppercase tracking-wide text-slate-400">list</span>
            <span style={{ color: INK.result }}>S = {roster}</span>
          </div>
        </div>
        <div
          className="grid grid-cols-10 gap-1 sm:gap-1.5 sm:grid-cols-20"
          role="group"
          aria-label={`The integers from ${signed(min)} to ${max}; members of S are lit`}
        >
          {strip.map((x) => {
            const member = memberSet.has(x);
            const isProbe = x === probed;
            return (
              <button
                key={x}
                type="button"
                onClick={() => setProbe(x)}
                aria-label={`${signed(x)}: ${member ? 'a member of S' : 'not a member of S'}`}
                aria-pressed={isProbe}
                className="flex aspect-square items-center justify-center rounded-full font-mono text-[11px] tabular-nums transition-colors duration-300 sm:text-xs"
                style={{
                  background: member ? INK.result : 'transparent',
                  color: member ? '#0b1120' : INK.muted,
                  border: `1.5px solid ${member ? INK.result : 'rgba(148, 163, 184, 0.25)'}`,
                  boxShadow: isProbe ? `0 0 0 2px ${INK.background}, 0 0 0 4px ${INK.diagonal}` : undefined,
                  fontWeight: member ? 700 : 400,
                }}
              >
                {signed(x)}
              </button>
            );
          })}
        </div>
        <p className="text-center text-xs text-slate-400">
          {analysis.below !== null && <>Continues below {signed(min)} (next: {signed(analysis.below)}). </>}
          {analysis.above !== null ? <>Continues above {max} (next member: {signed(analysis.above)}).</> : <>No members above {max}.</>}
        </p>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Presets</span>
          {RULE_PRESETS.map((p) => (
            <ActionButton key={p.id} onClick={() => setRule(p.rule)} primary={exactPreset?.id === p.id}>
              {p.name}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">x ranges over</span>
          <OptionGroup
            aria-label="Universe"
            options={[
              { value: 'N', label: 'ℕ = {0, 1, 2, …}' },
              { value: 'Z', label: 'ℤ = {…, −1, 0, 1, …}' },
            ]}
            value={rule.universe}
            onValueChange={setUniverse}
          />
        </div>
        <div className="space-y-2">
          {rule.clauses.map((c, i) => (
            <RuleClauseRow
              key={i}
              index={i}
              clause={c}
              join={i > 0 ? rule.joins[i - 1] : undefined}
              verdict={why ? why.clauses[i] : undefined}
              onChange={(next) => setClause(i, next)}
              onJoin={i > 0 ? (j) => setJoin(i - 1, j) : undefined}
              onRemove={rule.clauses.length > 1 ? () => removeClause(i) : undefined}
            />
          ))}
          {rule.clauses.length < MAX_CLAUSES && <ActionButton onClick={addClause}>Add a clause</ActionButton>}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label={`members from ${signed(min)} to ${max}`} value={String(n)} />
          <DemoStat label="continues past the strip?" value={analysis.above !== null || analysis.below !== null ? 'yes' : 'no'} />
          <DemoStat label={probed !== null ? `is ${signed(probed)} in S?` : 'tap a number'} value={why ? (why.member ? `${signed(probed!)} ∈ S` : `${signed(probed!)} ∉ S`) : '—'} />
        </div>

        {why && probed !== null && (
          <DemoCallout tone={why.member ? 'emerald' : 'rose'}>
            {why.member
              ? `${signed(probed)} ∈ S: substituting x = ${signed(probed)} makes the rule true.`
              : `${signed(probed)} ∉ S: substituting x = ${signed(probed)} makes the rule false.`}{' '}
            Each clause’s answer is marked beside it. Membership is a yes-or-no question with no in-between.
          </DemoCallout>
        )}
        {n === 0 && analysis.above === null && analysis.below === null && (
          <DemoCallout tone="amber">No integer satisfies this rule, so S = ∅, the empty set. Every impossible rule describes this same set.</DemoCallout>
        )}
        {twin && (
          <DemoCallout tone="emerald">
            Same set as the preset “{twin.name}”, checked member by member out to 20 000, though the rule is written differently. A set is its members, not
            its description.
          </DemoCallout>
        )}
        <DemoNote>
          Lit discs (blue) are the members of S; the yellow ring marks the number being checked. A “…” in the list means the set carries on beyond the
          numbers shown. “And” is applied before “or”, as in ordinary algebra.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
