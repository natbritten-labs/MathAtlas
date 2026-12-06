'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { autopilotRate, fedScore, initialFedState, stepFed, type FedGameSettings, type FedGameState, type Scenario } from '@/lib/macroeconomics/credibility';
import { fmt, intLabel, signed } from '../shared/chart';
import { TimeChart } from '../shared/TimeChart';

/**
 * Run the Fed for five years. Each quarter, set the policy rate and step
 * forward. Shocks arrive according to the scenario; the public's
 * expectations blend the 2% target with recent inflation, weighted by how
 * much it believes the target, and that belief rises or drains with the
 * record. The autopilot (a Taylor rule) plays the same scenario for
 * comparison.
 */

const QUARTERS = 20;
const SETTINGS = { target: 2, rStar: 1 };
const SCENARIOS: { value: Scenario; label: string; brief: string }[] = [
  { value: 'oil', label: 'Oil shock', brief: 'An oil price spike will push inflation up for a year while denting demand.' },
  { value: 'slump', label: 'Demand slump', brief: 'A financial shock is about to hit spending hard for a year and a half.' },
  { value: 'overheating', label: 'Overheating', brief: 'A spending boom is coming: demand will run hot for a year and a half.' },
  { value: 'calm', label: 'Calm seas', brief: 'No shocks. Can you resist fiddling?' },
];

function playAutopilot(settings: FedGameSettings): FedGameState[] {
  const h = [initialFedState(settings)];
  for (let q = 0; q < QUARTERS; q++) h.push(stepFed(h[h.length - 1], settings, autopilotRate(h[h.length - 1], settings)));
  return h;
}

export function RunTheFed() {
  const [scenario, setScenario] = useState<Scenario>('oil');
  const settings: FedGameSettings = { ...SETTINGS, scenario };
  const [history, setHistory] = useState<FedGameState[]>(() => [initialFedState({ ...SETTINGS, scenario: 'oil' })]);
  const [rate, setRate] = useState(SETTINGS.rStar + SETTINGS.target);
  const auto = useMemo(() => playAutopilot({ ...SETTINGS, scenario }), [scenario]);

  const now = history[history.length - 1];
  const done = now.quarter >= QUARTERS;
  const score = fedScore(history, SETTINGS.target);
  const autoScore = fedScore(auto.slice(0, history.length), SETTINGS.target);
  const finalAuto = fedScore(auto, SETTINGS.target);
  const brief = SCENARIOS.find((s) => s.value === scenario)!.brief;

  const reset = (s: Scenario) => {
    setScenario(s);
    setHistory([initialFedState({ ...SETTINGS, scenario: s })]);
    setRate(SETTINGS.rStar + SETTINGS.target);
  };
  const step = (r: number) => {
    if (done) return;
    setHistory((h) => [...h, stepFed(h[h.length - 1], settings, r)]);
  };

  const q = (k: number) => k / 4;
  const lines = [
    { pts: history.map((h, k) => [q(k), h.pi] as [number, number]), color: ECON.inflation, label: 'inflation', width: 2.4 },
    { pts: history.map((h, k) => [q(k), h.gap] as [number, number]), color: ECON.output, label: 'output gap', width: 2.4 },
    { pts: history.map((h, k) => [q(k), h.rate] as [number, number]), color: ECON.rate, label: 'your rate', width: 2 },
    { pts: history.map((h, k) => [q(k), h.expected] as [number, number]), color: ECON.counterfactual, label: 'expected inflation', dash: [5, 4] },
    { pts: auto.slice(0, history.length).map((h, k) => [q(k), h.pi] as [number, number]), color: 'rgba(251,113,133,0.35)', label: 'autopilot inflation', width: 1 },
  ];
  const all = history.flatMap((h) => [h.pi, h.gap, h.rate]);
  const lo = Math.min(-4, Math.floor(Math.min(...all)) - 1);
  const hi = Math.max(8, Math.ceil(Math.max(...all)) + 1);

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[0, QUARTERS / 4]}
        yRange={[lo, hi]}
        xLabel="Years in office"
        yLabel="Percent"
        xFormat={intLabel}
        recessions={false}
        hLines={[{ y: SETTINGS.target, color: 'rgba(251,113,133,0.4)', label: 'target 2%' }]}
        hoverLabel={(x) => `quarter ${Math.round(x * 4)}`}
        height={300}
        ariaLabel={`Your record after ${now.quarter} quarters: inflation ${fmt(now.pi, 1)}%, output gap ${fmt(now.gap, 1)}%.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={`${fmt(now.pi, 1)}%`} label="inflation" tone="rose" alarming={Math.abs(now.pi - 2) > 2} />
          <DemoStat value={`${signed(now.gap, 1)}%`} label="output gap" tone="teal" alarming={now.gap < -3} />
          <DemoStat value={`${fmt(now.credibility * 100, 0)}%`} label="credibility" tone={now.credibility > 0.6 ? 'emerald' : 'rose'} />
          <DemoStat value={`${fmt(now.quarter, 0)} / ${QUARTERS}`} label="quarters played" />
          <DemoStat value={`${fmt(score, 2)} vs ${fmt(autoScore, 2)}`} label="your loss vs autopilot (lower wins)" tone={score <= autoScore ? 'emerald' : 'amber'} />
        </div>
        <DemoCallout>
          {now.quarter === 0
            ? `${brief} Set the rate for the first quarter and press Next quarter. The neutral rate is ${fmt(SETTINGS.rStar + SETTINGS.target, 0)}% nominal (1% real plus the 2% target).`
            : done
              ? `Five years done. Your average loss was ${fmt(score, 2)}; the Taylor-rule autopilot scored ${fmt(finalAuto, 2)}. ${score <= finalAuto ? 'You beat the rule.' : 'The rule beat you.'} You ended with ${fmt(now.credibility * 100, 0)}% credibility${now.credibility < 0.5 ? ': the public no longer trusts the target, so every shock now feeds straight into expectations' : ''}.`
              : now.credibility < 0.5
                ? `Credibility is down to ${fmt(now.credibility * 100, 0)}%. The public now expects ${fmt(now.expected, 1)}% inflation because it has seen inflation stray, and expectations feed into prices. To win back trust you need a stretch near target, which may take a high rate and a weak economy: the Volcker bargain.`
                : now.pi > 3
                  ? `Inflation is ${fmt(now.pi, 1)}%. A real rate (your rate minus expected inflation, ${fmt(now.rate - now.expected, 1)}%) ${now.rate - now.expected > 1 ? 'above' : 'at or below'} the neutral 1% ${now.rate - now.expected > 1 ? 'is cooling demand' : 'will not cool demand'}. Waiting risks losing credibility.`
                  : now.gap < -1.5
                    ? `Output is ${fmt(-now.gap, 1)}% below potential and inflation is ${fmt(now.pi, 1)}%. Cutting the real rate below 1% supports demand; with credibility at ${fmt(now.credibility * 100, 0)}%, expectations stay near target.`
                    : `Inflation ${fmt(now.pi, 1)}%, gap ${signed(now.gap, 1)}%, credibility ${fmt(now.credibility * 100, 0)}%. The autopilot would set ${fmt(autopilotRate(now, settings), 2)}% now.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-[2fr_auto_auto] sm:items-end">
          <LabeledSlider label="Policy rate for next quarter" value={rate} displayValue={`${fmt(rate, 2)}%`} min={0} max={15} step={0.25} onValueChange={setRate} tone="violet" disabled={done} />
          <ActionButton primary onClick={() => step(rate)} disabled={done}>
            Next quarter
          </ActionButton>
          <ActionButton
            onClick={() => {
              const r = Math.round(autopilotRate(now, settings) * 4) / 4;
              setRate(Math.min(15, r));
              step(r);
            }}
            disabled={done}
          >
            Let the rule decide
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <OptionGroup aria-label="Scenario" value={scenario} onValueChange={reset} options={SCENARIOS.map((s) => ({ value: s.value, label: s.label }))} />
          <ActionButton onClick={() => reset(scenario)}>Start again</ActionButton>
        </div>
        <DemoNote>
          Each quarter: gap = 0.8 × last gap − 0.35 × (rate − expected inflation − 1%) + demand shock; inflation = expected + 0.25 ×
          gap + supply shock; expected inflation = credibility × 2% + (1 − credibility) × inflation. Credibility rises while inflation
          stays within a point of target and drains when it strays. Loss = (inflation − 2)² + gap², averaged over quarters.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
