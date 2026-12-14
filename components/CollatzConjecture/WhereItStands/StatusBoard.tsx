'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { AS_OF, STATUS_CARDS, STATUS_LABELS, TOPIC_LABELS, filterCards, formatDate, type Status, type Topic } from '@/lib/collatz/status';
import { groupDigits } from '@/lib/collatz/input';
import { MathText } from '@/components/shared/MathText';
import { INK } from '../shared/palette';

/**
 * The status board: every card dated and sourced, filterable by status and topic. The headline
 * number 2⁷¹ is computed exactly rather than typed.
 */

const STATUS_COLOUR: Record<Status, string> = {
  proved: INK.holds,
  checked: INK.data,
  open: INK.open,
  claim: INK.open,
  invalid: INK.fails,
};

const STATUSES = Object.keys(STATUS_LABELS) as Status[];
const TOPICS = Object.keys(TOPIC_LABELS) as Topic[];

function Marker({ status }: { status: Status }) {
  const c = STATUS_COLOUR[status];
  return (
    <svg width={12} height={12} viewBox="0 0 12 12" aria-hidden className="mt-1 shrink-0">
      {status === 'open' ? (
        <circle cx={6} cy={6} r={4.5} fill="none" stroke={c} strokeWidth={2} />
      ) : status === 'claim' ? (
        <>
          <circle cx={6} cy={6} r={4.5} fill="none" stroke={c} strokeWidth={2} />
          <path d="M6 1.5 A4.5 4.5 0 0 1 6 10.5 Z" fill={c} />
        </>
      ) : status === 'invalid' ? (
        <path d="M2 2 L10 10 M10 2 L2 10" stroke={c} strokeWidth={2} />
      ) : (
        <circle cx={6} cy={6} r={5} fill={c} />
      )}
    </svg>
  );
}

export function StatusBoard() {
  const [statuses, setStatuses] = useState<Set<Status>>(() => new Set(STATUSES));
  const [topics, setTopics] = useState<Set<Topic>>(() => new Set(TOPICS));
  const cards = useMemo(() => filterCards(STATUS_CARDS, statuses, topics), [statuses, topics]);
  const bound = useMemo(() => groupDigits(BigInt(2) ** BigInt(71)), []);

  const toggle = <T,>(set: Set<T>, value: T, update: (s: Set<T>) => void) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    update(next);
  };

  const counts = STATUSES.map((s) => ({ s, n: cards.filter((c) => c.status === s).length })).filter((c) => c.n > 0);
  const callout =
    cards.length === 0
      ? 'No cards match: switch on at least one status and one topic.'
      : `${cards.length} of ${STATUS_CARDS.length} cards: ${counts.map((c) => `${c.n} ${STATUS_LABELS[c.s].toLowerCase()}`).join(', ')}. ${
          statuses.has('claim') && cards.some((c) => c.status === 'claim')
            ? 'Unrefereed claims are recorded with their dates and sources, and change nothing else on the board until they are checked.'
            : topics.has('almost-all') && cards.some((c) => c.topic === 'almost-all')
              ? 'Every “almost all” result leaves room for exceptions: a set of density zero can still be infinite.'
              : 'Every card carries its own date; results this recent can change.'
        }`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="text-sm">
          Checked by computer: every start below 2⁷¹ = <span className="font-mono [overflow-wrap:anywhere]">{bound}</span>. Board as of {formatDate(AS_OF)}.
        </p>
        <ul className="space-y-2">
          {cards.map((c) => (
            <li key={c.id} className="flex gap-2 rounded-md p-2" style={{ background: INK.panel }}>
              <Marker status={c.status} />
              <div className="min-w-0 text-sm">
                <p className="font-semibold">
                  <MathText>{c.title}</MathText>{' '}
                  <span className="text-xs font-normal" style={{ color: STATUS_COLOUR[c.status] }}>
                    {STATUS_LABELS[c.status]} · {formatDate(c.date)}
                  </span>
                </p>
                <p className="text-xs leading-relaxed" style={{ color: INK.text }}>
                  <MathText>{c.summary}</MathText>
                </p>
                <p className="text-xs [overflow-wrap:anywhere]" style={{ color: INK.dim }}>
                  {c.source}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
          {STATUSES.map((s) => (
            <ToggleButton key={s} pressed={statuses.has(s)} onPressedChange={() => toggle(statuses, s, setStatuses)}>
              {STATUS_LABELS[s]}
            </ToggleButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Topic">
          {TOPICS.map((t) => (
            <ToggleButton key={t} pressed={topics.has(t)} onPressedChange={() => toggle(topics, t, setTopics)}>
              {TOPIC_LABELS[t]}
            </ToggleButton>
          ))}
        </div>
        <DemoCallout tone={cards.length === 0 ? 'rose' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          Filled green: proved. Amber: checked by computer. Hollow violet: open. Half-filled violet: an unrefereed claim. Rose cross: shown invalid. Sources are listed on each
          card; the board was last checked on {formatDate(AS_OF)}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
