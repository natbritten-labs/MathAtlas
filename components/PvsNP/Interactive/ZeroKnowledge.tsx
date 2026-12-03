'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import type { Graph } from '@/lib/pnp/graphs';
import {
  badEdges,
  cheatSurvival,
  colourPairIndex,
  plantedColourable,
  roundsToCatch,
  zkChallenge,
  zkCommit,
  zkRound,
  zkSimulate,
  zkSimulatorAttempt,
  zkVerify,
  type ZkCommitment,
  type ZkRound,
  type ZkSimulatorAttempt,
} from '@/lib/pnp/protocols';
import { INK, MONO, PALETTE, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count, percent, ring } from './shared';

/**
 * Zero knowledge for 3-colouring. Each round the prover shuffles the colour
 * names, locks every vertex's colour in a box, and opens the two boxes on the
 * one edge the verifier asks for. The reader challenges edges as the
 * verifier, edits a cheating prover's colouring, and compares real rounds
 * with rounds made by a simulator that knows no colouring at all.
 */

type Mode = 'honest' | 'cheat' | 'simulator';
type View = 'verifier' | 'prover';

const MODES: Array<{ value: Mode; label: string }> = [
  { value: 'honest', label: 'Honest prover' },
  { value: 'cheat', label: 'Cheating prover' },
  { value: 'simulator', label: 'Simulator: no colouring known' },
];

const VERTICES = 10;
const EDGES = 15;
const BATCH = 300;
const CHEATS = 2000;
const WIDTH = 320;
const HEIGHT = 290;
const POSITIONS = ring(VERTICES, 112, WIDTH / 2, HEIGHT / 2 - 4);
const COLOURS = PALETTE.slice(0, 3);
const COLOUR_NAMES = ['red', 'blue', 'green'];
const PAIRS: Array<[number, number]> = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]];

interface Seen {
  edge: number;
  colourU: number;
  colourV: number;
}

interface Tally {
  rounds: number;
  pairs: number[];
  recent: Seen[];
  /** Simulator only: attempts made, counting the ones rewound. */
  attempts: number;
}

const EMPTY: Tally = { rounds: 0, pairs: [0, 0, 0, 0, 0, 0], recent: [], attempts: 0 };

function addRounds(tally: Tally, rounds: ZkRound[], attempts = 0): Tally {
  const pairs = [...tally.pairs];
  const seen: Seen[] = [];
  for (const r of rounds) {
    if (r.verdict !== 'accept') continue;
    pairs[colourPairIndex(r.opening.colourU, r.opening.colourV)]++;
    seen.push({ edge: r.edgeIndex, colourU: r.opening.colourU, colourV: r.opening.colourV });
  }
  return {
    rounds: tally.rounds + seen.length,
    pairs,
    recent: [...tally.recent, ...seen].slice(-6),
    attempts: tally.attempts + attempts,
  };
}

function simulateBatch(graph: Graph, rng: () => number, rounds: number): { rounds: ZkRound[]; attempts: number } {
  const out: ZkRound[] = [];
  let attempts = 0;
  for (let i = 0; i < rounds; i++) {
    const s = zkSimulate(graph, rng);
    out.push(s.round);
    attempts += s.attempts;
  }
  return { rounds: out, attempts };
}

/** The proper colouring with one vertex recoloured to match a neighbour: at least one bad edge. */
function spoil(graph: Graph, proper: readonly number[]): number[] {
  const [u, v] = graph.edges.find(([a, b]) => a === 0 || b === 0) ?? graph.edges[0];
  const out = [...proper];
  out[0] = proper[u === 0 ? v : u];
  return out;
}

export function ZeroKnowledge() {
  const [seed, setSeed] = useState(0);
  const [mode, setMode] = useState<Mode>('honest');
  const [view, setView] = useState<View>('verifier');
  return (
    <DemoFrame>
      <Session
        key={`${seed}:${mode}`}
        seed={seed}
        mode={mode}
        view={view}
        onMode={(next) => {
          setMode(next);
          setView(next === 'honest' ? 'verifier' : 'prover');
        }}
        onView={setView}
        onNewGraph={() => setSeed((s) => s + 1)}
      />
    </DemoFrame>
  );
}

interface Live {
  commitment: ZkCommitment;
  round: ZkRound | null;
  attempt: ZkSimulatorAttempt | null;
  /** Simulator: attempts spent on the round in progress. */
  attempts: number;
}

function Session({
  seed,
  mode,
  view,
  onMode,
  onView,
  onNewGraph,
}: {
  seed: number;
  mode: Mode;
  view: View;
  onMode: (mode: Mode) => void;
  onView: (view: View) => void;
  onNewGraph: () => void;
}) {
  const { graph, colouring: proper } = useMemo(() => plantedColourable(VERTICES, EDGES, mulberry32(700 + 53 * seed)), [seed]);
  const edges = graph.edges.length;
  const [colouring, setColouring] = useState<number[]>(() => (mode === 'cheat' ? spoil(graph, proper) : proper));
  const [lieOnOpen, setLieOnOpen] = useState(false);
  const bad = badEdges(graph, colouring);

  const rngRef = useRef<(() => number) | null>(null);
  const rng = () => (rngRef.current ??= mulberry32(911 + seed))();

  const [live, setLive] = useState<Live>(() => {
    const first = mulberry32(307 + seed);
    if (mode === 'simulator') {
      const attempt = zkSimulatorAttempt(graph, first);
      return { commitment: attempt.commitment, round: null, attempt, attempts: 1 };
    }
    const commitment = zkCommit(colouring, first);
    const round = mode === 'honest' ? zkChallenge(graph, commitment, Math.floor(first() * edges)) : null;
    return { commitment, round, attempt: null, attempts: 0 };
  });
  // Honest and simulator modes open with a batch of each kind already run, so the two histograms can be compared at once.
  const [real, setReal] = useState<Tally>(() => {
    if (mode === 'cheat') return EMPTY;
    const first = mulberry32(401 + seed);
    return addRounds(EMPTY, Array.from({ length: BATCH }, () => zkRound(graph, proper, first)));
  });
  const [sim, setSim] = useState<Tally>(() => {
    if (mode === 'cheat') return EMPTY;
    const batch = simulateBatch(graph, mulberry32(503 + seed), BATCH);
    return addRounds(EMPTY, batch.rounds, batch.attempts);
  });
  const [record, setRecord] = useState({ passed: 0, caught: 0 });

  const finish = (commitment: ZkCommitment, edgeIndex: number): ZkRound => {
    const round = zkChallenge(graph, commitment, edgeIndex);
    if (!lieOnOpen || round.verdict !== 'same-colour') return round;
    // Caught with two equal colours, the prover announces a different one: the digest no longer matches.
    const opening = { ...round.opening, colourU: (round.opening.colourU + 1) % 3 };
    return { ...round, opening, verdict: zkVerify(commitment.digests, opening) };
  };

  const challenge = (edgeIndex: number | null) => {
    if (mode === 'simulator') return;
    const commitment = live.round ? zkCommit(colouring, rng) : live.commitment;
    const round = finish(commitment, edgeIndex ?? Math.floor(rng() * edges));
    setLive({ commitment, round, attempt: null, attempts: 0 });
    if (mode === 'cheat') {
      setRecord((r) => (round.verdict === 'accept' ? { ...r, passed: r.passed + 1 } : { ...r, caught: r.caught + 1 }));
    } else setReal((t) => addRounds(t, [round]));
  };

  const runReal = () => {
    const rounds = Array.from({ length: BATCH }, () => zkRound(graph, colouring, rng));
    setReal((t) => addRounds(t, rounds));
    if (mode === 'honest') setLive({ commitment: rounds[BATCH - 1].commitment, round: rounds[BATCH - 1], attempt: null, attempts: 0 });
  };

  const runSimulated = () => {
    const batch = simulateBatch(graph, rng, BATCH);
    setSim((t) => addRounds(t, batch.rounds, batch.attempts));
  };

  const attemptOnce = (untilKept: boolean) => {
    let attempts = live.attempt && !live.attempt.kept ? live.attempts : 0;
    let attempt = zkSimulatorAttempt(graph, rng);
    let made = 1;
    while (untilKept && !attempt.kept) {
      attempt = zkSimulatorAttempt(graph, rng);
      made++;
    }
    attempts += made;
    setLive({ commitment: attempt.commitment, round: null, attempt, attempts });
    if (attempt.kept) {
      const round = zkChallenge(graph, attempt.commitment, attempt.edgeIndex);
      setSim((t) => addRounds(t, [round], attempts));
    }
  };

  const recolour = (v: number) => {
    if (mode !== 'cheat' || view !== 'prover') return;
    const next = colouring.map((c, i) => (i === v ? (c + 1) % 3 : c));
    setColouring(next);
    setLive({ commitment: zkCommit(next, rng), round: null, attempt: null, attempts: 0 });
    setRecord({ passed: 0, caught: 0 });
  };

  // What is on the table right now.
  const attempt = live.attempt;
  const round: ZkRound | null = attempt ? (attempt.kept ? zkChallenge(graph, attempt.commitment, attempt.edgeIndex) : null) : live.round;
  const commitment = live.commitment;
  const askedEdge = attempt ? attempt.edgeIndex : (live.round?.edgeIndex ?? null);
  const rewound = attempt !== null && !attempt.kept;
  const opened = new Map<number, number>();
  if (round) {
    opened.set(round.opening.u, round.opening.colourU);
    opened.set(round.opening.v, round.opening.colourV);
  }
  const behind = view === 'prover';
  const editable = mode === 'cheat' && behind;
  const edgeName = (i: number) => `${graph.edges[i][0] + 1}–${graph.edges[i][1] + 1}`;

  const perRound = bad.length / edges;
  const needed = roundsToCatch(bad.length, edges, 0.99);
  const gap = real.rounds && sim.rounds ? Math.max(...real.pairs.map((x, i) => Math.abs(x / real.rounds - sim.pairs[i] / sim.rounds))) : 0;

  let story: React.ReactNode;
  if (mode === 'simulator') {
    story = rewound ? (
      <>
        The simulator bet on edge {edgeName(attempt.guess)} and the verifier asked for {edgeName(attempt.edgeIndex)},
        where the boxes are empty. So it rewinds: the attempt is thrown away as if it never happened, and it bets again.
        Attempt {live.attempts} of this round.
      </>
    ) : (
      <>
        The bet came good after {live.attempts === 1 ? 'one attempt' : `${live.attempts} attempts`}: the verifier asked
        for the one edge whose boxes hold two different colours. Switch to what the verifier sees. It is a perfectly
        ordinary round, made by someone who knows nothing about how to colour this graph.
      </>
    );
  } else if (!round) {
    story =
      mode === 'cheat' ? (
        <>
          This prover has no proper colouring: {bad.length === 0 ? 'none of its edges is bad at the moment, so it is honest' : `${bad.length} of its ${edges} edges ${bad.length === 1 ? 'joins' : 'join'} two vertices of the same colour`}. The boxes are locked and the
          digests sent, so it cannot change its mind. Tap an edge, or let the verifier pick one at random.
        </>
      ) : (
        <>The boxes are locked. Tap any edge to ask for its two boxes to be opened.</>
      );
  } else if (round.verdict === 'accept') {
    story =
      mode === 'cheat' ? (
        <>
          Edge {edgeName(round.edgeIndex)} is a good one, so the cheater got through this round: its chance each round is{' '}
          {percent(1 - perRound)}. So far it has passed {count(record.passed)} and been caught {count(record.caught)}.
        </>
      ) : (
        <>
          Edge {edgeName(round.edgeIndex)}: {COLOUR_NAMES[round.opening.colourU]} and {COLOUR_NAMES[round.opening.colourV]}.
          Two different colours, as promised, and that is all. Ask again and the colour names will have been reshuffled,
          so nothing from this round carries over: every round shows one of the six ordered pairs, each equally often,
          whatever the colouring is.
        </>
      );
  } else if (round.verdict === 'same-colour') {
    story = (
      <>
        Caught. Both ends of edge {edgeName(round.edgeIndex)} are {COLOUR_NAMES[round.opening.colourU]}. One bad round
        is proof of cheating; the verifier rejects for good.
      </>
    );
  } else {
    story = (
      <>
        Caught another way. The prover announced {COLOUR_NAMES[round.opening.colourU]} for vertex {round.opening.u + 1},
        but hashing that colour with the nonce does not give the digest it sent earlier. The box was locked before the
        edge was chosen, and a commitment cannot be reopened as something else.
      </>
    );
  }

  return (
    <>
      <div style={{ background: INK.background }} className="grid gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-1 text-center text-[11px]" style={{ color: INK.dim }}>
            {behind
              ? mode === 'simulator'
                ? 'Behind the curtain: what the simulator put in the boxes'
                : 'Behind the curtain: the prover’s colours, as shuffled for this round'
              : 'What the verifier sees: locked boxes, and two opened'}
          </div>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="mx-auto block w-full max-w-[420px] select-none rounded-lg"
            style={{ background: INK.panel }}
            role="group"
            aria-label={`A graph with ${graph.n} vertices and ${edges} edges; each vertex is a locked box`}
          >
            {graph.edges.map(([u, v], i) => {
              const asked = askedEdge === i;
              const isBad = behind && mode === 'cheat' && colouring[u] === colouring[v];
              const bet = behind && attempt?.guess === i;
              return (
                <g key={i} className={mode === 'simulator' ? undefined : 'cursor-pointer'} onClick={() => challenge(i)}>
                  <line x1={POSITIONS[u][0]} y1={POSITIONS[u][1]} x2={POSITIONS[v][0]} y2={POSITIONS[v][1]} stroke="transparent" strokeWidth={14} />
                  {bet && (
                    <line x1={POSITIONS[u][0]} y1={POSITIONS[u][1]} x2={POSITIONS[v][0]} y2={POSITIONS[v][1]} stroke={INK.prover} strokeWidth={9} strokeLinecap="round" opacity={0.45} />
                  )}
                  <line
                    x1={POSITIONS[u][0]}
                    y1={POSITIONS[u][1]}
                    x2={POSITIONS[v][0]}
                    y2={POSITIONS[v][1]}
                    stroke={asked ? INK.coin : isBad ? INK.hard : INK.muted}
                    strokeWidth={asked ? 3.5 : isBad ? 2.5 : 1.5}
                    strokeDasharray={isBad && !asked ? '5 4' : undefined}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
            {POSITIONS.map(([x, y], v) => {
              const isOpen = opened.has(v);
              const inside = commitment.colours[v];
              const shownColour = isOpen ? (opened.get(v) as number) : behind ? inside : -1;
              const mismatch = isOpen && round?.verdict === 'bad-opening' && round.opening.u === v;
              const outward = [(x - WIDTH / 2) / 112, (y - (HEIGHT / 2 - 4)) / 112];
              return (
                <g key={v} className={editable ? 'cursor-pointer' : undefined} onClick={() => recolour(v)}>
                  <rect
                    x={x - 13}
                    y={y - 13}
                    width={26}
                    height={26}
                    rx={5}
                    fill={shownColour >= 0 ? COLOURS[shownColour] : behind ? 'rgba(15, 23, 42, 0.9)' : '#334155'}
                    fillOpacity={shownColour >= 0 && !isOpen ? 0.8 : 1}
                    stroke={mismatch ? INK.hard : isOpen ? INK.coin : shownColour < 0 && behind ? INK.muted : INK.background}
                    strokeWidth={isOpen ? 2.5 : 1.5}
                    strokeDasharray={shownColour < 0 && behind ? '3 3' : undefined}
                  />
                  {!isOpen && <Padlock x={x} y={y} colour={shownColour >= 0 ? '#0a0a1a' : '#94a3b8'} />}
                  {isOpen && (
                    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700} fill="#0a0a1a">
                      {v + 1}
                    </text>
                  )}
                  <text
                    x={x + outward[0] * 24}
                    y={y + outward[1] * 21}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={8.5}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={INK.dim}
                  >
                    {isOpen ? '' : `${v + 1}·`}
                    {commitment.digests[v].slice(0, 4)}
                  </text>
                </g>
              );
            })}
            {rewound && !behind && (
              <text x={WIDTH / 2} y={HEIGHT / 2 - 4} textAnchor="middle" fontSize={12} fill={INK.text}>
                Rewound: the verifier never sees this attempt
              </text>
            )}
          </svg>
        </div>

        <div className="space-y-3">
          <div className="space-y-1 rounded-lg p-2 text-xs" style={{ background: INK.panel, color: INK.text }}>
            <div className="mb-1 font-semibold">This round</div>
            <Row colour={INK.prover} who={mode === 'simulator' ? 'Simulator' : 'Prover'}>
              {mode === 'simulator' && attempt
                ? `bets on edge ${edgeName(attempt.guess)}, puts two different random colours in its boxes, leaves the rest empty, and locks all ${graph.n}`
                : `shuffles the three colour names, locks ${graph.n} boxes and sends their digests`}
            </Row>
            <Row colour={INK.coin} who="Verifier">
              {askedEdge === null ? 'has not chosen an edge yet' : `asks for edge ${edgeName(askedEdge)}`}
            </Row>
            {round && (
              <>
                <Row colour={INK.prover} who={mode === 'simulator' ? 'Simulator' : 'Prover'}>
                  opens box {round.opening.u + 1}: <Chip colour={round.opening.colourU} />{' '}
                  <span className="font-mono" style={{ color: INK.dim }}>
                    nonce {(round.opening.nonceU >>> 0).toString(16).padStart(8, '0')}
                  </span>
                  ; box {round.opening.v + 1}: <Chip colour={round.opening.colourV} />{' '}
                  <span className="font-mono" style={{ color: INK.dim }}>
                    nonce {(round.opening.nonceV >>> 0).toString(16).padStart(8, '0')}
                  </span>
                </Row>
                <Row colour={INK.verifier} who="Verifier">
                  <span style={{ color: round.verdict === 'bad-opening' ? INK.hard : INK.yes }}>
                    {round.verdict === 'bad-opening' ? '✗ a hash does not match its digest' : '✓ both hashes match the digests'}
                  </span>
                  {round.verdict !== 'bad-opening' && (
                    <>
                      {' · '}
                      <span style={{ color: round.verdict === 'accept' ? INK.yes : INK.hard }}>
                        {round.verdict === 'accept' ? '✓ the colours differ: accept' : '✗ the colours are equal: reject'}
                      </span>
                    </>
                  )}
                </Row>
              </>
            )}
            {rewound && (
              <Row colour={INK.prover} who="Simulator">
                <span style={{ color: INK.witness }}>wrong bet: rewinds and tries again</span>
              </Row>
            )}
          </div>

          {mode === 'cheat' ? (
            <Survival key={colouring.join('')} graph={graph} colouring={colouring} />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Histogram title="Real rounds" subtitle="the prover knows a colouring" tally={real} edgeName={edgeName} colour={INK.verifier} />
              <Histogram title="Simulated rounds" subtitle="nobody knows a colouring" tally={sim} edgeName={edgeName} colour={INK.prover} />
            </div>
          )}
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'simulator' ? (
            <>
              <ActionButton primary onClick={() => attemptOnce(false)}>
                One attempt
              </ActionButton>
              <ActionButton onClick={() => attemptOnce(true)}>Rewind until one is kept</ActionButton>
              <ActionButton onClick={runSimulated}>Simulate {BATCH} rounds</ActionButton>
            </>
          ) : (
            <>
              <ActionButton primary onClick={() => challenge(null)}>
                Challenge a random edge
              </ActionButton>
              {mode === 'honest' && (
                <>
                  <ActionButton onClick={runReal}>Run {BATCH} real rounds</ActionButton>
                  <ActionButton onClick={runSimulated}>Simulate {BATCH} rounds</ActionButton>
                </>
              )}
              {mode === 'cheat' && (
                <ToggleButton pressed={lieOnOpen} onPressedChange={setLieOnOpen} tone="rose">
                  When cornered, lie about the colour
                </ToggleButton>
              )}
            </>
          )}
          <ActionButton onClick={onNewGraph}>New graph</ActionButton>
        </div>

        <DemoCallout tone={round && round.verdict !== 'accept' ? 'rose' : rewound ? 'amber' : mode === 'simulator' ? 'violet' : 'teal'}>
          {story}
        </DemoCallout>

        {mode === 'cheat' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={`${bad.length} of ${edges}`} label="bad edges in the cheater’s colouring" tone="rose" />
            <DemoStat value={percent(1 - perRound)} label="chance of slipping through one round: 1 − b/|E|" tone="violet" />
            <DemoStat value={Number.isFinite(needed) ? count(needed) : '—'} label="rounds until it has been caught with probability 99%" tone="teal" />
            <DemoStat value={`${count(record.passed)} · ${count(record.caught)}`} label="rounds passed · rounds caught, at your hands" alarming={record.caught > 0} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={count(real.rounds)} label="real rounds, every one accepted" tone="teal" />
            <DemoStat value={count(sim.rounds)} label="simulated rounds kept" tone="violet" />
            <DemoStat
              value={sim.rounds ? (sim.attempts / sim.rounds).toFixed(1) : '—'}
              label={`simulator attempts per round kept (expected: |E| = ${edges})`}
            />
            <DemoStat value={percent(gap)} label="largest gap between the two colour-pair histograms: sampling noise" tone="emerald" />
          </div>
        )}

        <div className="space-y-2">
          <OptionGroup options={MODES} value={mode} onValueChange={onMode} aria-label="Who is on the prover’s side" />
          <OptionGroup
            options={[
              { value: 'verifier' as View, label: 'What the verifier sees' },
              { value: 'prover' as View, label: mode === 'simulator' ? 'Behind the curtain: the simulator' : 'Behind the curtain: the prover' },
            ]}
            value={view}
            onValueChange={onView}
            aria-label="Whose view"
          />
        </div>

        <DemoNote>
          Each box is a commitment: a digest of the colour and a random nonce, of which the first four hex digits are
          shown. Lime marks the edge the verifier picked; violet the prover’s or simulator’s side. Behind the curtain
          in cheating mode, tap a box to change its colour; dashed rose edges are bad. The hash here is a toy 32-bit
          stand-in: a real protocol needs a cryptographic commitment, and then real and simulated views are
          indistinguishable to any efficient observer rather than literally identical. The graph has {graph.n} vertices
          and {edges} edges.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function Padlock({ x, y, colour }: { x: number; y: number; colour: string }) {
  return (
    <g stroke={colour} fill="none" strokeWidth={1.6} strokeLinecap="round">
      <path d={`M ${x - 3.5} ${y - 1} v -3 a 3.5 3.5 0 0 1 7 0 v 3`} />
      <rect x={x - 5.5} y={y - 1} width={11} height={8} rx={1.5} fill={colour} stroke="none" />
    </g>
  );
}

function Chip({ colour }: { colour: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-block h-[10px] w-[10px] rounded-sm align-middle" style={{ background: COLOURS[colour] }} />
      {COLOUR_NAMES[colour]}
    </span>
  );
}

function Row({ colour, who, children }: { colour: string; who: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2 border-l-2 py-0.5 pl-2" style={{ borderColor: colour }}>
      <span className="w-[58px] shrink-0 font-semibold" style={{ color: colour }}>
        {who}
      </span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}

/** How often each ordered pair of colours was revealed, with the last few rounds listed underneath. */
function Histogram({
  title,
  subtitle,
  tally,
  edgeName,
  colour,
}: {
  title: string;
  subtitle: string;
  tally: Tally;
  edgeName: (i: number) => string;
  colour: string;
}) {
  const top = Math.max(1, ...tally.pairs);
  return (
    <div className="rounded-lg p-2 text-[11px]" style={{ background: INK.panel, color: INK.dim }}>
      <div className="font-semibold" style={{ color: colour }}>
        {title}
      </div>
      <div className="mb-1.5">
        {subtitle} · {count(tally.rounds)}
      </div>
      <div className="flex h-[74px] items-end gap-1" role="img" aria-label={`${title}: counts of the six ordered colour pairs: ${tally.pairs.join(', ')}`}>
        {PAIRS.map(([a, b], i) => (
          <div key={i} className="flex flex-1 flex-col items-center">
            <div className="font-mono text-[9px] leading-3">{tally.pairs[i]}</div>
            <div className="w-full rounded-t-sm" style={{ height: `${(tally.pairs[i] / top) * 46}px`, background: colour, opacity: 0.75 }} />
            <div className="mt-0.5 flex gap-px">
              <span className="h-[7px] w-[7px] rounded-[2px]" style={{ background: COLOURS[a] }} />
              <span className="h-[7px] w-[7px] rounded-[2px]" style={{ background: COLOURS[b] }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 space-y-0.5 font-mono">
        {tally.recent.map((seen, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <span className="w-[38px]">{edgeName(seen.edge)}</span>
            <span className="h-[9px] w-[9px] rounded-[2px]" style={{ background: COLOURS[seen.colourU] }} />
            <span className="h-[9px] w-[9px] rounded-[2px]" style={{ background: COLOURS[seen.colourV] }} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A cheating prover's chance of lasting k rounds: the exact curve, and 2,000 simulated cheaters. */
function Survival({ graph, colouring }: { graph: Graph; colouring: number[] }) {
  const edges = graph.edges.length;
  const bad = badEdges(graph, colouring).length;
  const needed = roundsToCatch(bad, edges, 0.99);
  const horizon = Number.isFinite(needed) ? Math.min(160, Math.max(20, Math.ceil(1.25 * needed))) : 40;
  const [lasted, setLasted] = useState<number[] | null>(null);
  const [provers, setProvers] = useState(0);
  const [running, setRunning] = useState(false);
  const work = useRef<{ rng: () => number; lasted: number[]; provers: number } | null>(null);

  useChunkedLoop(
    (budgetMs) => {
      const w = work.current;
      if (!w) return false;
      const start = performance.now();
      while (w.provers < CHEATS && performance.now() - start < budgetMs) {
        // One cheater plays the real protocol until it is caught or the horizon is reached.
        let k = 0;
        while (k < horizon && zkRound(graph, colouring, w.rng).verdict === 'accept') k++;
        for (let i = 0; i <= k; i++) w.lasted[i]++;
        w.provers++;
      }
      setLasted([...w.lasted]);
      setProvers(w.provers);
      return w.provers < CHEATS;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, horizon], [0, 1.05], { left: 44, right: 12, top: 12, bottom: 36 });
      const stepX = horizon <= 40 ? 10 : horizon <= 100 ? 20 : 40;
      const xTicks = Array.from({ length: Math.floor(horizon / stepX) + 1 }, (_, i) => i * stepX);
      drawAxes(ctx, plot, xTicks, [0, 0.25, 0.5, 0.75, 1], { xLabel: 'rounds', fmtY: (v) => `${Math.round(100 * v)}%` });
      drawCurve(ctx, plot, [[0, 0.01], [horizon, 0.01]], INK.open, 1, [4, 3]);
      if (Number.isFinite(needed) && needed <= horizon) {
        drawCurve(ctx, plot, [[needed, 0], [needed, 1.05]], INK.verifier, 1.5, [4, 3]);
        label(ctx, `${needed} rounds: 99% caught`, plot.x(needed) - 6, plot.top + 10, INK.verifier, 'right', MONO);
      }
      const exact: [number, number][] = [];
      for (let k = 0; k <= horizon; k++) exact.push([k, cheatSurvival(bad, edges, k)]);
      drawCurve(ctx, plot, exact, INK.hard, 2);
      if (lasted && provers > 0) {
        const every = Math.max(1, Math.round(horizon / 40));
        for (let k = 0; k <= horizon; k += every) disc(ctx, plot.x(k), plot.y(lasted[k] / provers), 2.6, INK.prover);
      }
    },
    [bad, edges, horizon, needed, lasted, provers],
  );

  return (
    <div className="rounded-lg p-2 text-[11px]" style={{ background: INK.panel, color: INK.dim }}>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <span>
          Share of cheaters still uncaught after k rounds: <span style={{ color: INK.hard }}>exact (1 − b/|E|)<sup>k</sup></span>
          {lasted ? (
            <>
              , <span style={{ color: INK.prover }}>{count(provers)} simulated</span>
            </>
          ) : null}
        </span>
        <ActionButton
          disabled={running || bad === 0}
          onClick={() => {
            work.current = { rng: mulberry32(6007), lasted: new Array<number>(horizon + 1).fill(0), provers: 0 };
            setRunning(true);
          }}
        >
          {running ? `${count(provers)} of ${count(CHEATS)}` : `Simulate ${count(CHEATS)} cheaters`}
        </ActionButton>
      </div>
      <canvas
        ref={canvasRef}
        className="h-[190px] w-full rounded-lg"
        role="img"
        aria-label={`Survival curve of a cheating prover with ${bad} bad edges out of ${edges}`}
      />
    </div>
  );
}
