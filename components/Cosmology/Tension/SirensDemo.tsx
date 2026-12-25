'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { gaussians } from '@/lib/cosmology/nbody';
import { combine, siren, type Siren } from '@/lib/cosmology/tension';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, line, Pair, Panel, PlayButtons, Stage, trace, useRunning, useSimLoop } from '../shared/kit';

const LOW = 67.4;
const HIGH = 73.5;
const TRUTHS = [{ value: String(LOW), label: `Truth: ${LOW}` }, { value: String(HIGH), label: `Truth: ${HIGH}` }, { value: '70.4', label: 'Truth: between' }] as const;
const MOST = 400;
/** GW170817, the first: 70 with errors +12 and −8. */
const FIRST = { value: 70, up: 12, down: 8 };
/** Hear neutron stars collide, one after another, and let them decide between the two values. */
export function SirensDemo() {
  const [truth, setTruth] = useState<(typeof TRUTHS)[number]['value']>(String(HIGH));
  const [error, setError] = useState(0.15);
  const [seed, setSeed] = useState(4);
  const [n, setN] = useState(3);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const wait = useRef(0);
  useEffect(() => {
    setN(3);
    wait.current = 0;
  }, [truth, error, seed]);
  const all = useMemo<Siren[]>(() => {
    const normal = gaussians(seed * 97 + 5);
    const pick = gaussians(seed * 31 + 2);
    // Two normal numbers make an even one: exp(−(x² + y²)/2) is uniform.
    return Array.from({ length: MOST }, () => siren(Number(truth), error, normal, () => Math.exp(-(pick() ** 2 + pick() ** 2) / 2)));
  }, [truth, error, seed]);
  useSimLoop((dt) => {
    if (n >= MOST) return setRunning(false);
    wait.current += dt;
    if (wait.current > (n < 12 ? 0.6 : 0.12)) {
      wait.current = 0;
      setN((v) => Math.min(MOST, v + (v > 80 ? 2 : 1)));
    }
  }, running, box);
  const seen = all.slice(0, n);
  const mean = combine(seen);
  const away = (v: number) => (mean.value - v) / mean.error;
  const [low, high] = [Math.abs(away(LOW)), Math.abs(away(HIGH))];
  const need = Math.ceil(((5 * error * 70) / (HIGH - LOW)) ** 2);
  const start = Math.max(0, n - 40);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="One collision at a time">
            <Stage
              label="Hubble constant from each made-up collision, with errors"
              height={(w) => clamp(w * 0.9, 300, 390)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [start, start + 41], y: [30, 130], xTicks: Array.from({ length: 5 }, (_, i) => Math.ceil(start / 10) * 10 + 10 * i).filter((v) => v <= start + 41), yTicks: [40, 60, 80, 100, 120], xName: 'collisions heard and seen', yName: 'km/s per megaparsec', left: 34 });
                c.level(LOW, INK.light, [5, 4], 1.6);
                c.level(HIGH, INK.data, [5, 4], 1.6);
                seen.slice(start).forEach((s, i) => {
                  const newest = start + i === n - 1;
                  c.dot(start + i + 1, s.value, newest ? INK.here : INK.old, newest ? 5 : 3.2, s.error);
                });
              }}
            />
          </Panel>
          <Panel title="All of them together">
            <Stage
              label="Combined result of all collisions so far against the two values in dispute"
              height={(w) => clamp(w * 0.9, 300, 390)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [58, 86], y: [0, 1.12], xTicks: [60, 65, 70, 75, 80, 85], yTicks: [], xName: 'km/s per megaparsec', yName: 'how likely', left: 14 });
                const bell = (m: number, s: number) => trace((x) => Math.exp(-(((x - m) / s) ** 2) / 2), 58, 86, 260);
                c.curve(trace((x) => Math.exp(-(((x - FIRST.value) / (x > FIRST.value ? FIRST.up : FIRST.down)) ** 2) / 2), 58, 86, 120), INK.old, 1.6, [2, 4]);
                c.fill(bell(LOW, 0.5), INK.lightSoft);
                c.fill(bell(HIGH, 0.81), INK.dataSoft);
                const mine = bell(mean.value, mean.error);
                c.fill(mine, INK.modelSoft);
                c.curve(mine, INK.model, 2.6);
                line(ctx, c.X(LOW), c.top, c.X(LOW), c.bottom, INK.light, 1.4, [5, 4]);
                line(ctx, c.X(HIGH), c.top, c.X(HIGH), c.bottom, INK.data, 1.4, [5, 4]);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.light} dashed>young universe: {LOW}</Key>
          <Key colour={INK.data} dashed>ladder: {HIGH}</Key>
          <Key colour={INK.model}>all made-up collisions together</Key>
          <Key colour={INK.old} dashed>the first real one, 2017</Key>
        </Legend>
        <OptionGroup aria-label="True value in the made-up universe" value={truth} onValueChange={setTruth} options={TRUTHS} />
        <LabeledSlider label="Error of a single collision" value={error} min={0.05} max={0.3} step={0.01} displayValue={`${fmt(100 * error, 0)}%`} onValueChange={setError} />
        <PlayButtons running={running} onToggle={() => { if (!running && n >= MOST) setN(3); setRunning(!running); }}>
          <ActionButton onClick={() => setN((v) => Math.min(MOST, v + 50))} disabled={n >= MOST}>50 more</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Another run of luck</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(mean.value, 1)} ± ${fmt(mean.error, 1)}`} label={`from ${n} collisions`} />
          <DemoStat value={`${fmt(low, 1)} σ`} label={`away from ${LOW}`} />
          <DemoStat value={`${fmt(high, 1)} σ`} label={`away from ${HIGH}`} />
          <DemoStat value={need.toLocaleString('en-GB')} label="or more needed to tell them apart by 5σ" />
        </div>
        <Callout>
          {low > 5 && high > 5 ? <>Both values are out by five standard errors. In this universe everybody was wrong.</>
            : low > 5 ? <>Decided: {LOW} is out by more than five standard errors.</>
              : high > 5 ? <>Decided: {HIGH} is out by more than five standard errors.</>
                : low > 3 || high > 3 ? <>One of the values is in trouble, by more than three standard errors. That is not yet proof. Keep listening.</>
                  : <>No decision after {n} collisions. Errors shrink with the square root of the number, so four times as many are needed to halve them.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Made-up collisions, spread evenly out to 650 million light years. Each also has an error from its galaxy’s own motion of some 250 km/s. The widths of the two coloured bells are the published errors of Planck and of the Distance Network.</p>
      </DemoControls>
    </DemoFrame>
  );
}
