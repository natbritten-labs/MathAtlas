'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import { isIsomorphism, type Graph } from '@/lib/pnp/graphs';
import { colourHistogram, graphPair, searchIsomorphism, type PairKind, type SearchNode } from '@/lib/pnp/zoo';
import { INK, useAnimationLoop } from '../shared/canvas';
import { CLASS_COLOURS, GRAPH_SIZE, count, pairLayout } from './shared';
import { useHoldTouch } from '@/hooks/useTouchDrag';

/**
 * Two graphs side by side, recoloured in lock-step by colour refinement. If
 * the colour histograms ever differ the graphs are certified different; if
 * every vertex ends with a colour of its own the isomorphism can be read off
 * and one drawing morphs onto the other. On regular graphs refinement sees
 * nothing, and the demo falls back to individualising a vertex and
 * backtracking, counting the search nodes.
 */

const KINDS: Array<{ value: PairKind; label: string }> = [
  { value: 'copy', label: 'A scrambled copy' },
  { value: 'degrees', label: 'Same degrees, different graphs' },
  { value: 'hexagon', label: 'Hexagon v. two triangles' },
  { value: 'cubic', label: 'Two 3-regular graphs' },
  { value: 'petersen', label: 'Petersen v. a 3-regular graph' },
  { value: 'petersen-copy', label: 'Petersen, scrambled' },
];

const SEED: Record<PairKind, number> = { copy: 101, degrees: 211, hexagon: 307, cubic: 401, petersen: 503, 'petersen-copy': 601 };

const leftName = (v: number) => String(v + 1);
const rightName = (v: number) => String.fromCharCode(65 + v);

interface FrameRef {
  node: number;
  round: number;
  /** The last frame of its search node: the verdict of that node is in. */
  last: boolean;
}

/** The frames to show: every round of plain refinement, then the start and the end of each search node. */
function buildFrames(nodes: SearchNode[]): FrameRef[] {
  const frames: FrameRef[] = [];
  nodes.forEach((node, i) => {
    const end = node.comparison.splitRound ?? node.comparison.refinement.rounds.length - 1;
    if (i === 0) for (let r = 0; r <= end; r++) frames.push({ node: i, round: r, last: r === end });
    else {
      if (end > 0) frames.push({ node: i, round: 0, last: false });
      frames.push({ node: i, round: end, last: true });
    }
  });
  return frames;
}

function pairText(pairs: Array<[number, number]>): string {
  return pairs.map(([u, v]) => `${leftName(u)} → ${rightName(v)}`).join(', ');
}

export function GraphIsomorphism() {
  const [kind, setKind] = useState<PairKind>('copy');
  const [indices, setIndices] = useState<Record<PairKind, number>>({
    copy: 0, degrees: 0, hexagon: 0, cubic: 0, petersen: 0, 'petersen-copy': 0,
  });
  const [untouched, setUntouched] = useState(true);
  const index = indices[kind];
  return (
    <DemoFrame>
      <Pair
        key={`${kind}:${index}`}
        kind={kind}
        index={index}
        settled={untouched}
        onKind={(next) => {
          setKind(next);
          setUntouched(false);
        }}
        onNewInstance={() => {
          setIndices((all) => ({ ...all, [kind]: all[kind] + 1 }));
          setUntouched(false);
        }}
      />
    </DemoFrame>
  );
}

function Pair({
  kind,
  index,
  settled,
  onKind,
  onNewInstance,
}: {
  kind: PairKind;
  index: number;
  /** Open on the finished refinement (the very first view only); otherwise play it from the start. */
  settled: boolean;
  onKind: (kind: PairKind) => void;
  onNewInstance: () => void;
}) {
  const pair = useMemo(() => graphPair(kind, index, mulberry32(SEED[kind] + 7919 * index)), [kind, index]);
  const { g, h } = pair;
  const search = useMemo(() => searchIsomorphism(g, h), [g, h]);
  const frames = useMemo(() => buildFrames(search.nodes), [search]);
  const rootFrames = useMemo(() => frames.filter((f) => f.node === 0).length, [frames]);
  const rootVerdict = search.nodes[0].comparison.verdict;

  const [frame, setFrame] = useState(settled ? rootFrames - 1 : 0);
  const [playing, setPlaying] = useState(!settled);
  const [searching, setSearching] = useState(false);
  const home = useMemo(
    () => ({ left: pairLayout(pair.layouts[0], g.n), right: pairLayout(pair.layouts[1], h.n) }),
    [pair, g.n, h.n],
  );
  const [left, setLeft] = useState(home.left);
  const [right, setRight] = useState(home.right);
  const morph = useRef<{ from: Array<[number, number]>; to: Array<[number, number]>; t: number } | null>(null);
  const [morphing, setMorphing] = useState(false);
  const [morphed, setMorphed] = useState(false);
  const drag = useRef<{ side: 'left' | 'right'; v: number } | null>(null);
  const graphsRef = useRef<HTMLDivElement>(null);
  useHoldTouch(graphsRef, () => drag.current !== null);

  const limit = searching ? frames.length : rootFrames;
  const current = frames[frame];
  const node = search.nodes[current.node];
  const colours = node.comparison.refinement.rounds[current.round];
  const classes = node.comparison.refinement.classes[current.round];
  const histLeft = colourHistogram(colours[0], classes);
  const histRight = colourHistogram(colours[1], classes);
  const differs = histLeft.some((x, c) => x !== histRight[c]);
  const atEnd = frame >= limit - 1;
  const finished = searching ? frame === frames.length - 1 : atEnd && rootVerdict !== 'undecided';
  const map = finished ? search.map : null;
  const mapChecked = map !== null && isIsomorphism(g, h, map);
  const searchNodesSeen = searching ? current.node : 0;

  useEffect(() => {
    if (!playing) return;
    if (atEnd) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setFrame((f) => Math.min(limit - 1, f + 1)), current.node === 0 ? 900 : 480);
    return () => window.clearTimeout(id);
  }, [playing, atEnd, frame, limit, current.node]);

  useAnimationLoop((dt) => {
    const m = morph.current;
    if (!m) return;
    m.t = Math.min(1, m.t + dt / 1.4);
    const ease = m.t * m.t * (3 - 2 * m.t);
    setRight(m.from.map(([x, y], v) => [x + (m.to[v][0] - x) * ease, y + (m.to[v][1] - y) * ease] as [number, number]));
    if (m.t >= 1) {
      morph.current = null;
      setMorphing(false);
      setMorphed(true);
    }
  }, morphing);

  const reset = () => {
    setFrame(0);
    setPlaying(false);
    setSearching(false);
    morph.current = null;
    setMorphing(false);
    setMorphed(false);
    setLeft(home.left);
    setRight(home.right);
  };

  const startMorph = () => {
    if (!map) return;
    const to = right.map((p) => p);
    map.forEach((v, u) => {
      to[v] = left[u];
    });
    morph.current = { from: right, to, t: 0 };
    setMorphing(true);
  };

  const moveVertex = (e: React.PointerEvent<SVGSVGElement>, side: 'left' | 'right') => {
    const d = drag.current;
    if (!d || d.side !== side) return;
    const box = e.currentTarget.getBoundingClientRect();
    const clamp = (x: number) => Math.max(12, Math.min(GRAPH_SIZE - 12, x));
    const point: [number, number] = [
      clamp(((e.clientX - box.left) / box.width) * GRAPH_SIZE),
      clamp(((e.clientY - box.top) / box.height) * GRAPH_SIZE),
    ];
    (side === 'left' ? setLeft : setRight)((all) => all.map((p, v) => (v === d.v ? point : p)));
    if (side === 'right') setMorphed(false);
  };

  const individualised = new Map<string, number>();
  node.pairs.forEach(([u, v], i) => {
    individualised.set(`left:${u}`, i);
    individualised.set(`right:${v}`, i);
  });

  const drawGraph = (graph: Graph, side: 'left' | 'right', positions: Array<[number, number]>, title: string) => {
    const row = colours[side === 'left' ? 0 : 1];
    const name = side === 'left' ? leftName : rightName;
    return (
      <div>
        <div className="mb-1 text-center text-[11px]" style={{ color: INK.dim }}>
          {title}
        </div>
        <svg
          viewBox={`0 0 ${GRAPH_SIZE} ${GRAPH_SIZE}`}
          className="mx-auto block w-full max-w-[300px] select-none rounded-lg"
          style={{ background: INK.panel }}
          role="group"
          aria-label={`${title}: ${graph.n} vertices, ${graph.edges.length} edges. Drag a vertex to move it.`}
          onPointerMove={(e) => moveVertex(e, side)}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          {graph.edges.map(([u, v]) => (
            <line
              key={`${u}-${v}`}
              x1={positions[u][0]}
              y1={positions[u][1]}
              x2={positions[v][0]}
              y2={positions[v][1]}
              stroke={side === 'right' && morphed ? INK.yes : INK.muted}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          ))}
          {positions.map(([x, y], v) => {
            const fixed = individualised.has(`${side}:${v}`);
            return (
              <g
                key={v}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  if (morphing) return;
                  drag.current = { side, v };
                  e.currentTarget.ownerSVGElement?.setPointerCapture(e.pointerId);
                }}
              >
                <circle cx={x} cy={y} r={17} fill="transparent" />
                {fixed && <circle cx={x} cy={y} r={15} fill="none" stroke={INK.accent} strokeWidth={2.5} />}
                <circle
                  cx={x}
                  cy={y}
                  r={11}
                  fill={CLASS_COLOURS[row[v] % CLASS_COLOURS.length]}
                  stroke={INK.background}
                  strokeWidth={1.5}
                />
                <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill="#0a0a1a">
                  {name(v)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  const firstBad = histLeft.findIndex((x, c) => x !== histRight[c]);
  const sameDegree = search.nodes[0].comparison.refinement.classes.length === 1;
  const total = search.nodes.length;
  const stepLabel =
    !searching && atEnd && rootVerdict === 'undecided' ? 'Individualise and search' : playing ? 'Pause' : atEnd ? 'Replay' : 'Play';

  const pressMain = () => {
    if (!searching && atEnd && rootVerdict === 'undecided') {
      setSearching(true);
      setPlaying(true);
    } else if (atEnd) {
      setFrame(0);
      setSearching(false);
      setMorphed(false);
      setRight(home.right);
      setPlaying(true);
    } else setPlaying((p) => !p);
  };

  return (
    <>
      <div style={{ background: INK.background }} className="space-y-3 p-3 sm:p-4">
        <div ref={graphsRef} className="grid grid-cols-2 gap-2 sm:gap-4">
          {drawGraph(g, 'left', left, 'Left graph: vertices 1, 2, 3, …')}
          {drawGraph(h, 'right', right, 'Right graph: vertices A, B, C, …')}
        </div>

        <div>
          <div className="mb-1 flex justify-between text-[11px]" style={{ color: INK.dim }}>
            <span>How many vertices have each colour (left bar, right bar)</span>
            <span className="font-mono" style={{ color: differs ? INK.hard : INK.text }}>
              {differs ? 'histograms differ' : 'histograms agree'}
            </span>
          </div>
          <div className="flex h-[76px] items-end gap-1 overflow-x-auto rounded-lg px-2 pb-1 pt-2" style={{ background: INK.panel }}>
            {histLeft.map((a, c) => {
              const b = histRight[c];
              const bad = a !== b;
              const colour = CLASS_COLOURS[c % CLASS_COLOURS.length];
              return (
                <div
                  key={c}
                  className="flex min-w-[22px] flex-1 flex-col items-center rounded-sm"
                  style={{ outline: bad ? `2px solid ${INK.hard}` : undefined, maxWidth: 56 }}
                >
                  <div className="flex h-[46px] w-full items-end justify-center gap-[3px]">
                    <div style={{ height: `${(a / g.n) * 100}%`, background: colour }} className="w-[8px] rounded-t-sm" />
                    <div
                      style={{ height: `${(b / h.n) * 100}%`, background: colour, opacity: 0.6 }}
                      className="w-[8px] rounded-t-sm"
                    />
                  </div>
                  <div className="font-mono text-[10px] leading-4" style={{ color: bad ? INK.hard : INK.dim }}>
                    {a}·{b}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {searching && (
          <div className="flex flex-wrap gap-1 text-[11px]" aria-label="Search nodes visited so far">
            {search.nodes.slice(1, current.node + 1).map((n, i) => {
              const isCurrent = i + 1 === current.node;
              const verdict = isCurrent && !current.last ? null : n.comparison.verdict;
              return (
                <span
                  key={i}
                  className="rounded px-1.5 py-0.5 font-mono"
                  style={{
                    color: verdict === 'different' ? INK.hard : verdict === 'matched' ? INK.yes : INK.text,
                    background: isCurrent ? INK.accentSoft : INK.panel,
                  }}
                >
                  {pairText(n.pairs)} {verdict === 'different' ? '✗' : verdict === 'matched' ? '✓' : '…'}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <DemoControls>
        <OptionGroup aria-label="Pair of graphs" options={KINDS} value={kind} onValueChange={onKind} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={pressMain} tone={stepLabel === 'Individualise and search' ? 'rose' : undefined}>
            {stepLabel}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setFrame((f) => Math.min(limit - 1, f + 1));
            }}
            disabled={atEnd}
          >
            Step
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
          <ActionButton onClick={startMorph} disabled={!mapChecked || morphing || morphed} tone="emerald">
            Morph right onto left
          </ActionButton>
          <ActionButton onClick={onNewInstance}>New instance</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={current.round} label="rounds of recolouring at this node" tone="cyan" />
          <DemoStat value={`${classes} of ${g.n}`} label="colours in use, out of one per vertex" tone="cyan" />
          <DemoStat
            value={searching ? `${count(searchNodesSeen)} of ${count(total - 1)}` : rootVerdict === 'undecided' ? '—' : '0'}
            label="search nodes: vertex pairings tried beyond plain refinement"
            tone="rose"
          />
          <DemoStat
            value={!finished ? '…' : map ? 'isomorphic' : 'different'}
            label={finished ? (map ? 'verdict, with the matching as certificate' : 'verdict: no matching exists') : 'verdict'}
            tone={finished ? (map ? 'emerald' : 'rose') : undefined}
          />
        </div>

        <DemoCallout tone={finished ? (map ? 'emerald' : 'rose') : searching ? 'rose' : 'cyan'}>
          {current.node === 0 && !current.last ? (
            current.round === 0 ? (
              <>
                Every vertex starts the same colour. Each round, a vertex is recoloured by what it sees: its own colour
                and how many neighbours it has of each colour. Vertex names are never looked at, so the two graphs are
                treated identically.
              </>
            ) : (
              <>
                Round {current.round}: {classes} colours. {current.round === 1 ? 'So far a colour is just a degree. ' : ''}
                Vertices that saw different surroundings have been split apart; the histograms still agree.
              </>
            )
          ) : current.node === 0 && rootVerdict === 'different' ? (
            <>
              Certified different after {current.round} {current.round === 1 ? 'round' : 'rounds'}: one colour is worn by{' '}
              {histLeft[firstBad]} {histLeft[firstBad] === 1 ? 'vertex' : 'vertices'} on the left and {histRight[firstBad]}{' '}
              on the right. Isomorphic graphs are recoloured identically, so no matching of these two can exist. No
              search was needed, even though the two graphs have exactly the same degrees.
            </>
          ) : current.node === 0 && rootVerdict === 'matched' ? (
            <>
              After {current.round} rounds every vertex has a colour of its own, and the same {classes} colours appear on
              both sides. Matching equal colours gives {map ? map.map((v, u) => `${leftName(u)} → ${rightName(v)}`).join(', ') : ''},
              and the verifier’s check passes: all {g.edges.length} edges land on edges.{' '}
              {morphed ? 'The right-hand drawing now sits exactly on the left one.' : 'Press Morph right onto left to watch it.'}
            </>
          ) : current.node === 0 ? (
            <>
              Refinement has stopped with only {classes} {classes === 1 ? 'colour' : 'colours'} and equal histograms, so it
              cannot tell.{' '}
              {sameDegree ? (
                <>
                  Every vertex has the same degree, so every vertex sees the same thing in every round and nothing ever
                  splits. Refinement is blind on regular graphs.
                </>
              ) : (
                <>Some vertices are still indistinguishable from one another.</>
              )}{' '}
              The fallback is to guess: give one vertex a colour of its own, try each vertex it could match on the other
              side, and refine again.
            </>
          ) : finished && map ? (
            <>
              Found after {count(total - 1)} search {total === 2 ? 'node' : 'nodes'}: with {pairText(node.pairs)} fixed,
              refinement separates everything, and the matching {map.map((v, u) => `${leftName(u)} → ${rightName(v)}`).join(', ')}{' '}
              carries all {g.edges.length} edges onto edges.{' '}
              {morphed ? 'The right-hand drawing now sits exactly on the left one.' : 'Press Morph right onto left.'}
            </>
          ) : finished ? (
            <>
              Not isomorphic. All {count(total - 1)} search nodes ended with histograms that differ: wherever vertex{' '}
              {leftName(search.nodes[0].branchVertex ?? 0)} is sent, the colours cannot be made to agree. The proof of “no”
              was the whole search, not a short certificate.
            </>
          ) : (
            <>
              Search node {count(current.node)} of {count(total - 1)}, depth {node.depth}: suppose {pairText(node.pairs)}{' '}
              (ringed).{' '}
              {!current.last
                ? 'Each ringed pair gets a colour of its own; now refine.'
                : node.comparison.verdict === 'different'
                  ? 'After refining, the histograms differ, so this guess is impossible. Back up and try the next.'
                  : node.comparison.verdict === 'matched'
                    ? 'After refining, every vertex has its own colour.'
                    : `After refining there are ${classes} colours and still some ties, so guess again one level deeper.`}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          A vertex’s fill is its current colour class; an indigo ring marks a vertex the search has individualised. In
          the histogram each colour has two bars, left graph then right, with the two counts underneath. Drag vertices
          to untangle a drawing by hand. Graphs here have at most 10 vertices, so everything finishes instantly; that
          is evidence about small graphs only. Refinement alone settles almost every large random graph (ties are
          commoner at this size: press New instance a few times on the first preset), and the pairs that defeat it
          are rare and highly symmetric.
        </DemoNote>
      </DemoControls>
    </>
  );
}
