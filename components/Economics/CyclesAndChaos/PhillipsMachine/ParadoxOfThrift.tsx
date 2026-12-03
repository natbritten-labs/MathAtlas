'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, panel, series, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { flows, phillipsStep, steadyIncome, type PhillipsParams, type PhillipsState } from '@/lib/economics/cycles-and-chaos/phillips-machine';
import { SAVING_WATER, WATER } from '../shared/colors';

/**
 * The paradox of thrift on the machine. A closed economy with no
 * government: income drains only into saving, and investment is fixed.
 * When households decide to save a bigger share, saving jumps at first,
 * but spending falls, so income falls, and saving falls back with it until
 * it equals investment again. Everyone tried to save more; in the end the
 * economy saves exactly what it did before, out of a smaller income.
 */

const WINDOW = 40;
const SAMPLES_PER_YEAR = 10;

function economy(savingRate: number, investment: number): PhillipsParams {
  return { taxRate: 0, savingRate, importRate: 0, investment, government: 0, exports: 0, lag: 1 };
}

export function ParadoxOfThrift() {
  const [saving, setSaving] = useState(0.1);
  const [investment, setInvestment] = useState(20);
  const stateRef = useRef<PhillipsState>({ income: steadyIncome(economy(0.1, 20)), treasury: 0, bank: 0, foreign: 0 });
  const incomes = useRef<number[]>([]);
  const savings = useRef<number[]>([]);
  const invest = useRef<number[]>([]);
  const acc = useRef(0);
  const tick = useRef(0);
  const [playing, setPlaying] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const [, setVersion] = useState(0);
  const p = economy(saving, investment);

  useAnimationFrame((dt) => {
    // two years of model time per second
    acc.current += dt * 2 * SAMPLES_PER_YEAR;
    while (acc.current >= 1) {
      acc.current -= 1;
      stateRef.current = phillipsStep(stateRef.current, p, 1 / SAMPLES_PER_YEAR);
      const f = flows(stateRef.current.income, p);
      incomes.current.push(f.income);
      savings.current.push(f.saving);
      invest.current.push(investment);
      for (const a of [incomes, savings, invest]) if (a.current.length > WINDOW * SAMPLES_PER_YEAR) a.current.shift();
    }
    redraw();
    tick.current += dt;
    if (tick.current > 0.15) {
      tick.current = 0;
      setVersion((v) => v + 1);
    }
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const slots = WINDOW * SAMPLES_PER_YEAR;
      const top = { x: 8, y: 8, w: width - 16, h: height * 0.55 - 12 };
      const bot = { x: 8, y: height * 0.55 + 4, w: width - 16, h: height * 0.45 - 12 };
      const a = panel(ctx, top, 'National income', { padLeft: 36, padBottom: 10 });
      const hi = Math.max(250, ...incomes.current) * 1.05;
      for (const v of [0, 100, 200]) drawScreenText(ctx, String(v), a.x - 4, a.y + a.h - (v / hi) * a.h, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      series(ctx, a, incomes.current, 0, hi, { color: WATER, width: 2.25, slots, fill: 'rgba(56, 189, 248, 0.15)' });
      const b = panel(ctx, bot, 'Saving and investment', { padLeft: 36, padBottom: 10 });
      const shi = Math.max(40, ...savings.current, investment) * 1.1;
      for (const v of [0, 20, 40]) if (v <= shi) drawScreenText(ctx, String(v), b.x - 4, b.y + b.h - (v / shi) * b.h, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      series(ctx, b, invest.current, 0, shi, { color: '#e2e8f0', width: 1.5, slots, dash: [5, 4] });
      series(ctx, b, savings.current, 0, shi, { color: SAVING_WATER, width: 2.25, slots });
      drawScreenText(ctx, 'saving', b.x + 6, b.y + 2, { color: SAVING_WATER, font: TINY });
      drawScreenText(ctx, 'investment (dashed)', b.x + 52, b.y + 2, { color: '#e2e8f0', font: TINY });
      drawScreenText(ctx, `last ${WINDOW} years`, b.x + b.w, b.y + b.h + 1, { color: ECON.muted, align: 'right', font: TINY });
    },
    [investment]
  );

  const st = stateRef.current;
  const f = flows(st.income, p);
  const target = steadyIncome(p);

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[340px] w-full"
          role="img"
          aria-label={`A closed economy with saving rate ${Math.round(saving * 100)}% and investment ${investment}. Income ${st.income.toFixed(0)} heading for ${target.toFixed(0)}; saving ${f.saving.toFixed(1)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={st.income.toFixed(0)} label={`income (settles at ${target.toFixed(0)})`} tone="cyan" />
          <DemoStat value={f.saving.toFixed(1)} label="saving per year" tone="emerald" />
          <DemoStat value={investment} label="investment per year" />
        </div>
        <DemoCallout>
          {Math.abs(f.saving - investment) > 0.5
            ? f.saving > investment
              ? 'Saving is running above investment: water is leaving the circular flow faster than it comes back. Income is falling, and saving falls with it.'
              : 'Saving is below investment, so more is being injected than leaks out. Income is rising, and saving rises with it.'
            : `Saving equals investment, ${investment} a year, whatever the saving rate. A thriftier economy ends up with the same saving and a smaller income: ${target.toFixed(0)} instead of ${steadyIncome(economy(0.1, investment)).toFixed(0)} at a 10% saving rate.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Saving rate" value={saving} min={0.05} max={0.4} step={0.01} displayValue={`${Math.round(saving * 100)}%`} onValueChange={setSaving} tone="emerald" />
          <LabeledSlider label="Investment" value={investment} min={5} max={40} step={1} onValueChange={setInvestment} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSaving((s) => (s < 0.15 ? 0.2 : 0.1))}>
            {saving < 0.15 ? 'Everyone saves twice as much' : 'Back to a 10% saving rate'}
          </ActionButton>
          <ActionButton onClick={() => setPlaying((x) => !x)}>{playing ? 'Pause' : 'Play'}</ActionButton>
        </div>
        <DemoNote>
          Illustrative units; two years pass each second. Investment is held fixed here. If firms invest less when sales fall,
          saving more can even lower total saving; if interest rates fall and spur investment, the paradox softens.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
