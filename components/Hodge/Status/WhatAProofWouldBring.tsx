'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { jInvariant } from '@/lib/beautiful-varieties/weierstrass';
import { cmDiscriminant, exactHomRank, neronSeveriRank, quadraticToComplex } from '@/lib/hodge/lattice';
import { AS_OF, CLASS_NUMBER_ONE, MAP_EDGES, MAP_NODES, formatDate, relativeError, type MapNode } from '@/lib/hodge/status';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { STATUS_COLOUR, StatusBadge } from './shared';

/**
 * Two views. The map: the Hodge conjecture with its consequences and relatives (the standard
 * conjectures, motives, absolute Hodge classes, Hodge loci, the Tate conjecture, the CM case), each
 * node with its status, each edge saying how the two are related. The counterexample view: Voisin’s
 * suggested route, a Hodge locus not defined over a number field, beside a Hodge locus one can compute,
 * the nine class-number-one CM points on the j-line of the family E × E, where j comes out an integer
 * both from the q-series and from the exact table.
 */

type View = 'map' | 'counterexample';

const MAP_W = 760;
const MAP_H = 470;
const NODE_H = 46;
const nodeWidth = (n: MapNode) => (n.id === 'hodge' ? 200 : 160);

/** Where the segment from a node’s centre towards (tx, ty) leaves the node’s box. */
function exitPoint(n: MapNode, tx: number, ty: number, pad = 4): [number, number] {
  const dx = tx - n.x;
  const dy = ty - n.y;
  const hw = nodeWidth(n) / 2 + pad;
  const hh = NODE_H / 2 + pad;
  const t = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  return [n.x + dx * t, n.y + dy * t];
}

const EDGE_COLOUR: Record<string, string> = {
  implies: INK.measured,
  'implies (on X × X)': INK.measured,
  'special case of': INK.algebraic,
  'analogue of': INK.loopB,
  'implies (Milne)': INK.antiholomorphic,
};

function ConsequenceMap() {
  const [selected, setSelected] = useState('hodge');
  const node = MAP_NODES.find((n) => n.id === selected)!;
  const byId = useMemo(() => new Map(MAP_NODES.map((n) => [n.id, n])), []);
  const links = MAP_EDGES.filter((e) => e.from === selected || e.to === selected);

  return (
    <>
      <div className="relative overflow-x-auto" style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="block h-auto w-full min-w-[620px]" role="group" aria-label="Map of the Hodge conjecture’s consequences and relatives">
          <defs>
            {Object.entries(EDGE_COLOUR).map(([label, colour], i) => (
              <marker key={label} id={`hodge-arrow-${i}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={colour} />
              </marker>
            ))}
          </defs>
          {MAP_EDGES.map((e) => {
            const a = byId.get(e.from)!;
            const b = byId.get(e.to)!;
            const [x1, y1] = exitPoint(a, b.x, b.y);
            const [x2, y2] = exitPoint(b, a.x, a.y);
            const colour = EDGE_COLOUR[e.label];
            const marker = Object.keys(EDGE_COLOUR).indexOf(e.label);
            const lit = e.from === selected || e.to === selected;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const w = e.label.length * 6 + 10;
            return (
              <g key={`${e.from}-${e.to}`} opacity={lit ? 1 : 0.45}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={colour}
                  strokeWidth={lit ? 2 : 1.3}
                  strokeDasharray={e.label === 'implies (Milne)' || e.label === 'analogue of' ? '5 4' : undefined}
                  markerEnd={`url(#hodge-arrow-${marker})`}
                />
                <rect x={mx - w / 2} y={my - 8} width={w} height={15} rx={4} fill={INK.background} opacity={0.9} />
                <text x={mx} y={my + 3.5} fill={colour} fontSize={10.5} textAnchor="middle">
                  {e.label}
                </text>
              </g>
            );
          })}
          {MAP_NODES.map((n) => {
            const w = nodeWidth(n);
            const colour = STATUS_COLOUR[n.status];
            const isSel = n.id === selected;
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSel}
                aria-label={`${n.label}: ${n.status}`}
                onClick={() => setSelected(n.id)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter' || ev.key === ' ') {
                    ev.preventDefault();
                    setSelected(n.id);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <rect
                  x={n.x - w / 2}
                  y={n.y - NODE_H / 2}
                  width={w}
                  height={NODE_H}
                  rx={10}
                  fill={isSel ? 'rgba(34, 211, 238, 0.16)' : 'rgba(15, 23, 42, 0.92)'}
                  stroke={isSel ? INK.accent : colour}
                  strokeWidth={isSel ? 2.5 : 1.5}
                  strokeDasharray={n.status === 'open' && !isSel ? '6 4' : undefined}
                />
                <circle cx={n.x - w / 2 + 12} cy={n.y - 8} r={4} fill={colour} />
                <text x={n.x + 6} y={n.y - 3} fill="#f1f5f9" fontSize={12.5} fontWeight={600} textAnchor="middle">
                  {n.label}
                </text>
                <text x={n.x} y={n.y + 13} fill={INK.muted} fontSize={10} textAnchor="middle">
                  {n.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={STATUS_COLOUR.proved}>proved</Key>
          <Key colour={STATUS_COLOUR.open} dashed>
            open
          </Key>
          <Key colour={STATUS_COLOUR.claimed}>claimed, not refereed</Key>
          <Key colour={INK.loopB} dashed>
            analogue
          </Key>
        </Legend>
        <DemoCallout tone={node.status === 'proved' ? 'fuchsia' : node.status === 'claimed' ? 'orange' : 'amber'}>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <strong>{node.label}</strong>
            <StatusBadge status={node.status} />
          </div>
          {node.text}
        </DemoCallout>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {links.map((e) => {
            const a = byId.get(e.from)!;
            const b = byId.get(e.to)!;
            return (
              <li key={`${e.from}-${e.to}`}>
                <button type="button" className="text-left underline decoration-dotted underline-offset-4" onClick={() => setSelected(e.from === selected ? e.to : e.from)}>
                  {a.label} <span style={{ color: EDGE_COLOUR[e.label] }}>{e.label}</span> {b.label}
                </button>
              </li>
            );
          })}
        </ul>
        <DemoNote>
          Click a box. Arrows read from the tail: “Hodge conjecture implies Künneth standard” means a proof of the first gives the second.
          Status is as of {formatDate(AS_OF)}; “open” here means open in general, even where special cases are known. The map is a
          selection of relatives, not a complete list.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// How a counterexample might look
// ---------------------------------------------------------------------------------------------

const LINE_W = 760;
const LINE_H = 180;
const LINE_Y = 90;
const signedLog = (j: number) => Math.sign(j) * Math.log10(1 + Math.abs(j));
const S_MIN = -18;
const S_MAX = 5;
const sx = (s: number) => 30 + ((s - S_MIN) / (S_MAX - S_MIN)) * (LINE_W - 60);

/** Significant figures with true minus signs, for large j. */
function bigNumber(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a < 5e-4) return '0.000';
  const s = a < 1e13 ? x.toFixed(3) : x.toExponential(11).replace(/e\+?(\d+)/, ' × 10^$1');
  return s.replace('-', '−').replace(/\^(\d+)/, (_, e: string) => e.replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]));
}

function tauText(D: number, b: number, a: number, c: number): string {
  const root = D === 1 ? 'i' : `√−${D}`;
  if (a === 0 && c === 1) return b === 1 ? root : `${b}${root}`;
  return `(${a < 0 ? '−' : ''}${Math.abs(a)} + ${root})/${c}`;
}

function Counterexample() {
  const [chosen, setChosen] = useState(CLASS_NUMBER_ONE.length - 1);
  const [hypothetical, setHypothetical] = useState(false);

  const rows = useMemo(
    () =>
      CLASS_NUMBER_ONE.map((pt) => {
        const tau = quadraticToComplex(pt.tau);
        const j = jInvariant(tau);
        const rank = neronSeveriRank(exactHomRank(pt.tau, pt.tau));
        return { pt, tau, j: j.re, rel: relativeError(j.re, pt.j), disc: cmDiscriminant(pt.tau), rank };
      }),
    [],
  );
  const row = rows[chosen];
  const agreeing = rows.filter((r) => r.rel !== null && r.rel < 1e-8).length;

  return (
    <>
      <div style={{ background: INK.background }}>
        <p className="px-4 pt-3 text-xs" style={{ color: INK.muted }}>
          {hypothetical
            ? 'A sketch, not a computation: a family of fourfolds over a line of parameters, with illustrative values.'
            : 'The j-line: one point for each elliptic curve E, so one for each surface E × E. Fuchsia: the CM points, labelled by discriminant D, with j on a signed log scale.'}
        </p>
        <svg viewBox={`0 0 ${LINE_W} ${LINE_H}`} className="block h-auto w-full" role="group" aria-label="The j-line of the family E × E with its CM points">
          <line x1={20} x2={LINE_W - 20} y1={LINE_Y} y2={LINE_Y} stroke={INK.axis} strokeWidth={2} />
          {!hypothetical && (
            <>
              {[-15, -10, -5, 0, 5].map((s) => (
                <g key={s}>
                  <line x1={sx(s)} x2={sx(s)} y1={LINE_Y - 4} y2={LINE_Y + 4} stroke={INK.axis} />
                  <text x={sx(s)} y={LINE_H - 12} fill={INK.muted} fontSize={15} textAnchor="middle">
                    {s === 0 ? '0' : `${s < 0 ? '−' : ''}10${String(Math.abs(s)).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])}`}
                  </text>
                </g>
              ))}
              {rows.map((r, k) => {
                const x = sx(signedLog(r.pt.j));
                const isSel = k === chosen;
                const up = k % 2 === 0;
                return (
                  <g key={r.pt.D} className="cursor-pointer" onClick={() => setChosen(k)} role="button" aria-label={`D = ${r.pt.D}, j = ${r.pt.jText}`}>
                    <circle cx={x} cy={LINE_Y} r={12} fill="transparent" />
                    <circle cx={x} cy={LINE_Y} r={isSel ? 7 : 5} fill={INK.algebraic} stroke={isSel ? '#ffffff' : 'none'} strokeWidth={2} />
                    <text x={x} y={LINE_Y + (up ? -18 : 32)} fill={isSel ? '#ffffff' : INK.algebraic} fontSize={15} textAnchor="middle">
                      {String(r.pt.D).replace('-', '−')}
                    </text>
                  </g>
                );
              })}
            </>
          )}
          {hypothetical && (
            <>
              {[0.14, 0.33, 0.52, 0.7].map((f, k) => (
                <g key={f}>
                  <circle cx={20 + f * (LINE_W - 40)} cy={LINE_Y} r={6} fill={INK.algebraic} />
                  <text x={20 + f * (LINE_W - 40)} y={LINE_Y - 16} fill={INK.algebraic} fontSize={15} textAnchor="middle">
                    {['√2', '0', '−3', '(1 + √5)/2'][k]}
                  </text>
                </g>
              ))}
              <circle cx={20 + 0.86 * (LINE_W - 40)} cy={LINE_Y} r={8} fill={INK.background} stroke={INK.coexact} strokeWidth={2.5} strokeDasharray="3 3" />
              <text x={20 + 0.86 * (LINE_W - 40)} y={LINE_Y + 4} fill={INK.coexact} fontSize={11} textAnchor="middle">
                ?
              </text>
              <text x={20 + 0.86 * (LINE_W - 40)} y={LINE_Y - 18} fill={INK.coexact} fontSize={15} textAnchor="middle">
                transcendental?
              </text>
            </>
          )}
        </svg>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={hypothetical} onPressedChange={setHypothetical} size="sm">
            Show what a counterexample would look like
          </ToggleButton>
          {!hypothetical && <span className="text-xs text-muted-foreground">Click a point or a row of the table.</span>}
        </div>
        {hypothetical && (
          <Legend>
            <Key colour={INK.algebraic}>where a class becomes of type (2, 2), at algebraic parameters, as the conjecture predicts</Key>
            <Key colour={INK.coexact} dashed>
              a Hodge locus point at a transcendental parameter: it would disprove the conjecture; none is known
            </Key>
          </Legend>
        )}
        {hypothetical ? (
          <DemoCallout tone="rose">
            The family is defined by equations with rational coefficients. Cattani, Deligne and Kaplan proved that the parameters where a
            class becomes a Hodge class form an algebraic set. The Hodge conjecture predicts more: those points have algebraic coordinates,
            because the places in such a family where algebraic cycles appear are cut out by equations with algebraic coefficients. Voisin suggests a counterexample could
            look like a Hodge locus that is <em>not</em> defined over a number field. No such locus is known, and the picture is a sketch,
            not a computation.
          </DemoCallout>
        ) : (
          <>
            <DemoCallout tone="fuchsia">
              At τ = {tauText(row.pt.tau.D, row.pt.tau.b, row.pt.tau.a, row.pt.tau.c)} the curve E has complex multiplication with
              discriminant {String(row.disc).replace('-', '−')}, and the surface E × E gains an extra curve class: {row.rank} independent
              curve classes instead of 3. This is a point of the Hodge locus of the family, and its coordinate j = {row.pt.jText} is an
              integer, computed below two ways.
            </DemoCallout>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={bigNumber(row.j)} label="j from the q-series, computed" />
              <DemoStat value={row.pt.jText} label="j exactly (classical table)" tone="fuchsia" />
              <DemoStat value={String(row.rank)} label="curve classes on E × E (exact, generic: 3)" tone="fuchsia" />
              <DemoStat value={`${agreeing} of ${rows.length}`} label="agree to 1 part in 10⁸" />
            </div>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[520px] text-xs">
                <thead className="text-muted-foreground">
                  <tr className="text-left">
                    <th className="p-1 font-normal">D</th>
                    <th className="p-1 font-normal">τ</th>
                    <th className="p-1 text-right font-normal">j computed</th>
                    <th className="p-1 text-right font-normal">j exact</th>
                    <th className="p-1 text-right font-normal">curve classes</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {rows.map((r, k) => (
                    <tr
                      key={String(r.pt.D).replace('-', '−')}
                      onClick={() => setChosen(k)}
                      className="cursor-pointer border-t border-border/50"
                      style={{ background: k === chosen ? 'rgba(232, 121, 249, 0.14)' : undefined }}
                    >
                      <td className="p-1">{String(r.pt.D).replace('-', '−')}</td>
                      <td className="p-1">{tauText(r.pt.tau.D, r.pt.tau.b, r.pt.tau.a, r.pt.tau.c)}</td>
                      <td className="p-1 text-right">{bigNumber(r.j)}</td>
                      <td className="p-1 text-right">{r.pt.jText}</td>
                      <td className="p-1 text-right">{r.rank}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <DemoNote>
          The CM points are a Hodge locus one can compute: j(τ) is summed from its q-series (ten terms, about ten digits, so the last
          digits of −163’s 18-digit value are beyond double precision) and compared with the classical integers; the curve-class count is
          exact arithmetic in ℚ(√D). Here the classes are divisors, so Lefschetz’s theorem already guarantees algebraic points: this
          shows what the conjecture predicts in general, and proves nothing about higher codimension.
        </DemoNote>
      </DemoControls>
    </>
  );
}

export function WhatAProofWouldBring() {
  const [view, setView] = useState<View>('map');
  return (
    <DemoFrame>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <OptionGroup
          aria-label="View"
          value={view}
          onValueChange={setView}
          options={[
            { value: 'map', label: 'What a proof would bring' },
            { value: 'counterexample', label: 'How a counterexample might look' },
          ]}
        />
      </div>
      {view === 'map' ? <ConsequenceMap /> : <Counterexample />}
    </DemoFrame>
  );
}
