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
import type { Graph } from '@/lib/pnp/graphs';
import {
  bluffSurvival,
  gniAnswer,
  gniChallenge,
  gniMatchings,
  gniPair,
  type GniChallenge,
  type GniPairKind,
  type GniProverKind,
} from '@/lib/pnp/protocols';
import { INK, useAnimationLoop } from '../shared/canvas';
import { GRAPH_SIZE, count, gniLayouts, percent, ring, type Point } from './shared';

/**
 * The graph non-isomorphism protocol. The verifier flips a secret coin, takes
 * that graph, scrambles its labels and shows the result H; the prover must
 * say which graph H came from. The reader plays either side: as verifier,
 * watching the coin and the scramble; as prover, behind a curtain, with a
 * button for the exhaustive search an all-powerful prover would run.
 */

type Role = 'verifier' | 'prover';

const PAIRS: Array<{ value: GniPairKind; label: string }> = [
  { value: 'different', label: 'Obviously different' },
  { value: 'degrees', label: 'Different, same degrees' },
  { value: 'isomorphic', label: 'The same graph in disguise' },
];

const ROLES: Array<{ value: Role; label: string }> = [
  { value: 'verifier', label: 'Watch as the verifier' },
  { value: 'prover', label: 'Answer as the prover' },
];

const PROVERS: Array<{ value: GniProverKind; label: string }> = [
  { value: 'search', label: 'Unlimited search' },
  { value: 'guess', label: 'Flips a coin' },
];

const SEEDS: Record<GniPairKind, number> = { different: 1201, degrees: 1301, isomorphic: 1409 };
const H_NAMES = 'abcdefgh';
const H_RING = ring(8, 78);
const NAME = ['G₀', 'G₁'];

type Phase = 'scramble' | 'curtain' | 'ask' | 'answered';

interface Current {
  challenge: GniChallenge;
  answer: 0 | 1 | null;
  phase: Phase;
  /** Matchings found by exhaustive search, once the prover has used it. */
  power: [number[] | null, number[] | null] | null;
}

export function WhichGraph() {
  const [kind, setKind] = useState<GniPairKind>('degrees');
  const [role, setRole] = useState<Role>('verifier');
  const [prover, setProver] = useState<GniProverKind>('search');
  const [epoch, setEpoch] = useState(0);
  return (
    <DemoFrame>
      <Game
        key={`${kind}:${role}:${prover}:${epoch}`}
        kind={kind}
        role={role}
        prover={prover}
        seed={SEEDS[kind] + 97 * epoch + (role === 'prover' ? 13 : 0) + (prover === 'guess' ? 29 : 0)}
        onKind={setKind}
        onRole={setRole}
        onProver={setProver}
        onReset={() => setEpoch((e) => e + 1)}
      />
    </DemoFrame>
  );
}

function Game({
  kind,
  role,
  prover,
  seed,
  onKind,
  onRole,
  onProver,
  onReset,
}: {
  kind: GniPairKind;
  role: Role;
  prover: GniProverKind;
  seed: number;
  onKind: (kind: GniPairKind) => void;
  onRole: (role: Role) => void;
  onProver: (prover: GniProverKind) => void;
  onReset: () => void;
}) {
  const { g0, g1 } = useMemo(() => gniPair(kind), [kind]);
  const layouts = useMemo(() => gniLayouts(kind), [kind]);
  const isomorphic = kind === 'isomorphic';
  const graphs = [g0, g1];

  const rngRef = useRef<(() => number) | null>(null);
  const rng = () => (rngRef.current ??= mulberry32(seed + 1))();

  // The view opens on one finished round (as verifier) or one waiting challenge (as prover).
  const [current, setCurrent] = useState<Current>(() => {
    const first = mulberry32(seed);
    const challenge = gniChallenge(g0, g1, first);
    if (role === 'prover') return { challenge, answer: null, phase: 'ask', power: null };
    return { challenge, answer: gniAnswer(prover, g0, g1, challenge.h, first), phase: 'answered', power: null };
  });
  const [history, setHistory] = useState<boolean[]>(() =>
    current.phase === 'answered' ? [current.answer === current.challenge.coin] : [],
  );
  const [hPos, setHPos] = useState<Point[]>(H_RING);
  const motion = useRef<{ from: Point[]; to: Point[]; t: number; seconds: number; then: () => void } | null>(null);
  const [moving, setMoving] = useState(false);

  useAnimationLoop((dt) => {
    const m = motion.current;
    if (!m) return;
    m.t = Math.min(1, m.t + dt / m.seconds);
    const ease = m.t * m.t * (3 - 2 * m.t);
    setHPos(m.from.map(([x, y], v) => [x + (m.to[v][0] - x) * ease, y + (m.to[v][1] - y) * ease] as Point));
    if (m.t >= 1) {
      motion.current = null;
      setMoving(false);
      m.then();
    }
  }, moving);

  const glide = (from: Point[], to: Point[], seconds: number, then: () => void) => {
    motion.current = { from, to, t: 0, seconds, then };
    setHPos(from);
    setMoving(true);
  };

  // Lift the curtain a moment after a new challenge is prepared.
  useEffect(() => {
    if (current.phase !== 'curtain') return;
    const id = window.setTimeout(() => setCurrent((c) => (c.phase === 'curtain' ? { ...c, phase: 'ask' } : c)), 1000);
    return () => window.clearTimeout(id);
  }, [current.phase, current.challenge]);

  const { challenge } = current;
  const busy = moving || current.phase === 'curtain' || current.phase === 'scramble';

  const playRound = () => {
    const next = gniChallenge(g0, g1, rng);
    if (role === 'prover') {
      setHPos(H_RING);
      setCurrent({ challenge: next, answer: null, phase: 'curtain', power: null });
      return;
    }
    const answer = gniAnswer(prover, g0, g1, next.h, rng);
    setCurrent({ challenge: next, answer: null, phase: 'scramble', power: null });
    // Vertex perm[v] of H starts where vertex v of the chosen graph is drawn, then slides to its place on the ring.
    const from = H_RING.map((p) => p);
    next.perm.forEach((label, v) => {
      from[label] = layouts[next.coin][v];
    });
    glide(from, H_RING, 1.1, () => {
      setCurrent({ challenge: next, answer, phase: 'answered', power: null });
      setHistory((h) => [...h, answer === next.coin]);
    });
  };

  const runMany = (rounds: number) => {
    const results: boolean[] = [];
    let last: Current = current;
    for (let i = 0; i < rounds; i++) {
      const next = gniChallenge(g0, g1, rng);
      const answer = gniAnswer(prover, g0, g1, next.h, rng);
      results.push(answer === next.coin);
      last = { challenge: next, answer, phase: 'answered', power: null };
    }
    motion.current = null;
    setMoving(false);
    setHPos(H_RING);
    setCurrent(last);
    setHistory((h) => [...h, ...results]);
  };

  const answerAs = (answer: 0 | 1) => {
    setCurrent((c) => ({ ...c, answer, phase: 'answered' }));
    setHistory((h) => [...h, answer === challenge.coin]);
  };

  const searchWithPower = () => {
    const power = gniMatchings(g0, g1, challenge.h);
    setCurrent((c) => ({ ...c, power }));
    const which = power[0] ? 0 : 1;
    const map = power[which];
    if (!map) return;
    const to = hPos.map((p) => p);
    map.forEach((label, v) => {
      to[label] = layouts[which][v];
    });
    glide(hPos, to, 1.2, () => {});
  };

  const right = history.filter(Boolean).length;
  const wrong = history.length - right;
  const perfect = wrong === 0 && history.length > 0;
  const coinKnown = role === 'verifier' || current.phase === 'answered';
  const matched = current.power ? [current.power[0] !== null, current.power[1] !== null] : [false, false];

  const drawGraph = (graph: Graph, positions: Point[], names: (v: number) => string, vertexFill: string, edge: string) => (
    <>
      {graph.edges.map(([u, v]) => (
        <line
          key={`${u}-${v}`}
          x1={positions[u][0]}
          y1={positions[u][1]}
          x2={positions[v][0]}
          y2={positions[v][1]}
          stroke={edge}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ))}
      {positions.map(([x, y], v) => (
        <g key={v}>
          <circle cx={x} cy={y} r={10.5} fill={vertexFill} stroke={INK.background} strokeWidth={1.5} />
          <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill="#0a0a1a">
            {names(v)}
          </text>
        </g>
      ))}
    </>
  );

  const source = (which: 0 | 1) => {
    const isCoin = coinKnown && challenge.coin === which;
    const isAnswer = current.answer === which && current.phase === 'answered';
    const outline = isCoin ? INK.coin : isAnswer ? INK.prover : matched[which] ? INK.prover : 'transparent';
    const tags = [
      isCoin ? 'the coin chose this one' : null,
      isAnswer ? 'the prover’s answer' : null,
      matched[which] ? 'H matches it' : null,
    ].filter(Boolean);
    return (
      <div className={which === 0 ? 'order-1' : 'order-2 sm:order-3'}>
        <div className="mb-1 text-center text-[11px]" style={{ color: INK.dim }}>
          {NAME[which]}: {graphs[which].edges.length} edges
        </div>
        <svg
          viewBox={`0 0 ${GRAPH_SIZE} ${GRAPH_SIZE}`}
          className="mx-auto block w-full max-w-[260px] rounded-lg"
          style={{ background: INK.panel, outline: `2px solid ${outline}`, outlineOffset: -2 }}
          role="img"
          aria-label={`${NAME[which]}: ${graphs[which].n} vertices and ${graphs[which].edges.length} edges`}
        >
          {drawGraph(graphs[which], layouts[which], (v) => String(v + 1), '#cbd5e1', INK.muted)}
        </svg>
        <div className="mt-1 min-h-[16px] text-center text-[11px]" style={{ color: isCoin ? INK.coin : INK.prover }}>
          {tags.join(' · ')}
        </div>
      </div>
    );
  };

  const hidden = current.phase === 'curtain';
  const verdict =
    current.phase !== 'answered' || current.answer === null
      ? null
      : current.answer === challenge.coin
        ? { text: 'Right', colour: INK.yes }
        : { text: 'Wrong: the verifier rejects', colour: INK.hard };

  let story: React.ReactNode;
  if (role === 'prover' && current.phase === 'ask' && current.power) {
    story =
      matched[0] && matched[1] ? (
        <>
          The search found a relabelling of G₀ that gives H, and another of G₁ that gives H. Unlimited power is no
          help: H is equally a scramble of either, so it says nothing about the coin. All you can do is guess.
        </>
      ) : (
        <>
          The search tried relabellings until one fitted: H is {NAME[matched[0] ? 0 : 1]} with its labels changed, and
          no relabelling of {NAME[matched[0] ? 1 : 0]} gives H. An all-powerful prover always knows the coin.
        </>
      );
  } else if (role === 'prover' && current.phase !== 'answered') {
    story = (
      <>
        Behind the curtain the verifier flipped a coin, took G₀ or G₁, and renamed its vertices a to h at random. You
        see only the result, H. Which graph was it? Compare by eye, or use the prover’s unlimited power.
      </>
    );
  } else if (history.length === 0) {
    story = <>Press Play a round to flip the first coin.</>;
  } else if (wrong > 0) {
    story = isomorphic ? (
      <>
        {count(right)} right and {count(wrong)} wrong. These two graphs are the same graph, so H never depends on the
        coin and no prover, however powerful, can do better than half. A single miss is enough for the verifier to
        reject the claim that they differ.
      </>
    ) : (
      <>
        {count(right)} right and {count(wrong)} wrong. The graphs really are different, but this prover has not shown
        it: the verifier rejects after any wrong answer. A true statement still needs a prover able to tell the
        graphs apart.
      </>
    );
  } else {
    story = isomorphic ? (
      <>
        {count(right)} right out of {count(right)}, by luck alone: the chance of a streak this long is 1 in{' '}
        {chanceOdds(history.length)}. Keep going and it will break.
      </>
    ) : (
      <>
        {count(right)} right out of {count(right)}. If the graphs were secretly the same, no prover could manage this
        except with probability 1 in {chanceOdds(history.length)}, so the verifier is now {confidence(history.length)} sure they differ,
        without ever seeing a reason why.
      </>
    );
  }

  return (
    <>
      <div style={{ background: INK.background }} className="space-y-3 p-3 sm:p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
          {source(0)}
          <div className="order-3 col-span-2 sm:order-2 sm:col-span-1">
            <div className="mb-1 text-center text-[11px]" style={{ color: INK.dim }}>
              H: what the prover is shown
            </div>
            <div className="relative mx-auto w-full max-w-[260px]">
              <svg
                viewBox={`0 0 ${GRAPH_SIZE} ${GRAPH_SIZE}`}
                className="block w-full rounded-lg"
                style={{ background: INK.panel, outline: `2px solid ${INK.verifierSoft}`, outlineOffset: -2 }}
                role="img"
                aria-label={
                  hidden ? 'H is hidden while the verifier scrambles' : `H: a scrambled copy with ${challenge.h.edges.length} edges`
                }
              >
                {!hidden && drawGraph(challenge.h, hPos, (v) => H_NAMES[v], INK.verifier, 'rgba(45, 212, 191, 0.55)')}
              </svg>
              {hidden && (
                <div
                  className="absolute inset-0 flex items-center justify-center rounded-lg px-4 text-center text-xs"
                  style={{
                    color: INK.text,
                    background: `repeating-linear-gradient(90deg, rgba(45, 212, 191, 0.28) 0 14px, rgba(45, 212, 191, 0.14) 14px 28px)`,
                  }}
                >
                  Curtain drawn: the verifier flips a coin and scrambles the labels
                </div>
              )}
            </div>
            <div className="mt-1 space-y-0.5 text-center font-mono text-[11px]">
              <div style={{ color: INK.coin }}>
                verifier’s coin: {coinKnown ? `${challenge.coin} (took ${NAME[challenge.coin]})` : 'hidden'}
              </div>
              <div style={{ color: INK.prover }}>
                prover says: {current.phase === 'answered' && current.answer !== null ? NAME[current.answer] : '…'}
              </div>
              <div className="min-h-[16px]" style={{ color: verdict?.colour }}>
                {verdict?.text}
              </div>
            </div>
          </div>
          {source(1)}
        </div>

        <div>
          <div className="mb-1 flex justify-between text-[11px]" style={{ color: INK.dim }}>
            <span>The record, round by round</span>
            <span className="font-mono">
              {count(right)} right · {count(wrong)} wrong
            </span>
          </div>
          <div
            className="flex min-h-[26px] flex-wrap gap-[3px] rounded-lg p-2"
            style={{ background: INK.panel }}
            role="img"
            aria-label={`${right} right answers and ${wrong} wrong answers`}
          >
            {history.slice(-120).map((ok, i) => (
              <span key={i} className="h-[10px] w-[10px] rounded-full" style={{ background: ok ? INK.yes : INK.hard }} />
            ))}
          </div>
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {role === 'verifier' ? (
            <>
              <ActionButton primary onClick={playRound} disabled={busy}>
                Play a round
              </ActionButton>
              <ActionButton onClick={() => runMany(20)} disabled={busy}>
                Run 20 rounds
              </ActionButton>
            </>
          ) : current.phase === 'answered' ? (
            <ActionButton primary onClick={playRound} disabled={busy}>
              Next challenge
            </ActionButton>
          ) : (
            <>
              <ActionButton primary tone="violet" onClick={() => answerAs(0)} disabled={busy}>
                It was G₀
              </ActionButton>
              <ActionButton primary tone="violet" onClick={() => answerAs(1)} disabled={busy}>
                It was G₁
              </ActionButton>
              <ActionButton onClick={searchWithPower} disabled={busy || current.power !== null}>
                Use unlimited power
              </ActionButton>
            </>
          )}
          <ActionButton onClick={onReset}>Reset</ActionButton>
        </div>

        <DemoCallout tone={wrong > 0 ? 'rose' : role === 'prover' ? 'violet' : 'teal'}>{story}</DemoCallout>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(history.length)} label="rounds played" />
          <DemoStat value={`${count(right)} of ${count(history.length)}`} label="answered correctly" tone="emerald" alarming={wrong > 0} />
          <DemoStat
            value={history.length === 0 ? '—' : `1 in ${chanceOdds(history.length)}`}
            label="chance of a perfect record this long if the graphs are the same: 2^(−k)"
          />
          <DemoStat
            value={perfect ? confidence(history.length) : history.length === 0 ? '—' : 'rejected'}
            label="verifier’s confidence that the graphs differ"
            tone="teal"
            alarming={wrong > 0}
          />
        </div>

        <div className="space-y-2">
          <OptionGroup options={PAIRS} value={kind} onValueChange={onKind} aria-label="Pair of graphs" />
          <OptionGroup options={ROLES} value={role} onValueChange={onRole} aria-label="Your role" />
          {role === 'verifier' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">The prover’s method:</span>
              <OptionGroup options={PROVERS} value={prover} onValueChange={onProver} aria-label="The prover’s method" />
            </div>
          )}
        </div>

        <DemoNote>
          Teal is the verifier and what it sends; violet is the prover; lime is the secret coin. All three pairs have
          8 vertices. “Unlimited search” tries relabellings of G₀ until one gives H, and answers G₁ if none does; on
          graphs this small that takes microseconds, but no polynomial-time method is known in general. A perfect
          record is evidence, never certainty: after k rounds a bluffer has survived with probability 2<sup>−k</sup>.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function chanceOdds(k: number): string {
  return k <= 40 ? count(2 ** k) : `2${[...String(k)].map((digit) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]).join('')}`;
}

function confidence(k: number): string {
  return k > 20 ? 'over 99.9999%' : percent(1 - bluffSurvival(k));
}
