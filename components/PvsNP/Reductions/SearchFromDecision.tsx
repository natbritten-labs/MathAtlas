'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { bruteForceSolve, clauseSatisfied, formatClause, formatLiteral, mulberry32 } from '@/lib/complexity/cnf';
import { isClique, maxClique, randomGraph } from '@/lib/pnp/graphs';
import {
  cliqueOracle,
  cliqueQuestionBound,
  findAssignment,
  findMaxClique,
  hiddenAssignmentFormula,
  inducedSubgraph,
  lyingOracle,
  satOracle,
  withUnits,
} from '@/lib/pnp/reductions-chain';
import { INK, label, useCanvas } from '../shared/canvas';
import { count, MONO_FAMILY, RingGraph } from './shared';

/**
 * A yes/no oracle is enough to find a solution. The reader watches a
 * satisfying assignment assembled from n + 1 one-bit answers, and a largest
 * clique carved out of a graph the same way, next to what exhaustive search
 * would cost; and can make the oracle lie once to see who notices.
 */

type Mode = 'sat' | 'clique';

const MODES = [
  { value: 'sat' as const, label: 'Find a satisfying assignment' },
  { value: 'clique' as const, label: 'Find the largest clique' },
];

interface LogLine {
  text: string;
  answer: boolean;
  /** Whether this answer differs from the truth. */
  lie: boolean;
  consequence: string;
}

/** The outcome of a finished run, in the words of the callout. */
interface Outcome {
  tone: 'emerald' | 'rose' | 'amber';
  text: string;
}

const MAX_EXPONENT = 14;

export function SearchFromDecision() {
  const [mode, setMode] = useState<Mode>('sat');
  const [variables, setVariables] = useState(10);
  const [vertexCount, setVertexCount] = useState(9);
  const [seed, setSeed] = useState(3);
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [lying, setLying] = useState(false);
  const [lieQuestion, setLieQuestion] = useState(3);

  const restart = () => {
    setShown(0);
    setPlaying(false);
  };

  // Everything about the run is computed up front; the controls only reveal it.
  const sat = useMemo(() => {
    const formula = hiddenAssignmentFormula(variables, seed);
    const honest = findAssignment(formula, satOracle).questions.length;
    const lieAt = lying ? Math.min(lieQuestion, honest) - 1 : null;
    const run = findAssignment(formula, lyingOracle(satOracle, lieAt));
    const lines: LogLine[] = run.questions.map((q, i) => {
      const v = q.units[q.units.length - 1];
      return {
        text: i === 0 ? 'Is φ satisfiable?' : `Is φ ∧ ${q.units.map((l) => formatLiteral(l)).join(' ∧ ')} satisfiable?`,
        answer: q.answer,
        lie: satOracle(withUnits(formula, q.units)) !== q.answer,
        consequence: i === 0 ? (q.answer ? 'a solution exists' : 'stop') : `${formatLiteral(v)} = ${q.answer ? 'true' : 'false'}`,
      };
    });
    return { formula, run, lines, honest, tried: bruteForceSolve(formula).tried };
  }, [variables, seed, lying, lieQuestion]);

  const clique = useMemo(() => {
    const graph = randomGraph(vertexCount, 0.5, mulberry32(seed * 13 + vertexCount));
    const honest = findMaxClique(graph, cliqueOracle).questions.length;
    const lieAt = lying ? Math.min(lieQuestion, honest) - 1 : null;
    const run = findMaxClique(graph, lyingOracle(cliqueOracle, lieAt));
    const lines: LogLine[] = run.questions.map((q) => {
      const truth = cliqueOracle({ graph: inducedSubgraph(graph, q.vertices), k: q.k });
      return q.phase === 'size'
        ? {
            text: `Is there a clique of ${q.k} or more?`,
            answer: q.answer,
            lie: truth !== q.answer,
            consequence: q.answer ? `largest ≥ ${q.k}` : `largest < ${q.k}`,
          }
        : {
            text: `Without vertex ${q.removed! + 1}, is there still a clique of ${q.k}?`,
            answer: q.answer,
            lie: truth !== q.answer,
            consequence: q.answer ? `delete ${q.removed! + 1}` : `keep ${q.removed! + 1}`,
          };
    });
    return { graph, run, lines, honest, truth: maxClique(graph).length };
  }, [vertexCount, seed, lying, lieQuestion]);

  const lines = mode === 'sat' ? sat.lines : clique.lines;
  const total = lines.length;
  const revealed = Math.min(shown, total);
  const finished = revealed === total;
  const size = mode === 'sat' ? variables : vertexCount;
  const honestTotal = mode === 'sat' ? sat.honest : clique.honest;

  useEffect(() => {
    if (!playing) return;
    if (finished) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setShown((s) => s + 1), 650);
    return () => clearTimeout(id);
  }, [playing, finished, shown]);

  // The state of the construction after the questions revealed so far.
  const fixed = sat.run.questions.slice(1, Math.max(1, revealed)).map((q) => (q.answer ? 1 : -1) * q.units[q.units.length - 1]);
  const partial = [false, ...Array.from({ length: variables }, (_, i) => fixed[i] !== undefined && fixed[i] > 0)];
  const asking = mode === 'sat' && !finished && revealed >= 1 ? revealed : null;

  const cliqueSeen = clique.run.questions.slice(0, revealed);
  const deleted = new Set(cliqueSeen.filter((q) => q.phase === 'delete' && q.answer).map((q) => q.removed!));
  const sizeQuestions = clique.run.questions.filter((q) => q.phase === 'size').length;
  const nextClique = !finished ? clique.run.questions[revealed] : null;
  let lo = 0;
  let hi = vertexCount;
  for (const q of cliqueSeen) {
    if (q.phase !== 'size') continue;
    if (q.answer) lo = q.k;
    else hi = q.k - 1;
  }

  const candidates = mode === 'sat' ? sat.tried : 2 ** vertexCount;
  const worst = 2 ** size;

  const outcome: Outcome | null = useMemo(() => {
    if (!finished) return null;
    if (mode === 'sat') {
      const { assignment } = sat.run;
      const lie = sat.lines.findIndex((l) => l.lie);
      if (!assignment) {
        return {
          tone: 'rose',
          text: 'The oracle answered “no” to the first question, and it was lying. Nothing was built, so there is nothing to check: a false “no” comes with no certificate, and this procedure cannot expose it.',
        };
      }
      const failing = sat.formula.clauses.find((c) => !clauseSatisfied(c, assignment));
      if (!failing) {
        return {
          tone: 'emerald',
          text:
            lie < 0
              ? `${total} yes/no answers were enough to write down a full assignment, and the verifier confirms it: all ${sat.formula.clauses.length} clauses are true.`
              : `The oracle lied on question ${lie + 1}, and it did not matter: that variable could be set either way. The verifier checks the result, not the oracle, and all ${sat.formula.clauses.length} clauses are true.`,
        };
      }
      return {
        tone: 'rose',
        text: `The oracle lied on question ${lie + 1}, and every later answer was an honest “no”. The assignment that came out fails verification: ${formatClause(failing)} is false. Checking takes one pass over the clauses and needs no trust in the oracle.`,
      };
    }
    const { clique: found, size: claimed } = clique.run;
    const lie = clique.lines.findIndex((l) => l.lie);
    const names = found.map((v) => v + 1).join(', ');
    if (!isClique(clique.graph, found) || found.length !== claimed) {
      return {
        tone: 'rose',
        text: `The oracle lied on question ${lie + 1}. It claimed a clique of ${claimed}, but the ${found.length} vertices left over (${names}) are not all joined to one another. A glance at the pairs catches it.`,
      };
    }
    if (found.length < clique.truth) {
      return {
        tone: 'amber',
        text: `The oracle lied on question ${lie + 1}, and the result still passes the easy check: vertices ${names} are a clique. But it is not the largest; one of ${clique.truth} exists. Checking that a set is a clique is quick. Checking that no larger one exists is the kind of “no” that has no short certificate we know of.`,
      };
    }
    return {
      tone: 'emerald',
      text:
        lie < 0
          ? `${sizeQuestions} questions found the size by halving the range, and ${total - sizeQuestions} more carved the graph down to vertices ${names}: a clique of ${claimed}, checked pair by pair.`
          : `The oracle lied on question ${lie + 1} and it happened not to matter: vertices ${names} are a clique of ${claimed}, which is the true maximum.`,
    };
  }, [finished, mode, sat, clique, total, sizeQuestions]);

  const chartRef = useCanvas(
    (ctx, width) => {
      const left = 14;
      const right = width - 18;
      const x = (value: number) => left + (Math.log2(Math.max(1, value)) / MAX_EXPONENT) * (right - left);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let e = 0; e <= MAX_EXPONENT; e += 2) {
        ctx.beginPath();
        ctx.moveTo(x(2 ** e), 8);
        ctx.lineTo(x(2 ** e), 112);
        ctx.stroke();
        if (e % 4 === 0 || e === MAX_EXPONENT) label(ctx, count(2 ** e), x(2 ** e), 124, INK.dim, e === 0 ? 'left' : e === MAX_EXPONENT ? 'right' : 'center');
      }
      const bar = (y: number, value: number, colour: string, text: string, outline?: number) => {
        if (outline) {
          ctx.strokeStyle = colour;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(left, y, x(outline) - left, 16);
          ctx.setLineDash([]);
        }
        ctx.fillStyle = colour;
        ctx.fillRect(left, y, Math.max(2, x(value) - left), 16);
        label(ctx, text, left, y - 10, colour);
      };
      bar(30, Math.max(1, revealed), INK.easy, `questions asked: ${revealed} of ${total}`);
      bar(
        80,
        candidates,
        INK.hard,
        mode === 'sat'
          ? `exhaustive search: ${count(candidates)} of ${count(worst)} assignments tried`
          : `exhaustive search: all ${count(candidates)} vertex subsets`,
        mode === 'sat' ? worst : undefined,
      );
    },
    [revealed, total, candidates, worst, mode],
  );

  return (
    <DemoFrame>
      <div style={{ background: INK.background, color: INK.text }}>
        <div className="grid md:grid-cols-2">
          {/* What has been built so far. */}
          <div className="space-y-3 p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: INK.witness }}>
              {mode === 'sat' ? 'The assignment being built' : 'The graph being carved down'}
            </div>
            {mode === 'sat' ? (
              <>
                <div className="flex flex-wrap gap-1.5" style={{ fontFamily: MONO_FAMILY }}>
                  {Array.from({ length: variables }, (_, i) => i + 1).map((v) => {
                    const locked = fixed[v - 1] !== undefined;
                    return (
                      <div
                        key={v}
                        className="w-11 rounded-md py-1 text-center text-xs"
                        style={{
                          border: `1.5px solid ${asking === v ? INK.accent : locked ? INK.witness : INK.grid}`,
                          background: locked ? INK.witnessSoft : asking === v ? INK.accentSoft : INK.panel,
                          color: locked ? INK.witness : INK.dim,
                        }}
                      >
                        <div>{formatLiteral(v)}</div>
                        <div className="text-sm font-bold">{locked ? (fixed[v - 1] > 0 ? 'T' : 'F') : asking === v ? 'T?' : '·'}</div>
                      </div>
                    );
                  })}
                </div>
                <div
                  className="max-h-36 overflow-y-auto rounded-md p-2 text-[11px] leading-relaxed"
                  style={{ fontFamily: MONO_FAMILY, background: INK.panel }}
                  aria-label={`The formula φ: ${sat.formula.clauses.length} clauses on ${variables} variables`}
                >
                  <span style={{ color: INK.dim }}>φ = </span>
                  {sat.formula.clauses.map((clause, j) => {
                    const settled = clause.every((l) => fixed[Math.abs(l) - 1] !== undefined);
                    const ok = clause.some((l) => fixed[Math.abs(l) - 1] !== undefined && clauseSatisfied([l], partial));
                    return (
                      <span key={j} style={{ color: ok ? INK.yes : settled ? INK.hard : INK.dim }}>
                        {formatClause(clause)}{' '}
                      </span>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <RingGraph
                  graph={clique.graph}
                  size={240}
                  className="mx-auto block w-full"
                  ariaLabel={`A graph on ${vertexCount} vertices; ${deleted.size} deleted so far.`}
                  vertexStyle={(v) =>
                    deleted.has(v)
                      ? { faded: true }
                      : finished
                        ? { fill: INK.witness, stroke: INK.witness }
                        : { ring: nextClique?.removed === v }
                  }
                  edgeStyle={(u, v) =>
                    deleted.has(u) || deleted.has(v) ? { faded: true } : finished ? { stroke: INK.witness, width: 2.4 } : {}
                  }
                />
                <div className="flex flex-wrap items-center gap-1 text-xs" style={{ fontFamily: MONO_FAMILY }}>
                  <span style={{ color: INK.dim }}>largest clique size:</span>
                  {Array.from({ length: vertexCount + 1 }, (_, k) => (
                    <span
                      key={k}
                      className="rounded px-1"
                      style={{
                        color: k >= lo && k <= hi ? (lo === hi ? INK.witness : INK.text) : INK.grid,
                        border: `1px solid ${k >= lo && k <= hi ? (lo === hi ? INK.witness : INK.accent) : 'transparent'}`,
                      }}
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* The conversation with the oracle. */}
          <div className="space-y-2 p-4">
            <div className="flex items-baseline justify-between text-[11px] font-semibold uppercase tracking-wide">
              <span style={{ color: INK.easy }}>Questions to the oracle</span>
              <span style={{ color: INK.easy }}>
                {revealed} asked
              </span>
            </div>
            <ol className="h-64 space-y-1 overflow-y-auto rounded-md p-2 text-xs" style={{ background: INK.panel }} aria-live="polite">
              {revealed === 0 && <li style={{ color: INK.dim }}>Nothing asked yet. Press Play or Step.</li>}
              {lines.slice(0, revealed).map((line, i) => (
                <li key={i} className="flex gap-2" style={{ opacity: i === revealed - 1 ? 1 : 0.75 }}>
                  <span className="w-7 shrink-0 text-right" style={{ fontFamily: MONO_FAMILY, color: INK.dim }}>
                    {i + 1}.
                  </span>
                  <span className="flex-1 break-words">
                    {line.text}{' '}
                    <strong style={{ color: line.answer ? INK.yes : INK.hard }}>{line.answer ? 'Yes' : 'No'}</strong>
                    {line.lie && <span style={{ color: INK.hard }}> (a lie)</span>}
                    <span style={{ color: INK.witness }}> → {line.consequence}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <canvas
          ref={chartRef}
          className="block w-full"
          style={{ height: 138 }}
          role="img"
          aria-label={`On a logarithmic scale: ${revealed} oracle questions asked, against ${count(candidates)} candidates for exhaustive search.`}
        />
      </div>

      <DemoControls>
        <OptionGroup
          options={MODES}
          value={mode}
          onValueChange={(next) => {
            setMode(next);
            restart();
          }}
          aria-label="What to find"
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (finished) setShown(0);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : finished ? 'Play again' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setShown(revealed + 1);
            }}
            disabled={finished}
          >
            Step
          </ActionButton>
          <ActionButton onClick={restart} disabled={revealed === 0}>
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              restart();
            }}
          >
            New instance
          </ActionButton>
          <ToggleButton
            tone="rose"
            pressed={lying}
            onPressedChange={(next) => {
              setLying(next);
              restart();
            }}
          >
            Make the oracle lie once
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {mode === 'sat' ? (
            <LabeledSlider
              label="Variables"
              value={variables}
              min={8}
              max={14}
              onValueChange={(next) => {
                setVariables(next);
                restart();
              }}
            />
          ) : (
            <LabeledSlider
              label="Vertices"
              value={vertexCount}
              min={8}
              max={12}
              onValueChange={(next) => {
                setVertexCount(next);
                restart();
              }}
            />
          )}
          {lying && (
            <LabeledSlider
              label="The oracle lies on question"
              value={Math.min(lieQuestion, honestTotal)}
              min={1}
              max={honestTotal}
              tone="rose"
              onValueChange={(next) => {
                setLieQuestion(next);
                restart();
              }}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${revealed} / ${total}`} label="oracle questions asked" tone="cyan" />
          <DemoStat
            value={mode === 'sat' ? `n + 1 = ${variables + 1}` : `≤ ${cliqueQuestionBound(vertexCount)}`}
            label={mode === 'sat' ? 'questions an honest run needs' : 'questions at most: ⌈log₂(n + 1)⌉ to find the size, then n'}
            tone="cyan"
          />
          <DemoStat
            value={count(candidates)}
            label={mode === 'sat' ? 'assignments exhaustive search tries before one works' : 'vertex subsets exhaustive search checks, to be sure none is larger'}
            tone="rose"
          />
          <DemoStat value={`2^${size} = ${count(worst)}`} label="candidates in the worst case" tone="rose" />
        </div>

        {outcome ? (
          <DemoCallout tone={outcome.tone}>{outcome.text}</DemoCallout>
        ) : (
          <DemoCallout>
            {mode === 'sat' ? (
              revealed === 0 ? (
                <>
                  The oracle says only yes or no. First ask whether φ is satisfiable at all; then, for each variable in
                  turn, ask whether it still is with that variable set to true.
                </>
              ) : (
                <>
                  {fixed.length} of {variables} variables are locked in. A “yes” keeps the variable true; a “no” means
                  it must be false, with no further question, because some solution is known to agree with everything
                  locked so far.
                </>
              )
            ) : revealed < sizeQuestions ? (
              <>
                First the size. Each answer halves the range of possible sizes, so {vertexCount + 1} possibilities need
                at most {Math.ceil(Math.log2(vertexCount + 1))} questions.
              </>
            ) : (
              <>
                The largest clique has {lo} vertices. Now try deleting each vertex: if a clique of {lo} survives without
                it, it stays deleted. {deleted.size} gone so far, {vertexCount - deleted.size} left.
              </>
            )}
          </DemoCallout>
        )}

        <DemoNote>
          The chart’s scale is logarithmic: each gridline is four times the one before. Sky counts questions, rose counts
          candidates examined by exhaustive search on the same instance (for assignments it stops at the first that works, so its length is partly luck; the dashed outline is every
          assignment there is). The comparison is about how many questions are
          needed, not about total work: inside the box the oracle here is an ordinary exponential-time solver. If the
          yes/no problem had a polynomial-time algorithm, each question would be cheap and so would the whole search.
          Instances are capped at 14 variables and 12 vertices so that exhaustive search finishes at once.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
