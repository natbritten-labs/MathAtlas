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
import { MathText } from '@/components/shared/MathText';
import {
  NUMBER_INSTANCES,
  Search,
  cliqueInstance,
  colouringCount,
  colouringInstance,
  log10Big,
  searchClique,
  searchColouring,
  searchFactor,
  searchTour,
  subsetCount,
  tourCount,
  tourInstance,
  trialDivisorCount,
  verifierBound,
  verifyClique,
  verifyColouring,
  verifyFactor,
  verifyTour,
  vertexName,
  type BenchProblem,
  type Verdict,
} from '@/lib/pnp/certificates';
import { INK, PALETTE, useChunkedLoop } from '../shared/canvas';
import { GRAPH_BOX, count, formatBig, graphLayout, grouped } from './shared';

/**
 * The reader is the prover and the machine is the verifier. They build a
 * certificate by hand (a tour, a colouring, a clique, a factor), press Check,
 * and watch the verifier make its handful of checks. Beside it sits the size
 * of the space the certificate was chosen from, and a button that searches
 * that space exhaustively and counts what it examines.
 */

const PROBLEMS: Array<{ value: BenchProblem; label: string }> = [
  { value: 'tour', label: 'Hamiltonian cycle' },
  { value: 'colouring', label: '3-colouring' },
  { value: 'clique', label: 'Clique' },
  { value: 'composite', label: 'Composite number' },
];

/** Trial division gives up after this many divisors (a second or two of work). */
const DIVISOR_CAP = 60_000_000;

const QUESTION: Record<BenchProblem, string> = {
  tour: 'Is there a round trip along the edges that visits every vertex exactly once?',
  colouring: 'Can the vertices be given three colours so that no edge joins two of the same colour?',
  clique: 'Are there k vertices every two of which are joined?',
  composite: 'Is N a product of two smaller numbers?',
};

const EXAMINED_NOUN: Record<BenchProblem, string> = {
  tour: 'partial tours',
  colouring: 'colour choices',
  clique: 'subsets',
  composite: 'divisors',
};

const NO_ANSWER: Record<BenchProblem, string> = {
  tour: 'there is no tour',
  colouring: 'there is no 3-colouring',
  clique: 'there is no such clique',
  composite: 'N is prime',
};

type AnySearch = Search<number[]> | Search<bigint>;

function edgeKey(u: number, v: number): string {
  return u < v ? `${u},${v}` : `${v},${u}`;
}

function parseFactor(text: string): bigint | null {
  const digits = text.replace(/[\s,]/g, '');
  return /^\d{1,60}$/.test(digits) ? BigInt(digits) : null;
}

export function VerifierBench() {
  const [problem, setProblem] = useState<BenchProblem>('tour');
  const [indices, setIndices] = useState<Record<BenchProblem, number>>({ tour: 0, colouring: 0, clique: 0, composite: 0 });
  const [untouched, setUntouched] = useState(true);
  const index = indices[problem];
  return (
    <DemoFrame>
      <Bench
        key={`${problem}:${index}`}
        problem={problem}
        index={index}
        solved={untouched}
        onProblem={(next) => {
          setProblem(next);
          setUntouched(false);
        }}
        onNewInstance={() => {
          setIndices((all) => ({ ...all, [problem]: all[problem] + 1 }));
          setUntouched(false);
        }}
      />
    </DemoFrame>
  );
}

function Bench({
  problem,
  index,
  solved,
  onProblem,
  onNewInstance,
}: {
  problem: BenchProblem;
  index: number;
  /** Start with a valid certificate already checked (the very first view only). */
  solved: boolean;
  onProblem: (problem: BenchProblem) => void;
  onNewInstance: () => void;
}) {
  const instance = useMemo(
    () =>
      problem === 'tour'
        ? tourInstance(index)
        : problem === 'colouring'
          ? colouringInstance(index)
          : problem === 'clique'
            ? cliqueInstance(index)
            : null,
    [problem, index],
  );
  const numberIndex = index % NUMBER_INSTANCES.length;
  const number = NUMBER_INSTANCES[numberIndex];
  const graph = instance?.graph ?? null;
  const n = graph?.n ?? 0;
  const k = instance?.k ?? 0;
  const positions = useMemo(() => (instance ? graphLayout(instance.layout, instance.graph.n) : []), [instance]);
  const edgeSet = useMemo(() => new Set((graph?.edges ?? []).map(([u, v]) => edgeKey(u, v))), [graph]);

  const [initial] = useState(() => {
    if (!solved || problem !== 'tour' || !graph) return { tour: [] as number[], check: null };
    const tour = new Search(searchTour(graph)).advance().found ?? [];
    const verdict = verifyTour(graph, tour);
    return { tour, check: { verdict, shown: verdict.checks.length } };
  });
  const [tour, setTour] = useState<number[]>(initial.tour);
  const [colours, setColours] = useState<number[]>(() => new Array<number>(n).fill(-1));
  const [clique, setClique] = useState<number[]>([]);
  const [factorText, setFactorText] = useState('');
  const [check, setCheck] = useState<{ verdict: Verdict; shown: number } | null>(initial.check);
  const searchRef = useRef<AnySearch | null>(null);
  const [searching, setSearching] = useState(false);
  const [, setTick] = useState(0);
  /** True until the reader changes the certificate that the bench opened with. */
  const [pristine, setPristine] = useState(solved);
  const factor = parseFactor(factorText);

  // Reveal the verifier's checks one at a time.
  useEffect(() => {
    if (!check || check.shown >= check.verdict.checks.length) return;
    const delay = Math.max(45, Math.min(320, 2600 / check.verdict.checks.length));
    const id = window.setTimeout(() => setCheck((c) => c && { ...c, shown: c.shown + 1 }), delay);
    return () => window.clearTimeout(id);
  }, [check]);

  useChunkedLoop(
    (budgetMs) => {
      const search = searchRef.current;
      if (!search) return false;
      if (problem === 'composite') {
        const start = performance.now();
        while (!search.done && search.examined < DIVISOR_CAP && performance.now() - start < budgetMs) {
          search.advance(Math.min(4000, DIVISOR_CAP - search.examined));
        }
      } else {
        // Slow at first so the count can be read, then faster.
        search.advance(2 + Math.floor(search.examined / 40));
      }
      setTick((t) => t + 1);
      if (search.done || search.examined >= DIVISOR_CAP) return false;
    },
    searching,
    {
      budgetMs: 10,
      onDone: () => {
        setSearching(false);
        const found = searchRef.current?.found ?? null;
        if (found === null) return;
        if (typeof found === 'bigint') setFactorText(grouped(found));
        else if (problem === 'tour') setTour(found);
        else if (problem === 'colouring') setColours(found);
        else setClique(found);
      },
    },
  );

  const space =
    problem === 'tour'
      ? tourCount(n)
      : problem === 'colouring'
        ? colouringCount(n)
        : problem === 'clique'
          ? subsetCount(n, k)
          : trialDivisorCount(number.n);
  const bound = verifierBound(problem, { n, m: graph?.edges.length ?? 0, k });

  const edit = () => {
    setPristine(false);
    setCheck(null);
    searchRef.current = null;
  };

  const tap = (v: number) => {
    if (searching) return;
    edit();
    if (problem === 'tour') {
      setTour((t) => (t[t.length - 1] === v ? t.slice(0, -1) : t.includes(v) ? t : [...t, v]));
    } else if (problem === 'colouring') {
      setColours((c) => c.map((colour, u) => (u === v ? (colour + 2) % 4 - 1 : colour)));
    } else {
      setClique((c) => (c.includes(v) ? c.filter((u) => u !== v) : [...c, v]));
    }
  };

  const clear = () => {
    edit();
    setTour([]);
    setColours(new Array<number>(n).fill(-1));
    setClique([]);
    setFactorText('');
  };

  const runCheck = () => {
    const verdict = !graph
      ? verifyFactor(number.n, factor ?? BigInt(0))
      : problem === 'tour'
        ? verifyTour(graph, tour)
        : problem === 'colouring'
          ? verifyColouring(graph, colours)
          : verifyClique(graph, clique, k);
    setCheck({ verdict, shown: 0 });
  };

  const runSearch = () => {
    setPristine(false);
    setCheck(null);
    searchRef.current = !graph
      ? new Search(searchFactor(number.n))
      : problem === 'tour'
        ? new Search(searchTour(graph))
        : problem === 'colouring'
          ? new Search(searchColouring(graph))
          : new Search(searchClique(graph, k));
    setSearching(true);
  };

  const search = searchRef.current;
  const checksShown = check ? check.verdict.checks.slice(0, check.shown) : [];
  const current = checksShown[checksShown.length - 1] ?? null;
  const finished = check !== null && check.shown >= check.verdict.checks.length;
  const accepted = finished && check.verdict.accepted;
  const rejected = finished && !check.verdict.accepted;
  const checkedEdges = new Map<string, boolean>();
  for (const c of checksShown) if (c.edge) checkedEdges.set(edgeKey(c.edge[0], c.edge[1]), c.ok);

  // The pairs the certificate itself asserts are joined (drawn in amber, dashed where no edge exists).
  const claimed: Array<[number, number]> = [];
  if (problem === 'tour') {
    for (let i = 0; i + 1 < tour.length; i++) claimed.push([tour[i], tour[i + 1]]);
    if (tour.length === n && n > 2) claimed.push([tour[n - 1], tour[0]]);
  } else if (problem === 'clique') {
    for (let i = 0; i < clique.length; i++) for (let j = i + 1; j < clique.length; j++) claimed.push([clique[i], clique[j]]);
  }
  const claimedKeys = new Set(claimed.map(([u, v]) => edgeKey(u, v)));

  const certificateSize =
    problem === 'tour'
      ? `${tour.length} of ${n}`
      : problem === 'colouring'
        ? `${colours.filter((c) => c >= 0).length} of ${n}`
        : problem === 'clique'
          ? `${clique.length} of ${k}`
          : `${factor === null ? 0 : factor.toString().length} digits`;
  const certificateLabel =
    problem === 'tour'
      ? 'vertices on your tour (the certificate)'
      : problem === 'colouring'
        ? 'vertices you have coloured (the certificate)'
        : problem === 'clique'
          ? 'vertices in your clique (the certificate)'
          : 'in your proposed factor (the certificate)';

  const scale = Math.max(1, log10Big(space));
  const bars: Array<{ label: string; value: string; log: number; colour: string }> = [
    {
      label: check ? 'Verifier: checks made' : 'Verifier: checks at most',
      value: count(check ? check.shown : bound),
      log: Math.log10(Math.max(1, check ? check.shown : bound)),
      colour: INK.easy,
    },
    { label: 'Search space: candidates', value: formatBig(space), log: log10Big(space), colour: INK.hard },
  ];
  if (search) {
    bars.push({
      label: `Search for me: ${EXAMINED_NOUN[problem]} examined`,
      value: count(search.examined),
      log: Math.log10(Math.max(1, search.examined)),
      colour: INK.hardSoft,
    });
  }
  const decades = Math.ceil(scale);
  const tickEvery = decades <= 12 ? 1 : decades <= 24 ? 2 : 5;

  const canCheck = !searching && (problem !== 'composite' || factor !== null);
  const searchGaveUp = search !== null && !search.done && !searching;
  const searchExhausted = search !== null && search.done && search.found === null;
  const searchFound = search !== null && search.done && search.found !== null;

  return (
    <>
      <div style={{ background: INK.background }} className="p-3 sm:p-4">
        <div className="mb-2 text-xs" style={{ color: INK.dim }}>
          <span style={{ color: INK.text }} className="font-medium">
            {graph ? instance?.name : `A number with ${number.n.toString().length} digits`}
          </span>
          {graph ? ` · ${n} vertices, ${graph.edges.length} edges` : ''}
          <span className="block">
            {problem === 'clique' ? `Are there ${k} vertices every two of which are joined?` : QUESTION[problem]}
          </span>
        </div>
        <div className="grid items-center gap-4 md:grid-cols-2">
          {graph ? (
            <svg
              viewBox={`0 0 ${GRAPH_BOX.width} ${GRAPH_BOX.height}`}
              className="mx-auto block w-full max-w-[440px] select-none"
              role="group"
              aria-label={`${instance?.name}: ${n} vertices and ${graph.edges.length} edges. Tap vertices to build a certificate.`}
            >
              {graph.edges.map(([u, v]) => {
                const key = edgeKey(u, v);
                const state = checkedEdges.get(key);
                const isCurrent = current?.edge && edgeKey(current.edge[0], current.edge[1]) === key;
                return (
                  <line
                    key={key}
                    x1={positions[u][0]}
                    y1={positions[u][1]}
                    x2={positions[v][0]}
                    y2={positions[v][1]}
                    stroke={state === undefined ? (claimedKeys.has(key) ? INK.witness : INK.muted) : state ? INK.easy : INK.hard}
                    strokeWidth={isCurrent ? 5 : state !== undefined || claimedKeys.has(key) ? 3 : 1.3}
                    strokeLinecap="round"
                  />
                );
              })}
              {claimed
                .filter(([u, v]) => !edgeSet.has(edgeKey(u, v)))
                .map(([u, v]) => {
                  const state = checkedEdges.get(edgeKey(u, v));
                  return (
                    <line
                      key={`claim-${edgeKey(u, v)}`}
                      x1={positions[u][0]}
                      y1={positions[u][1]}
                      x2={positions[v][0]}
                      y2={positions[v][1]}
                      stroke={state === false ? INK.hard : INK.witness}
                      strokeWidth={state === false ? 4 : 2}
                      strokeDasharray="5 5"
                      strokeLinecap="round"
                    />
                  );
                })}
              {positions.map(([x, y], v) => {
                const order = tour.indexOf(v);
                const chosen = problem === 'tour' ? order >= 0 : problem === 'clique' ? clique.includes(v) : false;
                const colour = problem === 'colouring' ? colours[v] : -1;
                const inCheck = current?.vertices.includes(v) ?? false;
                const label =
                  problem === 'tour'
                    ? order >= 0
                      ? `, number ${order + 1} on the tour`
                      : ', not on the tour'
                    : problem === 'clique'
                      ? chosen
                        ? ', chosen'
                        : ', not chosen'
                      : colour >= 0
                        ? `, colour ${colour + 1}`
                        : ', uncoloured';
                return (
                  <g
                    key={v}
                    role="button"
                    tabIndex={0}
                    aria-label={`Vertex ${vertexName(v)}${label}`}
                    className="cursor-pointer outline-none"
                    onClick={() => tap(v)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        tap(v);
                      }
                    }}
                  >
                    {inCheck && (
                      <circle cx={x} cy={y} r={19} fill="none" stroke={current?.ok ? INK.easy : INK.hard} strokeWidth={2.5} />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={14}
                      fill={colour >= 0 ? PALETTE[colour] : chosen ? '#3b2f0b' : '#141432'}
                      stroke={chosen ? INK.witness : colour >= 0 ? INK.text : INK.axis}
                      strokeWidth={chosen ? 2.5 : 1.5}
                    />
                    <text
                      x={x}
                      y={y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={13}
                      fontWeight={600}
                      fill={colour >= 0 ? '#0a0a1a' : INK.text}
                    >
                      {vertexName(v)}
                    </text>
                    {order >= 0 && (
                      <text x={x + 15} y={y - 14} textAnchor="middle" fontSize={10} fontWeight={700} fill={INK.witness}>
                        {order + 1}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="space-y-3 py-2">
              <div className="break-words font-mono text-xl font-semibold leading-snug sm:text-2xl" style={{ color: INK.text }}>
                N = {grouped(number.n)}
              </div>
              {number.label && (
                <div className="font-mono text-sm" style={{ color: INK.dim }}>
                  = <MathText>{number.label}</MathText>
                </div>
              )}
              <label className="block text-xs" style={{ color: INK.dim }}>
                Your certificate: a number d that divides N
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={factorText}
                  disabled={searching}
                  onChange={(e) => {
                    edit();
                    setFactorText(e.target.value.replace(/[^\d,\s]/g, '').slice(0, 70));
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && canCheck) runCheck();
                  }}
                  placeholder="d"
                  className="mt-1 block w-full rounded-md border bg-transparent px-3 py-2 font-mono text-base outline-none focus:ring-2"
                  style={{ borderColor: INK.witness, color: INK.witness }}
                />
              </label>
            </div>
          )}

          <div className="space-y-3">
            <div className="relative space-y-2.5 pb-5">
              {bars.map((bar) => (
                <div key={bar.label}>
                  <div className="mb-1 flex justify-between gap-3 text-[11px]" style={{ color: INK.dim }}>
                    <span>{bar.label}</span>
                    <span className="font-mono tabular-nums" style={{ color: INK.text }}>
                      <MathText>{bar.value}</MathText>
                    </span>
                  </div>
                  <div className="h-3 rounded-sm" style={{ background: INK.grid }}>
                    <div
                      className="h-3 rounded-sm transition-[width] duration-150"
                      style={{ width: `${Math.max(1.2, Math.min(100, (bar.log / scale) * 100))}%`, background: bar.colour }}
                    />
                  </div>
                </div>
              ))}
              <div className="absolute inset-x-0 bottom-0 h-4 font-mono text-[9px]" style={{ color: INK.dim }} aria-hidden="true">
                {Array.from({ length: Math.floor(scale / tickEvery) + 1 }, (_, i) => i * tickEvery).map((d) => (
                  <span
                    key={d}
                    className="absolute -translate-x-1/2"
                    style={{ left: `${Math.min(100, (d / scale) * 100)}%`, display: d === 0 ? 'none' : undefined }}
                  >
                    <MathText>{`10^${d}`}</MathText>
                  </span>
                ))}
                <span className="absolute left-0">1</span>
              </div>
            </div>
            <p className="min-h-[2.5rem] font-mono text-xs leading-snug" style={{ color: INK.text }} aria-live="polite">
              {current ? (
                <>
                  <span style={{ color: INK.dim }}>check {checksShown.length}: </span>
                  <span style={{ color: current.ok ? INK.easy : INK.hard }}>
                    {current.text} {current.ok ? '✓' : '✗'}
                  </span>
                  {finished && (
                    <span className="mt-1 block font-sans text-sm font-semibold" style={{ color: accepted ? INK.yes : INK.hard }}>
                      {accepted ? 'Verifier: ACCEPT' : 'Verifier: REJECT this certificate'}
                    </span>
                  )}
                </>
              ) : (
                <span style={{ color: INK.dim }}>The verifier is waiting for a certificate.</span>
              )}
            </p>
          </div>
        </div>
      </div>

      <DemoControls>
        <OptionGroup aria-label="Problem" options={PROBLEMS} value={problem} onValueChange={onProblem} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={runCheck} disabled={!canCheck}>
            Check
          </ActionButton>
          <ActionButton onClick={clear} disabled={searching}>
            Clear
          </ActionButton>
          <ActionButton onClick={runSearch} disabled={searching} tone="rose">
            Search for me
          </ActionButton>
          {searching && (
            <ActionButton
              onClick={() => {
                setSearching(false);
              }}
            >
              Stop
            </ActionButton>
          )}
          <ActionButton onClick={onNewInstance} disabled={searching}>
            New instance
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={certificateSize} label={certificateLabel} tone="amber" />
          <DemoStat
            value={check ? count(check.shown) : `≤ ${count(bound)}`}
            label={check ? 'checks the verifier has made' : 'checks the verifier will ever need here'}
            tone="cyan"
          />
          <DemoStat value={formatBig(space)} label={`candidates in the search space`} tone="rose" />
          <DemoStat
            value={search ? count(search.examined) : '—'}
            label={`${EXAMINED_NOUN[problem]} examined by Search for me`}
            tone="rose"
          />
        </div>

        <DemoCallout tone={accepted ? 'emerald' : rejected ? 'rose' : searching || search ? 'rose' : 'cyan'}>
          {accepted ? (
            <>
              Accepted after {count(check.verdict.checks.length)} checks. The verifier did no searching: it only followed
              the certificate it was handed, however that certificate was found among the {formatBig(space)}{' '}
              candidates. {pristine && <>Press Clear and try to find a certificate yourself, or ask for a new instance.</>}
            </>
          ) : rejected ? (
            <>
              Rejected at check {count(check.verdict.checks.length)}: {check.verdict.checks[check.verdict.checks.length - 1].text}.
              That verdict is about this one certificate. It does not say that {NO_ANSWER[problem]}, and nothing you can
              put on the bench ever will: the verifier can be convinced of yes, never of no.
            </>
          ) : check ? (
            <>The verifier is working through your certificate, one look-up at a time.</>
          ) : searching ? (
            <>
              Searching: {count(search?.examined ?? 0)} {EXAMINED_NOUN[problem]} examined so far
              {problem === 'composite' ? <> of {formatBig(space)}</> : null}.
            </>
          ) : searchFound ? (
            <>
              The search examined {count(search.examined)} {EXAMINED_NOUN[problem]} and found a certificate, which is now
              on the bench. Press Check and compare the verifier’s effort with the search’s.
            </>
          ) : searchExhausted ? (
            <>
              The search examined {count(search.examined)} {EXAMINED_NOUN[problem]} and every one failed, so{' '}
              {NO_ANSWER[problem]}. Notice what it took to say so: the whole search. There is no certificate that would
              have let the verifier reach the same conclusion in a few checks.
            </>
          ) : searchGaveUp && (problem !== 'composite' || search.examined < DIVISOR_CAP) ? (
            <>
              The search was stopped after {count(search.examined)} {EXAMINED_NOUN[problem]}, with nothing found yet and
              nothing ruled out.
            </>
          ) : searchGaveUp ? (
            <>
              The search stopped after {count(search.examined)} of {formatBig(space)} divisors without finding one.{' '}
              {number.factor === null ? (
                <>
                  In fact this number is prime (Ivan Pervushin showed so in 1883), so every certificate you try will be
                  rejected, and trial division would need all {formatBig(space)} divisions to find that out.
                </>
              ) : (
                <>
                  A factor does exist: try {grouped(number.factor)}. Finding it took real work; checking it takes one
                  division.
                </>
              )}
            </>
          ) : problem === 'tour' ? (
            <>
              You are the prover. Tap vertices in the order you would visit them (tap the latest one again to take it
              back), then press Check. A dashed amber line means you have claimed a step along an edge that is not there.
            </>
          ) : problem === 'colouring' ? (
            <>
              You are the prover. Tap a vertex to cycle it through the three colours, colour all {n}, then press Check.
            </>
          ) : problem === 'clique' ? (
            <>
              You are the prover. Tap {k} vertices that you claim are all joined to one another, then press Check.
            </>
          ) : (
            <>
              You are the prover. Type a number that you claim divides N, then press Check.{' '}
              {numberIndex === 0 && <>This one is small enough to factor by hand: try numbers a little below 100.</>}
              {numberIndex === 2 && <>Fermat believed this number was prime; in 1732 Euler found that 641 divides it.</>}
              {numberIndex === 4 && number.factor !== null && (
                <>In 1903 Frank Nelson Cole showed that {grouped(number.factor)} divides this number.</>
              )}
              {numberIndex === 5 && number.factor !== null && (
                <>
                  This one was made for the demo by multiplying two 20-digit primes. One of them is{' '}
                  {grouped(number.factor)}.
                </>
              )}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Amber is your certificate, sky is the verifier’s work, rose is search. The bars are on a logarithmic scale:
          each tick is ten times the one before. The search space counts every candidate a prover could hand over:
          (n − 1)!/2 orderings of n vertices, 3<sup>n</sup> colourings, C(n, k) subsets of size k, or the divisors up
          to √N. Search for me uses backtracking, which drops a partial candidate as soon as it breaks a rule, so on
          graphs this small it examines far fewer; that says nothing about how the work grows on large graphs. Trial
          division gives up after {count(DIVISOR_CAP)} divisors. For numbers, one check is a whole long division,
          which costs roughly the square of the number of digits in single-digit steps.
        </DemoNote>
      </DemoControls>
    </>
  );
}
