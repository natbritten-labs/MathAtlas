'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { REAL_GDP_Q } from '@/lib/macroeconomics/data/national-accounts';
import { UNEMPLOYMENT_M } from '@/lib/macroeconomics/data/labour';
import { SAHM_RELEASE_MONTHS, sahmIndicator, sahmSignalDates, scoreSignals, triggers, twoQuarterSignalDates } from '@/lib/macroeconomics/cycles';
import { endYear, formatDate } from '@/lib/macroeconomics/series';
import { fmt } from '../shared/chart';
import { TimeChart, seriesPts } from '../shared/TimeChart';

/**
 * Two rules of thumb for calling a recession, tested against the NBER's
 * dates. The Sahm rule fires when the three-month average unemployment rate
 * rises a set amount above its low of the past year; the folk rule waits for
 * two consecutive quarters of falling real GDP. Move the Sahm threshold and
 * the start of the test period and compare hits, misses, false alarms and
 * how late each rule speaks.
 */

const SAHM = sahmIndicator(UNEMPLOYMENT_M);
const TWO_Q = twoQuarterSignalDates(REAL_GDP_Q);
const END = endYear(UNEMPLOYMENT_M);

export function RecessionRules() {
  const [threshold, setThreshold] = useState(0.5);
  const [from, setFrom] = useState(1950);

  const signals = useMemo(() => sahmSignalDates(triggers(SAHM, threshold)), [threshold]);
  const sahmScore = scoreSignals(signals, from, END);
  const twoQScore = scoreSignals(TWO_Q, from, END);
  const recent = signals.filter((s) => s > 2023);

  const lines = useMemo(() => [{ pts: seriesPts(SAHM, from, END), color: ECON.unemployment, label: 'Sahm indicator (points)' }], [from]);
  const vLines = useMemo(
    () => [
      ...signals.filter((s) => s >= from).map((s) => ({ x: s, color: ECON.inflation })),
      ...TWO_Q.filter((s) => s >= from).map((s) => ({ x: s, color: ECON.demand })),
    ],
    [signals, from]
  );

  return (
    <DemoFrame>
      <TimeChart
        lines={lines}
        xRange={[from, END]}
        yRange={[-0.5, 4]}
        yLabel="Points above 12-month low"
        hLines={[{ y: threshold, color: ECON.inflation, label: `threshold ${fmt(threshold, 2)}` }]}
        vLines={vLines}
        hoverLabel={(x) => formatDate(Math.floor(x * 12) / 12, 12)}
        digits={2}
        height={290}
        ariaLabel="The Sahm recession indicator with its trigger dates and two-quarter rule dates against NBER recessions."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${sahmScore.caught} of ${sahmScore.caught + sahmScore.missed}`} label="recessions the Sahm rule caught" tone="rose" />
          <DemoStat value={`${sahmScore.falseAlarms}`} label="Sahm false alarms" alarming={sahmScore.falseAlarms > 2} />
          <DemoStat value={`${twoQScore.caught} of ${twoQScore.caught + twoQScore.missed}`} label="caught by two negative quarters" tone="cyan" />
          <DemoStat value={`${fmt(sahmScore.meanLagMonths, 1)} vs ${fmt(twoQScore.meanLagMonths, 1)}`} label="months after the peak each signals" />
        </div>
        <DemoCallout>
          {threshold < 0.35
            ? `At ${fmt(threshold, 2)} points the rule is jumpy: ${sahmScore.falseAlarms} false alarms, because unemployment wobbles by a few tenths for no reason.`
            : threshold > 0.8
              ? `At ${fmt(threshold, 2)} points the rule waits too long: ${sahmScore.missed ? `it misses ${sahmScore.missed} recession${sahmScore.missed === 1 ? '' : 's'}, and` : 'it never cries wolf, but'} it speaks ${fmt(sahmScore.meanLagMonths, 1)} months after the peak on average, when the damage is done.`
              : `At ${fmt(threshold, 2)} points the Sahm rule catches ${sahmScore.caught} of ${sahmScore.caught + sahmScore.missed} recessions, typically ${fmt(sahmScore.meanLagMonths, 1)} months after they begin, while the two-quarter rule misses ${twoQScore.missed}.${recent.length ? ` It fired with the ${formatDate(recent[0] - SAHM_RELEASE_MONTHS / 12, 12)} jobs report without a recession following (as of late 2026): a warning that rules of thumb can break.` : ''}`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Sahm threshold" value={threshold} displayValue={`${fmt(threshold, 2)} points`} min={0.2} max={1.2} step={0.05} onValueChange={setThreshold} tone="rose" />
          <LabeledSlider label="Test from" value={from} min={1950} max={2000} step={1} onValueChange={setFrom} />
        </div>
        <DemoNote>
          Lines mark when each signal could first be seen: rose for a Sahm trigger, with that month’s jobs report early the next
          month; blue for two falling quarters of real GDP (current BEA vintage), with the advance estimate about a month after
          the second quarter ends. A signal counts if it comes between an NBER peak and a year after the trough. Indicator computed here from
          BLS UNRATE, following Claudia Sahm (2019).
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
