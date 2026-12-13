'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import {
  type Colour,
  type ExhaustiveState,
  continueExhaustive,
  edgeIndex,
  edgeList,
  monochromaticTriangles,
  pentagonColouring,
  pigeonholeTrace,
  startExhaustive,
} from '@/lib/proofs/ramsey';
import { seededRandom } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';
import { useChunkedRun } from '../shared/useChunkedRun';

/**
 * Colour the edges of K₅ or K₆ red and blue by clicking them. Every monochromatic triangle is
 * found and highlighted. On K₆ the pigeonhole proof of R(3, 3) ≤ 6 can be traced on the reader’s
 * own colouring; on K₅ the pentagon and pentagram show the bound is sharp. A button checks all
 * 2¹⁰ or 2¹⁵ colourings and counts.
 */

const RED = '#f87171';
const BLUE = '#60a5fa';
const EDGE_COLOUR = [RED, BLUE];
const COLOUR_NAME = ['red', 'blue'];
const CX = 200;
const CY = 150;
const R = 112;

const advance = (s: ExhaustiveState) => continueExhaustive(s, 2048);
const running = (s: ExhaustiveState) => s.next < s.total;

function position(i: number, n: number) {
  const t = -Math.PI / 2 + (2 * Math.PI * i) / n;
  return { x: CX + R * Math.cos(t), y: CY + R * Math.sin(t) };
}

function randomColouring(n: number, seed: number): Colour[] {
  const rand = seededRandom(seed);
  return edgeList(n).map(() => (rand() < 0.5 ? 0 : 1));
}

/** The pentagon colouring on vertices 0–4, and for K₆ a sixth vertex joined alternately. */
function pentagonStart(n: number): Colour[] {
  const five = pentagonColouring();
  if (n === 5) return five;
  return edgeList(6).map(([i, j]) => (j === 5 ? ((i % 2) as Colour) : five[edgeIndex(i, j, 5)]));
}

export function TriangleHunt() {
  const [n, setN] = useState<5 | 6>(6);
  const [colouring, setColouring] = useState<Colour[]>(() => pentagonStart(6));
  const [seed, setSeed] = useState(1);
  const [trace, setTrace] = useState(false);
  const [vertex, setVertex] = useState(0);
  const [clicks, setClicks] = useState(0);
  const [runKey, setRunKey] = useState(0);

  const changeN = (next: 5 | 6) => {
    setN(next);
    setColouring(pentagonStart(next));
    setVertex(0);
    setRunKey(0);
  };
  const toggleEdge = (e: number) => {
    setColouring((c) => c.map((x, k) => (k === e ? ((1 - x) as Colour) : x)));
    setClicks((k) => k + 1);
  };

  const edges = useMemo(() => edgeList(n), [n]);
  const triangles = monochromaticTriangles(n, colouring);
  const tr = n === 6 && trace ? pigeonholeTrace(colouring, vertex) : null;
  const shown = tr ? [tr.triangle] : triangles;

  const start = useMemo(() => (runKey > 0 ? startExhaustive(n) : null), [runKey, n]);
  const search = useChunkedRun(start, advance, running);
  const searching = start !== null && (!search || running(search));

  const summary =
    search && !searching
      ? search.n === 6
        ? ` Checked: all ${search.total.toLocaleString('en-US')} colourings of K₆ have a one-colour triangle, and the fewest in any is ${search.fewest} (Goodman 1959).`
        : ` Checked: ${search.free} of the 1,024 colourings of K₅ have none, the 12 ways to choose which pentagon is red.`
      : '';
  const pts = Array.from({ length: n }, (_, i) => position(i, n));
  const reds = colouring.filter((c) => c === 0).length;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox="0 0 400 300" width="100%" role="img" aria-label={`K${n} with ${reds} red and ${colouring.length - reds} blue edges; ${triangles.length} monochromatic triangles.`}>
          <text x={8} y={16} fontSize={10} fill={INK.dim}>
            click an edge to switch its colour · yellow: a one-colour triangle
          </text>
          {shown.map((t, k) => (
            <polygon
              key={`${t.vertices.join('-')}-${k}`}
              points={t.vertices.map((v) => `${pts[v].x},${pts[v].y}`).join(' ')}
              fill={INK.highlight}
              opacity={0.18}
              stroke={INK.highlight}
              strokeWidth={1}
            />
          ))}
          {edges.map(([i, j], e) => {
            const inTriangle = shown.some((t) => t.vertices.includes(i) && t.vertices.includes(j));
            const traced = tr && ((i === tr.vertex && tr.three.includes(j)) || (j === tr.vertex && tr.three.includes(i)));
            return (
              <g key={e} onClick={() => toggleEdge(e)} style={{ cursor: 'pointer' }} data-edge={e}>
                <line x1={pts[i].x} y1={pts[i].y} x2={pts[j].x} y2={pts[j].y} stroke="transparent" strokeWidth={14} />
                <line
                  x1={pts[i].x}
                  y1={pts[i].y}
                  x2={pts[j].x}
                  y2={pts[j].y}
                  stroke={EDGE_COLOUR[colouring[e]]}
                  strokeWidth={inTriangle || traced ? 5 : 2.5}
                  strokeDasharray={traced ? '8 4' : undefined}
                  opacity={inTriangle || traced || !shown.length ? 1 : 0.55}
                />
              </g>
            );
          })}
          {pts.map((p, i) => (
            <g key={i} onClick={() => n === 6 && setVertex(i)} style={{ cursor: n === 6 ? 'pointer' : 'default' }}>
              <circle cx={p.x} cy={p.y} r={11} fill={INK.panel} stroke={tr && tr.vertex === i ? INK.object : INK.dim} strokeWidth={tr && tr.vertex === i ? 3 : 1.5} />
              <text x={p.x} y={p.y + 4} fontSize={11} fill={INK.text} textAnchor="middle">
                {i + 1}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Graph"
          options={[
            { value: 5, label: 'K₅, 10 edges' },
            { value: 6, label: 'K₆, 15 edges' },
          ]}
          value={n}
          onValueChange={changeN}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setColouring(randomColouring(n, seed));
              setSeed((s) => s + 1);
            }}
          >
            Random colouring
          </ActionButton>
          <ActionButton onClick={() => setColouring(pentagonStart(n))}>{n === 5 ? 'Pentagon and pentagram' : 'Pentagon plus a sixth vertex'}</ActionButton>
          <ActionButton onClick={() => setColouring(edges.map(() => 0))}>All red</ActionButton>
          {n === 6 && (
            <ToggleButton pressed={trace} onPressedChange={setTrace}>
              Trace the proof
            </ToggleButton>
          )}
          {n === 6 && trace && (
            <ActionButton onClick={() => setVertex((v) => (v + 1) % 6)} aria-label="Next vertex">
              Start from vertex {vertex + 1} → next
            </ActionButton>
          )}
          <ActionButton primary onClick={() => setRunKey((k) => k + 1)} disabled={searching}>
            Check all {n === 5 ? '1,024' : '32,768'} colourings
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={triangles.length} label="One-colour triangles in yours" alarming={n === 6 && triangles.length === 0} />
          <DemoStat value={`${reds} / ${colouring.length - reds}`} label="Red / blue edges" />
          <DemoStat value={search ? `${search.next.toLocaleString('en-US')}` : '—'} label={`Colourings checked of ${(2 ** edges.length).toLocaleString('en-US')}`} />
          <DemoStat value={search && !searching ? `${search.free} · ≥ ${search.fewest}` : '—'} label="With none · fewest triangles in any" />
        </div>
        <DemoCallout tone={triangles.length === 0 ? 'emerald' : undefined}>
          {tr ? (
            <>
              Vertex {tr.vertex + 1} has five edges, so at least three share a colour (pigeonhole): here {COLOUR_NAME[tr.colour]} edges go to {tr.three.map((v) => v + 1).join(', ')}{' '}
              (dashed).{' '}
              {tr.throughVertex ? (
                <>
                  One edge among those three is also {COLOUR_NAME[tr.colour]}, which closes the {COLOUR_NAME[tr.colour]} triangle {tr.triangle.vertices.map((v) => v + 1).join('–')}.
                </>
              ) : (
                <>
                  No edge among them is {COLOUR_NAME[tr.colour]}, so all three are {COLOUR_NAME[1 - tr.colour]}: the triangle {tr.triangle.vertices.map((v) => v + 1).join('–')} is{' '}
                  {COLOUR_NAME[1 - tr.colour]}.
                </>
              )}{' '}
              Either way a triangle appears, whatever the colouring.
            </>
          ) : triangles.length === 0 ? (
            <>
              No one-colour triangle on K₅: the red pentagon and the blue pentagram have none. So five vertices are not enough, and R(3, 3) &gt; 5.
            </>
          ) : n === 6 ? (
            <>
              {triangles.length} one-colour triangle{triangles.length === 1 ? '' : 's'} highlighted.{' '}
              {clicks === 0
                ? 'The pentagon colouring had none on five vertices; the sixth vertex forces some. Click edges and try to get rid of them all.'
                : 'Every colouring of K₆ has one. Switch on “Trace the proof” to see why, on your own colouring.'}
            </>
          ) : (
            <>
              {triangles.length} one-colour triangle{triangles.length === 1 ? '' : 's'} on K₅. Some colourings of K₅ have none: click edges until the yellow disappears, or press “Pentagon
              and pentagram”.
            </>
          )}
          {summary}
        </DemoCallout>
        <DemoNote>
          The triangle count runs over all C({n}, 3) = {n === 5 ? 10 : 20} vertex triples on every change. The full check visits every colouring in chunks so the page stays responsive,
          and records how many have no one-colour triangle and the fewest any colouring has.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

