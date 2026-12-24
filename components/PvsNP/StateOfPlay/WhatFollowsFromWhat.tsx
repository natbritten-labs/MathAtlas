'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import {
  CLAIMED_REFUTATION_PATH,
  FRONTIER,
  IMPLICATIONS,
  PRESETS,
  STATEMENTS,
  closure,
  literalText,
  statementById,
  type ChainStep,
  type FrontierSide,
  type Implication,
  type Literal,
  type StatementId,
} from '@/lib/pnp/state-of-play';
import { INK } from '../shared/canvas';
import { PANEL_STYLE, SourceLink, StatusGlyph } from './shared';

/**
 * A map of statements and the proved implications between them. Assume any
 * statement true or false; the closure routine pushes truth forwards along
 * the arrows and falsehood backwards, and everything it cannot reach stays
 * open. The point of the map is how much stays open.
 */

const VIEW_W = 720;
const VIEW_H = 372;
const NODE_W = 148;
const NODE_H = 42;

/** Centre of each node and its label split over two lines. */
const LAYOUT: Record<StatementId, { x: number; y: number; lines: string[] }> = {
  seth: { x: 90, y: 30, lines: ['Strong Exponential', 'Time Hypothesis'] },
  eth: { x: 90, y: 112, lines: ['Exponential Time', 'Hypothesis (ETH)'] },
  owf: { x: 90, y: 200, lines: ['One-way functions', 'exist'] },
  pkc: { x: 90, y: 286, lines: ['Public-key', 'cryptography exists'] },
  'subexp-3sat': { x: 270, y: 112, lines: ['3-SAT has a sub-', 'exponential algorithm'] },
  'p-neq-np': { x: 270, y: 200, lines: ['P ≠ NP'] },
  'np-not-in-bqp': { x: 270, y: 300, lines: ['NP ⊄ BQP'] },
  'sat-poly': { x: 450, y: 112, lines: ['SAT has a polynomial-', 'time algorithm'] },
  'p-eq-np': { x: 450, y: 200, lines: ['P = NP'] },
  'np-in-ppoly': { x: 450, y: 330, lines: ['NP ⊆ P/poly'] },
  'e-needs-circuits': { x: 630, y: 30, lines: ['E needs exponential', 'circuits'] },
  'p-eq-bpp': { x: 630, y: 112, lines: ['P = BPP'] },
  'np-eq-conp': { x: 630, y: 200, lines: ['NP = co-NP'] },
  'ph-collapses': { x: 630, y: 330, lines: ['The polynomial', 'hierarchy collapses'] },
};

type Mark = 'true' | 'false' | 'open';

/** Where the segment from the centre of box a towards the centre of box b leaves box a. */
function boxExit(ax: number, ay: number, bx: number, by: number, pad = 3): [number, number] {
  const dx = bx - ax;
  const dy = by - ay;
  const hw = NODE_W / 2 + pad;
  const hh = NODE_H / 2 + pad;
  const scale = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  return [ax + dx * scale, ay + dy * scale];
}

const SIDE_TITLE: Record<FrontierSide, { title: string; color: string }> = {
  algorithms: { title: 'Fastest algorithms', color: INK.easy },
  'lower-bounds': { title: 'Strongest lower bounds', color: INK.hard },
  hypotheses: { title: 'Hypotheses and beliefs', color: INK.open },
};

function Chain({ steps }: { steps: ChainStep[] }) {
  return (
    <ol className="space-y-0.5 text-xs leading-5">
      {steps.map((step, i) => (
        <li key={i}>
          {i === 0 ? <span style={{ color: INK.accent }}>Assume: </span> : <span style={{ color: INK.dim }}>so </span>}
          <strong>{literalText(step.literal)}</strong>
          {step.via && (
            <span style={{ color: INK.dim }}>
              {' '}
              ({step.via.implication.theorem}
              {step.via.reversed && !step.via.implication.equivalence ? ', read backwards' : ''}; {step.via.implication.people}, {step.via.implication.year})
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

export function WhatFollowsFromWhat() {
  const [assumed, setAssumed] = useState<ReadonlyMap<StatementId, boolean>>(new Map([['eth', false]]));
  const [presetId, setPresetId] = useState<string | null>('eth-false');
  const [focus, setFocus] = useState<StatementId>('p-neq-np');
  const [edgeId, setEdgeId] = useState<string | null>(null);

  const assumptions: Literal[] = useMemo(() => [...assumed].map(([id, value]) => ({ id, value })), [assumed]);
  const result = useMemo(() => closure(assumptions), [assumptions]);
  const markOf = (id: StatementId): Mark => (result.values.has(id) ? (result.values.get(id) ? 'true' : 'false') : 'open');
  const forcedTrue = STATEMENTS.filter((s) => markOf(s.id) === 'true' && !assumed.has(s.id));
  const forcedFalse = STATEMENTS.filter((s) => markOf(s.id) === 'false' && !assumed.has(s.id));
  const preset = PRESETS.find((p) => p.id === presetId) ?? null;
  const edge = IMPLICATIONS.find((i) => i.id === edgeId) ?? null;
  const focusStatement = statementById(focus);
  const focusChain = result.chains.get(focus);

  const assume = (id: StatementId, value: boolean | null) => {
    const next = new Map(assumed);
    if (value === null) next.delete(id);
    else next.set(id, value);
    setAssumed(next);
    setPresetId(null);
    setFocus(id);
    setEdgeId(null);
  };
  const cycle = (id: StatementId) => assume(id, !assumed.has(id) ? true : assumed.get(id) ? false : null);

  /** How an implication is being used: truth pushed forwards, falsehood pushed backwards, or not at all. */
  const flow = (imp: Implication): 'forward' | 'backward' | 'idle' => {
    const from = result.values.get(imp.from.id);
    const to = result.values.get(imp.to.id);
    if (from === imp.from.value && to === imp.to.value) return 'forward';
    if (from === !imp.from.value && to === !imp.to.value) return 'backward';
    return 'idle';
  };

  const nodeInk = (mark: Mark) => (mark === 'true' ? INK.yes : mark === 'false' ? INK.hard : INK.open);

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="block w-full" style={{ minWidth: 640 }} role="group" aria-label="Implication map. Activate a statement to assume it true, then false, then to clear it.">
            <defs>
              {(
                [
                  ['idle', INK.open],
                  ['forward', INK.yes],
                  ['backward', INK.hard],
                ] as const
              ).map(([name, color]) => (
                <marker key={name} id={`sop-arrow-${name}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
                </marker>
              ))}
            </defs>

            {IMPLICATIONS.map((imp) => {
              const a = LAYOUT[imp.from.id];
              const b = LAYOUT[imp.to.id];
              const [x1, y1] = boxExit(a.x, a.y, b.x, b.y);
              const [x2, y2] = boxExit(b.x, b.y, a.x, a.y);
              const state = flow(imp);
              const selected = imp.id === edgeId;
              const color = state === 'forward' ? INK.yes : state === 'backward' ? INK.hard : INK.open;
              const opposite = imp.equivalence && imp.from.value !== imp.to.value;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              return (
                <g key={imp.id} role="button" tabIndex={0} aria-label={`${literalText(imp.from)} implies ${literalText(imp.to)}: ${imp.theorem}`} style={{ cursor: 'pointer' }} onClick={() => setEdgeId(imp.id)} onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setEdgeId(imp.id);
                    }
                  }}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={selected ? INK.accent : color}
                    strokeWidth={state === 'idle' ? 1.4 : 2.4}
                    strokeOpacity={state === 'idle' && !selected ? 0.55 : 1}
                    strokeDasharray={imp.equivalence ? '5 3' : undefined}
                    markerEnd={imp.equivalence ? undefined : state === 'backward' ? undefined : `url(#sop-arrow-${state})`}
                    markerStart={imp.equivalence ? undefined : state === 'backward' ? 'url(#sop-arrow-backward)' : undefined}
                  />
                  {imp.equivalence && (
                    <text x={mx} y={my - 5} fontSize={9.5} textAnchor="middle" fill={selected ? INK.accent : INK.dim} stroke={INK.background} strokeWidth={3} paintOrder="stroke">
                      {opposite ? 'opposites' : 'same'}
                    </text>
                  )}
                </g>
              );
            })}

            {STATEMENTS.map((s) => {
              const { x, y, lines } = LAYOUT[s.id];
              const mark = markOf(s.id);
              const isAssumed = assumed.has(s.id);
              const ink = nodeInk(mark);
              return (
                <g
                  key={s.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${s.name}: ${isAssumed ? `assumed ${mark}` : mark === 'open' ? 'open' : `forced ${mark}`}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => cycle(s.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      cycle(s.id);
                    }
                  }}
                >
                  {isAssumed && <rect x={x - NODE_W / 2 - 4} y={y - NODE_H / 2 - 4} width={NODE_W + 8} height={NODE_H + 8} rx={11} fill="none" stroke={INK.accent} strokeWidth={2} />}
                  <rect
                    x={x - NODE_W / 2}
                    y={y - NODE_H / 2}
                    width={NODE_W}
                    height={NODE_H}
                    rx={8}
                    fill={mark === 'true' ? INK.yesSoft : mark === 'false' ? INK.hardSoft : INK.panel}
                    stroke={focus === s.id && !isAssumed ? INK.text : ink}
                    strokeWidth={mark === 'open' ? 1.3 : 2}
                    strokeDasharray={mark === 'open' ? '4 3' : undefined}
                  />
                  {lines.map((line, i) => (
                    <text key={i} x={x} y={y + (i - (lines.length - 1) / 2) * 13 + 1} fontSize={11.5} fontWeight={600} textAnchor="middle" dominantBaseline="middle" fill={mark === 'false' ? INK.dim : INK.text} textDecoration={mark === 'false' ? 'line-through' : undefined}>
                      {line}
                    </text>
                  ))}
                  <text x={x + NODE_W / 2 - 6} y={y - NODE_H / 2 + 10} fontSize={8.5} fontWeight={700} textAnchor="end" fill={ink}>
                    {isAssumed ? 'ASSUMED' : mark === 'open' ? 'OPEN' : mark === 'true' ? 'TRUE' : 'FALSE'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* What follows */}
        <div className="grid gap-3 md:grid-cols-2" aria-live="polite">
          <div className="rounded-lg border border-white/10 p-3" style={PANEL_STYLE}>
            <div className="text-xs font-semibold" style={{ color: nodeInk(markOf(focus)) }}>
              {focusStatement.name}:{' '}
              {assumed.has(focus) ? `assumed ${markOf(focus)}` : markOf(focus) === 'open' ? 'still open' : `forced ${markOf(focus)}`}
            </div>
            <p className="mt-1 text-xs leading-5" style={{ color: INK.dim }}>
              {focusStatement.meaning}
            </p>
            {focusChain && focusChain.length > 1 && (
              <div className="mt-2">
                <Chain steps={focusChain} />
              </div>
            )}
            {!focusChain && (
              <p className="mt-2 text-xs leading-5">
                No chain of proved implications reaches this statement from what you have assumed, in either direction.
              </p>
            )}
          </div>
          <div className="rounded-lg border border-white/10 p-3 text-xs leading-5" style={PANEL_STYLE}>
            {edge ? (
              <>
                <div className="font-semibold" style={{ color: INK.accent }}>
                  {literalText(edge.from)} {edge.equivalence ? '⇔' : '⇒'} {literalText(edge.to)}
                </div>
                <div className="mt-1">
                  <strong>{edge.theorem}</strong> ({edge.people}, {edge.year}). {edge.why}
                </div>
                <div className="mt-1" style={{ color: INK.dim }}>
                  Source: <SourceLink href={edge.source}>{edge.sourceLabel}</SourceLink>
                </div>
              </>
            ) : (
              <>
                <div className="font-semibold" style={{ color: INK.dim }}>
                  Still open ({result.open.length} of {STATEMENTS.length})
                </div>
                <div className="mt-1">{result.open.length ? result.open.map((id) => statementById(id).name).join(' · ') : 'Nothing: every statement on the map is decided.'}</div>
                <div className="mt-2" style={{ color: INK.dim }}>
                  Select an arrow to see the theorem behind it and its source.
                </div>
              </>
            )}
          </div>
        </div>

        {/* The same controls as a list, for small screens and keyboards */}
        <div className="grid gap-1.5 sm:grid-cols-2">
          {STATEMENTS.map((s) => {
            const mark = markOf(s.id);
            const isAssumed = assumed.has(s.id);
            return (
              <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/10 px-2 py-1.5 text-xs" style={PANEL_STYLE}>
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setFocus(s.id)}>
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: mark === 'open' ? 'transparent' : nodeInk(mark), border: `1px solid ${nodeInk(mark)}` }} />
                  <span style={{ color: mark === 'false' ? INK.dim : INK.text }}>{s.name}</span>
                  <span className="ml-1.5 text-[10px]" style={{ color: nodeInk(mark) }}>
                    {isAssumed ? 'assumed' : mark === 'open' ? 'open' : `forced ${mark}`}
                  </span>
                </button>
                <span className="flex shrink-0 gap-1" role="group" aria-label={`Assume ${s.name}`}>
                  {(
                    [
                      ['true', true],
                      ['false', false],
                    ] as const
                  ).map(([text, value]) => {
                    const on = isAssumed && assumed.get(s.id) === value;
                    return (
                      <button
                        key={text}
                        type="button"
                        aria-pressed={on}
                        onClick={() => assume(s.id, on ? null : value)}
                        className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                        style={{ borderColor: on ? INK.accent : 'rgba(255,255,255,0.15)', background: on ? INK.accentSoft : 'transparent', color: on ? INK.text : INK.dim }}
                      >
                        {text}
                      </button>
                    );
                  })}
                </span>
              </div>
            );
          })}
        </div>

        {/* The frontier */}
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide" style={{ color: INK.dim }}>
            Where the proved bounds stand
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {(['algorithms', 'lower-bounds', 'hypotheses'] as const).map((side) => (
              <div key={side} className="rounded-lg border border-white/10 p-3" style={PANEL_STYLE}>
                <div className="text-xs font-semibold" style={{ color: SIDE_TITLE[side].color }}>
                  {SIDE_TITLE[side].title}
                </div>
                <ul className="mt-2 space-y-2.5">
                  {FRONTIER.filter((r) => r.side === side).map((r) => (
                    <li key={r.id} className="text-[11px] leading-4">
                      <div className="flex items-start gap-1.5">
                        <span className="mt-px">
                          <StatusGlyph status={r.status} size={12} />
                        </span>
                        <span>
                          <span className="font-semibold" style={{ color: INK.text }}>
                            <MathText>{r.bound}</MathText>
                          </span>{' '}
                          <span style={{ color: INK.dim }}>
                            · {r.title} ({r.people}, {r.year})
                          </span>
                        </span>
                      </div>
                      <div className="mt-0.5 pl-[18px]" style={{ color: INK.dim }}>
                        {r.statement} <SourceLink href={r.source}>Source</SourceLink>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Assume</span>
          {PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              primary={p.id === presetId}
              onClick={() => {
                setAssumed(new Map(p.assumptions.map((l) => [l.id, l.value])));
                setPresetId(p.id);
                setEdgeId(null);
                setFocus(p.id === 'p-eq-np' ? 'owf' : 'p-neq-np');
              }}
            >
              {p.name}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setAssumed(new Map());
              setPresetId(null);
              setEdgeId(null);
            }}
          >
            Clear all
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={assumed.size} label="statements you have assumed" tone="indigo" />
          <DemoStat value={forcedTrue.length} label="forced true by proved implications" tone="emerald" />
          <DemoStat value={forcedFalse.length} label="forced false" tone="rose" />
          <DemoStat value={`${result.open.length} of ${STATEMENTS.length}`} label="still open" />
        </div>
        {result.contradiction ? (
          <DemoCallout tone="rose">
            <strong>These assumptions contradict each other.</strong> They force “{statementById(result.contradiction.statement).name}” to be
            both true and false:
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <Chain steps={result.contradiction.chainTrue} />
              <Chain steps={result.contradiction.chainFalse} />
            </div>
          </DemoCallout>
        ) : (
          <DemoCallout tone="indigo">
            {preset ? (
              <>
                <strong>{preset.name}.</strong> {preset.watch}
              </>
            ) : assumed.size === 0 ? (
              <>Nothing assumed, nothing forced. No refereed result proves or refutes any statement on this map. Lean proofs of October 2026, not yet refereed, say that ETH and SETH are false.</>
            ) : (
              <>
                Truth travels forwards along an arrow (emerald) and falsehood travels backwards (rose). Nothing travels the other way: knowing
                that a conclusion is true tells you nothing about what would have implied it.
              </>
            )}
          </DemoCallout>
        )}
        <DemoNote>
          Every arrow is a theorem, with its source; dashed lines join two ways of saying the same thing, or a statement and its denial. A
          dashed box is open: no proved implication reaches it. The map shows only what has been proved to follow, so “open” means
          undetermined by these theorems, not unknowable. Status glyphs in the lower panel are the same as on the timeline. The sub-exponential
          3-SAT algorithms of October 2026, which would make ETH and SETH false, are examined in{' '}
          <Link href={CLAIMED_REFUTATION_PATH} className="underline">
            The Case Against ETH
          </Link>
          .
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
