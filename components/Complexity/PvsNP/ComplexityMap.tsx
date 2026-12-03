'use client';

import React, { useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { INK } from '../shared/canvas';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * The map of complexity classes as an Euler diagram: P inside NP ∩ coNP,
 * NP-complete and coNP-complete problems on the rims, everything inside
 * PSPACE inside EXP. Problems fly to where they are known to live; two
 * toggles show what the picture would look like if P = NP, or if P ≠ NP
 * (Ladner’s NP-intermediate problems).
 */

type World = 'known' | 'equal' | 'separate';
type Home = 'P' | 'NPcoNP' | 'NP' | 'NPC' | 'coNPC' | 'PSPACEC' | 'EXPC';
type Relation = 'chain' | 'pexp' | 'pnp' | 'npconp' | 'nppspace';

interface Problem {
  id: string;
  name: string;
  short: string;
  home: Home;
  x: number;
  y: number;
  /** A candidate NP-intermediate problem (not a proven one). */
  candidate?: boolean;
  where: string;
  why: string;
}

const HOME_NAME: Record<Home, string> = {
  P: 'P',
  NPcoNP: 'NP ∩ coNP, not known to be in P',
  NP: 'NP, neither known to be in P nor NP-complete',
  NPC: 'NP-complete',
  coNPC: 'coNP-complete',
  PSPACEC: 'PSPACE-complete',
  EXPC: 'EXP-complete',
};

const PROBLEMS: Problem[] = [
  {
    id: '2sat',
    name: '2-SAT',
    short: '2-SAT',
    home: 'P',
    x: 450,
    y: 236,
    where: 'P',
    why: 'With two literals per clause, each clause is a pair of implications. Build the implication graph and look for a variable in the same strongly connected component as its negation: linear time (Aspvall, Plass and Tarjan, 1979). One more literal per clause and the problem becomes NP-complete.',
  },
  {
    id: 'path',
    name: 'Shortest path',
    short: 'Shortest path',
    home: 'P',
    x: 450,
    y: 262,
    where: 'P',
    why: 'Is there a route of length at most k? Dijkstra’s algorithm (1959) answers it for non-negative edge lengths in polynomial time, by settling vertices in order of distance — the same question asked a hundred times a second by every map app.',
  },
  {
    id: 'lp',
    name: 'Linear programming',
    short: 'Linear prog.',
    home: 'P',
    x: 450,
    y: 288,
    where: 'P',
    why: 'Optimise a linear objective subject to linear inequalities. The simplex method is fast in practice but exponential on some inputs; Khachiyan’s ellipsoid method (1979) was the first polynomial-time algorithm, and Karmarkar’s interior-point method (1984) the first that was also practical.',
  },
  {
    id: 'primes',
    name: 'Primality',
    short: 'Primality',
    home: 'P',
    x: 450,
    y: 314,
    where: 'P',
    why: 'Is N prime? Fast randomised tests were known for decades, but a deterministic polynomial-time algorithm came only in 2002: Agrawal, Kayal and Saxena, “PRIMES is in P”. The running time is polynomial in the number of digits of N, not in N itself.',
  },
  {
    id: 'factor',
    name: 'Factoring (decision version)',
    short: 'Factoring',
    home: 'NPcoNP',
    x: 450,
    y: 415,
    candidate: true,
    where: 'NP ∩ coNP',
    why: 'Does N have a factor between 2 and k? The prime factorisation is a certificate for yes and for no alike — primality can be checked in polynomial time — so the problem is in NP and in coNP. No polynomial-time classical algorithm is known, and RSA cryptography bets that none exists. Shor’s algorithm (1994) factors in polynomial time on a quantum computer.',
  },
  {
    id: 'gi',
    name: 'Graph isomorphism',
    short: 'Graph iso.',
    home: 'NP',
    x: 225,
    y: 300,
    candidate: true,
    where: 'NP',
    why: 'Are two graphs the same up to relabelling the vertices? A relabelling is an easy certificate, so the problem is in NP. It is not known to be in P, and not known to be NP-complete. László Babai announced a quasi-polynomial-time algorithm in 2015 — time exp((log n)^O(1)), far below exponential.',
  },
  {
    id: '3sat',
    name: '3-SAT',
    short: '3-SAT',
    home: 'NPC',
    x: 243,
    y: 158,
    where: 'NP-complete',
    why: 'Can the variables be set so that every three-literal clause is true? The satisfying assignment is the certificate. SAT was the first NP-complete problem (Cook 1971, Levin 1973), and 3-SAT appeared in Karp’s 1972 list. Every NP problem reduces to it.',
  },
  {
    id: 'ham',
    name: 'Hamiltonian cycle',
    short: 'Ham. cycle',
    home: 'NPC',
    x: 175,
    y: 214,
    where: 'NP-complete',
    why: 'Is there a cycle visiting every vertex exactly once? The cycle itself is the certificate. One of Karp’s 21 NP-complete problems (1972). Compare the Eulerian cycle — every edge once — which is easy.',
  },
  {
    id: 'col',
    name: '3-Colouring',
    short: '3-Colouring',
    home: 'NPC',
    x: 149,
    y: 290,
    where: 'NP-complete',
    why: 'Can the vertices be coloured with three colours so that no edge joins two of the same colour? Checking a colouring takes one look per edge; finding one is NP-complete. Two colours is easy — see also Reductions for the gadget that turns a formula into a graph.',
  },
  {
    id: 'subset',
    name: 'Subset Sum',
    short: 'Subset Sum',
    home: 'NPC',
    x: 175,
    y: 366,
    where: 'NP-complete',
    why: 'Does some subset of the numbers add up to the target? It is the first demo on this page. NP-complete (in Karp’s 1972 list, as “knapsack”), yet solvable in time proportional to n times the target by dynamic programming — the hardness lives in numbers with many digits.',
  },
  {
    id: 'tsp',
    name: 'Travelling salesman (decision)',
    short: 'TSP',
    home: 'NPC',
    x: 243,
    y: 422,
    where: 'NP-complete',
    why: 'Is there a tour through all the cities of total length at most k? A tour is the certificate. NP-complete, since a Hamiltonian cycle question can be dressed up as a TSP question with distances 1 and 2.',
  },
  {
    id: 'unsat',
    name: 'Unsatisfiability',
    short: 'UNSAT',
    home: 'coNPC',
    x: 721,
    y: 210,
    where: 'coNP-complete',
    why: 'Is it true that no assignment satisfies the formula? A no-answer has a short certificate (a satisfying assignment), but no short certificate for yes is known: proving a formula unsatisfiable seems to need a long argument. If every unsatisfiable formula had a short, checkable proof, NP would equal coNP.',
  },
  {
    id: 'taut',
    name: 'Tautology',
    short: 'Tautology',
    home: 'coNPC',
    x: 721,
    y: 370,
    where: 'coNP-complete',
    why: 'Is the formula true under every assignment? A formula is a tautology exactly when its negation is unsatisfiable, so this is UNSAT in disguise and coNP-complete. Proof complexity studies how long proofs of tautologies must be.',
  },
  {
    id: 'tqbf',
    name: 'TQBF (quantified Boolean formulas)',
    short: 'TQBF',
    home: 'PSPACEC',
    x: 690,
    y: 81,
    where: 'PSPACE-complete',
    why: 'Is ∀x₁ ∃x₂ ∀x₃ … φ true? Alternating quantifiers turn SAT into a game between two players. It can be solved in polynomial space by trying both values of each variable recursively, and it is PSPACE-complete (Stockmeyer and Meyer, 1973).',
  },
  {
    id: 'chess',
    name: 'Generalised chess on n×n boards',
    short: 'n×n chess',
    home: 'EXPC',
    x: 240,
    y: 31,
    where: 'EXP-complete',
    why: 'Does White have a forced win from this position on an n×n board? Fraenkel and Lichtenstein (1981) proved it EXP-complete. Because P ≠ EXP is a theorem, this problem provably has no polynomial-time algorithm — one of the few natural problems where hardness is proved, not conjectured.',
  },
];

const RELATIONS: { id: Relation; text: string; proved: boolean; detail: string }[] = [
  {
    id: 'chain',
    text: 'P ⊆ NP ⊆ PSPACE ⊆ EXP',
    proved: true,
    detail: 'Proved. Solving is a special case of checking; a certificate search can reuse the same polynomial space; and polynomial space allows only exponentially many configurations.',
  },
  {
    id: 'pexp',
    text: 'P ≠ EXP',
    proved: true,
    detail: 'Proved by the time hierarchy theorem (Hartmanis and Stearns, 1965): with more time you can solve strictly more. So at least one of the inclusions in the chain is strict — nobody knows which.',
  },
  {
    id: 'pnp',
    text: 'P = NP ?',
    proved: false,
    detail: 'Open. One of the seven Clay Millennium Prize problems. Most researchers believe P ≠ NP.',
  },
  {
    id: 'npconp',
    text: 'NP = coNP ?',
    proved: false,
    detail: 'Open. If P = NP then NP = coNP, so proving NP ≠ coNP would also prove P ≠ NP.',
  },
  {
    id: 'nppspace',
    text: 'NP = PSPACE ?',
    proved: false,
    detail: 'Open. Even P = PSPACE has not been ruled out.',
  },
];

// geometry (viewBox 900 × 560)
const NP = { cx: 370, cy: 290, rx: 235, ry: 175 };
const CO = { cx: 530, cy: 290, rx: 235, ry: 175 };
const BAND = 28;
const P = { cx: 450, cy: 290, r: 88 };
const P_EQUAL_SCALE = { x: 330 / 88, y: 196 / 88 };
const ORIGIN = { x: 450, y: 600 };

const EASE = 'cubic-bezier(.2,.8,.2,1)';

function chipWidth(text: string): number {
  return 18 + text.length * 7.4;
}

export function ComplexityMap() {
  const [world, setWorld] = useState<World>('known');
  const [placed, setPlaced] = useState<Set<string>>(() => new Set(['3sat', '2sat']));
  const [selected, setSelected] = useState<string>('3sat');
  const [focus, setFocus] = useState<Relation | null>(null);

  const select = (id: string) => {
    setPlaced((s) => new Set(s).add(id));
    setSelected(id);
  };

  const problem = PROBLEMS.find((p) => p.id === selected) ?? null;
  const equal = world === 'equal';
  const separate = world === 'separate';

  // which outlines the focused relation lights up
  const lit = (region: 'P' | 'NP' | 'CO' | 'PSPACE' | 'EXP'): boolean => {
    if (!focus) return false;
    if (focus === 'chain') return region !== 'CO';
    if (focus === 'pexp') return region === 'P' || region === 'EXP';
    if (focus === 'pnp') return region === 'P' || region === 'NP';
    if (focus === 'npconp') return region === 'NP' || region === 'CO';
    return region === 'NP' || region === 'PSPACE';
  };
  const outline = (region: 'P' | 'NP' | 'CO' | 'PSPACE' | 'EXP', base: string) => ({
    stroke: lit(region) ? INK.accent : base,
    strokeWidth: lit(region) ? 3.5 : 1.5,
    style: { transition: 'stroke 300ms, stroke-width 300ms' } as React.CSSProperties,
  });

  const fade = (visible: boolean): React.CSSProperties => ({ opacity: visible ? 1 : 0, transition: 'opacity 600ms' });

  let callout: React.ReactNode;
  if (equal) {
    callout = (
      <>
        <strong>Imagine P = NP.</strong> Then every quickly checkable problem is quickly solvable: P swallows NP, and
        because P is closed under complement it swallows coNP too, so P = NP = coNP. Every NP problem except the two trivial ones
        (answer always yes, answer always no) would be NP-complete. But TQBF and chess stay where they are — PSPACE might still be bigger, and P ≠ EXP holds
        regardless.
      </>
    );
  } else if (separate) {
    callout = (
      <>
        <strong>Imagine P ≠ NP.</strong> Ladner’s theorem (1975) says there would then be NP-intermediate problems
        (hatched): in NP, not in P, and not NP-complete. Factoring and graph isomorphism are the favourite
        candidates — but they are only candidates; no natural problem has been proved intermediate, because that
        would prove P ≠ NP.
      </>
    );
  } else {
    callout = problem ? (
      <>
        <strong><MathText>{problem.name}</MathText></strong> — <MathText>{HOME_NAME[problem.home]}</MathText>. <MathText>{problem.why}</MathText>
      </>
    ) : (
      'Tap a problem below to send it to its region.'
    );
  }

  return (
    <DemoFrame>
      <div className="overflow-x-auto" style={{ background: INK.background }}>
        <svg
          viewBox="0 0 900 560"
          className="block w-full min-w-[620px] select-none"
          role="img"
          aria-label="Euler diagram of complexity classes: P inside NP and coNP, inside PSPACE, inside EXP"
        >
          <defs>
            <mask id="pvnp-exp-band">
              <rect x={20} y={20} width={860} height={520} rx={28} fill="white" />
              <rect x={42} y={42} width={816} height={476} rx={18} fill="black" />
            </mask>
            <mask id="pvnp-pspace-band">
              <rect x={64} y={70} width={772} height={440} rx={24} fill="white" />
              <rect x={86} y={92} width={728} height={396} rx={14} fill="black" />
            </mask>
            <mask id="pvnp-np-band">
              <ellipse {...NP} fill="white" />
              <ellipse cx={NP.cx} cy={NP.cy} rx={NP.rx - BAND} ry={NP.ry - BAND} fill="black" />
              <ellipse {...CO} fill="black" />
            </mask>
            <mask id="pvnp-co-band">
              <ellipse {...CO} fill="white" />
              <ellipse cx={CO.cx} cy={CO.cy} rx={CO.rx - BAND} ry={CO.ry - BAND} fill="black" />
              <ellipse {...NP} fill="black" />
            </mask>
            <mask id="pvnp-intermediate">
              <ellipse cx={NP.cx} cy={NP.cy} rx={NP.rx - BAND} ry={NP.ry - BAND} fill="white" />
              <circle cx={P.cx} cy={P.cy} r={P.r + 4} fill="black" />
            </mask>
            <pattern id="pvnp-hatch" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1={0} y1={0} x2={0} y2={10} stroke={INK.warm} strokeWidth={2.5} strokeOpacity={0.45} />
            </pattern>
          </defs>

          {/* EXP and PSPACE */}
          <rect x={20} y={20} width={860} height={520} rx={28} fill="rgba(148,163,184,0.05)" {...outline('EXP', INK.axis)} />
          <rect x={0} y={0} width={900} height={560} fill={INK.brute} fillOpacity={0.12} mask="url(#pvnp-exp-band)" />
          <rect x={64} y={70} width={772} height={440} rx={24} fill="rgba(56,189,248,0.04)" {...outline('PSPACE', INK.axis)} />
          <rect x={0} y={0} width={900} height={560} fill={INK.brute} fillOpacity={0.2} mask="url(#pvnp-pspace-band)" />

          {/* NP and coNP */}
          <ellipse {...NP} fill="rgba(232,121,249,0.07)" {...outline('NP', 'rgba(232,121,249,0.7)')} />
          <ellipse {...CO} fill="rgba(251,191,36,0.05)" {...outline('CO', 'rgba(251,191,36,0.7)')} />
          <g style={fade(!equal)}>
            <rect x={0} y={0} width={900} height={560} fill={INK.accent} fillOpacity={0.3} mask="url(#pvnp-np-band)" />
            <rect x={0} y={0} width={900} height={560} fill={INK.warm} fillOpacity={0.25} mask="url(#pvnp-co-band)" />
          </g>
          <g style={fade(separate)}>
            <rect x={0} y={0} width={900} height={560} fill="url(#pvnp-hatch)" mask="url(#pvnp-intermediate)" />
            <text x={300} y={386} textAnchor="middle" fontSize={13} fill={INK.warm} fontStyle="italic">
              NP-intermediate
            </text>
            <text x={300} y={402} textAnchor="middle" fontSize={11} fill={INK.warm}>
              (exists if P ≠ NP)
            </text>
          </g>

          {/* P — grows to swallow NP and coNP when P = NP */}
          <circle
            cx={P.cx}
            cy={P.cy}
            r={P.r}
            fill="rgba(56,189,248,0.16)"
            vectorEffect="non-scaling-stroke"
            {...outline('P', INK.cool)}
            style={{
              transformBox: 'fill-box',
              transformOrigin: 'center',
              transform: equal ? `scale(${P_EQUAL_SCALE.x}, ${P_EQUAL_SCALE.y})` : 'scale(1)',
              transition: `transform 1100ms ${EASE}, stroke 300ms, stroke-width 300ms`,
            }}
          />

          {/* class labels */}
          <g fontFamily="ui-sans-serif, system-ui, sans-serif">
            <text x={48} y={60} fontSize={15} fontWeight={700} fill={INK.text}>
              EXP
            </text>
            <text x={48} y={35} fontSize={11} fill={INK.dim}>
              EXP-complete
            </text>
            <text x={98} y={114} fontSize={15} fontWeight={700} fill={INK.text}>
              PSPACE
            </text>
            <text x={92} y={85} fontSize={11} fill={INK.text}>
              PSPACE-complete
            </text>
            <g style={fade(!equal)}>
              <text x={265} y={234} textAnchor="middle" fontSize={20} fontWeight={700} fill={INK.accent}>
                NP
              </text>
              <text x={635} y={234} textAnchor="middle" fontSize={20} fontWeight={700} fill={INK.warm}>
                coNP
              </text>
              <text x={172} y={476} textAnchor="middle" fontSize={12} fill={INK.accent}>
                NP-complete ↗
              </text>
              <text x={728} y={476} textAnchor="middle" fontSize={12} fill={INK.warm}>
                ↖ coNP-complete
              </text>
              <text x={P.cx} y={356} textAnchor="middle" fontSize={20} fontWeight={700} fill={INK.cool}>
                P
              </text>
            </g>
            <g style={fade(equal)}>
              <text x={450} y={150} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK.cool}>
                P = NP = coNP
              </text>
            </g>
            {focus === 'pexp' && (
              <text x={860} y={530} textAnchor="end" fontSize={12} fill={INK.accent}>
                P ≠ EXP — proved
              </text>
            )}
          </g>

          {/* problem chips */}
          {PROBLEMS.map((p) => {
            const on = placed.has(p.id);
            const sel = p.id === selected;
            const w = chipWidth(p.short);
            const candidateGlow = separate && p.candidate;
            const x = on ? p.x : ORIGIN.x;
            const y = on ? p.y : ORIGIN.y;
            return (
              <g
                key={p.id}
                onClick={() => select(p.id)}
                className="cursor-pointer"
                style={{
                  transform: `translate(${x}px, ${y}px)`,
                  opacity: on ? 1 : 0,
                  transition: `transform 800ms ${EASE}, opacity 500ms`,
                  pointerEvents: on ? 'auto' : 'none',
                }}
              >
                <rect
                  x={-w / 2}
                  y={-11}
                  width={w}
                  height={22}
                  rx={11}
                  fill={sel ? INK.accent : 'rgba(15,15,35,0.92)'}
                  stroke={candidateGlow ? INK.warm : sel ? INK.accent : 'rgba(226,232,240,0.55)'}
                  strokeWidth={candidateGlow ? 2 : 1}
                  strokeDasharray={candidateGlow ? '4 3' : undefined}
                />
                <text
                  x={0}
                  y={4}
                  textAnchor="middle"
                  fontSize={12}
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                  fill={sel ? INK.background : INK.text}
                  fontWeight={sel ? 700 : 500}
                >
                  <SvgMathText>{p.short}</SvgMathText>
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {PROBLEMS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => select(p.id)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs transition-colors',
                p.id === selected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : placed.has(p.id)
                    ? 'border-primary/40 text-foreground hover:bg-primary/10'
                    : 'border-dashed text-muted-foreground hover:bg-muted'
              )}
            >
              <MathText>{p.name}</MathText>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<World>
            aria-label="World"
            value={world}
            onValueChange={setWorld}
            options={[
              { value: 'known', label: 'What is known' },
              { value: 'equal', label: 'Imagine P = NP', tone: 'cyan' },
              { value: 'separate', label: 'Imagine P ≠ NP', tone: 'amber' },
            ]}
          />
          <ActionButton onClick={() => setPlaced(new Set(PROBLEMS.map((p) => p.id)))}>Place all</ActionButton>
          <ActionButton onClick={() => setPlaced(new Set())}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          {RELATIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              onPointerEnter={() => setFocus(r.id)}
              onPointerLeave={() => setFocus((f) => (f === r.id ? null : f))}
              onClick={() => setFocus((f) => (f === r.id ? null : r.id))}
              className={cn(
                'rounded-lg border p-2 text-left transition-colors',
                focus === r.id ? 'border-primary bg-primary/10' : 'hover:bg-muted'
              )}
            >
              <div className="font-mono text-sm"><MathText>{r.text}</MathText></div>
              <div className={cn('text-[10px] font-semibold uppercase tracking-wide', r.proved ? 'text-emerald-500' : 'text-rose-400')}>
                {r.proved ? 'proved' : 'open'}
              </div>
            </button>
          ))}
        </div>
        {focus && (
          <DemoNote className="text-sm">
            <span className="font-mono"><MathText>{RELATIONS.find((r) => r.id === focus)!.text}</MathText></span> —{' '}
            <MathText>{RELATIONS.find((r) => r.id === focus)!.detail}</MathText>
          </DemoNote>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${placed.size} / ${PROBLEMS.length}`} label="problems on the map" />
          <DemoStat value={problem ? problem.where : '—'} label="where the selected problem lives" />
          <DemoStat value="2 proved, 3 open" label="relations between the classes" />
        </div>
        <DemoCallout tone={equal ? 'cyan' : separate ? 'amber' : undefined}>{callout}</DemoCallout>
        <DemoNote>
          Nested regions mean proved inclusions; the shaded rims hold the complete problems, the hardest in each
          class. Exactly where the boundaries lie is mostly unknown: the picture is drawn as most researchers
          believe it to be (P ≠ NP and NP ≠ coNP), and every one of these classes could in principle collapse into its
          neighbour except P and EXP. Tap the relations to light up the boundaries they are about.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
