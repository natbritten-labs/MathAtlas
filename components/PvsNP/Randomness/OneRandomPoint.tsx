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
} from '@/components/shared/DemoControls';
import { superscript } from '@/components/Complexity/shared/canvas';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  IDENTITY_PRESETS,
  countAgreements,
  degreeBound,
  evaluateTree,
  expansionTerms,
  formatExpr,
  operationCount,
  parseExpr,
  randomPoint,
  sameExpansion,
  schwartzZippelBound,
  variablesOf,
  type EvalNode,
  type Expr,
} from '@/lib/pnp/randomized';
import { INK, drawAxes, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { MatchingByDeterminant } from './MatchingByDeterminant';
import { MONO_FAMILY, grouped, probability } from './shared';

/**
 * Polynomial identity testing. Two expressions are evaluated at one random
 * point of F_p, bottom-up on their trees; a disagreement proves they differ,
 * and an agreement is wrong with probability at most d/p. Below, the measured
 * rate of false agreement for five field sizes, and the same idea deciding
 * whether a bipartite graph has a perfect matching.
 */

const FIELDS = [5, 17, 101, 10_007, 1_000_003];
const TRIALS = 5000;
const CUSTOM = 'custom';
/** Above this many terms before collection, a typed pair is not multiplied out to check it. */
const EXPANSION_CAP = 5000;
const FLOOR = -6.3;

interface Pair {
  id: string;
  leftLabel: string;
  rightLabel: string;
  left: Expr;
  right: Expr;
  /** null when the pair is too big to multiply out. */
  identical: boolean | null;
  note: string;
}

function customPair(leftText: string, rightText: string): Pair {
  const left = parseExpr(leftText);
  const right = parseExpr(rightText);
  const small = expansionTerms(left) <= EXPANSION_CAP && expansionTerms(right) <= EXPANSION_CAP;
  const identical = small ? sameExpansion(left, right) : null;
  return {
    id: CUSTOM,
    leftLabel: formatExpr(left),
    rightLabel: formatExpr(right),
    left,
    right,
    identical,
    note:
      identical === null
        ? 'Too big to multiply out here, so the random test is the only judge.'
        : identical
          ? 'Multiplied out, the two sides are the same polynomial.'
          : 'Multiplied out, the two sides are different polynomials.',
  };
}

interface Run {
  pair: Pair;
  field: number;
  done: number[];
  counts: number[];
  rng: () => number;
}

const newRun = (pair: Pair): Run => ({
  pair,
  field: 0,
  done: FIELDS.map(() => 0),
  counts: FIELDS.map(() => 0),
  rng: mulberry32(2026),
});

interface Placed {
  node: EvalNode;
  /** Horizontal position in units of one leaf. */
  x: number;
  depth: number;
  /** 0 for a leaf; values appear in order of height. */
  height: number;
  /** Leaves underneath. */
  span: number;
  kids: Placed[];
}

function placeTree(node: EvalNode, depth: number, counter: { leaves: number }): Placed {
  if (node.children.length === 0) return { node, x: counter.leaves++, depth, height: 0, span: 1, kids: [] };
  const kids = node.children.map((child) => placeTree(child, depth + 1, counter));
  return {
    node,
    x: (kids[0].x + kids[kids.length - 1].x) / 2,
    depth,
    height: 1 + Math.max(...kids.map((kid) => kid.height)),
    span: kids.reduce((total, kid) => total + kid.span, 0),
    kids,
  };
}

function symbolOf(e: Expr): string {
  switch (e.kind) {
    case 'const':
    case 'var':
      return formatExpr(e);
    case 'add':
      return '+';
    case 'mul':
      return '×';
    case 'neg':
      return '−';
    case 'pow':
      return `·${superscript(e.exp)}`;
    case 'det':
      return 'det';
  }
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  root: Placed,
  box: { x: number; y: number; w: number; h: number },
  reveal: number,
  rootColour: string,
  title: string,
) {
  const slot = box.w / root.span;
  const r = Math.max(2.5, Math.min(12, slot * 0.42));
  const top = box.y + 38;
  const bottom = box.y + box.h - 24;
  const levels = Math.max(1, root.height);
  const px = (n: Placed) => box.x + (n.x + 0.5) * slot;
  const py = (n: Placed) => top + (n.depth / levels) * (bottom - top);
  const walk = (n: Placed, visit: (n: Placed) => void) => {
    visit(n);
    n.kids.forEach((kid) => walk(kid, visit));
  };

  label(ctx, title, box.x + 4, box.y + 12, INK.dim);
  ctx.lineWidth = 1;
  walk(root, (n) => {
    for (const kid of n.kids) {
      ctx.strokeStyle = kid.height < reveal ? INK.easySoft : INK.grid;
      ctx.beginPath();
      ctx.moveTo(px(n), py(n));
      ctx.lineTo(px(kid), py(kid));
      ctx.stroke();
    }
  });
  walk(root, (n) => {
    const e = n.node.expr;
    const shown = n.height < reveal;
    const isRoot = n === root;
    const colour = e.kind === 'var' ? INK.coin : e.kind === 'const' ? INK.muted : isRoot && shown ? rootColour : INK.easy;
    const x = px(n);
    const y = py(n);
    ctx.beginPath();
    ctx.arc(x, y, isRoot ? Math.max(r, 9) : r, 0, 2 * Math.PI);
    ctx.fillStyle = shown ? colour : INK.background;
    ctx.fill();
    ctx.strokeStyle = colour;
    ctx.stroke();
    const radius = isRoot ? Math.max(r, 9) : r;
    if (radius >= 7) {
      const text = symbolOf(e);
      const size = Math.round(radius * (text.length > 2 ? 0.8 : 1.1));
      ctx.font = `600 ${size}px ui-sans-serif, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = shown ? '#0f172a' : colour;
      ctx.fillText(text, x, y + 0.5);
    }
    if (!shown || e.kind === 'const') return;
    if (isRoot) {
      label(ctx, `= ${grouped(n.node.value)}`, x + radius + 6, y, rootColour, 'left', `600 13px ${MONO_FAMILY}`);
    } else if (n.span * slot >= 34) {
      label(ctx, String(n.node.value), x, y + radius + 8, e.kind === 'var' ? INK.coin : INK.text, 'center', `10px ${MONO_FAMILY}`);
    }
  });
}

export function OneRandomPoint() {
  const [pairId, setPairId] = useState('product');
  const [leftText, setLeftText] = useState('(x + 1)(x − 1)(x² + 1)');
  const [rightText, setRightText] = useState('x⁴ − 1');
  const [custom, setCustom] = useState<Pair>(() => customPair('(x+1)(x-1)(x^2+1)', 'x^4-1'));
  const [parseError, setParseError] = useState<string | null>(null);
  const [fieldIndex, setFieldIndex] = useState(3);
  const [drawn, setDrawn] = useState(1);
  const [reveal, setReveal] = useState(1000);

  const pair: Pair = pairId === CUSTOM ? custom : (IDENTITY_PRESETS.find((preset) => preset.id === pairId) ?? IDENTITY_PRESETS[0]);
  const p = FIELDS[fieldIndex];

  const runRef = useRef<Run | null>(null);
  if (runRef.current === null) runRef.current = newRun(pair);
  const [tally, setTally] = useState({ done: FIELDS.map(() => 0), counts: FIELDS.map(() => 0) });
  const [running, setRunning] = useState(true);

  const startTrials = (next: Pair) => {
    runRef.current = newRun(next);
    setTally({ done: FIELDS.map(() => 0), counts: FIELDS.map(() => 0) });
    setRunning(true);
  };

  useChunkedLoop(
    (budgetMs) => {
      const run = runRef.current;
      if (!run) return false;
      const start = performance.now();
      while (run.field < FIELDS.length && performance.now() - start < budgetMs) {
        const batch = Math.min(100, TRIALS - run.done[run.field]);
        run.counts[run.field] += countAgreements(run.pair.left, run.pair.right, FIELDS[run.field], batch, run.rng);
        run.done[run.field] += batch;
        if (run.done[run.field] >= TRIALS) run.field++;
      }
      setTally({ done: [...run.done], counts: [...run.counts] });
      return run.field < FIELDS.length;
    },
    running,
    { budgetMs: 8, onDone: () => setRunning(false) },
  );

  const choosePair = (id: string) => {
    setPairId(id);
    startTrials(id === CUSTOM ? custom : (IDENTITY_PRESETS.find((preset) => preset.id === id) ?? IDENTITY_PRESETS[0]));
  };

  const editCustom = (nextLeft: string, nextRight: string) => {
    setLeftText(nextLeft);
    setRightText(nextRight);
    try {
      const next = customPair(nextLeft, nextRight);
      setCustom(next);
      setParseError(null);
      startTrials(next);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : 'That is not an expression.');
    }
  };

  const names = useMemo(() => variablesOf(pair.left, pair.right), [pair]);
  const degree = Math.max(degreeBound(pair.left), degreeBound(pair.right));
  const bound = schwartzZippelBound(degree, p);
  const terms = expansionTerms(pair.left) + expansionTerms(pair.right);
  const operations = operationCount(pair.left) + operationCount(pair.right);

  const test = useMemo(() => {
    const env = randomPoint(names, p, mulberry32(drawn * 7919 + p));
    const leftTree = evaluateTree(pair.left, env, p);
    const rightTree = evaluateTree(pair.right, env, p);
    return {
      env,
      left: placeTree(leftTree, 0, { leaves: 0 }),
      right: placeTree(rightTree, 0, { leaves: 0 }),
      agree: leftTree.value === rightTree.value,
    };
  }, [pair, names, p, drawn]);

  const steps = Math.max(test.left.height, test.right.height) + 1;
  const finished = reveal >= steps;
  useAnimationLoop((dt) => setReveal((value) => value + dt * 2.2), !finished);

  const verdictColour = test.agree ? INK.yes : INK.witness;
  const treeRef = useCanvas(
    (ctx, width, height) => {
      const stacked = width < 640;
      const boxes = stacked
        ? [
            { x: 8, y: 0, w: width - 16, h: height / 2 },
            { x: 8, y: height / 2, w: width - 16, h: height / 2 },
          ]
        : [
            { x: 8, y: 0, w: width / 2 - 14, h: height },
            { x: width / 2 + 6, y: 0, w: width / 2 - 14, h: height },
          ];
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      if (stacked) {
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
      } else {
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width / 2, height);
      }
      ctx.stroke();
      drawTree(ctx, test.left, boxes[0], reveal, verdictColour, 'Left side');
      drawTree(ctx, test.right, boxes[1], reveal, verdictColour, 'Right side');
    },
    [test, reveal, verdictColour],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, FIELDS.length], [FLOOR, 0.5], { left: 50, right: 10, top: 12, bottom: 30 });
      drawAxes(ctx, plot, [], [0, -2, -4, -6], {
        fmtY: (v) => (v === 0 ? '1' : `10^${v}`),
        yLabel: 'share of points that agree',
      });
      const group = plot.width / FIELDS.length;
      const bar = Math.min(44, group * 0.5);
      FIELDS.forEach((field, i) => {
        const cx = plot.x(i + 0.5);
        const done = tally.done[i];
        const count = tally.counts[i];
        const floor = plot.y(FLOOR);
        let topOfBar = floor;
        if (done > 0 && count > 0) {
          topOfBar = plot.y(Math.log10(count / done));
          ctx.fillStyle = INK.coin;
          ctx.globalAlpha = 0.75;
          ctx.fillRect(cx - bar / 2, topOfBar, bar, floor - topOfBar);
          ctx.globalAlpha = 1;
        }
        if (done > 0) label(ctx, grouped(count), cx, topOfBar - 9, INK.coin, 'center', `11px ${MONO_FAMILY}`);
        const by = plot.y(Math.max(FLOOR, Math.log10(schwartzZippelBound(degree, field))));
        ctx.strokeStyle = INK.easy;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(cx - group * 0.42, by);
        ctx.lineTo(cx + group * 0.42, by);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `p = ${grouped(field)}`, cx, plot.top + plot.height + 14, i === fieldIndex ? INK.text : INK.dim, 'center', '11px ui-sans-serif, system-ui, sans-serif');
      });
    },
    [tally, degree, fieldIndex],
  );

  const complete = tally.done.every((done) => done >= TRIALS);
  const rateAt = (i: number) => (tally.done[i] > 0 ? tally.counts[i] / tally.done[i] : 0);
  const options = [
    ...IDENTITY_PRESETS.map((preset) => ({ value: preset.id, label: preset.name })),
    { value: CUSTOM, label: 'Type your own' },
  ];

  return (
    <DemoFrame>
      <div className="space-y-1 border-b px-4 py-3 text-sm" style={{ background: INK.background, color: INK.text }}>
        <div className="flex gap-2">
          <span className="w-10 shrink-0 text-xs leading-5" style={{ color: INK.dim }}>
            Left
          </span>
          <span className="min-w-0 break-words font-mono">{pair.leftLabel}</span>
        </div>
        <div className="flex gap-2">
          <span className="w-10 shrink-0 text-xs leading-5" style={{ color: INK.dim }}>
            Right
          </span>
          <span className="min-w-0 break-words font-mono">{pair.rightLabel}</span>
        </div>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={treeRef}
          className="block h-[500px] w-full sm:h-[340px]"
          role="img"
          aria-label={`The two expressions as trees, evaluated modulo ${grouped(p)} at one random point. The left side comes to ${grouped(
            test.left.node.value,
          )} and the right side to ${grouped(test.right.node.value)}.`}
        />
      </div>
      <DemoControls>
        <OptionGroup options={options} value={pairId} onValueChange={choosePair} aria-label="Pair of expressions" />
        {pairId === CUSTOM && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs text-muted-foreground">
              Left side
              <input
                type="text"
                value={leftText}
                onChange={(e) => editCustom(e.target.value, rightText)}
                spellCheck={false}
                autoCapitalize="off"
                className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
              />
            </label>
            <label className="block text-xs text-muted-foreground">
              Right side
              <input
                type="text"
                value={rightText}
                onChange={(e) => editCustom(leftText, e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
              />
            </label>
            {parseError && (
              <p className="text-xs sm:col-span-2" style={{ color: INK.hard }} role="alert">
                {parseError} Showing the last pair that could be read.
              </p>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Work modulo p =</span>
            <OptionGroup
              options={FIELDS.map((field, i) => ({ value: i, label: grouped(field) }))}
              value={fieldIndex}
              onValueChange={setFieldIndex}
              aria-label="Field size p"
            />
          </div>
          <ActionButton
            primary
            onClick={() => {
              setDrawn((value) => value + 1);
              setReveal(0);
            }}
          >
            Test at a new random point
          </ActionButton>
        </div>
        <div className="max-h-24 overflow-y-auto rounded-md border px-2 py-1.5 font-mono text-xs" style={{ background: INK.background, color: INK.coin }}>
          {names.length === 0
            ? 'No variables: nothing to choose.'
            : names.map((name) => `${formatExpr({ kind: 'var', name })} = ${grouped(test.env[name])}`).join('   ')}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={terms > 1e15 ? '> 10¹⁵' : grouped(terms)} label="terms to write down if both sides were multiplied out" tone="rose" />
          <DemoStat value={grouped(operations)} label="additions and multiplications the test used" tone="cyan" />
          <DemoStat value={degree} label="degree d, read off the trees" tone="indigo" />
          <DemoStat value={bound >= 1 ? 'no guarantee' : probability(bound)} label={`d/p: the most an agreement can mislead, with p = ${grouped(p)}`} tone="cyan" />
        </div>
        <DemoCallout tone={!finished ? 'indigo' : test.agree ? (pair.identical === false ? 'rose' : 'emerald') : 'amber'}>
          {!finished ? (
            <>Random values go in at the leaves and each node computes its value from the nodes below it, modulo {grouped(p)}.</>
          ) : !test.agree ? (
            <>
              The two sides come to {grouped(test.left.node.value)} and {grouped(test.right.node.value)}. They are{' '}
              <strong>certainly different polynomials</strong>: this one point is the proof, and anyone can recheck it.
            </>
          ) : pair.identical === false ? (
            <>
              Both sides come to {grouped(test.left.node.value)}, yet these are different polynomials. The test has been
              fooled: the point happens to be a root of their difference.{' '}
              {bound >= 1
                ? `With p = ${grouped(p)} the degree is not below the field size, so the lemma promises nothing.`
                : `That can happen at no more than ${probability(bound)} of points. Try again, or enlarge the field.`}
            </>
          ) : pair.identical ? (
            <>
              Both sides come to {grouped(test.left.node.value)}. These really are the same polynomial, so every point
              agrees, in every field. The test alone would only say: identical, or unlucky with chance at most{' '}
              {bound >= 1 ? '1' : probability(bound)}.
            </>
          ) : (
            <>
              Both sides come to {grouped(test.left.node.value)}. Either they are the same polynomial, or this point was
              unlucky, which happens with chance at most {bound >= 1 ? '1' : probability(bound)}.
            </>
          )}{' '}
          <span className="text-muted-foreground">{pair.note}</span>
        </DemoCallout>
      </DemoControls>

      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={chartRef}
          className="block w-full"
          style={{ height: 230 }}
          role="img"
          aria-label={`For each field size, the share of ${grouped(TRIALS)} random points at which the two sides agree, beside the bound d over p. ${FIELDS.map(
            (field, i) => `Modulo ${grouped(field)}: ${grouped(tally.counts[i])} of ${grouped(tally.done[i])}.`,
          ).join(' ')}`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ActionButton onClick={() => startTrials(pair)}>Run {grouped(TRIALS)} trials in each field again</ActionButton>
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {complete ? `${grouped(TRIALS)} random points tried in each of the five fields.` : 'Running…'}
          </span>
        </div>
        <DemoCallout tone={pair.identical === false ? 'rose' : 'cyan'}>
          {pair.identical === false ? (
            <>
              These two sides differ, so every agreement counted here is the test being fooled. Modulo 5 that happened
              at {probability(rateAt(0))} of points; modulo 1,000,003 at {grouped(tally.counts[4])} of{' '}
              {grouped(tally.done[4])}. Each lime bar stays at or below its dashed sky line, d/p, apart from sampling
              noise.
            </>
          ) : pair.identical ? (
            <>
              These two sides are the same polynomial, so they agree at every point of every field and every bar is
              full. The dashed sky lines show how often a pair of this degree could agree if it were <em>not</em>{' '}
              identical.
            </>
          ) : (
            <>
              Nobody has multiplied this pair out. If the two sides differed, the lime bars could not rise above the
              dashed sky lines, apart from sampling noise.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Lime: the random values and the measured share of points at which the two sides agree (log scale, with the
          count above each bar). Dashed sky: the Schwartz–Zippel bound d/p, where d is an upper bound on the degree
          read off the tree. Root values are emerald when the sides agree and amber when the point is a witness that
          they differ. Arithmetic is modulo the prime p; the largest field here is p = 1,000,003. Your own expressions
          may use + − × ^, brackets, whole numbers and one-letter variables with an optional index, such as x1; they
          are multiplied out to check the answer only when that takes at most {grouped(EXPANSION_CAP)} terms.
        </DemoNote>
      </DemoControls>

      <MatchingByDeterminant />
    </DemoFrame>
  );
}
