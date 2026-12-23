'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import {
  APPROACHES,
  AS_OF,
  CLAIMS,
  FAMILIES,
  FLAVOURS,
  NOT_PROVIDED,
  PROOF_BOARD,
  STANDING,
  TRUST_CHAIN,
  chainVerdict,
  scoreboard,
  type BoardAnswer,
  type ChainLinkId,
  type ChainVerdict,
  type Flavour,
} from '@/lib/rh/state-of-play';
import { PanelTitle, Prose, SourceLinks, StatusChip, yearText } from './shared';

/**
 * “The Proof Nobody Has Read Yet”. Four parts: a status board for the proof
 * of November 2026, with what is settled, what happens next and which families
 * of L-functions are covered; the chain of trust behind a kernel check, with
 * links the reader can suppose broken; the older lines of attack and the
 * record of claims; and a scoreboard of how far the older methods had come.
 */

const ANSWER_LABEL: Record<BoardAnswer, string> = { yes: 'Yes', partly: 'Partly', 'not-yet': 'Not yet' };
const ANSWER_CLASS: Record<BoardAnswer, string> = {
  yes: 'border-emerald-400/60 bg-emerald-400/10 text-emerald-300',
  partly: 'border-amber-400/60 bg-amber-400/10 text-amber-200',
  'not-yet': 'border-slate-400/60 bg-slate-400/10 text-slate-200',
};

const VERDICT_LABEL: Record<ChainVerdict, string> = {
  holds: 'The theorem is established',
  'holds-with-less-margin': 'Still established, with less margin',
  'not-established': 'The theorem is not established',
};
const VERDICT_TONE: Record<ChainVerdict, 'emerald' | 'amber' | 'rose'> = {
  holds: 'emerald',
  'holds-with-less-margin': 'amber',
  'not-established': 'rose',
};

const BOARD_GROUPS = [
  { id: 'settled' as const, title: 'Settled' },
  { id: 'next' as const, title: 'What happens next' },
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-11-21" as "21 November 2026". */
function longDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

const FLAVOUR_OPTIONS = [
  { value: 'all' as const, label: 'All' },
  ...FLAVOURS.map((flavour) => ({ value: flavour, label: flavour[0].toUpperCase() + flavour.slice(1) })),
];

export function LinesOfAttack() {
  const [openRow, setOpenRow] = useState<string | null>('formal-proof');
  const [failed, setFailed] = useState<ChainLinkId[]>([]);
  const [focus, setFocus] = useState<ChainLinkId>('kernel');
  const [flavour, setFlavour] = useState<Flavour | 'all'>('all');
  const [openApproach, setOpenApproach] = useState<string | null>('geometric');

  const verdict = chainVerdict(failed);
  const focused = TRUST_CHAIN.find((link) => link.id === focus) ?? TRUST_CHAIN[0];
  const rows = useMemo(() => scoreboard(), []);
  const approaches = APPROACHES.filter((a) => flavour === 'all' || a.flavour === flavour);
  const count = (answer: BoardAnswer) => PROOF_BOARD.filter((row) => row.answer === answer).length;

  const toggleFailed = (id: ChainLinkId) => {
    setFocus(id);
    setFailed((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  };

  return (
    <DemoFrame>
      {/* Part 1: the status board */}
      <PanelTitle>Proved: yes. The proof of November 2026, as it stood on {AS_OF}</PanelTitle>
      {BOARD_GROUPS.map((group) => (
        <div key={group.id} className="px-4 pb-4 pt-3">
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">{group.title}</div>
          <ul className="divide-y rounded-lg border">
            {PROOF_BOARD.filter((row) => row.group === group.id).map((row) => {
              const open = openRow === row.id;
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-left text-sm hover:bg-muted/40"
                    aria-expanded={open}
                    onClick={() => setOpenRow(open ? null : row.id)}
                  >
                    <span className={`inline-block w-[4.5rem] shrink-0 rounded border px-1.5 py-0.5 text-center text-xs font-semibold ${ANSWER_CLASS[row.answer]}`}>
                      {ANSWER_LABEL[row.answer]}
                    </span>
                    <span className="min-w-[12rem] flex-1 font-medium">{row.question}</span>
                    <span className="text-xs text-muted-foreground">{row.verdict}</span>
                  </button>
                  {open && (
                    <div className="space-y-2 border-t bg-muted/20 px-3 py-3 text-sm">
                      <p>
                        <Prose>{row.text}</Prose>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Latest source dated {longDate(row.date)}.{' '}
                        {row.basis === 'primary'
                          ? 'Based on documents written by the people involved.'
                          : 'Based on reporting, and on the absence of any announcement.'}{' '}
                        <SourceLinks sources={row.sources} />
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value="Proved" label="the Riemann hypothesis, on 20 November 2026" tone="emerald" />
          <DemoStat value={String(count('yes'))} label="questions answered yes: the proof, the check, the statement" tone="emerald" />
          <DemoStat value={String(count('partly'))} label="answered partly: a readable proof, the generalised hypothesis, the AI system’s part, the idea" tone="amber" />
          <DemoStat value={String(count('not-yet'))} label="still to come: a referee’s report and the Clay Institute’s ruling" />
        </div>
        <DemoNote>
          Open a row for the answer and its sources. The first group is settled. The second lists what happens
          next, and none of it is a doubt about the theorem; they were last
          checked on {AS_OF} and will go out of date.
        </DemoNote>
      </DemoControls>

      {/* The families covered */}
      <PanelTitle>Which L-functions the proofs cover, on {AS_OF}</PanelTitle>
      <ul className="space-y-2 px-4 pb-4 pt-3">
        {FAMILIES.map((family) => (
          <li key={family.id} className="rounded-lg border p-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-medium">{family.name}</span>
              <StatusChip status={family.status} />
              {family.released && <span className="text-xs text-muted-foreground">{longDate(family.released)}</span>}
            </div>
            <p className="mt-1 text-muted-foreground">{family.text}</p>
            <SourceLinks sources={family.sources} />
          </li>
        ))}
      </ul>

      {/* Part 2: the chain of trust */}
      <PanelTitle>What a kernel check does and does not establish</PanelTitle>
      <div className="space-y-3 px-4 pb-4 pt-3">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {TRUST_CHAIN.map((link, i) => {
            const down = failed.includes(link.id);
            return (
              <li
                key={link.id}
                className={`rounded-lg border p-3 text-sm ${down ? 'border-rose-400/60 bg-rose-400/10' : 'border-emerald-400/30 bg-emerald-400/5'} ${focus === link.id ? 'ring-1 ring-primary' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button type="button" className="text-left font-medium underline-offset-2 hover:underline" onClick={() => setFocus(link.id)}>
                    {i + 1}. {link.title}
                  </button>
                  <span className="shrink-0 rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {link.checkedBy === 'people' ? 'people' : 'machine'}
                  </span>
                </div>
                <div className="mt-2">
                  <ToggleButton pressed={down} onPressedChange={() => toggleFailed(link.id)} tone="rose" size="sm">
                    {down ? 'Supposed broken' : 'Suppose this failed'}
                  </ToggleButton>
                </div>
              </li>
            );
          })}
        </ol>
        <DemoCallout tone={VERDICT_TONE[verdict.verdict]}>
          <span className="font-semibold">{VERDICT_LABEL[verdict.verdict]}.</span>{' '}
          {verdict.reasons.length === 0 ? 'Every link holds: the formal statement follows from the standard axioms.' : verdict.reasons.join(' ')}
        </DemoCallout>
        <div className="rounded-lg border bg-muted/20 p-3 text-sm">
          <div className="font-medium">{focused.title}</div>
          <dl className="mt-2 space-y-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">What it does</dt>
              <dd>{focused.role}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">If it failed</dt>
              <dd>{focused.ifItFails}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">What guards it</dt>
              <dd>{focused.guard}</dd>
            </div>
          </dl>
        </div>
        <div>
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">What no check of this kind gives</div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {NOT_PROVIDED.map((item) => (
              <li key={item.id} className="rounded-lg border border-dashed p-3 text-sm">
                <span className="font-medium">{item.title}.</span> <span className="text-muted-foreground">{item.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setFailed([])} disabled={failed.length === 0}>
            Reset: every link holds
          </ActionButton>
          <ActionButton onClick={() => { setFailed(['kernel']); setFocus('kernel'); }}>A kernel bug</ActionButton>
          <ActionButton onClick={() => { setFailed(['kernel', 'rechecks']); setFocus('rechecks'); }}>A bug in every checker</ActionButton>
          <ActionButton onClick={() => { setFailed(['meaning']); setFocus('meaning'); }}>A mis-stated theorem</ActionButton>
        </div>
        <DemoNote>
          Press “Suppose this failed” on any link, or several, and read what would follow. Green links hold, rose
          ones are supposed broken. This is how any kernel-checked proof works: it describes the kind of check that
          was made on the 2026 proof, whose links are the first three rows of the board above, and nothing here is
          a claim about the inside of that proof.
        </DemoNote>
      </DemoControls>

      {/* Part 3: lines of attack and the record of claims */}
      <PanelTitle>The older lines of attack</PanelTitle>
      <div className="space-y-3 px-4 pb-4 pt-3">
        <OptionGroup options={FLAVOUR_OPTIONS} value={flavour} onValueChange={setFlavour} aria-label="Filter the approaches by flavour" className="flex-wrap" />
        <ul className="grid gap-2 md:grid-cols-2">
          {approaches.map((approach) => {
            const open = openApproach === approach.id;
            const href = approach.lesson.startsWith('/') ? approach.lesson : `/riemann-hypothesis/${approach.lesson}`;
            return (
              <li key={approach.id} className={`rounded-lg border text-sm ${open ? 'md:col-span-2' : ''}`}>
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-left hover:bg-muted/40"
                  aria-expanded={open}
                  onClick={() => setOpenApproach(open ? null : approach.id)}
                >
                  <span className="flex-1 font-medium">{approach.title}</span>
                  <span className="rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">{approach.flavour}</span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">{yearText(approach.year)}</span>
                </button>
                {open && (
                  <div className="space-y-2 border-t bg-muted/20 px-3 py-3">
                    <p className="text-xs text-muted-foreground">{approach.people}</p>
                    <p>
                      <Prose>{approach.text}</Prose>
                    </p>
                    <p>
                      <span className="font-medium">What was proved along it.</span> <Prose>{approach.proved}</Prose>
                    </p>
                    <p>
                      <span className="font-medium">The obstacle.</span> <Prose>{approach.obstacle}</Prose>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      See also:{' '}
                      <Link href={href} className="text-primary underline underline-offset-2">
                        {approach.lessonTitle}
                      </Link>
                      . <SourceLinks sources={approach.sources} />
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="pt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">The record of claims</div>
        <ol className="space-y-3 border-l pl-4">
          {CLAIMS.map((claim) => (
            <li key={claim.id} className="text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono tabular-nums">{yearText(claim.year)}</span>
                <span className="font-medium">{claim.people}</span>
                <StatusChip status={claim.status} />
              </div>
              <p className="text-muted-foreground">
                <Prose>{claim.text}</Prose> <SourceLinks sources={claim.sources} />
              </p>
            </li>
          ))}
        </ol>
      </div>
      <DemoControls>
        <DemoNote>
          Filter the roads by flavour and open a card for the idea, what was proved along it and where it stopped.
          The claims are listed without comment on the people, who include some of the best mathematicians of their
          time. Each earlier claim was judged by specialists reading it, and none survived. The proof of November
          2026 was checked without anyone reading it, which is why the questions on the board above are new ones.
        </DemoNote>
      </DemoControls>

      {/* Part 4: standing and scoreboard */}
      <PanelTitle>The scoreboard: what older methods had reached, and the proof</PanelTitle>
      <div className="space-y-3 px-4 pb-4 pt-3">
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Measure</th>
                <th className="px-3 py-2 font-medium">Established</th>
                <th className="px-3 py-2 font-medium">The theorem says</th>
                <th className="px-3 py-2 font-medium">How it is known</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={`border-t align-top ${row.id === 'full-statement' ? 'bg-violet-400/10' : ''}`}>
                  <td className="px-3 py-2 font-medium">{row.label}</td>
                  <td className="px-3 py-2 font-mono text-xs tabular-nums">
                    <Prose>{row.known}</Prose>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    <Prose>{row.hypothesis}</Prose>
                  </td>
                  <td className="px-3 py-2 text-xs">
                    <StatusChip status={row.status} />
                    <div className="mt-1 text-muted-foreground">{row.who}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details className="rounded-lg border bg-muted/30 text-sm">
          <summary className="cursor-pointer px-3 py-2 font-medium">The problem’s standing, and the prize</summary>
          <ul className="space-y-3 border-t px-3 py-3 text-xs">
            {STANDING.map((entry) => (
              <li key={entry.id}>
                <span className="font-mono tabular-nums">{yearText(entry.year)}</span> · <span className="font-medium">{entry.people}</span>{' '}
                <StatusChip status={entry.status} />
                <br />
                <Prose>{entry.text}</Prose> <SourceLinks sources={entry.sources} />
              </li>
            ))}
          </ul>
        </details>
      </div>
      <DemoControls>
        <DemoNote>
          Every number in the table is computed from the sourced data behind this lesson: the width is the best
          stored zero-free region evaluated at the verified height, and the density exponent is the largest value
          of the best bound over all σ. The first six rows are where older methods stood when the proof arrived.
          The last row is the proof, the only one that is not a partial result.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
