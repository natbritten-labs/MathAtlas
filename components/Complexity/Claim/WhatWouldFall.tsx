'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { VERIFIED_ON } from '@/lib/pnp/state-of-play';
import { INK } from '../shared/canvas';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * What changes if the October 2026 claims are right? Each card is a
 * statement from the module. Switch scenarios and the cards regroup by what
 * happens to them: refuted, left without a foundation, still standing, or
 * newly proved.
 */

type Scenario = 'today' | 'claims';

interface Node {
  id: string;
  title: string;
  /** Column index and status line in each scenario. */
  today: { col: number; status: string };
  claims: { col: number; status: string; tone: 'no' | 'warm' | 'muted' | 'yes' };
  detailToday: string;
  detailClaims: string;
}

const COLUMNS: Record<Scenario, string[]> = {
  today: ['Hypotheses', 'Open problems', 'Conditional results', 'Theorems and practice'],
  claims: ['Refuted', 'Lose their foundation', 'Still standing', 'Would follow'],
};

const NODES: Node[] = [
  {
    id: 'eth',
    title: 'ETH',
    today: { col: 0, status: '3-SAT needs 2^(δn)' },
    claims: { col: 0, status: 's₃ = 0', tone: 'no' },
    detailToday:
      'The Exponential Time Hypothesis (Impagliazzo and Paturi, 1999): for some δ > 0, no algorithm solves 3-SAT in time 2^(δn). Widely believed, never proved.',
    detailClaims:
      'An algorithm running in 2^(O(n log log n / √log n)) beats 2^(δn) for every δ > 0 once n is large enough, so s₃ = 0 and ETH is false. This is the claim itself.',
  },
  {
    id: 'seth',
    title: 'SETH',
    today: { col: 0, status: 'k-SAT needs nearly 2ⁿ' },
    claims: { col: 0, status: 'sₖ = 0 for every k', tone: 'no' },
    detailToday:
      'The Strong Exponential Time Hypothesis: as k grows, the best exponent for k-SAT tends to 1, so no algorithm runs in 2^((1−ε)n) for every k.',
    detailClaims:
      'SETH implies ETH, so it falls with it. The claimed algorithms also work directly for every fixed k, giving sₖ = 0 for all k: about as false as SETH could be.',
  },
  {
    id: 'ovh',
    title: 'OV hypothesis',
    today: { col: 0, status: 'no N^(2−ε) for OV' },
    claims: { col: 2, status: 'not known to fall', tone: 'muted' },
    detailToday:
      'Orthogonal Vectors needs N^(2−o(1)) time in dimension ω(log N). SETH implies it (Williams 2005, the split-and-list reduction).',
    detailClaims:
      'SETH implies the OV hypothesis, not the other way round, so refuting SETH does not refute OV. Nobody has shown that the new algorithms give a fast OV algorithm.',
  },
  {
    id: 'pnp',
    title: 'P ≠ NP',
    today: { col: 1, status: 'open since 1971' },
    claims: { col: 2, status: 'still open', tone: 'muted' },
    detailToday: 'The central open problem: can every problem whose answers are quick to check also be solved quickly?',
    detailClaims:
      'Untouched. 2^(n / √log n) is still far from polynomial, so the claims say nothing about P = NP. ETH implied P ≠ NP; its failure does not imply the opposite.',
  },
  {
    id: 'circuits',
    title: 'Circuit lower bounds',
    today: { col: 1, status: 'few known' },
    claims: { col: 3, status: 'new ones (claimed)', tone: 'yes' },
    detailToday:
      'Proving that explicit functions need large Boolean circuits is notoriously hard. Ryan Williams showed in 2010–11 that faster-than-brute-force SAT algorithms can be turned into circuit lower bounds.',
    detailClaims:
      'OpenAI’s manuscript derives superlinear circuit lower bounds for a language in E^NP on infinitely many input lengths: a faster algorithm turned into a proof of hardness elsewhere.',
  },
  {
    id: 'ethbounds',
    title: 'ETH lower bounds',
    today: { col: 2, status: 'tight, if ETH holds' },
    claims: { col: 1, status: 'no longer justified', tone: 'warm' },
    detailToday:
      'No 2^(o(N)) algorithm for 3-Colouring, Independent Set or Hamiltonian Cycle; no 2^(o(√N)) for their planar versions; no n^(o(k)) for k-Clique. All conditional on ETH.',
    detailClaims:
      'These lose their foundation. Some become false: 3-Colouring turns into a 3-CNF with 3N variables, so it would get a subexponential algorithm too. Others are simply open again.',
  },
  {
    id: 'sethbounds',
    title: 'SETH lower bounds',
    today: { col: 2, status: 'edit distance ≈ n²' },
    claims: { col: 1, status: 'need another basis', tone: 'warm' },
    detailToday:
      'Edit distance, longest common subsequence and Fréchet distance have no n^(2−ε) algorithm if SETH holds (Backurs–Indyk 2015 and others).',
    detailClaims:
      'SETH can no longer carry them. Most were proved through Orthogonal Vectors, so they survive as consequences of the OV hypothesis, which still stands as far as anyone knows.',
  },
  {
    id: 'npc',
    title: 'NP-completeness',
    today: { col: 3, status: 'proved' },
    claims: { col: 2, status: 'proved', tone: 'muted' },
    detailToday: 'Cook–Levin (1971, 1973) and Karp (1972): SAT, 3-Colouring, Subset Sum and thousands more are NP-complete.',
    detailClaims: 'Theorems stay theorems. Every reduction in this module still works.',
  },
  {
    id: 'practice',
    title: 'SAT solvers',
    today: { col: 3, status: 'millions of clauses' },
    claims: { col: 2, status: 'unchanged', tone: 'muted' },
    detailToday:
      'Industrial CDCL solvers handle formulas with millions of variables from hardware and software verification, because real formulas have structure.',
    detailClaims:
      'Nothing changes in practice. Even with every hidden constant set to 1, the new bounds beat 1.307ⁿ only once the number of variables has well over a hundred digits (see the previous demo).',
  },
  {
    id: 'crypto',
    title: 'Cryptography',
    today: { col: 3, status: 'rests on other problems' },
    claims: { col: 2, status: 'no effect known', tone: 'muted' },
    detailToday:
      'Encryption rests on specific problems such as factoring, discrete logarithms and lattices, not on ETH. Writing a code-breaking task as SAT needs far more variables than key bits.',
    detailClaims:
      'No effect is known. Ryan Williams said OpenAI checked and was reasonably confident the result implies no breaks; a bound this close to 2ⁿ is far too slow to threaten real keys.',
  },
];

const W = 820;
const COL_W = W / 4;
const BOX_W = 176;
const BOX_H = 50;
const TOP = 56;
const GAP = 12;

/** Row of each node within its column, in NODES order. */
function layout(scenario: Scenario): Map<string, { x: number; y: number }> {
  const rows = [0, 0, 0, 0];
  const pos = new Map<string, { x: number; y: number }>();
  for (const n of NODES) {
    const col = n[scenario].col;
    const row = rows[col]++;
    pos.set(n.id, { x: col * COL_W + (COL_W - BOX_W) / 2, y: TOP + row * (BOX_H + GAP) });
  }
  return pos;
}

const TONE_COLOUR = { no: INK.no, warm: INK.warm, muted: INK.muted, yes: INK.yes };
const TODAY_COLOUR = [INK.claim, INK.cool, INK.warm, INK.yes];

export function WhatWouldFall() {
  const [scenario, setScenario] = useState<Scenario>('today');
  const [selected, setSelected] = useState('eth');
  const pos = layout(scenario);
  const height = TOP + 5 * (BOX_H + GAP) + 8;
  const node = NODES.find((n) => n.id === selected)!;

  return (
    <DemoFrame>
      <div className="overflow-x-auto" style={{ background: INK.background }}>
        <svg
          viewBox={`0 0 ${W} ${height}`}
          className="block w-full min-w-[640px]"
          role="group"
          aria-label="Statements of complexity theory grouped by what happens to them if the 2026 claims hold"
        >
          {COLUMNS[scenario].map((title, c) => (
            <g key={c}>
              {c > 0 && (
                <line x1={c * COL_W} x2={c * COL_W} y1={14} y2={height - 8} stroke={INK.grid} strokeWidth={1} />
              )}
              <text
                x={c * COL_W + COL_W / 2}
                y={32}
                textAnchor="middle"
                fill={scenario === 'claims' ? Object.values(TONE_COLOUR)[c] : TODAY_COLOUR[c]}
                style={{ font: '600 13px ui-sans-serif, system-ui', transition: 'fill 0.4s' }}
              >
                <SvgMathText>{title}</SvgMathText>
              </text>
            </g>
          ))}
          {NODES.map((n) => {
            const p = pos.get(n.id)!;
            const s = n[scenario];
            const colour =
              scenario === 'claims' ? TONE_COLOUR[n.claims.tone] : TODAY_COLOUR[n.today.col];
            const isSel = n.id === selected;
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSel}
                aria-label={`${n.title}: ${s.status}`}
                onClick={() => setSelected(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelected(n.id);
                  }
                }}
                style={{
                  transform: `translate(${p.x}px, ${p.y}px)`,
                  transition: 'transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <rect
                  width={BOX_W}
                  height={BOX_H}
                  rx={9}
                  fill={isSel ? 'rgba(232, 121, 249, 0.16)' : 'rgba(30, 27, 75, 0.55)'}
                  stroke={isSel ? INK.accent : colour}
                  strokeWidth={isSel ? 2.2 : 1.3}
                  style={{ transition: 'stroke 0.4s' }}
                />
                <rect width={5} height={BOX_H} rx={2} fill={colour} style={{ transition: 'fill 0.4s' }} />
                <text x={16} y={21} fill={INK.text} style={{ font: '600 13px ui-sans-serif, system-ui' }}>
                  <SvgMathText>{n.title}</SvgMathText>
                </text>
                <text x={16} y={39} fill={colour} style={{ font: '11.5px ui-sans-serif, system-ui', transition: 'fill 0.4s' }}>
                  <SvgMathText>{s.status}</SvgMathText>
                </text>
                {scenario === 'claims' && n.claims.tone === 'no' && (
                  <line x1={14} x2={16 + n.title.length * 8.2} y1={17} y2={17} stroke={INK.no} strokeWidth={2} />
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Scenario"
          options={[
            { value: 'today' as const, label: 'Before October 2026' },
            { value: 'claims' as const, label: 'If the claims are correct' },
          ]}
          value={scenario}
          onValueChange={setScenario}
        />
        <DemoCallout>
          <strong><MathText>{node.title}</MathText>.</strong> <MathText>{scenario === 'today' ? node.detailToday : node.detailClaims}</MathText>
        </DemoCallout>
        <DemoNote>
          Click any card for details, then switch scenarios and click it again. Under “If the claims are correct”,
          red cards are refuted, amber cards lose the hypothesis they were proved from, grey cards are unaffected and
          green cards would become theorems. As of {VERIFIED_ON} the Lean proofs behind both claims have been re-checked independently, and neither paper
          has been refereed.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
