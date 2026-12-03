'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { INK } from '../shared/canvas';
import { ACCOUNTS, EVENTS, KIND_COLOURS, KIND_LABELS, PARTS, type EventKind } from './timeline';

/**
 * Demo 3: how the proof was checked. A swim-lane timeline of the papers, the detailed accounts, the
 * prizes and the follow-ups, filterable by kind, with every event expandable to a description and its
 * source; and a "checked by" graph linking each account to the parts of the proof it wrote out.
 */

type Filter = 'all' | EventKind;
const KINDS: EventKind[] = ['papers', 'checking', 'prizes', 'follow-ups'];
const T0 = 2002;
const T1 = 2015;
const W = 400;
const LANE = 17;
const AXIS_Y = 4 * LANE + 14;
const X0 = 16;
const X1 = W - 12;
const MIN_GAP = 11;

const xOf = (t: number) => X0 + ((t - T0) / (T1 - T0)) * (X1 - X0);

/** Two-line labels for the parts of the proof in the graph. */
const PART_LINES: Record<string, [string, string]> = {
  entropy: ['Entropy, no local', 'collapsing (paper 1)'],
  surgery: ['Flow with surgery', '(paper 2)'],
  longtime: ['Long-time behaviour,', 'geometrisation (paper 2)'],
  extinction: ['Finite extinction,', 'Poincaré (paper 3)'],
};

export function ProofChecked() {
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>('mt');

  const shown = useMemo(() => EVENTS.filter((e) => filter === 'all' || e.kind === filter).sort((a, b) => a.t - b.t), [filter]);

  // Dot positions: one lane per kind, pushed apart so close dates do not overlap.
  const dots = useMemo(() => {
    const out: { id: string; x: number; y: number; colour: string }[] = [];
    KINDS.forEach((kind, lane) => {
      let last = -Infinity;
      for (const e of EVENTS.filter((ev) => ev.kind === kind).sort((a, b) => a.t - b.t)) {
        const x = Math.max(xOf(e.t), last + MIN_GAP);
        last = x;
        out.push({ id: e.id, x, y: 10 + lane * LANE, colour: KIND_COLOURS[kind] });
      }
    });
    return out;
  }, []);

  const openEvent = EVENTS.find((e) => e.id === open) ?? null;
  const account = ACCOUNTS.find((a) => a.event === open) ?? null;
  const visible = (id: string) => shown.some((e) => e.id === id);

  const pick = (id: string) => {
    setOpen((o) => (o === id ? null : id));
    const e = EVENTS.find((ev) => ev.id === id);
    if (e && filter !== 'all' && e.kind !== filter) setFilter('all');
  };

  const GRAPH_H = 210;
  const leftX = 112;
  const rightX = 228;
  const accY = (i: number) => 22 + i * ((GRAPH_H - 40) / (ACCOUNTS.length - 1));
  const partY = (i: number) => 30 + i * ((GRAPH_H - 60) / (PARTS.length - 1));

  return (
    <DemoFrame>
      <div className="space-y-4 p-3 sm:p-4" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${AXIS_Y + 22}`} className="w-full" role="group" aria-label="Timeline of the proof and its checking, 2002 to 2015">
          {KINDS.map((kind, lane) => (
            <line key={kind} x1={X0} x2={X1} y1={10 + lane * LANE} y2={10 + lane * LANE} stroke={INK.grid} strokeWidth={1} opacity={filter === 'all' || filter === kind ? 1 : 0.3} />
          ))}
          <line x1={X0} x2={X1} y1={AXIS_Y} y2={AXIS_Y} stroke={INK.axis} />
          {Array.from({ length: T1 - T0 + 1 }, (_, k) => T0 + k).map((year) => (
            <g key={year}>
              <line x1={xOf(year)} x2={xOf(year)} y1={AXIS_Y} y2={AXIS_Y + 4} stroke={INK.axis} />
              {year % 2 === 0 && (
                <text x={xOf(year)} y={AXIS_Y + 15} fill={INK.dim} fontSize={9} textAnchor="middle">
                  {year}
                </text>
              )}
            </g>
          ))}
          {dots.map((d) => {
            const e = EVENTS.find((ev) => ev.id === d.id)!;
            const on = visible(d.id);
            return (
              <circle
                key={d.id}
                cx={d.x}
                cy={d.y}
                r={open === d.id ? 6.5 : 5}
                fill={d.colour}
                opacity={on ? 1 : 0.2}
                stroke={open === d.id ? '#f8fafc' : 'none'}
                strokeWidth={2}
                tabIndex={0}
                role="button"
                aria-label={`${e.date}: ${e.title}`}
                className="cursor-pointer outline-none"
                onClick={() => pick(d.id)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    pick(d.id);
                  }
                }}
              >
                <title>{`${e.date}: ${e.title}`}</title>
              </circle>
            );
          })}
        </svg>

        <div className="grid gap-4 md:grid-cols-[1fr_minmax(0,22rem)]">
          <ol className="space-y-1.5">
            {shown.map((e) => {
              const isOpen = open === e.id;
              return (
                <li key={e.id} className="rounded-lg border border-white/10 bg-white/[0.03]">
                  <button type="button" onClick={() => pick(e.id)} aria-expanded={isOpen} className="flex w-full items-baseline gap-2 px-3 py-2 text-left text-sm text-slate-100">
                    <span aria-hidden className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: KIND_COLOURS[e.kind] }} />
                    <span className="w-28 shrink-0 font-mono text-xs text-slate-400">{e.date}</span>
                    <span className="min-w-0 flex-1">{e.title}</span>
                    <span aria-hidden className="text-slate-500">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="space-y-1.5 px-3 pb-3 text-sm text-slate-300">
                      <p>{e.description}</p>
                      <p className="text-xs text-slate-400">Source: {e.source}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          <div>
            <p className="mb-1 text-xs text-slate-400">Checked by: tap an account to see which parts of the proof it wrote out.</p>
            <svg viewBox={`0 0 ${W - 20} ${GRAPH_H}`} className="w-full" role="group" aria-label="Which parts of the proof each account wrote out">
              {ACCOUNTS.map((a, i) =>
                a.parts.map((part) => {
                  const j = PARTS.findIndex((p) => p.id === part);
                  const on = account === null || account.event === a.event;
                  const colour = KIND_COLOURS[EVENTS.find((e) => e.id === a.event)!.kind];
                  return (
                    <line
                      key={`${a.event}-${part}`}
                      x1={leftX}
                      y1={accY(i)}
                      x2={rightX}
                      y2={partY(j)}
                      stroke={colour}
                      strokeWidth={on && account ? 2.5 : 1.5}
                      opacity={on ? 0.9 : 0.12}
                    />
                  );
                }),
              )}
              {ACCOUNTS.map((a, i) => {
                const active = account?.event === a.event;
                const colour = KIND_COLOURS[EVENTS.find((e) => e.id === a.event)!.kind];
                return (
                  <g
                    key={a.event}
                    tabIndex={0}
                    role="button"
                    aria-label={`${a.label}: show its event`}
                    className="cursor-pointer outline-none"
                    onClick={() => pick(a.event)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        pick(a.event);
                      }
                    }}
                  >
                    <rect x={0} y={accY(i) - 10} width={leftX + 8} height={20} fill="transparent" />
                    <text x={leftX - 8} y={accY(i) + 3.5} fill={active ? '#f8fafc' : INK.text} fontSize={10.5} fontWeight={active ? 700 : 400} textAnchor="end">
                      {a.label}
                    </text>
                    <circle cx={leftX} cy={accY(i)} r={active ? 5.5 : 4} fill={colour} />
                  </g>
                );
              })}
              {PARTS.map((p, j) => {
                const lit = account?.parts.includes(p.id) ?? false;
                return (
                  <g key={p.id}>
                    <circle cx={rightX} cy={partY(j)} r={4} fill={lit ? INK.good : INK.flat} />
                    {PART_LINES[p.id].map((line, k) => (
                      <text key={k} x={rightX + 9} y={partY(j) - 2 + k * 12} fill={lit ? INK.good : INK.text} fontSize={10}>
                        {line}
                      </text>
                    ))}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup<Filter>
          aria-label="Show events of one kind"
          value={filter}
          onValueChange={setFilter}
          options={[{ value: 'all', label: 'Everything' }, ...KINDS.map((k) => ({ value: k, label: KIND_LABELS[k] }))]}
        />
        {openEvent ? (
          <DemoCallout tone="rose">
            {openEvent.date}: {openEvent.title}.{' '}
            {account ? `This account wrote out: ${account.parts.map((id) => PARTS.find((p) => p.id === id)!.label).join('; ')}.` : ''}
          </DemoCallout>
        ) : (
          <DemoCallout tone="rose">Tap a dot, a row or an account to open it.</DemoCallout>
        )}
        <DemoNote>
          Rows of the timeline, from the top: Perelman’s papers and lectures (rose), the detailed checking (sky), prizes (amber) and later follow-ups (violet). The graph
          shows roughly which parts of the argument each account set out to write in full.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
