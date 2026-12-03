'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { fitZipf, growStep, seededRandom, type GrowthRule } from '@/lib/economics/economic-geography/zipf';
import { SMALL_FONT, TINY_FONT, num } from '../shared/map';
import { logLogFrame } from './logLog';

/**
 * Three imaginary countries, each with 800 towns of equal size, run side by
 * side under different growth rules. Additive growth (every town gains or
 * loses about the same number of people) keeps sizes bunched and the
 * rank–size curve plunges. Proportional growth (Gibrat) fans sizes out
 * for ever, so the curve keeps flattening. Proportional growth with a floor
 * (Gabaix) settles into a straight line: a steady power law.
 */

const HEIGHT = 380;
const N = 800;
const YEARS_PER_SECOND = 60;

const RULES: { rule: GrowthRule; label: string; color: string; tone: 'violet' | 'cyan' | 'amber' }[] = [
  { rule: 'additive', label: 'Additive growth', color: '#a78bfa', tone: 'violet' },
  { rule: 'proportional', label: 'Proportional (Gibrat)', color: '#22d3ee', tone: 'cyan' },
  { rule: 'floor', label: 'Proportional with a floor (Gabaix)', color: '#fbbf24', tone: 'amber' },
];

function fresh() {
  return RULES.map(() => new Array<number>(N).fill(1));
}

export function GrowthRules() {
  const [year, setYear] = useState(0);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState([true, true, true]);
  const towns = useRef(fresh());
  const rand = useRef(seededRandom(1931));
  const carry = useRef(0);

  useAnimationFrame((dt) => {
    carry.current += dt * YEARS_PER_SECOND;
    const steps = Math.floor(carry.current);
    if (!steps) return;
    carry.current -= steps;
    for (let s = 0; s < steps; s++) {
      RULES.forEach((r, i) => growStep(towns.current[i], r.rule, rand.current, r.rule === 'additive' ? 0.08 : 0.15, 0.1));
    }
    setYear((y) => y + steps);
  }, running);

  const fits = towns.current.map((t) => (year ? fitZipf(t, 100).zeta : NaN));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = logLogFrame(ctx, width, height, { maxRank: N, minSize: 0.02, maxSize: 300, sizeLabel: (v) => `${v}×` });
      RULES.forEach((r, i) => {
        if (!shown[i]) return;
        const sorted = [...towns.current[i]].sort((a, b) => b - a);
        ctx.fillStyle = r.color;
        sorted.forEach((s, k) => {
          if (s < 0.02) return;
          ctx.fillRect(f.X(k + 1) - 1.3, f.Y(s) - 1.3, 2.6, 2.6);
        });
      });
      // a slope of −1 for reference
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(f.X(1), f.Y(100));
      ctx.lineTo(f.X(N), f.Y(100 / N));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'dashed: slope −1 (Zipf)', f.X(N), f.Y(100 / N) - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
      drawScreenText(ctx, `year ${year} · size ÷ average`, f.left + 4, f.top - 18, { color: ECON.text, font: SMALL_FONT });
    },
    [year, shown]
  );

  const settledFloor = year > 600;

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Rank–size plots of three simulated countries after ${year} years under additive, proportional and floored proportional growth.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={year} label="years" />
          {RULES.map((r, i) => (
            <DemoStat key={r.rule} value={Number.isFinite(fits[i]) ? num(fits[i], 2) : '—'} label={`ζ fitted, ${r.label.toLowerCase()}`} tone={r.tone} />
          ))}
        </div>
        <DemoCallout>
          {year === 0 ? (
            <>All three countries start with identical towns. Run them and compare the shapes.</>
          ) : settledFloor ? (
            <>
              Violet (additive) is a steep cliff: when everyone gains or loses about the same number of people, no town can run far
              ahead, so there are no giant cities. Cyan (pure Gibrat) keeps fanning out, so its fitted exponent keeps drifting down
              year after year. Only gold settles: proportional growth, held off the floor, gives a stable straight line close to
              Zipf’s slope.
            </>
          ) : (
            <>Watch how differently the three clouds spread. The gold one will stop changing shape; the cyan one never does.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : year ? 'Resume' : 'Run all three'}</ActionButton>
          <ActionButton onClick={() => { towns.current = fresh(); rand.current = seededRandom(1931); setYear(0); }}>Back to year 0</ActionButton>
          {RULES.map((r, i) => (
            <ToggleButton key={r.rule} tone={r.tone} pressed={shown[i]} onPressedChange={(v) => setShown(shown.map((s, k) => (k === i ? v : s)))}>
              {r.label}
            </ToggleButton>
          ))}
        </div>
        <DemoNote>
          Additive: each town gains or loses a normally distributed number of people with spread 8% of the average town, and
          cannot go below zero. Proportional: each grows by a random percentage (spread 15% a year). Floor: as proportional, but
          no town falls below 10% of the average. Exponents fitted to the top 100 towns.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
