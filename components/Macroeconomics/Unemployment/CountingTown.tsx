'use client';

import { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { townMeasures, type Town } from '@/lib/macroeconomics/labour';
import { TINY_FONT, clearChart, fmt, signed } from '../shared/chart';

/**
 * A town of 200 adults, sorted the way the Current Population Survey sorts
 * them. Each button moves one person between categories, the kind of change
 * that happens millions of times a month, and the four headline measures
 * respond. Some changes that make the town worse off lower the unemployment
 * rate; the broader measures catch them.
 */

const START: Town = { fullTime: 113, partTimeForEconomicReasons: 4, unemployed: 5, marginallyAttached: 2, notInLabourForce: 76 };

const CATEGORIES: { key: keyof Town; label: string; color: string }[] = [
  { key: 'fullTime', label: 'employed', color: '#2dd4bf' },
  { key: 'partTimeForEconomicReasons', label: 'part time, want full time', color: '#38bdf8' },
  { key: 'unemployed', label: 'unemployed (looked in last 4 weeks)', color: '#fbbf24' },
  { key: 'marginallyAttached', label: 'want a job, stopped looking', color: '#fb7185' },
  { key: 'notInLabourForce', label: 'retired, studying, caring…', color: '#475569' },
];

type Event = { label: string; from: keyof Town; to: keyof Town; why: string };

const EVENTS: Event[] = [
  { label: 'A worker is laid off', from: 'fullTime', to: 'unemployed', why: 'A lost job raises every unemployment measure and lowers the employment ratio.' },
  { label: 'A job seeker gives up', from: 'unemployed', to: 'marginallyAttached', why: 'Giving up looking lowers U-3, because the person is no longer counted in the labour force, yet nobody found work. U-6 does not move.' },
  { label: 'A job seeker is hired', from: 'unemployed', to: 'fullTime', why: 'A hire lowers unemployment and raises the employment ratio: an unambiguous improvement.' },
  { label: 'Hours cut to part time', from: 'fullTime', to: 'partTimeForEconomicReasons', why: 'A worker cut to part time is still employed, so U-3 ignores it; U-6 counts involuntary part-timers and rises.' },
  { label: 'A graduate starts looking', from: 'notInLabourForce', to: 'unemployed', why: 'Entering the labour force to look for work raises the unemployment rate and participation together: a sign of confidence, not distress.' },
  { label: 'A worker retires', from: 'fullTime', to: 'notInLabourForce', why: 'Retirement lowers participation and the employment ratio but barely moves unemployment rates. An ageing population does exactly this.' },
];

export function CountingTown() {
  const [town, setTown] = useState<Town>(START);
  const [last, setLast] = useState<{ event: Event; before: ReturnType<typeof townMeasures> } | null>(null);
  const m = townMeasures(town);

  const apply = (e: Event) => {
    if (town[e.from] <= 0) return;
    setLast({ event: e, before: m });
    setTown((t) => ({ ...t, [e.from]: t[e.from] - 1, [e.to]: t[e.to] + 1 }));
  };

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clearChart(ctx, width, height);
      const cols = width < 500 ? 20 : 40;
      const cell = Math.min((width - 16) / cols, 16);
      const x0 = (width - cell * cols) / 2;
      let i = 0;
      for (const c of CATEGORIES) {
        for (let k = 0; k < town[c.key]; k++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          ctx.fillStyle = c.color;
          ctx.beginPath();
          ctx.arc(x0 + col * cell + cell / 2, 10 + row * cell + cell / 2, cell * 0.36, 0, Math.PI * 2);
          ctx.fill();
          i++;
        }
      }
      let lx = 8;
      let ly = height - 28;
      ctx.font = TINY_FONT;
      for (const c of CATEGORIES) {
        const text = `${c.label} ${town[c.key]}`;
        const w = ctx.measureText(text).width + 22;
        if (lx + w > width - 4) {
          lx = 8;
          ly += 14;
        }
        ctx.fillStyle = c.color;
        ctx.beginPath();
        ctx.arc(lx + 5, ly + 6, 4, 0, Math.PI * 2);
        ctx.fill();
        drawScreenText(ctx, text, lx + 12, ly, { color: ECON.text, font: TINY_FONT });
        lx += w;
      }
    },
    [town]
  );

  const delta = (k: 'u3' | 'u6' | 'participation' | 'employmentRatio') => (last ? signed(m[k] - last.before[k], 2) : '');

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: 230 }} role="img" aria-label={`A town of 200 adults: U-3 ${fmt(m.u3, 1)}%, U-6 ${fmt(m.u6, 1)}%.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(m.u3, 2)}%`} label={`U-3 unemployment ${delta('u3')}`} tone="amber" />
          <DemoStat value={`${fmt(m.u6, 2)}%`} label={`U-6 ${delta('u6')}`} tone="rose" />
          <DemoStat value={`${fmt(m.participation, 1)}%`} label={`participation ${delta('participation')}`} tone="teal" />
          <DemoStat value={`${fmt(m.employmentRatio, 1)}%`} label={`employment ratio ${delta('employmentRatio')}`} tone="cyan" />
        </div>
        <DemoCallout>{last ? last.event.why : 'Press a button to move one person. Watch which measures move, and which way.'}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          {EVENTS.map((e) => (
            <ActionButton key={e.label} onClick={() => apply(e)} disabled={town[e.from] <= 0}>
              {e.label}
            </ActionButton>
          ))}
          <ActionButton
            onClick={() => {
              setTown(START);
              setLast(null);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          U-3 = unemployed ÷ labour force. U-6 = (unemployed + marginally attached + part time for economic reasons) ÷ (labour
          force + marginally attached). Participation = labour force ÷ adults; employment ratio = employed ÷ adults. Proportions
          roughly match the US in 2025.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
