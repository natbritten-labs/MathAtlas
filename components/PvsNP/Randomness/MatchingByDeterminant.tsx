'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import { detMod, edmondsSubstitution, findPerfectMatching, randomBipartite, type Bipartite } from '@/lib/pnp/randomized';
import { INK } from '../shared/canvas';
import { grouped, probability } from './shared';

/**
 * An application of the identity test: a bipartite graph has a perfect
 * matching exactly when the determinant of its Edmonds matrix is not the zero
 * polynomial. One numeric determinant at random values decides it.
 */

const N = 5;
const FIELDS = [5, 101, 1_000_003];
const START: Bipartite = [
  [true, true, false, false, false],
  [true, false, true, false, false],
  [false, true, false, true, false],
  [false, false, true, false, true],
  [false, false, false, true, true],
];
const SUB = '₁₂₃₄₅';

export function MatchingByDeterminant() {
  const [adj, setAdj] = useState<Bipartite>(START);
  const [p, setP] = useState(1_000_003);
  const [drawn, setDrawn] = useState(1);
  const [graphs, setGraphs] = useState(1);

  const matrix = useMemo(() => edmondsSubstitution(adj, p, mulberry32(drawn * 104_729 + p)), [adj, p, drawn]);
  const determinant = useMemo(() => detMod(matrix, p), [matrix, p]);
  const search = useMemo(() => findPerfectMatching(adj), [adj]);
  const edges = adj.flat().filter(Boolean).length;
  const bound = Math.min(1, N / (p - 1));

  const toggle = (i: number, j: number) => setAdj((old) => old.map((row, r) => row.map((edge, c) => (r === i && c === j ? !edge : edge))));
  const y = (i: number) => 26 + i * 42;

  return (
    <>
      <div className="border-t px-4 pb-1 pt-4">
        <h3 className="text-sm font-semibold text-foreground">An application: is there a perfect matching?</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Tap cells of the matrix to add or remove edges. Each edge gets its own unknown; one random substitution and one
          determinant answer the question.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 px-4 py-4" style={{ background: INK.background }}>
        <svg
          viewBox="0 0 220 220"
          className="h-auto w-full max-w-[220px]"
          role="img"
          aria-label={`A bipartite graph with ${N} vertices on each side and ${edges} edges. ${
            search.matching ? 'A perfect matching is highlighted.' : 'It has no perfect matching.'
          }`}
        >
          {adj.flatMap((row, i) =>
            row.map((edge, j) => {
              if (!edge) return null;
              const matched = search.matching?.[i] === j;
              return (
                <line
                  key={`${i}-${j}`}
                  x1={40}
                  y1={y(i)}
                  x2={180}
                  y2={y(j)}
                  stroke={matched ? INK.witness : INK.muted}
                  strokeWidth={matched ? 3.5 : 1.5}
                  strokeLinecap="round"
                />
              );
            }),
          )}
          {Array.from({ length: N }, (_, i) => (
            <g key={i} fontSize={11} fontWeight={600} textAnchor="middle" dominantBaseline="central">
              <circle cx={40} cy={y(i)} r={11} fill={INK.background} stroke={INK.easy} strokeWidth={2} />
              <text x={40} y={y(i)} fill={INK.text}>
                L{i + 1}
              </text>
              <circle cx={180} cy={y(i)} r={11} fill={INK.background} stroke={INK.verifier} strokeWidth={2} />
              <text x={180} y={y(i)} fill={INK.text}>
                R{i + 1}
              </text>
            </g>
          ))}
        </svg>
        <div className="overflow-x-auto">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `1.5rem repeat(${N}, 3.4rem)` }}
            role="group"
            aria-label="The Edmonds matrix with random numbers substituted. Tap a cell to toggle its edge."
          >
            <span />
            {Array.from({ length: N }, (_, j) => (
              <span key={j} className="text-center text-[10px]" style={{ color: INK.dim }}>
                R{j + 1}
              </span>
            ))}
            {adj.map((row, i) => (
              <React.Fragment key={i}>
                <span className="self-center text-[10px]" style={{ color: INK.dim }}>
                  L{i + 1}
                </span>
                {row.map((edge, j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => toggle(i, j)}
                    aria-pressed={edge}
                    aria-label={`Left ${i + 1} to right ${j + 1}: ${edge ? `edge, value ${matrix[i][j]}` : 'no edge'}. Tap to toggle.`}
                    className="flex h-11 flex-col items-center justify-center rounded-md border font-mono leading-none"
                    style={{
                      borderColor: edge ? (search.matching?.[i] === j ? INK.witness : INK.coin) : INK.grid,
                      background: edge ? 'rgba(163, 230, 53, 0.1)' : 'transparent',
                    }}
                  >
                    <span className="text-[9px]" style={{ color: INK.dim }}>
                      {edge ? `x${SUB[i]}${SUB[j]}` : ' '}
                    </span>
                    <span className="mt-0.5 text-[11px]" style={{ color: edge ? INK.coin : INK.muted }}>
                      {edge ? matrix[i][j] : 0}
                    </span>
                  </button>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Work modulo p =</span>
            <OptionGroup options={FIELDS.map((field) => ({ value: field, label: grouped(field) }))} value={p} onValueChange={setP} aria-label="Field size for the determinant" />
          </div>
          <ActionButton primary onClick={() => setDrawn((value) => value + 1)}>
            New random numbers
          </ActionButton>
          <ActionButton
            onClick={() => {
              setAdj(randomBipartite(N, 0.34, mulberry32(graphs * 31 + 5)));
              setGraphs((value) => value + 1);
            }}
          >
            New graph
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={grouped(determinant)} label={`the determinant, modulo ${grouped(p)}`} tone={determinant === 0 ? 'rose' : 'emerald'} />
          <DemoStat value={search.matching ? 'yes' : 'no'} label="perfect matching, by exhaustive search" tone="amber" />
          <DemoStat value={grouped(search.visited)} label="partial matchings that search tried" tone="rose" />
        </div>
        <DemoCallout tone={determinant !== 0 ? 'emerald' : search.matching ? 'rose' : 'cyan'}>
          {determinant !== 0 ? (
            <>
              The determinant is {grouped(determinant)}, not zero, so the polynomial is not zero and a perfect matching{' '}
              <strong>certainly exists</strong>. The test never says which one; the search found the amber edges.
            </>
          ) : search.matching ? (
            <>
              The determinant came out 0 although a perfect matching exists (amber). The test was fooled: these random
              numbers happen to be a root. That has chance at most {probability(bound)} with p = {grouped(p)}. Draw new
              numbers.
            </>
          ) : (
            <>
              The determinant is 0, and it will be for every choice of numbers: with no perfect matching, every one of
              the {N}! = 120 products in the determinant contains a zero entry. The test alone would say: no matching, or
              unlucky with chance at most {probability(bound)}.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Entry (i, j) of the Edmonds matrix is an unknown x<sub>ij</sub> when left vertex i is joined to right vertex j,
          and 0 otherwise. Its determinant is a polynomial of degree {N} with one term for each perfect matching, and
          different matchings give different terms, so nothing cancels. Lime: random values from 1 to p − 1. Amber: a
          matching found by exhaustive search, shown only as a check. This is a small case, {N} vertices a side; matching
          in bipartite graphs also has fast algorithms that use no randomness.
        </DemoNote>
      </DemoControls>
    </>
  );
}
