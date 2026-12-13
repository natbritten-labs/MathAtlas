'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { KIND_LABELS, MILESTONES, type MilestoneKind } from '@/lib/proofs/data/computerProofs';
import { INK } from '../shared/palette';

/**
 * Computer-assisted proofs, formal verification, SAT solving and AI results on one time axis,
 * filtered by kind. Each entry says who or what checked it, with its source.
 */

type Filter = MilestoneKind | 'all';
const KIND_COLOURS: Record<MilestoneKind, string> = { computation: INK.second, formal: INK.object, sat: INK.step, ai: '#a78bfa' };
const FILTERS: { value: Filter; label: string }[] = [{ value: 'all', label: 'All' }, ...(Object.keys(KIND_LABELS) as MilestoneKind[]).map((k) => ({ value: k, label: KIND_LABELS[k] }))];
const Y0 = 1974;
const Y1 = 2027;
const X0 = 16;
const X1 = 384;
const xOf = (year: number) => X0 + ((year - Y0) / (Y1 - Y0)) * (X1 - X0);

const WHAT_CHECKING_MEANS: Record<Filter, string> = {
  all: 'Four different things are called “computer proofs” here. They differ in what the computer does and in what a reader has to trust. Filter by kind to compare.',
  computation:
    'The computer does a huge but routine part of the proof: checking cases, bounding numbers. The argument that the cases are enough is human, and the programs must be trusted, or rerun independently.',
  formal:
    'Every step, routine or not, is written in a proof assistant and checked by its small kernel. The trust moves from the authors and referees to a few thousand lines of checker, and to the statement being the right one.',
  sat: 'The problem is turned into a huge Boolean formula. A “yes” comes with a colouring anyone can check; a “no” comes with a certificate of the search, terabytes long, checked by a separate program.',
  ai: 'The newest entries. A system’s proof is only as trustworthy as whatever checked it: a proof assistant, the competition’s graders, or mathematicians reading it. Each entry says which, and claims like these date fast.',
};

export function ProofTimeline() {
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState(0);
  const shown = MILESTONES.map((m, i) => ({ m, i })).filter(({ m }) => filter === 'all' || m.kind === filter);
  const current = shown.find((s) => s.i === selected) ?? shown[0];
  const m = current.m;
  const position = shown.indexOf(current);

  // Stack dots that share a year.
  const level = new Map<number, number>();
  const placed = shown.map(({ m: item, i }) => {
    const l = level.get(item.year) ?? 0;
    level.set(item.year, l + 1);
    return { item, i, x: xOf(item.year), y: 64 - l * 16 };
  });

  const choose = (f: Filter) => {
    setFilter(f);
    const first = MILESTONES.findIndex((x) => f === 'all' || x.kind === f);
    if (first >= 0) setSelected(first);
  };
  const step = (d: number) => {
    const next = shown[(position + d + shown.length) % shown.length];
    setSelected(next.i);
  };

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 400 100" width="100%" role="img" aria-label={`Timeline of ${shown.length} milestones from ${Y0} to 2026. Selected: ${m.title}, ${m.when}.`}>
          <line x1={X0} x2={X1} y1={76} y2={76} stroke={INK.grid} strokeWidth={2} />
          {[1980, 1990, 2000, 2010, 2020].map((y) => (
            <g key={y}>
              <line x1={xOf(y)} x2={xOf(y)} y1={72} y2={80} stroke={INK.muted} />
              <text x={xOf(y)} y={93} fontSize={9} fill={INK.dim} textAnchor="middle">
                {y}
              </text>
            </g>
          ))}
          {placed.map(({ item, i, x, y }) => (
            <g key={i} role="button" tabIndex={0} aria-label={`${item.title}, ${item.when}`} onClick={() => setSelected(i)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelected(i)} style={{ cursor: 'pointer' }}>
              <circle cx={x} cy={y} r={i === current.i ? 7 : 5} fill={KIND_COLOURS[item.kind]} stroke={i === current.i ? INK.highlight : INK.background} strokeWidth={i === current.i ? 2.5 : 1} />
            </g>
          ))}
          <text x={X0} y={12} fontSize={9} fill={INK.dim}>
            amber computation · teal formal · sky SAT · violet AI
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Kind" options={FILTERS} value={filter} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => step(-1)}>Earlier</ActionButton>
          <ActionButton primary onClick={() => step(1)}>
            Later
          </ActionButton>
        </div>
        <div className="space-y-1 rounded-lg border p-3 text-sm" style={{ borderColor: KIND_COLOURS[m.kind] }}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-foreground">{m.title}</span>
            <span className="text-xs text-muted-foreground">
              {m.when} · {KIND_LABELS[m.kind]}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{m.who}</p>
          <p className="text-foreground/90">{m.what}</p>
          <p className="text-foreground/90">
            <span className="font-semibold">Checked: </span>
            {m.checked}
          </p>
          <p className="break-words text-xs text-muted-foreground">
            Source:{' '}
            <a href={m.url} className="text-module hover:underline" target="_blank" rel="noopener noreferrer">
              {m.source}
            </a>
          </p>
        </div>
        <DemoCallout>{WHAT_CHECKING_MEANS[filter]}</DemoCallout>
        <DemoNote>
          {MILESTONES.length} entries, each with its source, checked on 13 December 2026. Recent entries describe announcements; the “Checked” line says who verified what.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
