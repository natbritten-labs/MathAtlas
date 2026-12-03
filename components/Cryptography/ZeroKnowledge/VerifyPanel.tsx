'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { toHex } from '@/lib/crypto/bytes';
import { randomInt, seededRng } from '@/lib/crypto/random';
import {
  GRAPHS,
  gmwCommit,
  gmwOpen,
  gmwVerify,
  searchColourings,
  survivalProbability,
  type Graph,
} from '@/lib/crypto/zero-knowledge';
import { INK, useAnimationLoop } from '../shared/canvas';
import { COLOUR_NAMES, GRAPH_COLOURS, GraphCanvas } from './graph';

/**
 * The reader is the verifier. Each round the prover shuffles the three colours, seals every vertex's
 * colour in a SHA-256 commitment, and opens the two ends of the one edge the reader picks. An honest
 * prover always passes; a cheater (no proper colouring exists, or they do not know one) is caught
 * when the reader happens to pick one of the edges they got wrong.
 */

type Prover = 'honest' | 'cheater';

interface Entry {
  round: number;
  u: number;
  v: number;
  cu: number;
  cv: number;
  ok: boolean;
}

interface Proof {
  round: number;
  edge: number | null;
  history: Entry[];
  caught: number | null;
  /** Rounds left in an automatic run. */
  remaining: number;
}

function roundRng(seed: number, round: number) {
  return seededRng(seed * 100003 + round * 7919);
}

function proverColouring(graph: Graph, prover: Prover): number[] {
  return prover === 'honest' && graph.colouring ? graph.colouring : searchColourings(graph).cheat;
}

function openEdge(graph: Graph, colouring: number[], seed: number, p: Proof, edge: number): Proof {
  const commitment = gmwCommit(colouring, roundRng(seed, p.round));
  const opening = gmwOpen(graph, commitment, edge);
  const ok = gmwVerify(commitment.commitments, opening);
  const entry: Entry = { round: p.round, u: opening.u, v: opening.v, cu: opening.colourU, cv: opening.colourV, ok };
  return {
    ...p,
    edge,
    history: [...p.history.slice(-199), entry],
    caught: ok ? p.caught : p.round,
  };
}

function nextRound(p: Proof): Proof {
  return { ...p, round: p.round + 1, edge: null };
}

const SEED = 3;

function startProof(graph: Graph, colouring: number[], seed: number): Proof {
  return openEdge(graph, colouring, seed, { round: 1, edge: null, history: [], caught: null, remaining: 0 }, 2);
}

function Swatch({ c }: { c: number }) {
  return (
    <span
      className="inline-block h-3 w-3 rounded-full align-middle"
      style={{ background: GRAPH_COLOURS[c] }}
      title={COLOUR_NAMES[c]}
      aria-label={COLOUR_NAMES[c]}
    />
  );
}

export function VerifyPanel() {
  const [graphId, setGraphId] = useState('petersen');
  const [proverChoice, setProverChoice] = useState<Prover>('honest');
  const [seed, setSeed] = useState(SEED);
  const [peek, setPeek] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const graph = GRAPHS.find((g) => g.id === graphId) ?? GRAPHS[0];
  const prover: Prover = graph.colouring ? proverChoice : 'cheater';
  const colouring = useMemo(() => proverColouring(graph, prover), [graph, prover]);
  const [proof, setProof] = useState<Proof>(() => startProof(GRAPHS[0], GRAPHS[0].colouring!, SEED));
  const clock = useRef(0);

  const commitment = useMemo(() => gmwCommit(colouring, roundRng(seed, proof.round)), [colouring, seed, proof.round]);
  const opening = proof.edge === null ? null : gmwOpen(graph, commitment, proof.edge);
  const accepted = opening === null ? null : gmwVerify(commitment.commitments, opening);
  const shown = graph.positions.map((_, i) => (opening && (i === opening.u || i === opening.v) ? commitment.colours[i] : null));
  const running = proof.remaining > 0 && proof.caught === null;
  const passed = proof.history.filter((h) => h.ok).length;
  const bad = useMemo(() => {
    let b = 0;
    for (const [u, v] of graph.edges) if (colouring[u] === colouring[v]) b++;
    return b;
  }, [graph, colouring]);

  const restart = () => {
    setNotice(null);
    clock.current = 0;
    setProof({ round: 1, edge: null, history: [], caught: null, remaining: 0 });
  };

  const challenge = (edge: number) => {
    if (proof.edge !== null) {
      setNotice('This round’s edge is already open. Start the next round first: opening a second edge of the same shuffle would start to give the colouring away.');
      return;
    }
    setNotice(null);
    setProof((p) => (p.edge === null ? openEdge(graph, colouring, seed, p, edge) : p));
  };

  const randomEdge = () => challenge(randomInt(roundRng(seed + 1, proof.round), graph.edges.length));

  useAnimationLoop((dt) => {
    clock.current += dt;
    const interval = proof.remaining > 20 ? 0.035 : 0.28;
    if (clock.current < interval) return;
    clock.current = 0;
    setProof((p) => {
      if (p.remaining <= 0 || p.caught !== null) return { ...p, remaining: 0 };
      if (p.edge === null) return openEdge(graph, colouring, seed, p, randomInt(roundRng(seed + 1, p.round), graph.edges.length));
      const left = p.remaining - 1;
      return left > 0 ? { ...nextRound(p), remaining: left } : { ...p, remaining: 0 };
    });
  }, running);

  const run = (rounds: number) => {
    setNotice(null);
    clock.current = 0;
    setProof((p) => (p.caught !== null ? p : { ...(p.edge === null ? p : nextRound(p)), remaining: rounds }));
  };

  const recent = proof.history.slice(-8).reverse();
  const confidence = survivalProbability(1, graph.edges.length, passed);

  return (
    <>
      <div className="grid gap-0 md:grid-cols-[3fr_2fr]">
        <GraphCanvas
          graph={graph}
          shown={shown}
          peek={peek ? commitment.colours : null}
          selectedEdge={proof.edge}
          onEdgeClick={running ? undefined : challenge}
          height={340}
          caption={`round ${proof.round}${proof.edge === null ? ': click an edge' : ''}`}
          ariaLabel="A graph whose vertices are sealed in envelopes. Clicking an edge opens the two vertices at its ends to show their colours."
        />
        <div className="space-y-1 border-t p-3 text-xs md:border-l md:border-t-0">
          <div className="mb-1 font-semibold text-foreground">Openings so far (newest first)</div>
          {recent.length === 0 && <div className="text-muted-foreground">None yet: click an edge.</div>}
          {recent.map((h) => (
            <div key={h.round} className="flex items-center gap-2">
              <span className="w-16 text-muted-foreground">round {h.round}</span>
              <span className="w-12 font-mono">
                {h.u}–{h.v}
              </span>
              <Swatch c={h.cu} />
              <Swatch c={h.cv} />
              <span style={{ color: h.ok ? INK.public : INK.attack }}>{h.ok ? 'different' : 'same: caught'}</span>
            </div>
          ))}
          {proof.history.length > 8 && <div className="text-muted-foreground">… and {proof.history.length - 8} earlier</div>}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Graph</span>
          <OptionGroup<string>
            aria-label="Graph"
            options={GRAPHS.map((g) => ({ value: g.id, label: g.name }))}
            value={graphId}
            onValueChange={(v) => {
              setGraphId(v);
              restart();
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Prover</span>
          <OptionGroup<Prover>
            aria-label="Prover"
            options={[
              { value: 'honest', label: 'honest: knows a colouring', disabled: !graph.colouring },
              { value: 'cheater', label: 'cheater', tone: 'rose' },
            ]}
            value={prover}
            onValueChange={(v) => {
              setProverChoice(v);
              restart();
            }}
          />
          <ToggleButton pressed={peek} onPressedChange={setPeek}>
            Peek at the prover’s colouring
          </ToggleButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={randomEdge} disabled={running || proof.edge !== null} primary={proof.edge === null && !running}>
            Random edge
          </ActionButton>
          <ActionButton
            onClick={() => {
              setNotice(null);
              setProof((p) => (p.caught !== null ? p : nextRound(p)));
            }}
            disabled={running || proof.edge === null || proof.caught !== null}
            primary={proof.edge !== null && proof.caught === null && !running}
          >
            Next round (reshuffle)
          </ActionButton>
          <ActionButton onClick={() => run(10)} disabled={running || proof.caught !== null}>
            Run 10 rounds
          </ActionButton>
          <ActionButton onClick={() => run(100)} disabled={running || proof.caught !== null}>
            Run 100 rounds
          </ActionButton>
          {running && <ActionButton onClick={() => setProof((p) => ({ ...p, remaining: 0 }))}>Pause</ActionButton>}
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              restart();
            }}
          >
            Start over
          </ActionButton>
        </div>

        <div className="overflow-x-auto relative rounded-lg border p-3">
          <div className="mb-1 text-xs text-muted-foreground">
            This round’s sealed envelopes: SHA-256(nonce ‖ colour) for each vertex, first 4 bytes shown
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs sm:grid-cols-4">
            {commitment.commitments.map((c, i) => {
              const open = opening && (i === opening.u || i === opening.v);
              return (
                <div key={i} className="font-mono">
                  <span className="text-muted-foreground">{i}: </span>
                  <span style={{ color: INK.hash }}>{toHex(c).slice(0, 8)}</span>
                  {open && (
                    <span style={{ color: GRAPH_COLOURS[commitment.colours[i]] }}> = {COLOUR_NAMES[commitment.colours[i]]}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={passed} label="rounds passed" />
          <DemoStat
            value={proof.caught === null ? 'no' : `round ${proof.caught}`}
            label="caught cheating"
            alarming={proof.caught !== null}
          />
          <DemoStat
            value={passed === 0 ? '1' : confidence < 1e-4 ? confidence.toExponential(1) : confidence.toFixed(4)}
            label={`chance a prover with even one bad edge passes ${passed} rounds: (1 − 1/${graph.edges.length})^${passed}`}
          />
          <DemoStat
            value={peek || prover === 'cheater' ? `${bad} of ${graph.edges.length}` : 'hidden'}
            label="edges the prover’s colouring gets wrong (unseen by you)"
            tone={bad > 0 ? 'rose' : 'emerald'}
          />
        </div>
        <DemoCallout tone={notice || proof.caught !== null ? 'rose' : accepted ? 'emerald' : undefined}>
          {notice ??
            (proof.caught !== null
              ? `Caught in round ${proof.caught}: both ends of the edge you picked have the same colour. A cheater has to fix the colours before seeing your edge, so every round is a fresh chance to land on a bad one.`
              : accepted
                ? `Both envelopes open to different colours. Notice that the colours themselves change from round to round, because the prover reshuffles them: an opening says only “these two differ”, which you knew would be the answer if the claim is true.`
                : !graph.colouring
                  ? 'This graph has no proper 3-colouring at all (checked by trying all of them), so only a cheater can be on the other end. Pick edges and see how long they last.'
                  : 'Pick any edge, by clicking it or with “Random edge”: the prover must open both of its ends.')}
        </DemoCallout>
        <DemoNote>
          Sealed vertices carry a violet lock; opened ones show one of the puzzle’s three colours (blue, gold, pink). The edge you picked is
          drawn thick, green when its ends differ and red when they match. Peeking shows what only the prover knows, with their wrong edges
          dashed red. The cheater on the Petersen graph holds a colouring with one wrong edge; on the other two graphs, the best colouring
          there is.
        </DemoNote>
      </DemoControls>
    </>
  );
}
