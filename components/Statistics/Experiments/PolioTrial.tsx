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
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  POLIO_1954,
  POLIO_DEFAULTS,
  efficacyEstimate,
  polioExpected,
  polioSimulate,
  type PolioDesign,
  type PolioModel,
} from '@/lib/statistics/experiments';
import { mulberry32 } from '@/lib/statistics/random';
import { GROUP, INK, SERIES, curvePoints, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { DASH, clamp, count, fixed, line, percent, withAlpha } from './shared';

/**
 * The 1954 field trial of the Salk vaccine, which ran as two designs at once.
 * Top: the published rates for both designs. Below: a simulated model in which
 * consenting families are at a different risk from the rest, so the reader can
 * watch the observed-control comparison drift while the randomised one holds.
 */

const PANEL_HEIGHT = 172;
const BARS_HEIGHT = 2 * PANEL_HEIGHT + 40;
const CURVE_HEIGHT = 280;
const RISK_RANGE: [number, number] = [0.5, 3];
const RANDOMISED_INK = INK.estimate;
const OBSERVED_INK = SERIES[2];

interface BarRow {
  name: string;
  size: number;
  rate: number;
  /** The long-run rate, drawn as a dashed tick, where the bar itself is one simulated trial. */
  expected?: number;
  colour: string;
}

interface Panel {
  title: string;
  flow: string;
  rows: BarRow[];
  verdict: string;
  colour: string;
}

type Rates = { vaccine: { size: number; rate: number }; control: { size: number; rate: number }; noConsent: { size: number; rate: number } };

function panelsFor(randomised: Rates, observed: Rates, expected?: { randomised: PolioDesign; observed: PolioDesign }, truth?: number): Panel[] {
  const verdict = (d: Rates, against: string) => {
    const cut = 1 - d.vaccine.rate / d.control.rate;
    const base = `vaccine ${fixed(d.vaccine.rate, 0)}, ${against} ${fixed(d.control.rate, 0)}: polio cut by ${percent(cut, 0)}`;
    return truth === undefined ? base : `${base} (truth ${percent(truth, 0)})`;
  };
  return [
    {
      title: 'Randomised, double-blind, placebo-controlled',
      flow: 'parents consent → chance decides: vaccine or placebo',
      colour: RANDOMISED_INK,
      verdict: verdict(randomised, 'placebo'),
      rows: [
        { name: 'Consent, vaccine', ...randomised.vaccine, expected: expected?.randomised.vaccine.rate, colour: GROUP.b },
        { name: 'Consent, placebo', ...randomised.control, expected: expected?.randomised.control.rate, colour: GROUP.a },
        { name: 'No consent', ...randomised.noConsent, expected: expected?.randomised.noConsent.rate, colour: INK.muted },
      ],
    },
    {
      title: 'Observed controls',
      flow: 'consenting grade 2 vaccinated; grades 1 and 3 as controls',
      colour: OBSERVED_INK,
      verdict: verdict(observed, 'controls'),
      rows: [
        { name: 'Grade 2, consent, vaccine', ...observed.vaccine, expected: expected?.observed.vaccine.rate, colour: GROUP.b },
        { name: 'Grades 1 and 3, controls', ...observed.control, expected: expected?.observed.control.rate, colour: GROUP.a },
        { name: 'Grade 2, no consent', ...observed.noConsent, expected: expected?.observed.noConsent.rate, colour: INK.muted },
      ],
    },
  ];
}

function drawPanels(ctx: CanvasRenderingContext2D, width: number, panels: Panel[], max: number) {
  const step = max <= 90 ? 20 : max <= 200 ? 50 : 100;
  const ticks: number[] = [];
  for (let t = 0; t <= max; t += step) ticks.push(t);
  const plot = makePlot(width, BARS_HEIGHT, [0, max], [0, 1], { left: 14, right: 40, top: 4, bottom: 36 });
  drawAxes(ctx, plot, ticks, [], { xLabel: 'cases of polio per 100,000 children', fmtX: (v) => String(v) });
  panels.forEach((panel, p) => {
    const top = plot.top + p * PANEL_HEIGHT;
    if (p > 0) line(ctx, plot.left, top, plot.left + plot.width, top, INK.axis, 1);
    label(ctx, panel.title, plot.left + 6, top + 14, INK.text, 'left', '600 12px ui-sans-serif, system-ui, sans-serif');
    label(ctx, panel.flow, plot.left + 6, top + 31, INK.dim);
    panel.rows.forEach((row, i) => {
      const y = top + 44 + i * 34;
      label(ctx, `${row.name} · ${count(row.size)} children`, plot.left + 6, y + 8, row.colour === INK.muted ? INK.dim : row.colour);
      const x1 = plot.x(clamp(row.rate, 0, max));
      ctx.fillStyle = row.colour === INK.muted ? INK.muted : withAlpha(row.colour, 0.85);
      ctx.fillRect(plot.left, y + 17, Math.max(1, x1 - plot.left), 11);
      if (row.expected !== undefined) {
        const ex = plot.x(clamp(row.expected, 0, max));
        line(ctx, ex, y + 13, ex, y + 32, INK.truth, 1.5, [3, 3]);
      }
      label(ctx, fixed(row.rate, 0), x1 + 6, y + 23, INK.text);
    });
    label(ctx, panel.verdict, plot.left + 6, top + 44 + 3 * 34 + 12, panel.colour);
  });
}

/** The long-run estimate of each design as the risk ratio varies, everything else held fixed. */
function expectedEstimates(model: PolioModel, riskRatio: number) {
  const t = polioExpected({ ...model, riskRatio });
  return { randomised: efficacyEstimate(t.randomised), observed: efficacyEstimate(t.observed) };
}

export function PolioTrial() {
  const [consentRate, setConsentRate] = useState(POLIO_DEFAULTS.consentRate);
  const [riskRatio, setRiskRatio] = useState(POLIO_DEFAULTS.riskRatio);
  const [efficacy, setEfficacy] = useState(POLIO_DEFAULTS.efficacy);
  const [blind, setBlind] = useState(true);
  const [diagnosticShift, setDiagnosticShift] = useState(POLIO_DEFAULTS.diagnosticShift);
  // the default trial is a typical one: both estimates fall close to their long-run values
  const [seed, setSeed] = useState(19);

  const model = useMemo<PolioModel>(
    () => ({ ...POLIO_DEFAULTS, consentRate, riskRatio, efficacy, blind, diagnosticShift }),
    [consentRate, riskRatio, efficacy, blind, diagnosticShift],
  );
  const expected = useMemo(() => polioExpected(model), [model]);
  const trial = useMemo(() => polioSimulate(mulberry32(seed * 6151 + 3), model), [seed, model]);

  const longRun = { randomised: efficacyEstimate(expected.randomised), observed: efficacyEstimate(expected.observed) };
  const estimate = { randomised: efficacyEstimate(trial.randomised), observed: efficacyEstimate(trial.observed) };
  const observedGap = longRun.observed - efficacy;

  const realRef = useCanvas((ctx, width) => {
    drawPanels(ctx, width, panelsFor(POLIO_1954.randomised, POLIO_1954.observed), 80);
  }, []);

  const modelRef = useCanvas(
    (ctx, width) => {
      const rates = [...Object.values(expected.randomised), ...Object.values(expected.observed)].map((g) => g.rate);
      const max = Math.max(60, Math.ceil((Math.max(...rates) * 1.2) / 20) * 20);
      drawPanels(ctx, width, panelsFor(trial.randomised, trial.observed, expected, efficacy), max);
    },
    [trial, expected, efficacy],
  );

  const curveRef = useCanvas(
    (ctx, width) => {
      const plot = makePlot(width, CURVE_HEIGHT, RISK_RANGE, [-0.5, 1], { left: 50, right: 16, top: 16, bottom: 40 });
      drawAxes(ctx, plot, [0.5, 1, 1.5, 2, 2.5, 3], [-0.5, 0, 0.5, 1], {
        xLabel: 'polio risk in consenting families ÷ risk in the rest',
        yLabel: 'estimated efficacy',
        fmtX: (v) => `${fixed(v, 1)}×`,
        fmtY: (v) => percent(v, 0),
      });
      const now = plot.x(riskRatio);
      line(ctx, now, plot.top, now, plot.top + plot.height, INK.axis, 1);
      line(ctx, plot.left, plot.y(efficacy), plot.left + plot.width, plot.y(efficacy), INK.truth, 1.5, DASH);
      const clampY = (v: number) => clamp(v, -0.5, 1);
      drawCurve(ctx, plot, curvePoints((r) => clampY(expectedEstimates(model, r).observed), RISK_RANGE[0], RISK_RANGE[1]), OBSERVED_INK, 2.5);
      drawCurve(ctx, plot, curvePoints((r) => clampY(expectedEstimates(model, r).randomised), RISK_RANGE[0], RISK_RANGE[1]), RANDOMISED_INK, 2.5);
      disc(ctx, now, plot.y(clampY(estimate.observed)), 5.5, OBSERVED_INK);
      disc(ctx, now, plot.y(clampY(estimate.randomised)), 5.5, RANDOMISED_INK);
      label(ctx, `true efficacy ${percent(efficacy, 0)}`, plot.left + plot.width - 6, plot.y(efficacy) - 10, INK.truth, 'right');
      const atRight = expectedEstimates(model, RISK_RANGE[1]);
      label(ctx, 'observed controls', plot.left + plot.width - 6, plot.y(clampY(atRight.observed)) + 13, OBSERVED_INK, 'right');
      if (!blind) {
        label(ctx, 'randomised, unblinded', plot.left + 8, plot.y(clampY(atRight.randomised)) - 10, RANDOMISED_INK);
      } else {
        label(ctx, 'randomised and blind: on the truth', plot.left + 8, plot.y(efficacy) + 12, RANDOMISED_INK);
      }
    },
    [model, riskRatio, efficacy, blind, estimate.observed, estimate.randomised],
  );

  const real = {
    randomised: 1 - POLIO_1954.randomised.vaccine.rate / POLIO_1954.randomised.control.rate,
    observed: 1 - POLIO_1954.observed.vaccine.rate / POLIO_1954.observed.control.rate,
  };

  return (
    <DemoFrame>
      <canvas
        ref={realRef}
        className="block w-full"
        style={{ height: BARS_HEIGHT }}
        role="img"
        aria-label="Published polio rates per 100,000 in the 1954 trial. Randomised design: vaccine 28, placebo 71, no consent 46. Observed-control design: grade 2 vaccinated 25, grades 1 and 3 controls 54, grade 2 no consent 44."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={percent(real.randomised, 0)} label="fewer cases with the vaccine, randomised design (28 against 71)" tone="amber" />
          <DemoStat value={percent(real.observed, 0)} label="fewer cases with the vaccine, observed-control design (25 against 54)" tone="violet" />
          <DemoStat value="71" label="rate among children who consented and got the placebo" tone="cyan" />
          <DemoStat value="46" label="rate among children whose parents refused: lower, with no injection at all" />
        </div>
        <DemoCallout>
          These are the published 1954 figures. Look at the two unvaccinated groups in the randomised design: children
          whose parents refused had <em>less</em> polio (46) than children who consented and received the placebo (71).
          Consenting families were different to begin with. In the observed-control design, the controls are every
          first- and third-grader, a mixture of both kinds of family, while the vaccinated children all come from
          families who consented. That comparison is not like with like, and it makes the vaccine look weaker.
        </DemoCallout>
      </DemoControls>

      <canvas
        ref={modelRef}
        className="block w-full border-t"
        style={{ height: BARS_HEIGHT }}
        role="img"
        aria-label={`A simulated trial run as both designs. True efficacy ${percent(efficacy, 0)}. The randomised comparison estimates ${percent(estimate.randomised, 0)} and the observed-control comparison ${percent(estimate.observed, 0)}.`}
      />
      <canvas
        ref={curveRef}
        className="block w-full border-t"
        style={{ height: CURVE_HEIGHT }}
        role="img"
        aria-label={`Long-run estimate of efficacy from each design as the risk in consenting families varies. At ${fixed(riskRatio, 2)} times the risk, the observed-control design gives ${percent(longRun.observed, 0)} and the randomised design ${percent(longRun.randomised, 0)}; the truth is ${percent(efficacy, 0)}.`}
      />
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Risk in consenting families relative to the rest"
            value={riskRatio}
            displayValue={`${fixed(riskRatio, 2)}×`}
            min={RISK_RANGE[0]}
            max={RISK_RANGE[1]}
            step={0.05}
            onValueChange={setRiskRatio}
          />
          <LabeledSlider
            label="Share of parents who consent"
            value={consentRate}
            displayValue={percent(consentRate, 0)}
            min={0.2}
            max={0.95}
            step={0.05}
            onValueChange={setConsentRate}
          />
          <LabeledSlider
            label="True efficacy of the vaccine"
            value={efficacy}
            displayValue={percent(efficacy, 0)}
            min={0}
            max={0.9}
            step={0.05}
            onValueChange={setEfficacy}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={!blind} onPressedChange={(on) => setBlind(!on)} tone="rose">
            Remove the blinding from the randomised trial
          </ToggleButton>
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>
            Run the trial again
          </ActionButton>
          <ActionButton
            onClick={() => {
              setConsentRate(POLIO_DEFAULTS.consentRate);
              setRiskRatio(POLIO_DEFAULTS.riskRatio);
              setEfficacy(POLIO_DEFAULTS.efficacy);
              setBlind(true);
              setDiagnosticShift(POLIO_DEFAULTS.diagnosticShift);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <LabeledSlider
          label="Without blinding: share of diagnoses that shift with what the doctor knows"
          value={diagnosticShift}
          displayValue={blind ? 'blind: no shift' : percent(diagnosticShift, 0)}
          min={0}
          max={0.3}
          step={0.01}
          disabled={blind}
          tone="rose"
          onValueChange={setDiagnosticShift}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={percent(efficacy, 0)} label="true efficacy in this simulated world" />
          <DemoStat
            value={percent(estimate.randomised, 0)}
            label={`randomised estimate in this trial (long-run ${percent(longRun.randomised, 0)})`}
            tone="amber"
            alarming={!blind && Math.abs(longRun.randomised - efficacy) > 0.02}
          />
          <DemoStat
            value={percent(estimate.observed, 0)}
            label={`observed-control estimate in this trial (long-run ${percent(longRun.observed, 0)})`}
            tone="violet"
          />
          <DemoStat
            value={`${observedGap > 0.0005 ? '+' : ''}${fixed(100 * observedGap, 0)} points`}
            label="long-run error of the observed-control design"
            tone="violet"
            alarming={Math.abs(observedGap) > 0.02}
          />
        </div>

        <DemoCallout tone={Math.abs(observedGap) > 0.02 || !blind ? 'rose' : 'emerald'}>
          {Math.abs(riskRatio - 1) < 0.025 ? (
            <>
              Consent now has nothing to do with risk, so the first- and third-graders are a fair comparison group and
              the two designs agree, apart from chance. The observed-control design is only safe when this is true, and
              nothing in its own data can check it.
            </>
          ) : riskRatio > 1 ? (
            <>
              Children of consenting families are at {fixed(riskRatio, 2)} times the risk. The controls in the
              observed-control design are {percent(consentRate, 0)} such children and {percent(1 - consentRate, 0)}{' '}
              lower-risk children, so they would have had less polio than the vaccinated group even with no vaccine. The
              comparison credits the vaccine with {percent(longRun.observed, 0)} when the truth is{' '}
              {percent(efficacy, 0)}. The randomised design compares consenters with consenters and is untouched.
            </>
          ) : (
            <>
              Now consenting families are at lower risk ({fixed(riskRatio, 2)} times). The vaccinated group would have
              had less polio than the controls anyway, and the observed-control comparison hands that head start to the
              vaccine: {percent(longRun.observed, 0)} against a truth of {percent(efficacy, 0)}. The bias can run in
              either direction, and the data alone do not say which.
            </>
          )}
          {!blind && (
            <>
              {' '}
              With the blinding removed, a borderline case is a little less likely to be called polio in a child known
              to be vaccinated and a little more likely in one known not to be. A shift of{' '}
              {percent(diagnosticShift, 0)} moves the randomised estimate from {percent(efficacy, 0)} to{' '}
              {percent(longRun.randomised, 0)}
              {efficacy === 0 ? ': a vaccine that does nothing appears to work' : ''}. Randomising did not prevent
              this; only the placebo and the double blind do.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          The top chart shows the published 1954 rates, rounded as in Freedman, Pisani and Purves. Everything below it
          is a simulation built to show the direction of the bias, not a reconstruction of 1954. Orange bars are
          vaccinated children, sky bars the comparison group, grey bars children without consent; each bar is one
          simulated trial and the dashed tick is its long-run rate. In the lower chart the dashed line is the true
          efficacy, the amber curve the long-run estimate of the randomised design, the violet curve that of the
          observed-control design, and the dots are the simulated trial shown above. The diagnostic shift is applied
          only to the randomised trial; the observed-control design had no placebo and could not be blind in any case.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
