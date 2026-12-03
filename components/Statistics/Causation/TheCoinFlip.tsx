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
} from '@/components/shared/DemoControls';
import {
  TRIAL,
  coinFlip,
  confoundingBias,
  differenceInMeans,
  drawPatients,
  expectedSeverityGap,
  partialSlope,
  runStudyPair,
  selfSelect,
  trialOutcomes,
  type Adjustment,
  type TrialSettings,
} from '@/lib/statistics/causation';
import { histogram, mean, sd } from '@/lib/statistics/describe';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { GROUP, INK, disc, drawAxes, drawBars, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { clamp, count, fixed, jitter, line, mix, signed, withAlpha } from './shared';

/**
 * One simulated population of patients studied two ways. Top: a single
 * study, with patients sorted into treated and untreated either by their own
 * choice (the sicker ones take the drug) or by a coin. Bottom: both studies
 * repeated 2,000 times, and where their estimates pile up.
 */

type Design = 'observational' | 'randomised';

const STUDY_HEIGHT = 440;
const HIST_HEIGHT = 300;
const REPS = 2000;
const PROXY_NOISE = 1;
const EST_RANGE: [number, number] = [-22, 18];
const BINS = 80;
const MILD = '#e2e8f0';
const SEVERE = '#e11d48';

const ADJUSTMENT_LABEL: Record<Adjustment, string> = {
  none: 'no adjustment',
  severity: 'adjusted for severity',
  proxy: 'adjusted for a noisy measure of severity',
};

function severityColour(s: number): string {
  return mix(MILD, SEVERE, clamp((s + 2.2) / 4.4, 0, 1));
}

interface Simulation {
  rng: Rng;
  settings: TrialSettings;
  done: number;
  observational: Record<Adjustment, Float32Array>;
  randomised: Float32Array;
}

interface Panel {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function TheCoinFlip() {
  const [design, setDesign] = useState<Design>('observational');
  const [effect, setEffect] = useState(5);
  const [selection, setSelection] = useState(1);
  const [n, setN] = useState(200);
  const [adjustment, setAdjustment] = useState<Adjustment>('none');
  const [seed, setSeed] = useState(4);
  const [revealed, setRevealed] = useState(Infinity);
  const [simSeed, setSimSeed] = useState(1);
  const [, setTick] = useState(0);

  // --- one study ---
  const study = useMemo(() => {
    const rng = mulberry32(seed * 104729 + 17);
    const patients = drawPatients(rng, n, PROXY_NOISE);
    const flipped = coinFlip(rng, n);
    const chosen = selfSelect(rng, patients.severity, selection);
    return { patients, flipped, chosen };
  }, [seed, n, selection]);
  const treated = design === 'observational' ? study.chosen : study.flipped;
  const outcome = useMemo(() => trialOutcomes(study.patients, treated, effect), [study, treated, effect]);
  const naive = differenceInMeans(outcome, treated);
  const analysed = design === 'observational' ? adjustment : 'none';
  const estimate =
    analysed === 'none'
      ? naive
      : partialSlope(treated, outcome, analysed === 'severity' ? study.patients.severity : study.patients.proxy);
  const severityGap = differenceInMeans(study.patients.severity, treated);
  const treatedCount = treated.reduce((s, t) => s + t, 0);

  const shown = Math.min(n, Math.floor(revealed));
  const animating = revealed < n;
  useAnimationLoop((dt) => {
    setRevealed((r) => {
      const next = r + dt * (r < 8 ? 3 : r < 30 ? 14 : n / 2.5);
      return next >= n ? Infinity : next;
    });
  }, animating);

  const replay = () => setRevealed(0);

  const studyRef = useCanvas(
    (ctx, width) => {
      const sideBySide = width >= 640;
      const panels: [Panel, Panel] = sideBySide
        ? [
            { left: 14, top: 40, width: width / 2 - 24, height: STUDY_HEIGHT - 84 },
            { left: width / 2 + 10, top: 40, width: width / 2 - 24, height: STUDY_HEIGHT - 84 },
          ]
        : [
            { left: 12, top: 40, width: width - 24, height: STUDY_HEIGHT / 2 - 82 },
            { left: 12, top: STUDY_HEIGHT / 2 + 36, width: width - 24, height: STUDY_HEIGHT / 2 - 82 },
          ];
      const radius = n <= 200 ? 3.1 : n <= 500 ? 2.3 : 1.8;
      const { severity } = study.patients;

      const drawPanel = (
        panel: Panel,
        values: ArrayLike<number>,
        range: [number, number],
        title: string,
        axisLabels: [string, string],
        showWaiting: boolean,
      ) => {
        const { left, top, width: w, height: h } = panel;
        const x = (v: number) => left + ((clamp(v, range[0], range[1]) - range[0]) / (range[1] - range[0])) * w;
        const lane = h * 0.14;
        const band = (h - lane) / 2;
        const rows = [top + band / 2, top + band + lane + band / 2]; // treated, untreated
        ctx.fillStyle = withAlpha(GROUP.b, 0.07);
        ctx.fillRect(left, top, w, band);
        ctx.fillStyle = withAlpha(GROUP.a, 0.07);
        ctx.fillRect(left, top + band + lane, w, band);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.strokeRect(left, top, w, h);
        label(ctx, title, left, top - 26, INK.text);
        label(ctx, axisLabels[0], left, top + h + 12, INK.dim);
        label(ctx, axisLabels[1], left + w, top + h + 12, INK.dim, 'right');

        const sums = [0, 0];
        const counts = [0, 0];
        for (let i = 0; i < n; i++) {
          if (i >= shown) {
            if (showWaiting) disc(ctx, x(values[i]), top + band + lane / 2 + jitter(i) * lane * 0.3, radius * 0.8, INK.muted);
            continue;
          }
          const row = treated[i] ? 0 : 1;
          sums[row] += values[i];
          counts[row]++;
          disc(ctx, x(values[i]), rows[row] + jitter(i + 31) * band * 0.38, radius, severityColour(severity[i]));
        }
        const means = [sums[0] / counts[0], sums[1] / counts[1]];
        [0, 1].forEach((row) => {
          const colour = row === 0 ? GROUP.b : GROUP.a;
          label(
            ctx,
            `${row === 0 ? 'took the drug' : 'did not'}: ${counts[row]}`,
            left + 6,
            rows[row] - band / 2 + 10,
            colour,
          );
          if (counts[row] > 0) {
            line(ctx, x(means[row]), rows[row] - band * 0.46, x(means[row]), rows[row] + band * 0.46, INK.estimate, 3, []);
          }
        });
        return { means, counts, x, rows, band };
      };

      const a = drawPanel(
        panels[0],
        severity,
        [-3, 3],
        'Who ends up in each group: severity of illness',
        ['← milder', 'more severe →'],
        true,
      );
      if (a.counts[0] > 0 && a.counts[1] > 0) {
        label(
          ctx,
          `mean severity gap ${signed(a.means[0] - a.means[1])} sd`,
          panels[0].left + panels[0].width - 6,
          panels[0].top - 9,
          INK.estimate,
          'right',
        );
      }
      // the patient being decided now
      if (animating && shown > 0) {
        const i = shown - 1;
        const row = treated[i] ? 0 : 1;
        const px = a.x(severity[i]);
        const py = a.rows[row] + jitter(i + 31) * a.band * 0.38;
        ctx.strokeStyle = INK.truth;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, 2 * Math.PI);
        ctx.stroke();
        if (design === 'randomised') {
          const cx = panels[0].left + panels[0].width / 2;
          const cy = panels[0].top + panels[0].height / 2;
          disc(ctx, cx, cy, 13, INK.estimate);
          label(ctx, treated[i] ? 'H' : 'T', cx, cy + 0.5, '#0a0a1a', 'center', 'bold 13px ui-sans-serif, system-ui, sans-serif');
        }
      }

      const b = drawPanel(
        panels[1],
        outcome,
        [5, 95],
        'What happens to them: recovery score',
        ['← worse', 'better →'],
        false,
      );
      if (b.counts[0] > 1 && b.counts[1] > 1) {
        const difference = b.means[0] - b.means[1];
        label(
          ctx,
          `difference in means ${signed(difference, 1)}`,
          panels[1].left + panels[1].width - 6,
          panels[1].top - 9,
          INK.estimate,
          'right',
        );
        // where the treated mean would sit if the groups differed only by the drug
        const tx = b.x(b.means[1] + effect);
        line(ctx, tx, b.rows[0] - b.band * 0.5, tx, b.rows[0] + b.band * 0.5, INK.truth, 2);
        label(
          ctx,
          'untreated mean + true effect',
          clamp(tx, panels[1].left + 84, panels[1].left + panels[1].width - 84),
          b.rows[0] + b.band / 2 - 9,
          INK.truth,
          'center',
        );
      }
    },
    [study, treated, outcome, shown, animating, design, effect, n],
  );

  // --- 2,000 studies of each kind ---
  const sim = useMemo<Simulation>(
    () => ({
      rng: mulberry32(simSeed * 7477 + 3),
      settings: { n, effect, selection, proxyNoise: PROXY_NOISE },
      done: 0,
      observational: { none: new Float32Array(REPS), severity: new Float32Array(REPS), proxy: new Float32Array(REPS) },
      randomised: new Float32Array(REPS),
    }),
    [simSeed, n, effect, selection],
  );

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      const cap = sim.done + (sim.done < 150 ? 6 : 200);
      while (sim.done < REPS && sim.done < cap && performance.now() - start < budgetMs) {
        const pair = runStudyPair(sim.rng, sim.settings);
        sim.observational.none[sim.done] = pair.observational.none;
        sim.observational.severity[sim.done] = pair.observational.severity;
        sim.observational.proxy[sim.done] = pair.observational.proxy;
        sim.randomised[sim.done] = pair.randomised;
        sim.done++;
      }
      setTick((t) => t + 1);
      return sim.done < REPS;
    },
    sim.done < REPS,
    { budgetMs: 8 },
  );

  const done = sim.done;
  const running = done < REPS;
  const observed = sim.observational[adjustment].subarray(0, done);
  const trials = sim.randomised.subarray(0, done);
  const observedMean = done ? mean(observed) : NaN;
  const trialMean = done ? mean(trials) : NaN;
  const observedSd = done > 1 ? sd(observed) : NaN;
  const trialSd = done > 1 ? sd(trials) : NaN;
  const limit = effect + confoundingBias(selection, adjustment, PROXY_NOISE);
  const bias = observedMean - effect;
  const biased = Math.abs(limit - effect) > 0.25;

  const histRef = useCanvas(
    (ctx, width) => {
      const narrow = width < 520;
      const hObs = histogram(observed, BINS, EST_RANGE[0], EST_RANGE[1]);
      const hTrial = histogram(trials, BINS, EST_RANGE[0], EST_RANGE[1]);
      const top = Math.max(20, 1.12 * Math.max(...hObs.counts, ...hTrial.counts));
      const plot = makePlot(width, HIST_HEIGHT, EST_RANGE, [0, top], { left: 14, right: 14, top: 44, bottom: 40 });
      drawAxes(ctx, plot, narrow ? [-20, -10, 0, 10] : [-20, -15, -10, -5, 0, 5, 10, 15], [], {
        xLabel: 'estimated effect of the drug on the recovery score',
        fmtX: (v) => fixed(v, 0),
      });
      drawBars(ctx, plot, hObs.edges, hObs.counts, withAlpha(INK.estimate, 0.55), INK.estimate);
      drawBars(ctx, plot, hTrial.edges, hTrial.counts, withAlpha(INK.good, 0.5), INK.good);
      const bottom = plot.top + plot.height;
      const tx = plot.x(effect);
      line(ctx, tx, 24, tx, bottom, INK.truth, 2);
      label(ctx, `truth ${signed(effect, 0)}`, clamp(tx, plot.left + 36, plot.left + plot.width - 36), 13, INK.truth, 'center');
      if (done > 1) {
        const ox = plot.x(clamp(observedMean, EST_RANGE[0], EST_RANGE[1]));
        if (Math.abs(ox - tx) > 30) {
          const y = plot.top - 8;
          line(ctx, tx, y, ox, y, INK.bad, 2, []);
          ctx.fillStyle = INK.bad;
          const dir = Math.sign(ox - tx);
          ctx.beginPath();
          ctx.moveTo(ox, y);
          ctx.lineTo(ox - dir * 8, y - 5);
          ctx.lineTo(ox - dir * 8, y + 5);
          ctx.closePath();
          ctx.fill();
          label(ctx, `bias ${signed(bias, 1)}`, (tx + ox) / 2, y - 11, INK.bad, 'center');
        }
        // where the observational estimate settles with unlimited data
        const lx = plot.x(clamp(limit, EST_RANGE[0], EST_RANGE[1]));
        ctx.fillStyle = INK.estimate;
        ctx.beginPath();
        ctx.moveTo(lx, bottom);
        ctx.lineTo(lx - 6, bottom + 9);
        ctx.lineTo(lx + 6, bottom + 9);
        ctx.closePath();
        ctx.fill();
      }
    },
    [sim, done, adjustment, effect, limit],
  );

  const settle = Math.sqrt((4 * (TRIAL.severityCost ** 2 + TRIAL.noise ** 2)) / n);

  return (
    <DemoFrame>
      <canvas
        ref={studyRef}
        className="block w-full"
        style={{ height: STUDY_HEIGHT }}
        role="img"
        aria-label={`One simulated ${design} study of ${n} patients. ${treatedCount} took the drug. Their mean severity is ${signed(severityGap)} standard deviations relative to the untreated, and the difference in mean recovery score is ${signed(naive, 1)}; the true effect of the drug is ${signed(effect, 0)}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<Design>
            aria-label="Who decides the treatment"
            value={design}
            onValueChange={(d) => {
              setDesign(d);
              replay();
            }}
            options={[
              { value: 'observational', label: 'Patients choose (observational)', tone: 'amber' },
              { value: 'randomised', label: 'A coin chooses (randomised)', tone: 'emerald' },
            ]}
          />
          <ActionButton primary onClick={animating ? () => setRevealed(Infinity) : replay}>
            {animating ? 'Skip to the end' : 'Replay the assignment'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setRevealed(Infinity);
            }}
          >
            New patients
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="true effect of the drug on the recovery score"
            value={effect}
            displayValue={effect === 0 ? '0 (does nothing)' : effect < 0 ? `${signed(effect, 0)} (harmful)` : signed(effect, 0)}
            min={-5}
            max={10}
            step={1}
            onValueChange={setEffect}
          />
          <LabeledSlider
            label="how strongly the sicker patients seek the drug"
            value={selection}
            displayValue={selection === 0 ? 'not at all' : fixed(selection, 2)}
            min={0}
            max={3}
            step={0.25}
            onValueChange={setSelection}
            tone="amber"
          />
          <LabeledSlider label="patients in each study" value={n} min={50} max={1000} step={50} onValueChange={setN} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={signed(effect, 1)} label="true effect of the drug (known to you, not to the analyst)" />
          <DemoStat
            value={signed(estimate, 1)}
            label={`this study’s estimate (${design === 'randomised' ? 'difference in means' : analysed === 'none' ? 'difference in means' : ADJUSTMENT_LABEL[analysed]})`}
            tone="amber"
            alarming={Math.abs(estimate - effect) > 3 * settle}
          />
          <DemoStat
            value={`${signed(severityGap)} sd`}
            label="mean severity of the treated minus the untreated"
            tone="amber"
            alarming={Math.abs(severityGap) > 0.4}
          />
          <DemoStat value={`${treatedCount} of ${n}`} label="patients who took the drug" tone="orange" />
        </div>

        <DemoCallout tone={design === 'randomised' ? 'emerald' : Math.abs(severityGap) > 0.4 ? 'rose' : undefined}>
          {design === 'observational' ? (
            selection === 0 ? (
              <>
                With the slider at zero, severity plays no part in who takes the drug, so the patients’ own choices
                work like a coin and the comparison is fair. Nothing in the data would tell an analyst that this is
                the case.
              </>
            ) : (
              <>
                The patients who took the drug were sicker to begin with: darker dots crowd the top row. Their
                recovery scores differ from the others’ by {signed(naive, 1)}, and the drug’s true effect is{' '}
                {signed(effect, 1)}.{' '}
                {Math.sign(naive) !== Math.sign(effect) && effect !== 0
                  ? 'A drug that helps looks as if it harms. '
                  : effect === 0
                    ? 'A drug that does nothing looks harmful. '
                    : ''}
                The comparison mixes the effect of the drug with the effect of being ill enough to want it, which is
                called confounding by indication.
              </>
            )
          ) : (
            <>
              A coin knows nothing about the patients, so the two rows have the same mix of dark and pale dots apart
              from chance (severity gap {signed(severityGap)} sd), although nobody measured severity. The difference
              in recovery, {signed(naive, 1)}, is the true effect {signed(effect, 1)} plus the luck of the flips.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <canvas
        ref={histRef}
        className="block w-full border-t"
        style={{ height: HIST_HEIGHT }}
        role="img"
        aria-label={`Histograms of the estimated effect from ${count(done)} repetitions of each study. Randomised estimates average ${signed(trialMean, 1)}; observational estimates with ${ADJUSTMENT_LABEL[adjustment]} average ${signed(observedMean, 1)}; the truth is ${signed(effect, 0)}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup<Adjustment>
            aria-label="The observational analyst’s adjustment"
            value={adjustment}
            onValueChange={setAdjustment}
            options={[
              { value: 'none', label: 'Analyst compares the groups as they are', tone: 'amber' },
              { value: 'severity', label: 'Adjusts for severity, measured exactly', tone: 'amber' },
              { value: 'proxy', label: 'Adjusts for a noisy measure of severity', tone: 'amber' },
            ]}
            itemClassName="h-auto min-h-8 whitespace-normal py-1 text-left"
          />
          <ActionButton onClick={() => setSimSeed((s) => s + 1)} disabled={running}>
            {running ? `Running… ${count(REPS - done)} to go` : `Run ${count(REPS)} new studies`}
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={signed(trialMean, 2)}
            label={`average of ${count(done)} randomised estimates (spread ± ${fixed(trialSd, 1)})`}
            tone="emerald"
          />
          <DemoStat
            value={signed(observedMean, 2)}
            label={`average of ${count(done)} observational estimates, ${ADJUSTMENT_LABEL[adjustment]} (spread ± ${fixed(observedSd, 1)})`}
            tone="amber"
            alarming={biased}
          />
          <DemoStat
            value={signed(bias, 2)}
            label="bias of the observational study: its average minus the truth"
            tone="amber"
            alarming={biased}
          />
          <DemoStat
            value={signed(limit, 2)}
            label="where the observational estimate settles with unlimited patients (exact)"
            tone="amber"
            alarming={biased}
          />
        </div>
        <DemoCallout tone={biased ? 'rose' : 'emerald'}>
          {adjustment === 'none' && biased && (
            <>
              Each study has {count(n)} patients. The randomised estimates scatter around the truth. The
              observational ones are packed just as tightly around {signed(limit, 1)}, which is wrong
              {Math.sign(limit) !== Math.sign(effect) && effect !== 0 ? ' and has the wrong sign' : ''}. Raise the
              number of patients and both histograms narrow, but only one of them narrows onto the truth: a bigger
              sample does not cure confounding.
            </>
          )}
          {selection === 0 && (
            <>
              With no link between severity and the choice of treatment there is nothing to confound, and the two
              kinds of study agree. The analyst of the observational study cannot know that from the data.
            </>
          )}
          {adjustment === 'severity' && selection !== 0 && (
            <>
              Comparing patients of equal severity removes the bias. It works because severity is the only confounder in this simulation, it was measured without
              error, and its effect is a straight line. An analyst of real data has to assume all three.
            </>
          )}
          {adjustment === 'proxy' && selection !== 0 && (
            <>
              The analyst has only a noisy reading of severity, and adjusting for it moves the estimate from{' '}
              {signed(effect + confoundingBias(selection, 'none', PROXY_NOISE), 1)} to {signed(limit, 1)}: part of
              the way to the truth, {signed(effect, 1)}. What is left is residual confounding. “No unmeasured
              confounding” is an assumption an analyst makes, never something the data show.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Everything here is simulated. Each patient has a severity (standard normal; paler dots are milder, darker
          rose more severe) and a recovery score of {TRIAL.baseline} − {TRIAL.severityCost} × severity + the drug’s
          effect if treated + noise. In the observational study a patient of severity s takes the drug with
          probability Φ(strength × s), so the expected severity gap at the current setting is{' '}
          {fixed(expectedSeverityGap(selection))} sd. Orange band: took the drug; sky band: did not; amber bars are
          group means and the dashed white line shows where the treated mean would be if the groups differed only by
          the drug. Below, emerald is the randomised estimate and amber the observational one over {count(REPS)}{' '}
          repetitions, with the truth dashed; the amber triangle marks the exact large-sample value. Adjustment is
          by least-squares regression on treatment and the measure of severity.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
