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
import { mulberry32 } from '@/lib/complexity/cnf';
import { majorityTable, parityTable, variableTable } from '@/lib/pnp/circuits';
import { advanceCensus, censusFormula, createCensus, formatFormula } from '@/lib/pnp/lower-bounds';
import {
  LEARN_INPUTS,
  consistentCount,
  learningTrial,
  log10FunctionCount,
  powerOfTen,
  randomSmallRule,
  ruleSize,
  smallestConsistent,
  unseenScore,
} from '@/lib/pnp/if-equal';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { ConsequencesBoard } from './ConsequencesBoard';
import { count, percent } from './shared';

/**
 * Learning as an NP search. The reader labels some of the 16 inputs of a
 * hidden rule; among all 65,536 functions that fit the labels, the demo picks
 * one with the smallest formula and shows what it predicts for the rest.
 */

const ROWS = 1 << LEARN_INPUTS;
const TRIALS = 300;
const FIRST_NOT_LAST = (variableTable(0, LEARN_INPUTS) & ~variableTable(3, LEARN_INPUTS)) >>> 0;

type RuleId = 'simple' | 'majority' | 'parity' | 'random' | 'own';
const RULES: Array<{ value: RuleId; label: string }> = [
  { value: 'simple', label: 'First bit and not last' },
  { value: 'majority', label: 'Majority' },
  { value: 'parity', label: 'Parity' },
  { value: 'random', label: 'A random small formula' },
  { value: 'own', label: 'Label it yourself' },
];

function bitsOf(x: number): string {
  return Array.from({ length: LEARN_INPUTS }, (_, i) => (x >> i) & 1).join('');
}

function popcount(x: number): number {
  let c = 0;
  for (let v = x; v; v &= v - 1) c++;
  return c;
}

/** `labelled` with up to `howMany` more rows chosen at random. */
function drawRows(labelled: number, howMany: number, rng: () => number): number {
  let mask = labelled;
  for (let i = 0; i < howMany; i++) {
    const unseen = Array.from({ length: ROWS }, (_, x) => x).filter((x) => !((mask >> x) & 1));
    if (unseen.length === 0) break;
    mask |= 1 << unseen[Math.floor(rng() * unseen.length)];
  }
  return mask;
}

export function SmallestExplanation() {
  const rng = useRef(mulberry32(2026));
  const [ruleId, setRuleId] = useState<RuleId>('simple');
  const [target, setTarget] = useState<number | null>(FIRST_NOT_LAST);
  const [labelled, setLabelled] = useState(() => drawRows(0, 5, mulberry32(13)));
  const [own, setOwn] = useState(0);
  const [, setTick] = useState(0);
  const [working, setWorking] = useState(true);

  const census = useMemo(() => createCensus(LEARN_INPUTS), []);
  const curve = useMemo(
    () => ({ target, occam: new Array<number>(ROWS).fill(0), arbitrary: new Array<number>(ROWS).fill(0), trials: 0, rng: mulberry32(99) }),
    [target],
  );

  useChunkedLoop(
    (budgetMs) => {
      const started = performance.now();
      const inTime = () => performance.now() - started < budgetMs;
      if (!census.done) {
        while (!census.done && inTime()) advanceCensus(census, 150_000);
        setTick((t) => t + 1);
        return true;
      }
      if (curve.target === null || curve.trials >= TRIALS) return false;
      while (curve.trials < TRIALS && inTime()) {
        const trial = learningTrial(census, curve.target, curve.rng);
        for (let k = 0; k < ROWS; k++) {
          curve.occam[k] += trial.occam[k];
          curve.arbitrary[k] += trial.arbitrary[k];
        }
        curve.trials++;
      }
      setTick((t) => t + 1);
      return curve.trials < TRIALS;
    },
    working,
    { budgetMs: 8, onDone: () => setWorking(false) },
  );

  const chooseRule = (next: RuleId) => {
    setRuleId(next);
    const table =
      next === 'simple'
        ? FIRST_NOT_LAST
        : next === 'majority'
          ? majorityTable(LEARN_INPUTS)
          : next === 'parity'
            ? parityTable(LEARN_INPUTS)
            : next === 'random'
              ? randomSmallRule(census, 3, rng.current)
              : null;
    setTarget(table);
    setLabelled(table === null ? 0 : drawRows(0, 5, rng.current));
    setOwn(0);
    setWorking(true);
  };

  const tap = (x: number) => {
    const bit = 1 << x;
    if (target !== null) {
      setLabelled((m) => m ^ bit);
      return;
    }
    // Your own rule: unseen → yes → no → unseen.
    if (!(labelled & bit)) {
      setLabelled(labelled | bit);
      setOwn(own | bit);
    } else if (own & bit) setOwn(own & ~bit);
    else setLabelled(labelled & ~bit);
  };

  const values = target ?? own;
  const seen = popcount(labelled);
  const best = smallestConsistent(census, labelled, values);
  const formula = best ? censusFormula(census, best.table) : null;
  const score = best && target !== null ? unseenScore(best.table, target, labelled) : null;
  const exact = best !== null && target !== null && best.table === target;
  const hiddenSize = target !== null && census.done ? ruleSize(census, target) : null;
  const hard = hiddenSize !== null && hiddenSize >= 5;
  const mean = (sums: number[], k: number) => (curve.trials ? sums[k] / curve.trials : NaN);

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, ROWS - 1], [0, 1], { left: 50, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, [0, 3, 6, 9, 12, 15], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'examples seen',
        yLabel: 'right on unseen inputs',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      if (target === null || curve.trials === 0) {
        label(
          ctx,
          target === null ? 'Choose a hidden rule to see how fast it is learned' : 'Waiting for the census of all 65,536 functions…',
          plot.left + plot.width / 2,
          plot.top + plot.height / 2,
          INK.dim,
          'center',
        );
        return;
      }
      const ks = Array.from({ length: ROWS }, (_, k) => k);
      drawCurve(ctx, plot, ks.map((k) => [k, mean(curve.arbitrary, k)]), INK.open, 2, [6, 5]);
      drawCurve(ctx, plot, ks.map((k) => [k, mean(curve.occam, k)]), INK.witness, 2.5);
      for (const k of ks) disc(ctx, plot.x(k), plot.y(mean(curve.occam, k)), 3, INK.witness);
      const here = Math.min(seen, ROWS - 1);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.x(here), plot.top);
      ctx.lineTo(plot.x(here), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      const end = mean(curve.occam, ROWS - 1);
      label(ctx, 'smallest consistent formula', plot.left + plot.width - 6, plot.y(end) + (end > 0.6 ? 16 : -14), INK.witness, 'right');
      label(ctx, 'an arbitrary consistent function', plot.left + 8, plot.y(0.5) + (end > 0.6 ? 14 : -12), INK.open);
    },
    [curve, curve.trials, seen, target],
  );

  return (
    <DemoFrame>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-4 p-4" style={{ background: INK.background }}>
        <div>
          <div className="mb-2 text-xs" style={{ color: INK.dim }}>
            {target !== null ? 'Tap an input to see its label, or to hide it again' : 'Tap an input: yes, no, unseen'}
          </div>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="The 16 inputs of the rule being learned">
            {Array.from({ length: ROWS }, (_, x) => {
              const isLabelled = ((labelled >> x) & 1) === 1;
              const truth = (values >> x) & 1;
              const guess = best ? (best.table >> x) & 1 : null;
              const wrong = !isLabelled && target !== null && guess !== null && guess !== ((target >> x) & 1);
              return (
                <button
                  key={x}
                  type="button"
                  onClick={() => tap(x)}
                  aria-label={
                    isLabelled
                      ? `Input ${bitsOf(x)}: labelled ${truth ? 'yes' : 'no'}.`
                      : `Input ${bitsOf(x)}: unseen${guess === null ? '' : `, predicted ${guess ? 'yes' : 'no'}`}.`
                  }
                  className="flex h-12 w-14 flex-col items-center justify-center rounded-md border-2 font-mono leading-none sm:w-16"
                  style={{
                    background: isLabelled ? (truth ? INK.yes : INK.no) : 'transparent',
                    color: isLabelled ? '#0f172a' : INK.witness,
                    borderColor: isLabelled ? 'transparent' : wrong ? INK.hard : INK.witnessSoft,
                    borderStyle: isLabelled ? 'solid' : 'dashed',
                  }}
                >
                  <span className="text-[9px] opacity-80">{bitsOf(x)}</span>
                  <span className="mt-0.5 text-sm font-bold">{isLabelled ? truth : guess === null ? '?' : guess}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="min-w-0 flex-1 basis-64 space-y-3">
          <div>
            <div className="mb-1 text-xs" style={{ color: INK.dim }}>
              Smallest formula that fits every label
            </div>
            <div className="overflow-x-auto rounded-md border px-2 py-2 font-mono text-sm" style={{ borderColor: INK.witnessSoft, color: INK.witness }}>
              <span className="whitespace-nowrap">
                {formula ? formatFormula(formula) : `Finding the smallest formula of every function… ${count(census.found)} of ${count(census.total)}`}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-left sm:grid-cols-4">
            <DemoStat value={best ? best.size : '…'} label="AND/OR gates in it" tone="amber" />
            <DemoStat value={count(consistentCount(labelled))} label="functions that fit the labels" tone="rose" />
            <DemoStat value={best ? count(best.ties) : '…'} label="of them equally small" />
            <DemoStat
              value={score ? (score.unseen ? `${score.correct} of ${score.unseen}` : 'all seen') : '—'}
              label="unseen inputs it gets right"
              tone="emerald"
            />
          </div>
          <p className="text-xs" style={{ color: INK.dim }} aria-live="polite">
            {target === null
              ? 'No hidden rule: the formula is the simplest account of whatever you have labelled.'
              : exact
                ? `That is the hidden rule itself, recovered from ${seen} of 16 examples.`
                : best
                  ? `Not the hidden rule yet${hiddenSize !== null ? `, which needs ${hiddenSize} gates` : ''}. Dashed cells are predictions; a rose border marks a wrong one.`
                  : ''}
          </p>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Hidden rule:</span>
          <OptionGroup
            options={RULES.map((r) => ({ ...r, disabled: r.value === 'random' && !census.done }))}
            value={ruleId}
            onValueChange={chooseRule}
            aria-label="Hidden rule to learn"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setLabelled((m) => drawRows(m, 1, rng.current))} disabled={target === null || seen === ROWS} primary>
            Draw one more example
          </ActionButton>
          <ActionButton
            onClick={() => {
              setLabelled(0);
              setOwn(0);
            }}
            disabled={seen === 0}
          >
            Forget every example
          </ActionButton>
          {ruleId === 'random' && <ActionButton onClick={() => chooseRule('random')}>Another random rule</ActionButton>}
        </div>
      </DemoControls>

      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={curveRef}
          className="block w-full"
          style={{ height: 250 }}
          role="img"
          aria-label="Learning curve: the share of unseen inputs predicted correctly against the number of examples seen, for the smallest consistent formula and for an arbitrary consistent function."
        />
      </div>
      <DemoControls>
        <DemoCallout tone={hard ? 'rose' : 'amber'}>
          {hard ? (
            <>
              This rule needs {hiddenSize} gates{ruleId === 'parity' ? ', the most any function of four inputs needs' : ', which is not small for four inputs'}.
              For most of the way some simpler function fits the examples just as well, the razor picks that one, and
              its guesses about the rest are {ruleId === 'parity' ? 'worse than a coin' : 'little better than a coin'}.
              Preferring short explanations helps exactly when the truth is short. Nothing here says that it must be.
            </>
          ) : (
            <>
              Occam’s razor as an algorithm: of everything consistent with the evidence, take the shortest. When the
              hidden rule has a small formula, the choice snaps to it long before all 16 inputs have been seen, while
              a function picked at random among the consistent ones is right about an unseen input half the time
              however many examples it has had.
              {curve.trials > 0 && target !== null && (
                <>
                  {' '}
                  After 8 examples, over {curve.trials} random orders: {percent(mean(curve.occam, 8))} against{' '}
                  {percent(mean(curve.arbitrary, 8))}.
                </>
              )}
            </>
          )}
        </DemoCallout>
        <DemoCallout tone="indigo">
          Here the search runs over all {count(census.total)} functions of 4 inputs, and it was done by listing them.
          For n inputs there are 2 to the power 2<sup>n</sup> functions: about {powerOfTen(Math.floor(log10FunctionCount(10)))}{' '}
          of them at n = 10. But “is there a circuit with at most s gates that agrees with these examples?” is an NP
          question, because the circuit is a certificate that is easy to check. It is a version of the minimum
          circuit size problem. If P = NP it could be answered efficiently, and the simplest theory fitting any set
          of data could be computed. That is a statement about a hypothetical, not a forecast.
        </DemoCallout>
        <ConsequencesBoard />
        <DemoNote>
          Each cell is one input, written x₁x₂x₃x₄. Emerald and rose cells are labelled examples (1 and 0); dashed
          amber cells are unseen, showing what the smallest formula predicts. Size is the number of two-input AND and
          OR gates in a formula, with NOT free; when several consistent functions tie for smallest, the one the
          census reached first is used. Majority of 4 means at least 3 of 4. The curve averages {TRIALS} random
          orders of the 16 examples. Four inputs is a toy: real learning problems have far too many functions to
          list, which is the whole point.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
