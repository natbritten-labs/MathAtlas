'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { Search, deleteVertex, searchTour, tourCount, verifyTour, vertexName } from '@/lib/pnp/certificates';
import { PETERSEN } from '@/lib/pnp/graphs';
import { INK, useChunkedLoop } from '../shared/canvas';
import { GRAPH_BOX, count, formatBig, graphLayout } from './shared';

/**
 * The asymmetry of NP on one graph. The Petersen graph has no Hamiltonian
 * cycle, and the only evidence the demo can produce is the record of a whole
 * failed search. Delete any vertex and a tour appears: nine letters, checked
 * in a handful of look-ups.
 */

const POSITIONS = graphLayout('petersen', 10);

export function NoTourPanel() {
  const [deleted, setDeleted] = useState<number | null>(null);
  return <NoTour key={deleted ?? 'whole'} deleted={deleted} onDelete={(v) => setDeleted(v === deleted ? null : v)} />;
}

function NoTour({ deleted, onDelete }: { deleted: number | null; onDelete: (v: number | null) => void }) {
  const graph = useMemo(() => (deleted === null ? PETERSEN : deleteVertex(PETERSEN, deleted)), [deleted]);
  const [search] = useState(() => new Search(searchTour(graph)));
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  useChunkedLoop(
    () => {
      search.advance(3);
      setTick((t) => t + 1);
      if (search.done) return false;
    },
    running,
    { onDone: () => setRunning(false) },
  );

  /** The original name of a vertex of the smaller graph. */
  const original = (u: number) => (deleted !== null && u >= deleted ? u + 1 : u);
  const tour = search.done && search.found ? search.found : null;
  const checks = tour ? verifyTour(graph, tour) : null;
  const tourEdges = new Set<string>();
  if (tour) {
    tour.forEach((u, i) => {
      const a = original(u);
      const b = original(tour[(i + 1) % tour.length]);
      tourEdges.add(a < b ? `${a},${b}` : `${b},${a}`);
    });
  }
  const profile = Array.from({ length: graph.n - 1 }, (_, i) => search.profile[i + 2] ?? 0);
  const tallest = Math.max(1, ...profile);
  const failed = search.done && !tour;

  return (
    <>
      <div style={{ background: INK.background }} className="grid items-center gap-4 p-3 sm:p-4 md:grid-cols-2">
        <svg
          viewBox={`0 0 ${GRAPH_BOX.width} ${GRAPH_BOX.height}`}
          className="mx-auto block w-full max-w-[420px] select-none"
          role="group"
          aria-label={
            deleted === null
              ? 'The Petersen graph. Tap a vertex to delete it.'
              : `The Petersen graph with vertex ${vertexName(deleted)} deleted. Tap it to put it back.`
          }
        >
          {PETERSEN.edges.map(([u, v]) => {
            const gone = u === deleted || v === deleted;
            const onTour = tourEdges.has(`${u},${v}`);
            return (
              <line
                key={`${u},${v}`}
                x1={POSITIONS[u][0]}
                y1={POSITIONS[u][1]}
                x2={POSITIONS[v][0]}
                y2={POSITIONS[v][1]}
                stroke={onTour ? INK.witness : gone ? INK.grid : INK.muted}
                strokeWidth={onTour ? 3.5 : 1.4}
                strokeDasharray={gone ? '3 5' : undefined}
                strokeLinecap="round"
              />
            );
          })}
          {POSITIONS.map(([x, y], v) => {
            const gone = v === deleted;
            return (
              <g
                key={v}
                role="button"
                tabIndex={0}
                aria-label={gone ? `Put vertex ${vertexName(v)} back` : `Delete vertex ${vertexName(v)}`}
                className="cursor-pointer outline-none"
                onClick={() => onDelete(v)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onDelete(v);
                  }
                }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={14}
                  fill={gone ? 'transparent' : '#141432'}
                  stroke={gone ? INK.muted : tour ? INK.witness : INK.axis}
                  strokeWidth={1.5}
                  strokeDasharray={gone ? '3 4' : undefined}
                />
                <text
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={13}
                  fontWeight={600}
                  fill={gone ? INK.muted : INK.text}
                >
                  {vertexName(v)}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="space-y-4">
          <div>
            <div className="mb-1 text-[11px]" style={{ color: INK.dim }}>
              Evidence for yes: a tour (the certificate)
            </div>
            <div
              className="min-h-[2.25rem] rounded-md border px-3 py-2 font-mono text-sm"
              style={{ borderColor: tour ? INK.witness : INK.grid, color: tour ? INK.witness : INK.dim }}
            >
              {tour
                ? `${tour.map((u) => vertexName(original(u))).join(' → ')} → ${vertexName(original(tour[0]))}`
                : search.done
                  ? 'none exists'
                  : 'searching…'}
            </div>
          </div>
          <div>
            <div className="mb-1 text-[11px]" style={{ color: INK.dim }}>
              {failed ? 'Evidence for no: the record of the whole failed search' : 'The search so far'}: partial tours tried,
              by length
            </div>
            <svg viewBox="0 0 300 96" className="block w-full" role="img" aria-label={`Partial tours tried at each length: ${profile.join(', ')}.`}>
              {profile.map((tried, i) => {
                const slot = 300 / profile.length;
                const h = (tried / tallest) * 62;
                return (
                  <g key={i}>
                    <rect x={i * slot + 3} y={72 - h} width={slot - 6} height={Math.max(h, tried > 0 ? 1 : 0)} fill={failed ? INK.hard : INK.hardSoft} rx={1.5} />
                    <text x={i * slot + slot / 2} y={72 - h - 4} textAnchor="middle" fontSize={9} fill={INK.text}>
                      {tried > 0 ? tried : ''}
                    </text>
                    <text x={i * slot + slot / 2} y={88} textAnchor="middle" fontSize={9} fill={INK.dim}>
                      {i + 2}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => onDelete(null)} disabled={deleted === null}>
            Restore the whole graph
          </ActionButton>
          <span className="text-xs text-muted-foreground">Tap any vertex to delete it; tap it again to put it back.</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${graph.n}, ${graph.edges.length}`} label="vertices and edges" />
          <DemoStat value={formatBig(tourCount(graph.n))} label="orderings a tour could follow" tone="rose" />
          <DemoStat value={count(search.examined)} label="partial tours the search tried" tone="rose" />
          <DemoStat
            value={checks ? count(checks.checks.length) : '—'}
            label={checks ? 'look-ups to check the tour it found' : 'look-ups to check a tour: there is none to check'}
            tone="cyan"
          />
        </div>
        <DemoCallout tone={tour ? 'amber' : 'rose'}>
          {tour && checks ? (
            <>
              With {vertexName(deleted ?? 0)} deleted the answer is yes, and the evidence is tiny: {graph.n} letters,
              which the verifier checks in {count(checks.checks.length)} look-ups. A sceptic does not need to trust the
              search, or even know that one happened. The Petersen graph is like this at every vertex: delete any one
              and a tour appears.
            </>
          ) : failed ? (
            <>
              The whole Petersen graph has no tour. What could convince a sceptic of that? All this demo can offer is the
              record of its failed search: {count(search.examined)} partial tours, each one a dead end, and the sceptic
              would have to re-check them all. For this one famous graph there are short arguments written by people,
              but nobody knows a way to produce a short, quickly checkable proof of “no tour” for every graph that
              lacks one.
            </>
          ) : (
            <>Searching for a tour: {count(search.examined)} partial tours tried so far.</>
          )}
        </DemoCallout>
        <DemoNote>
          The search starts at A, extends the tour one edge at a time and backs up at a dead end. Each rose bar counts the
          partial tours of one length that it tried; an amber cycle is a tour it found. Ten vertices are few enough that
          the failed search is short. The point is the difference in kind: a yes comes with something to check, a no
          comes with nothing but the search.
        </DemoNote>
      </DemoControls>
    </>
  );
}
