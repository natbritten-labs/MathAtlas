'use client';

import { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ECON } from '@/components/shared/economicsPalette';
import { quantityWindow, quantityWindows, quantityYears } from '@/lib/macroeconomics/inflation';
import { fmt, signed } from '../shared/chart';
import { ScatterChart, decadeColor } from '../shared/ScatterChart';

/**
 * MV = PY, term by term. Pick any span of years and see the average growth
 * of money, velocity, prices and real output, which always balance. Then
 * step back: across consecutive windows, does faster money growth (beyond
 * output growth) line up with faster inflation?
 */

const { first: FIRST, last: LAST } = quantityYears();

const BARS = [
  { key: 'money', label: 'money (M2)', color: ECON.money },
  { key: 'velocity', label: 'velocity', color: ECON.rate },
  { key: 'prices', label: 'prices (deflator)', color: ECON.inflation },
  { key: 'output', label: 'real output', color: ECON.output },
] as const;

export function QuantityTheory() {
  const [from, setFrom] = useState(1970);
  const [to, setTo] = useState(1980);
  const [length, setLength] = useState(5);
  const a = Math.min(from, to - 1);
  const w = quantityWindow(a, to);
  const windows = useMemo(() => quantityWindows(length), [length]);

  const points = windows.map((x) => ({
    x: x.money - x.output,
    y: x.prices,
    color: decadeColor(x.from),
    label: `${x.from}–${x.to}: money − output ${fmt(x.money - x.output, 1)}%, inflation ${fmt(x.prices, 1)}%`,
    tag: `${x.from}`,
    highlight: x.from <= a && x.to >= to,
  }));
  const xs = points.map((p) => p.x);
  const lo = Math.min(-4, ...xs) - 1;
  const hi = Math.max(10, ...xs) + 1;
  const scale = Math.max(...BARS.map((b) => Math.abs(w[b.key])), 1);
  const lhs = (1 + w.money / 100) * (1 + w.velocity / 100);
  const rhs = (1 + w.prices / 100) * (1 + w.output / 100);

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-3 p-4">
          <div className="text-xs text-muted-foreground">
            Average growth a year, {a}–{to}
          </div>
          {BARS.map((b) => (
            <div key={b.key}>
              <div className="mb-1 flex justify-between text-xs">
                <span style={{ color: b.color }}>{b.label}</span>
                <span className="font-mono tabular-nums">{signed(w[b.key], 1)}%</span>
              </div>
              <div className="relative h-3 rounded bg-white/5">
                <div className="absolute top-0 h-3 w-px bg-white/30" style={{ left: '50%' }} />
                <div
                  className="absolute top-0 h-3 rounded"
                  style={{
                    background: b.color,
                    left: w[b.key] >= 0 ? '50%' : `${50 - (50 * Math.abs(w[b.key])) / scale}%`,
                    width: `${(50 * Math.abs(w[b.key])) / scale}%`,
                  }}
                />
              </div>
            </div>
          ))}
          <div className="rounded border border-white/10 p-2 font-mono text-xs tabular-nums text-muted-foreground">
            (1 + m)(1 + v) = {fmt(lhs, 4)}
            <br />
            (1 + p)(1 + y) = {fmt(rhs, 4)}
          </div>
        </div>
        <div className="border-t md:border-l md:border-t-0">
          <ScatterChart
            points={points}
            lines={[{ slope: 1, intercept: 0, color: ECON.counterfactual, label: 'inflation = money − output growth', dash: [5, 4], from: lo, to: hi }]}
            xRange={[lo, hi]}
            yRange={[-1, 11]}
            xLabel={`Money growth minus output growth, ${length}-year windows (%)`}
            yLabel="Inflation (%)"
            legend="left"
            height={300}
            onPick={(i) => {
              setFrom(windows[i].from);
              setTo(windows[i].to);
            }}
            ariaLabel="Money growth minus output growth against inflation, by window of years."
          />
        </div>
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(w.money, 1)}%`} label="money growth" tone="emerald" />
          <DemoStat value={`${fmt(w.prices, 1)}%`} label="inflation" tone="rose" />
          <DemoStat value={`${signed(w.velocity, 1)}%`} label="velocity" tone="violet" />
          <DemoStat value={`${fmt(w.output, 1)}%`} label="real growth" tone="teal" />
        </div>
        <DemoCallout>
          {Math.abs(w.velocity) < 1
            ? `From ${a} to ${to} velocity was roughly stable, so the quantity theory works: money grew ${fmt(w.money, 1)}% a year, output ${fmt(w.output, 1)}%, and prices took up most of the difference at ${fmt(w.prices, 1)}%.`
            : w.velocity < 0
              ? `Velocity fell ${fmt(-w.velocity, 1)}% a year from ${a} to ${to}: people held on to the extra money instead of spending it, so money growth of ${fmt(w.money, 1)}% produced inflation of only ${fmt(w.prices, 1)}%. ${to > 2009 ? 'After 2008 and again in 2020, with interest rates near zero, holding money cost nothing.' : ''}`
              : `Velocity rose ${fmt(w.velocity, 1)}% a year from ${a} to ${to}, so prices rose faster than money alone would suggest. ${a < 1990 ? 'High interest rates made holding money costly, and new accounts let people economise on it.' : ''}`}{' '}
          The identity always balances; the theory’s bet is that velocity stays put.
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="From" value={from} min={FIRST} max={LAST - 1} step={1} onValueChange={setFrom} />
          <LabeledSlider label="To" value={to} min={FIRST + 1} max={LAST} step={1} onValueChange={setTo} />
          <OptionGroup
            aria-label="Window length for the scatter"
            value={length}
            onValueChange={setLength}
            options={[
              { value: 3, label: '3 years' },
              { value: 5, label: '5 years' },
              { value: 10, label: '10 years' },
            ]}
          />
        </div>
        <DemoNote>
          Annual averages. Sources: Federal Reserve Board (M2SL), BEA (GDP, GDPC1, GDPDEF), via FRED. Click a dot to load that
          window.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
