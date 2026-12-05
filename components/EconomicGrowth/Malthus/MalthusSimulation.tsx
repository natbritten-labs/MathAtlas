'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import {
  DEFAULT_MALTHUS,
  equilibriumIncome,
  equilibriumState,
  incomeAt,
  movingEquilibriumIncome,
  PLAGUE_SURVIVORS,
  POPULATION_CAP,
  step,
  type MalthusParams,
  type MalthusState,
} from '@/lib/economic-growth/malthus';
import { ECON, PART, TINY_FONT, drawScreenText, frame, line, money, vMarker } from '../shared/chart';
import { MathText } from '@/components/shared/MathText';

/**
 * The Malthusian economy running year by year. Send a plague or a new crop
 * and watch income jump and then drift back as population responds; turn up
 * the rate of technological progress and see how little of it shows up as
 * higher income.
 */

const HEIGHT = 380;
const WINDOW = 500;
const YEARS_PER_SECOND = 40;

interface Row {
  year: number;
  income: number;
  pop: number;
}
interface Event {
  year: number;
  label: string;
}

export function MalthusSimulation() {
  const [techGrowth, setTechGrowth] = useState(0);
  const [landShare, setLandShare] = useState(DEFAULT_MALTHUS.landShare);
  const [running, setRunning] = useState(true);
  const params: MalthusParams = { ...DEFAULT_MALTHUS, landShare, techGrowth: techGrowth / 100 };
  const paramsRef = useRef(params);
  paramsRef.current = params;
  const stateRef = useRef<MalthusState>(equilibriumState(DEFAULT_MALTHUS, 0));
  const rowsRef = useRef<Row[]>([]);
  const eventsRef = useRef<Event[]>([]);
  const carry = useRef(0);
  const [, setTick] = useState(0);
  const [lastEvent, setLastEvent] = useState<Event | null>(null);

  const record = () => {
    const s = stateRef.current;
    rowsRef.current.push({ year: s.year, income: incomeAt(paramsRef.current, s.tech, s.pop), pop: s.pop });
    if (rowsRef.current.length > WINDOW + 1) rowsRef.current.shift();
  };
  if (rowsRef.current.length === 0) record();

  useAnimationFrame((dt) => {
    carry.current += dt * YEARS_PER_SECOND;
    const n = Math.floor(carry.current);
    if (n <= 0) return;
    carry.current -= n;
    for (let i = 0; i < n; i++) {
      stateRef.current = step(paramsRef.current, stateRef.current);
      record();
    }
    // stop before numbers grow absurd under sustained progress
    if (stateRef.current.pop > POPULATION_CAP) setRunning(false);
    setTick((t) => t + 1);
  }, running);

  const shock = (kind: 'plague' | 'crop') => {
    const s = stateRef.current;
    stateRef.current = kind === 'plague' ? { ...s, pop: s.pop * PLAGUE_SURVIVORS } : { ...s, tech: s.tech * 1.3 };
    const ev = { year: s.year, label: kind === 'plague' ? 'plague' : 'new crop' };
    eventsRef.current = [...eventsRef.current.filter((e) => e.year > s.year - WINDOW), ev];
    setLastEvent(ev);
    record();
    setTick((t) => t + 1);
  };

  const reset = () => {
    stateRef.current = equilibriumState({ ...paramsRef.current, tech: 1 }, 0);
    rowsRef.current = [];
    eventsRef.current = [];
    setLastEvent(null);
    record();
    setTick((t) => t + 1);
  };

  const rows = rowsRef.current;
  const last = rows[rows.length - 1];
  const first = rows[0];

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const half = height / 2;
      const x0 = first.year;
      const x1 = Math.max(first.year + WINDOW, last.year);
      const incomes = rows.map((r) => r.income);
      const iMax = Math.max(2000, ...incomes) * 1.1;
      const top = frame(ctx, width, height, {
        xMin: x0,
        xMax: x1,
        yMin: 0,
        yMax: iMax,
        size: [width, half],
        xFormat: () => '',
        yFormat: money,
        yLabel: 'income per person',
        pad: [26, 14, 8, 52],
      });
      line(ctx, top, [[x0, equilibriumIncome(params)], [x1, equilibriumIncome(params)]], ECON.muted, { width: 1, dash: [3, 4] });
      line(ctx, top, rows.map((r) => [r.year, r.income]), PART.income, { width: 2.2 });
      const pops = rows.map((r) => r.pop);
      const pMax = Math.max(1.5, ...pops) * 1.1;
      const bottom = frame(ctx, width, height, {
        xMin: x0,
        xMax: x1,
        yMin: 0,
        yMax: pMax,
        origin: [0, half],
        size: [width, half],
        noClear: true,
        xFormat: (v) => `yr ${Math.round(v)}`,
        yFormat: (v) => v.toFixed(pMax > 10 ? 0 : 1),
        yLabel: 'population (illustrative units)',
        pad: [22, 14, 30, 52],
      });
      line(ctx, bottom, rows.map((r) => [r.year, r.pop]), PART.population, { width: 2.2 });
      for (const e of eventsRef.current) {
        vMarker(ctx, top, e.year, e.label, e.label === 'plague' ? '#f43f5e' : '#34d399');
        vMarker(ctx, bottom, e.year, '', e.label === 'plague' ? '#f43f5e' : '#34d399');
      }
      drawScreenText(ctx, `${money(last.income)}`, top.right - 4, top.Y(last.income) - 4, { color: PART.income, align: 'right', baseline: 'bottom', font: TINY_FONT });
    },
    [rows.length, last.year, last.income, landShare, techGrowth]
  );

  const eq0 = equilibriumIncome(params);
  const eq = techGrowth > 0 ? movingEquilibriumIncome(params) : eq0;
  const popGrowth = rows.length > 50 ? Math.log(last.pop / rows[rows.length - 51].pop) / 50 : 0;
  const since = lastEvent ? last.year - lastEvent.year : null;

  let verdict: React.ReactNode;
  if (techGrowth > 0) {
    verdict = (
      <>
        Technology is improving {techGrowth.toFixed(2)}% a year,{' '}
        {techGrowth <= 0.2 ? 'about the pace of medieval and early-modern Europe' : 'far faster than any pre-industrial economy managed'}. Population keeps up by growing
        about {(techGrowth / landShare).toFixed(2)}% a year (the rate of progress divided by land’s share), and income settles{' '}
        {eq < 1.25 * eq0 ? 'only slightly above subsistence' : `at ${(eq / eq0).toFixed(1)} times the no-progress level`}, at about {money(eq)}. Faster progress mostly buys a faster-growing population.
      </>
    );
  } else if (lastEvent && since != null && since < 150) {
    verdict =
      lastEvent.label === 'plague' ? (
        <>
          The plague killed a third of the people. With the same land shared among fewer, income jumped; {since} years on it is {money(last.income)}{' '}
          and sliding back as births outrun deaths. Malthusian prosperity lasts only until population recovers.
        </>
      ) : (
        <>
          A new crop raised output by 30%. Income jumped, people married earlier and died less, and {since} years on, population has grown and income
          is drifting back to {money(eq)}. The gain ends up as more people.
        </>
      );
  } else {
    verdict = <>Income sits at the level where births equal deaths, {money(eq)}. Send a plague or a new crop, or set technology improving, and watch what lasts.</>;
  }

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Malthusian simulation, year ${last.year}: income ${money(last.income)}, population ${last.pop.toFixed(2)}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${last.year}`} label="year" />
          <DemoStat value={money(last.income)} label="income per person" tone="amber" />
          <DemoStat value={last.pop.toFixed(2)} label="population" tone="cyan" />
          <DemoStat value={`${(popGrowth * 100).toFixed(2)}%`} label="population growth, last 50 years" />
        </div>
        <DemoCallout>{verdict}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              // after the population cap stopped the run, start again from the beginning rather than stalling
              if (!running && stateRef.current.pop > POPULATION_CAP) reset();
              setRunning((r) => !r);
            }}
          >
            {running ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton tone="rose" onClick={() => shock('plague')}>Plague (a third die)</ActionButton>
          <ActionButton onClick={() => shock('crop')}>New crop (+30% output)</ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Technological progress" value={techGrowth} displayValue={`${techGrowth.toFixed(2)}% a year`} min={0} max={1} step={0.05} onValueChange={setTechGrowth} />
          <LabeledSlider label="Land’s share of output, β" value={landShare} displayValue={landShare.toFixed(2)} min={0.2} max={0.6} step={0.05} onValueChange={setLandShare} />
        </div>
        <DemoNote>
          The same model as above, stepped one year at a time: population grows at (births − deaths)/1,000, and income is <MathText>{'A·(land / N)^β'}</MathText>. The dashed line
          is the income where births equal deaths with no progress.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
