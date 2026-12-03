'use client';

import React, { useCallback, useMemo, useState } from 'react';
import {
  paleyColouring,
  paleyAdjacency,
  quadraticResidues,
} from '@/lib/ramsey/constructions';
import {
  edgeIndex,
  largestMonochromaticClique,
  avoidsMonochromaticClique,
} from '@/lib/ramsey/colouring';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The Paley graph on 17 vertices — the witness for R(4,4) ≥ 18.
 *
 * Join two residues when their difference is a square mod 17. Neither the
 * resulting graph nor its complement contains four mutually adjacent vertices,
 * so K17 can be two-coloured with no monochromatic K4. Since R(4,4) is 18, no
 * colouring of any larger graph can do the same: this construction is exactly
 * as good as the problem allows.
 */

const P = 17;
const VIEW = 340;
const CENTRE = VIEW / 2;
const RADIUS = 142;

type Filter = 'both' | 'residue' | 'nonresidue';

function position(v: number) {
  const angle = (2 * Math.PI * v) / P - Math.PI / 2;
  return { x: CENTRE + RADIUS * Math.cos(angle), y: CENTRE + RADIUS * Math.sin(angle) };
}

const POSITIONS = Array.from({ length: P }, (_, v) => position(v));

export function PaleyExplorer() {
  const [selected, setSelected] = useState<number[]>([0, 1, 2, 3]);
  const [filter, setFilter] = useState<Filter>('both');
  const [twisted, setTwisted] = useState(false);

  const colouring = useMemo(() => paleyColouring(P), []);
  const adjacency = useMemo(() => paleyAdjacency(P), []);
  const residues = useMemo(() => quadraticResidues(P), []);

  const relabel = useCallback((v: number) => (twisted ? (3 * v) % P : v), [twisted]);

  const colourOf = useCallback(
    (a: number, b: number) => colouring[edgeIndex(P, relabel(a), relabel(b))],
    [colouring, relabel],
  );

  const cliqueSizes = useMemo(
    () => ({
      residue: largestMonochromaticClique(P, colouring, 0).length,
      nonresidue: largestMonochromaticClique(P, colouring, 1).length,
      clean: avoidsMonochromaticClique(P, colouring, 4, 2),
    }),
    [colouring],
  );

  /** Every 4-subset, classified by how many of its six edges are residue edges. */
  const census = useMemo(() => {
    const counts = new Array(7).fill(0);
    let total = 0;
    for (let a = 0; a < P; a++) {
      for (let b = a + 1; b < P; b++) {
        for (let c = b + 1; c < P; c++) {
          for (let d = c + 1; d < P; d++) {
            const quad = [a, b, c, d];
            let residueEdges = 0;
            for (let i = 0; i < 4; i++) {
              for (let j = i + 1; j < 4; j++) {
                if (colouring[edgeIndex(P, quad[i], quad[j])] === 0) residueEdges++;
              }
            }
            counts[residueEdges]++;
            total++;
          }
        }
      }
    }
    return { counts, total };
  }, [colouring]);

  const edges = useMemo(() => {
    const list: Array<{ a: number; b: number; colour: number }> = [];
    for (let a = 0; a < P; a++) {
      for (let b = a + 1; b < P; b++) list.push({ a, b, colour: colourOf(a, b) });
    }
    return list;
  }, [colourOf]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const induced = useMemo(() => {
    if (selected.length !== 4) return null;
    const quad = [...selected].sort((x, y) => x - y);
    const pairs: Array<{ a: number; b: number; colour: number }> = [];
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        pairs.push({ a: quad[i], b: quad[j], colour: colourOf(quad[i], quad[j]) });
      }
    }
    const residueEdges = pairs.filter((p) => p.colour === 0).length;
    return { quad, pairs, residueEdges, nonresidueEdges: 6 - residueEdges };
  }, [selected, colourOf]);

  const toggleVertex = useCallback((v: number) => {
    setSelected((current) => {
      if (current.includes(v)) return current.filter((u) => u !== v);
      if (current.length >= 4) return [...current.slice(1), v];
      return [...current, v];
    });
  }, []);

  const randomFour = useCallback(() => {
    const pool = Array.from({ length: P }, (_, i) => i);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setSelected(pool.slice(0, 4).sort((a, b) => a - b));
  }, []);

  const maxCensus = Math.max(...census.counts);

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_19rem] gap-5">
        <div>
          <svg
            viewBox={`0 0 ${VIEW} ${VIEW}`}
            className="w-full h-auto touch-none select-none"
            role="img"
            aria-label="The Paley graph on 17 vertices"
          >
            {edges.map(({ a, b, colour }) => {
              const hiddenByFilter =
                (filter === 'residue' && colour !== 0) ||
                (filter === 'nonresidue' && colour !== 1);
              const inSelection =
                induced !== null && selectedSet.has(a) && selectedSet.has(b);
              const opacity = hiddenByFilter
                ? 0.04
                : inSelection
                  ? 1
                  : induced
                    ? 0.16
                    : 0.5;
              return (
                <line
                  key={`${a}-${b}`}
                  x1={POSITIONS[a].x}
                  y1={POSITIONS[a].y}
                  x2={POSITIONS[b].x}
                  y2={POSITIONS[b].y}
                  className={
                    colour === 0
                      ? 'stroke-rose-500 dark:stroke-rose-400'
                      : 'stroke-sky-500 dark:stroke-sky-400'
                  }
                  strokeWidth={inSelection ? 2.6 : 1}
                  opacity={opacity}
                  style={{ transition: 'opacity 250ms, stroke-width 250ms' }}
                />
              );
            })}

            {POSITIONS.map((point, v) => {
              const isSelected = selectedSet.has(v);
              return (
                <g
                  key={v}
                  onPointerDown={(event) => {
                    event.preventDefault();
                    toggleVertex(v);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <circle cx={point.x} cy={point.y} r="15" fill="transparent" />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isSelected ? 12 : 9}
                    className={
                      isSelected
                        ? 'fill-rose-600 dark:fill-rose-400 stroke-white dark:stroke-gray-800'
                        : 'fill-white dark:fill-gray-700 stroke-gray-400 dark:stroke-gray-500'
                    }
                    strokeWidth="1.5"
                    style={{ transition: 'r 200ms' }}
                  />
                  <text
                    x={point.x}
                    y={point.y + 3.5}
                    textAnchor="middle"
                    className={`text-[10px] font-mono pointer-events-none ${
                      isSelected
                        ? 'fill-white dark:fill-gray-900 font-semibold'
                        : 'fill-gray-600 dark:fill-gray-300'
                    }`}
                  >
                    {relabel(v)}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="flex flex-wrap items-center gap-2 mt-2">
            {(
              [
                ['both', 'Both classes'],
                ['residue', 'Squares only'],
                ['nonresidue', 'Non-squares only'],
              ] as Array<[Filter, string]>
            ).map(([value, label]) => (
              <ToggleButton
                pressed={filter === value}
                onPressedChange={() => setFilter(value)}
                key={value}
              >
                <MathText>{label}</MathText>
              </ToggleButton>
            ))}
            <ActionButton onClick={randomFour}>
              Random four
            </ActionButton>
            <ToggleButton
              pressed={twisted}
              onPressedChange={() => setTwisted((t) => !t)}
              tone="blue"
            >
              Relabel x ↦ 3x
            </ToggleButton>
          </div>
        </div>

        <div className="space-y-3">
          <div
            className={`rounded-lg p-3 ${
              induced
                ? 'bg-primary/10'
                : 'bg-muted/50'
            }`}
          >
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Selected four vertices
            </div>
            {induced ? (
              <>
                <div className="font-mono text-sm text-foreground mt-0.5">
                  {'{'}
                  <MathText>{induced.quad.map((v) => relabel(v)).join(', ')}</MathText>
                  {'}'}
                </div>
                <div className="flex items-center gap-1 mt-2">
                  {induced.pairs.map((pair) => (
                    <span
                      key={`${pair.a}-${pair.b}`}
                      className={`flex-1 h-2.5 rounded-sm ${
                        pair.colour === 0
                          ? 'bg-rose-500 dark:bg-rose-400'
                          : 'bg-sky-500 dark:bg-sky-400'
                      }`}
                      title={`${relabel(pair.a)}–${relabel(pair.b)}`}
                    />
                  ))}
                </div>
                <p className="text-xs text-foreground mt-2 font-mono">
                  {induced.residueEdges} square / {induced.nonresidueEdges} non-square
                </p>
                <p className="text-xs text-module mt-1">
                  Not monochromatic — and it never is.
                </p>
              </>
            ) : (
              <p className="text-xs text-muted-foreground mt-1">
                Tap vertices until four are chosen. Choosing a fifth drops the oldest.
              </p>
            )}
          </div>

          <div className="rounded-lg bg-muted/50 p-3">
            <div className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">
              All <MathText>{census.total.toLocaleString()}</MathText> four-element subsets
            </div>
            <div className="space-y-1">
              {census.counts.map((count, residueEdges) => (
                <div key={residueEdges} className="flex items-center gap-2">
                  <span className="w-8 shrink-0 text-[10px] font-mono text-muted-foreground text-right">
                    {residueEdges}/6
                  </span>
                  <span className="flex-1 h-3 rounded bg-muted overflow-hidden">
                    <span
                      className="block h-full bg-rose-500 dark:bg-rose-400"
                      style={{ width: `${(count / maxCensus) * 100}%` }}
                    />
                  </span>
                  <span className="w-10 shrink-0 text-[10px] font-mono text-muted-foreground text-right">
                    {count}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              The bins at 0/6 and 6/6 are empty. That emptiness is the entire proof that
              R(4,4) ≥ 18.
            </p>
          </div>

          <dl className="rounded-lg bg-muted/50 p-3 space-y-1.5 text-xs">
            <Fact
              term="Squares mod 17"
              value={`{${residues.join(', ')}}`}
              tone="rose"
            />
            <Fact
              term="Degree of every vertex"
              value={`${adjacency[0].filter(Boolean).length} squares, ${P - 1 - adjacency[0].filter(Boolean).length} non-squares`}
            />
            <Fact
              term="Largest square clique"
              value={`${cliqueSizes.residue} vertices`}
              tone="rose"
            />
            <Fact
              term="Largest non-square clique"
              value={`${cliqueSizes.nonresidue} vertices`}
              tone="sky"
            />
            <Fact
              term="Monochromatic K₄ anywhere"
              value={cliqueSizes.clean ? 'none' : 'yes'}
            />
          </dl>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-4">
        Every edge here is decided by arithmetic: vertices are the residues mod 17, and an edge is
        rose when the difference between its endpoints is a perfect square mod 17. Because −1 is
        itself a square mod 17, the relation is symmetric; because exactly half the nonzero
        residues are squares, every vertex has 8 edges of each colour. Relabelling by x ↦ 3x —
        and 3 is not a square — exchanges the two colour classes without changing the picture, so
        the rose graph and the sky graph are the same graph. Greenwood and Gleason published this
        in 1955, and no one has needed to improve it since, because R(4,4) = 18 means nothing
        better exists.
      </p>
    </div>
  );
}

function Fact({
  term,
  value,
  tone,
}: {
  term: string;
  value: string;
  tone?: 'rose' | 'sky';
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-muted-foreground"><MathText>{term}</MathText></dt>
      <dd
        className={`font-mono text-right ${
          tone === 'rose'
            ? 'text-module'
            : tone === 'sky'
              ? 'text-sky-600 dark:text-sky-400'
              : 'text-foreground'
        }`}
      >
        <MathText>{value}</MathText>
      </dd>
    </div>
  );
}
