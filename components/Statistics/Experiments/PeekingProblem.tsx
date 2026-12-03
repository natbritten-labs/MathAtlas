'use client';

import React, { useMemo, useState } from 'react';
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
import {
  ARMITAGE_1969,
  LOOK_OPTIONS,
  NAIVE_Z,
  addTrial,
  boundary,
  designCharacteristics,
  newSequentialTally,
  pFromZ,
  runTrial,
  type SequentialDesign,
  type SequentialTally,
  type StoppingRule,
  type TrialOutcome,
} from '@/lib/statistics/experiments';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { DASH, clamp, count, fixed, line, percent, withAlpha } from './shared';

/**
 * An A/B test watched as the data arrive. Top: the running z statistic of one
 * experiment over faint paths of many others, with the stopping boundary of
 * the chosen rule. Middle: the false-positive rate against the number of
 * looks. Bottom: the four rules compared on error rate, power and average
 * sample size.
 */

const PATH_HEIGHT = 380;
const RATE_HEIGHT = 250;
const EXPERIMENTS = 2000;
const PER_FRAME = 40;
const SHOWN_PATHS = 120;
const PATH_STEPS = 100;
const Z_MAX = 4.6;
const SIZES = [200, 500, 1000, 2000];

type Looks = number | 'every';
type Rule = 'naive' | 'fixed' | 'pocock' | 'obrienFleming';

const RULE_NAMES: Record<Rule, string> = {
  naive: 'Stop the first time |z| > 1.96',
  fixed: 'Fixed horizon: look once, at the end',
  pocock: 'Pocock boundary',
  obrienFleming: 'O’Brien–Fleming boundary',
};

interface Bulk {
  rng: Rng;
  tally: SequentialTally;
  pending: number;
  paths: { path: Float32Array; outcome: TrialOutcome }[];
}

function toDesign(rule: Rule, looks: Looks, maxN: number): SequentialDesign {
  if (rule === 'fixed') return { looks: 1, maxN, rule: 'naive' };
  if (looks === 'every') return { looks: maxN, maxN, rule: 'naive' };
  return { looks, maxN, rule: rule as StoppingRule };
}

export function PeekingProblem() {
  const [looks, setLooks] = useState<Looks>(10);
  const [maxN, setMaxN] = useState(1000);
  const [ruleChoice, setRuleChoice] = useState<Rule>('naive');
  const [effect, setEffect] = useState(0);
  // the default experiment is one of the roughly one in five that cross at some look
  const [heroSeed, setHeroSeed] = useState(48);
  const [bulkSeed, setBulkSeed] = useState(1);
  const [progress, setProgress] = useState<number | null>(null);
  const [fast, setFast] = useState(false);
  const [, setTick] = useState(0);

  // boundaries are tabulated for 1 to 50 looks; a look after every visitor only makes sense for the naive rule
  const rule: Rule = looks === 'every' && (ruleChoice === 'pocock' || ruleChoice === 'obrienFleming') ? 'naive' : ruleChoice;
  const design = useMemo(() => toDesign(rule, looks, maxN), [rule, looks, maxN]);
  const bounds = useMemo(() => (design.looks <= 50 ? boundary(design.rule, design.looks) : null), [design]);
  const lookCount = design.looks;

  // --- one experiment, visitor by visitor ---
  const hero = useMemo(() => {
    const path = new Float32Array(maxN + 1);
    const outcome = runTrial(mulberry32(heroSeed * 9973 + 1), design, effect, path);
    return { path, outcome };
  }, [heroSeed, design, effect, maxN]);
  const endAt = hero.outcome.stoppedAt;
  const playing = progress !== null && progress < endAt;
  const revealed = progress === null ? maxN : Math.min(progress, endAt);
  const finished = progress === null || progress >= endAt;

  useAnimationLoop((dt) => {
    setProgress((p) => (p === null ? p : Math.min(endAt, p + (maxN / (fast ? 1.5 : 10)) * dt)));
  }, playing);

  // --- 2,000 experiments ---
  const bulk = useMemo<Bulk>(
    () => ({ rng: mulberry32(bulkSeed * 7477 + 11), tally: newSequentialTally(), pending: EXPERIMENTS, paths: [] }),
    // a new batch whenever the design or the effect changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bulkSeed, design, effect],
  );

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let done = 0;
      while (bulk.pending > 0 && done < PER_FRAME && performance.now() - start < budgetMs) {
        let outcome: TrialOutcome;
        if (bulk.paths.length < SHOWN_PATHS) {
          const path = new Float32Array(PATH_STEPS + 1);
          outcome = runTrial(bulk.rng, design, effect, path);
          bulk.paths.push({ path, outcome });
        } else outcome = runTrial(bulk.rng, design, effect);
        addTrial(bulk.tally, outcome);
        bulk.pending--;
        done++;
      }
      setTick((t) => t + 1);
      return bulk.pending > 0;
    },
    bulk.pending > 0,
    { budgetMs: 8 },
  );

  const trials = bulk.tally.trials;
  const running = bulk.pending > 0;
  const simRate = trials ? bulk.tally.rejected / trials : NaN;
  const simMeanN = trials ? bulk.tally.totalN / trials : NaN;
  const nullWorld = effect === 0;

  // --- exact behaviour of each rule at this number of looks ---
  const table = useMemo(() => {
    const rows: Rule[] = ['fixed', 'naive', 'pocock', 'obrienFleming'];
    return rows.map((r) => {
      const available = r === 'fixed' || looks !== 'every';
      const d = available ? toDesign(r, looks, maxN) : null;
      const b = d ? boundary(d.rule, d.looks) : null;
      return {
        rule: r,
        atNull: d ? designCharacteristics(d, 0) : null,
        atEffect: d ? designCharacteristics(d, effect) : null,
        critical: !b
          ? '1.96 after every visitor'
          : b.length === 1
            ? '1.96, once'
            : Math.abs(b[0] - b[b.length - 1]) < 1e-9
              ? `${fixed(b[0], 2)} at every look`
              : `${fixed(b[0], 2)} falling to ${fixed(b[b.length - 1], 2)}`,
      };
    });
  }, [looks, maxN, effect]);
  const exact = table.find((row) => row.rule === rule);
  const exactRate = exact?.atEffect?.reject ?? NaN;
  const fixedRow = table[0];
  const classical = rule === 'naive' && looks !== 'every' ? ARMITAGE_1969[looks] : rule === 'fixed' ? ARMITAGE_1969[1] : undefined;

  const pathRef = useCanvas(
    (ctx, width) => {
      const plot = makePlot(width, PATH_HEIGHT, [0, maxN], [-Z_MAX, Z_MAX], { left: 44, right: 14, top: 26, bottom: 40 });
      drawAxes(ctx, plot, [0, maxN / 4, maxN / 2, (3 * maxN) / 4, maxN], [-4, -2, 0, 2, 4], {
        xLabel: 'visitors so far in each arm',
        yLabel: 'z statistic for A against B',
        fmtX: (v) => count(v),
        fmtY: (v) => fixed(v, 0),
      });
      const clampZ = (z: number) => clamp(z, -Z_MAX, Z_MAX);

      // the moments at which this design looks
      if (lookCount <= 20) {
        for (let k = 1; k <= lookCount; k++) {
          const px = plot.x((maxN * k) / lookCount);
          line(ctx, px, plot.top, px, plot.top + plot.height, withAlpha(INK.truth, 0.12), 1);
        }
      }

      // many other experiments
      for (const { path, outcome } of bulk.paths) {
        const last = outcome.rejected ? Math.round((outcome.stoppedAt / maxN) * PATH_STEPS) : PATH_STEPS;
        const pts: [number, number][] = [];
        for (let i = 0; i <= last; i++) pts.push([(maxN * i) / PATH_STEPS, clampZ(path[i])]);
        drawCurve(ctx, plot, pts, outcome.rejected ? withAlpha(INK.bad, 0.4) : withAlpha(INK.truth, 0.13), 1);
        if (outcome.rejected) disc(ctx, plot.x(outcome.stoppedAt), plot.y(clampZ(outcome.z)), 2, withAlpha(INK.bad, 0.8));
      }

      // 1.96, the threshold for a single planned look
      for (const side of [-1, 1]) {
        line(ctx, plot.left, plot.y(side * NAIVE_Z), plot.left + plot.width, plot.y(side * NAIVE_Z), INK.null, 1.25, DASH);
      }
      label(ctx, '±1.96', plot.left + 5, plot.y(NAIVE_Z) - 9, INK.null);

      // the stopping boundary of the rule in force
      if (bounds && lookCount > 1) {
        for (const side of [-1, 1]) {
          const pts: [number, number][] = bounds.map((c, i) => [(maxN * (i + 1)) / lookCount, side * c]);
          drawCurve(ctx, plot, pts, INK.bad, 1.5);
          if (lookCount <= 20) {
            for (const [n, c] of pts) if (Math.abs(c) <= Z_MAX) disc(ctx, plot.x(n), plot.y(c), 3.5, INK.bad);
          }
        }
      } else if (bounds) {
        for (const side of [-1, 1]) disc(ctx, plot.x(maxN), plot.y(side * bounds[0]), 5, INK.bad);
      } else {
        for (const side of [-1, 1]) {
          line(ctx, plot.left, plot.y(side * NAIVE_Z), plot.left + plot.width, plot.y(side * NAIVE_Z), INK.bad, 1.5);
        }
      }

      // the experiment being watched
      const upTo = Math.floor(Math.min(revealed, endAt));
      const stride = Math.max(1, Math.floor(maxN / 1000));
      const seen: [number, number][] = [];
      for (let n = 0; n <= upTo; n += stride) seen.push([n, clampZ(hero.path[n])]);
      if (finished && hero.outcome.rejected) {
        const after: [number, number][] = [];
        for (let n = endAt; n <= maxN; n += stride) after.push([n, clampZ(hero.path[n])]);
        drawCurve(ctx, plot, after, withAlpha(INK.data, 0.35), 1.25);
      }
      drawCurve(ctx, plot, seen, INK.data, 2);
      if (finished) {
        const correct = hero.outcome.rejected !== nullWorld;
        const colour = correct ? INK.good : INK.bad;
        const px = plot.x(endAt);
        disc(ctx, px, plot.y(clampZ(hero.outcome.z)), 6, colour);
        const text = hero.outcome.rejected
          ? `stopped at ${count(endAt)}: z = ${fixed(hero.outcome.z)}, “significant”`
          : `ran to ${count(maxN)}: z = ${fixed(hero.outcome.z)}, no difference declared`;
        label(ctx, text, clamp(px, plot.left + 140, plot.left + plot.width - 140), 12, colour, 'center');
      } else {
        label(ctx, `${count(upTo)} visitors per arm, z = ${fixed(hero.path[upTo])}`, plot.left + plot.width / 2, 12, INK.data, 'center');
      }
    },
    [bulk, trials, hero, revealed, finished, bounds, lookCount, maxN, nullWorld, endAt],
  );

  const rateRef = useCanvas(
    (ctx, width) => {
      const n = LOOK_OPTIONS.length;
      const plot = makePlot(width, RATE_HEIGHT, [0, n], [0, 0.37], { left: 44, right: 14, top: 22, bottom: 40 });
      drawAxes(ctx, plot, LOOK_OPTIONS.map((_, i) => i + 0.5), [0, 0.05, 0.1, 0.2, 0.3], {
        xLabel: 'number of looks at the data, when there is no true difference',
        yLabel: 'false-positive rate',
        fmtX: (v) => String(LOOK_OPTIONS[Math.floor(v)]),
        fmtY: (v) => `${Math.round(100 * v)}%`,
      });
      const column = LOOK_OPTIONS.indexOf(lookCount as (typeof LOOK_OPTIONS)[number]);
      LOOK_OPTIONS.forEach((k, i) => {
        const peeking = designCharacteristics({ looks: k, maxN, rule: 'naive' }, 0);
        if (!peeking) return;
        const x0 = plot.x(i + 0.2);
        const x1 = plot.x(i + 0.8);
        const y1 = plot.y(peeking.reject);
        ctx.fillStyle = withAlpha(INK.bad, i === column && rule === 'naive' ? 0.95 : 0.4);
        ctx.fillRect(x0, y1, x1 - x0, plot.y(0) - y1);
        label(ctx, percent(peeking.reject), (x0 + x1) / 2, y1 - 9, i === column && rule === 'naive' ? INK.bad : INK.dim, 'center');
        const honest = designCharacteristics({ looks: k, maxN, rule: 'pocock' }, 0);
        if (honest) disc(ctx, (x0 + x1) / 2, plot.y(honest.reject), 4, INK.good);
      });
      line(ctx, plot.left, plot.y(0.05), plot.left + plot.width, plot.y(0.05), INK.null, 1.25, DASH);
      if (nullWorld && column >= 0 && Number.isFinite(simRate)) {
        const cx = plot.x(column + 0.5);
        const cy = plot.y(clamp(simRate, 0, 0.37));
        line(ctx, plot.x(column + 0.12), cy, plot.x(column + 0.88), cy, INK.estimate, 2.5);
        label(ctx, `your run: ${percent(simRate)}`, clamp(cx, plot.left + 50, plot.left + plot.width - 50), cy + (rule === 'naive' ? 12 : -12), INK.estimate, 'center');
      }
    },
    [maxN, lookCount, rule, nullWorld, simRate],
  );

  const startExperiment = () => {
    setHeroSeed((s) => s + 1);
    setProgress(0);
  };

  const verdictTone = rule === 'naive' && lookCount > 1 ? 'rose' : 'emerald';

  return (
    <DemoFrame>
      <canvas
        ref={pathRef}
        className="block w-full"
        style={{ height: PATH_HEIGHT }}
        role="img"
        aria-label={`Running z statistic of an A/B test with ${nullWorld ? 'no true difference' : `a true difference of ${fixed(effect, 2)} standard deviations`}, with ${lookCount === maxN ? 'a look after every visitor' : `${lookCount} ${lookCount === 1 ? 'look' : 'looks'}`}. Of ${count(trials)} simulated experiments, ${percent(simRate)} stopped and declared a difference.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={startExperiment}>
            Run one experiment
          </ActionButton>
          {playing ? (
            <ActionButton onClick={() => setProgress(null)}>Skip to the end</ActionButton>
          ) : (
            <ActionButton onClick={() => setProgress(0)}>Replay it</ActionButton>
          )}
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast-forward
          </ToggleButton>
          <ActionButton onClick={() => setBulkSeed((s) => s + 1)} disabled={running}>
            {running ? `Running… ${count(bulk.pending)} to go` : `Run ${count(EXPERIMENTS)} new experiments`}
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Looks:</span>
          <OptionGroup<Looks>
            aria-label="Number of looks at the data"
            value={looks}
            onValueChange={setLooks}
            options={[...LOOK_OPTIONS.map((k) => ({ value: k as Looks, label: String(k) })), { value: 'every', label: 'after every visitor' }]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Stopping rule:</span>
          <OptionGroup<Rule>
            aria-label="Stopping rule"
            value={rule}
            onValueChange={setRuleChoice}
            itemClassName="h-auto min-h-8 whitespace-normal py-1"
            options={[
              { value: 'naive', label: RULE_NAMES.naive, tone: 'rose' },
              { value: 'fixed', label: RULE_NAMES.fixed },
              { value: 'pocock', label: RULE_NAMES.pocock, disabled: looks === 'every' },
              { value: 'obrienFleming', label: RULE_NAMES.obrienFleming, disabled: looks === 'every' },
            ]}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Maximum visitors per arm:</span>
            <OptionGroup<number>
              aria-label="Maximum visitors per arm"
              value={maxN}
              onValueChange={(v) => {
                setMaxN(v);
                setProgress(null);
              }}
              options={SIZES.map((n) => ({ value: n, label: count(n) }))}
            />
          </div>
          <LabeledSlider
            label="True difference between A and B (standard deviations)"
            value={effect}
            displayValue={effect === 0 ? '0: no difference' : fixed(effect, 2)}
            min={0}
            max={0.3}
            step={0.01}
            tone="violet"
            onValueChange={setEffect}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={percent(simRate)}
            label={`of ${count(trials)} experiments declared a difference: ${nullWorld ? 'every one a false positive' : 'the power'}`}
            tone={nullWorld ? (verdictTone === 'rose' ? 'rose' : 'emerald') : 'violet'}
          />
          <DemoStat
            value={Number.isFinite(exactRate) ? percent(exactRate) : '—'}
            label={`exact figure for this rule${classical !== undefined && nullWorld ? ` (Armitage, McPherson and Rowe: ${percent(classical)})` : ''}`}
          />
          <DemoStat value={count(simMeanN)} label={`average visitors per arm when the experiment ended (maximum ${count(maxN)})`} tone="teal" />
          <DemoStat
            value={finished ? fixed(pFromZ(hero.outcome.z), 3) : '…'}
            label="p-value of the experiment shown, at the moment it ended"
            tone="teal"
          />
        </div>
      </DemoControls>

      <canvas
        ref={rateRef}
        className="block w-full border-t"
        style={{ height: RATE_HEIGHT }}
        role="img"
        aria-label={`False-positive rate of stopping at the first look with |z| above 1.96, by number of looks: ${LOOK_OPTIONS.map((k) => `${k} ${k === 1 ? 'look' : 'looks'} ${percent(ARMITAGE_1969[k])}`).join(', ')}. With Pocock or O’Brien–Fleming boundaries it stays at 5%.`}
      />
      <DemoControls>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-max border-collapse text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">
                  Rule, with {looks === 'every' ? 'a look after every visitor' : `${looks} ${looks === 1 ? 'look' : 'looks'}`}
                </th>
                <th className="px-3 py-2 text-right font-medium">Critical |z|</th>
                <th className="px-3 py-2 text-right font-medium">False positives (no difference)</th>
                <th className="px-3 py-2 text-right font-medium">Power at a difference of {fixed(effect, 2)}</th>
                <th className="px-3 py-2 text-right font-medium">Average visitors per arm</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {table.map((row) => (
                <tr key={row.rule} className={`border-b last:border-b-0 ${row.rule === rule ? 'bg-primary/10' : ''}`}>
                  <td className="px-3 py-1.5 text-left font-sans">{RULE_NAMES[row.rule]}</td>
                  <td className="px-3 py-1.5 text-right">{row.atNull || row.rule === 'naive' ? row.critical : '—'}</td>
                  <td className="px-3 py-1.5 text-right">
                    {row.atNull ? percent(row.atNull.reject) : row.rule === rule && nullWorld ? `${percent(simRate)} (simulated)` : '—'}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {nullWorld
                      ? '—'
                      : row.atEffect
                        ? percent(row.atEffect.reject)
                        : row.rule === rule
                          ? `${percent(simRate)} (simulated)`
                          : '—'}
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    {row.atEffect ? count(row.atEffect.expectedN) : row.rule === rule ? `${count(simMeanN)} (simulated)` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <DemoCallout tone={nullWorld ? verdictTone : undefined}>
          {nullWorld && rule === 'naive' && lookCount > 1 && (
            <>
              A and B are identical here, so every “win” is false. Each look taken alone has a 5% chance of a false
              alarm, but stopping at the first one that crosses gives the data{' '}
              {lookCount === maxN ? count(maxN) : lookCount} chances: {percent(simRate)} of these experiments were
              stopped and declared significant. The p-value at the moment of stopping is below 0.05 every time, and it
              means nothing.
            </>
          )}
          {nullWorld && lookCount === 1 && (
            <>
              One look, at a sample size chosen before the experiment began. The path may wander outside ±1.96 on the
              way, and it does not matter, because nobody is allowed to act on it. The false-positive rate is the 5%
              the test promises ({percent(simRate)} in this run).
            </>
          )}
          {nullWorld && rule === 'pocock' && lookCount > 1 && (
            <>
              Pocock’s boundary asks for |z| above {fixed(bounds?.[0] ?? NaN, 3)} at every one of the {lookCount} looks,
              instead of 1.96. The higher bar at each look is the price of looking {lookCount} times, and the overall
              false-positive rate is back to 5% ({percent(simRate)} in this run).
            </>
          )}
          {nullWorld && rule === 'obrienFleming' && lookCount > 1 && (
            <>
              O’Brien and Fleming’s boundary starts at {fixed(bounds?.[0] ?? NaN, 2)}, so only an overwhelming early
              result stops the experiment, and falls to {fixed(bounds?.[lookCount - 1] ?? NaN, 3)} at the final look,
              barely above 1.96. The overall false-positive rate is 5% ({percent(simRate)} in this run).
            </>
          )}
          {!nullWorld && (
            <>
              Now B really is better by {fixed(effect, 2)} standard deviations. A fixed design with all{' '}
              {count(maxN)} visitors per arm detects it {percent(fixedRow.atEffect?.reject ?? NaN, 0)} of the time.{' '}
              {rule === 'fixed' || lookCount === 1
                ? 'Choose several looks and a Pocock or O’Brien–Fleming boundary to see what stopping early honestly costs and saves.'
                : rule === 'naive'
                  ? `Peeking at 1.96 detects it ${percent(simRate, 0)} of the time and stops after ${count(simMeanN)} visitors on average, which looks like a bargain until you remember that the same rule says “significant” ${Number.isFinite(exact?.atNull?.reject ?? NaN) ? percent(exact?.atNull?.reject ?? NaN, 0) : 'far more than 5%'} of the time when nothing is there.`
                  : `This boundary detects it ${percent(exactRate, 0)} of the time, stops after ${count(exact?.atEffect?.expectedN ?? NaN)} visitors per arm on average, and still raises a false alarm only 5% of the time when nothing is there. The stopping rule was fixed before the first visitor arrived, which is what makes stopping early honest.`}
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Simulated experiments: each visitor’s outcome is a score with standard deviation 1, and z compares the two
          arms’ averages so far. The teal path is the experiment being watched; faint grey paths are other experiments
          that ran to the end, and rose paths stopped where their dot is. Dashed sky lines are ±1.96, rose lines and
          dots are the stopping boundary at each look, and thin vertical lines are the looks. The end marker is emerald
          for a correct decision and rose for a wrong one. In the bar chart, rose bars are the exact false-positive
          rate of stopping at the first |z| &gt; 1.96, emerald dots the rate with a Pocock boundary, and the amber line
          your own run. The table’s figures are exact, by numerical integration, unless marked as simulated.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
