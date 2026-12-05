'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useCanvas } from '@/components/Calculus/shared/plot';
import { MACHINE, PRESETS, TRADITIONAL, adoptionYear, improvedMachine, unitCost, type Prices } from '@/lib/economic-growth/industrial';
import { TINY_FONT, drawScreenText, frame, legend, line, pct } from '../shared/chart';

/**
 * Robert Allen's argument in miniature. A machine saves labour but uses
 * capital and coal. Its cost relative to the old hand method is plotted
 * year by year as engineers improve it; it is adopted where the line drops
 * below 1. The three economies use illustrative relative prices.
 */

const HEIGHT = 330;
const START = 1770;
const END = 1900;
const COLORS: Record<string, string> = { britain: '#f43f5e', france: '#60a5fa', india: '#2dd4bf', custom: '#fde68a' };

function ratioAt(p: Prices, learning: number, t: number): number {
  return unitCost(improvedMachine(MACHINE, learning, t), p) / unitCost(TRADITIONAL, p);
}

export function AllenMachine() {
  const [learning, setLearning] = useState(0.02);
  const [wage, setWage] = useState(1);
  const [capital, setCapital] = useState(0.6);
  const [energy, setEnergy] = useState(0.25);
  const custom: Prices = { wage, capital, energy };
  const all = [...PRESETS.map((p) => ({ id: p.id, label: p.label, prices: p.prices })), { id: 'custom', label: 'Your economy', prices: custom }];
  const years = all.map((e) => ({ ...e, year: adoptionYear(e.prices, learning, START, END - START) }));
  const customRatio = ratioAt(custom, learning, 0);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const f = frame(ctx, width, height, {
        xMin: START,
        xMax: END,
        yMin: 0.2,
        yMax: 4,
        yLog: true,
        yTicks: [0.25, 0.5, 1, 2, 4],
        yFormat: (v) => `${v}×`,
        xFormat: (v) => String(Math.round(v)),
        yLabel: 'machine cost ÷ hand-method cost (log scale)',
        pad: [width < 500 ? 58 : 44, 14, 30, 44],
      });
      ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
      ctx.fillRect(f.left, f.Y(1), f.right - f.left, f.bottom - f.Y(1));
      line(ctx, f, [[START, 1], [END, 1]], 'rgba(226, 232, 240, 0.6)', { width: 1.2, dash: [5, 4] });
      drawScreenText(ctx, 'machine pays', f.right - 4, f.Y(1) + 4, { color: '#6ee7b7', align: 'right', font: TINY_FONT });
      for (const e of years) {
        const pts: [number, number][] = [];
        for (let t = 0; t <= END - START; t += 2) pts.push([START + t, ratioAt(e.prices, learning, t)]);
        line(ctx, f, pts, COLORS[e.id], { width: e.id === 'custom' ? 2.6 : 1.8, dash: e.id === 'custom' ? [6, 3] : [] });
        if (e.year != null) {
          ctx.beginPath();
          ctx.arc(f.X(e.year), f.Y(ratioAt(e.prices, learning, e.year - START)), 4, 0, 2 * Math.PI);
          ctx.fillStyle = COLORS[e.id];
          ctx.fill();
        }
      }
      legend(ctx, years.map((e) => ({ label: `${e.label}${e.year != null ? ` (${e.year})` : ''}`, color: COLORS[e.id] })), f.left + 4, 4, width - 8);
    },
    [learning, wage, capital, energy],
  );

  const [b, fr, ind] = years;
  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} role="img" aria-label={`Machine adoption years: Britain ${b.year ?? 'never'}, France ${fr.year ?? 'never'}, India ${ind.year ?? 'never'}.`} />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {years.map((e) => (
            <DemoStat key={e.id} value={e.year != null ? String(e.year) : `not by ${END}`} label={`${e.label} adopts`} tone={e.id === 'custom' ? 'amber' : undefined} />
          ))}
        </div>
        <DemoCallout>
          {customRatio < 1 ? (
            <>
              In your economy the machine is already {pct(1 - customRatio, 0)} cheaper than the hand method in {START}: labour is dear enough, and
              coal cheap enough, that saving workers pays. This is Allen’s Britain, where the inventions were made because they were profitable
              there first.{' '}
            </>
          ) : (
            <>
              In your economy the machine costs {pct(customRatio - 1, 0)} more than the hand method in {START}: with cheap labour, saving it does not
              pay, however clever the machine.{' '}
            </>
          )}
          {learning > 0
            ? `Each year of use cuts its capital and coal needs by ${pct(learning, 1)}, so the line falls and low-wage economies adopt later${ind.year != null ? `: India in ${ind.year}` : ''}.`
            : 'With no improvement, the machine never spreads beyond the high-wage economy.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Improvement with use, a year" value={learning} displayValue={pct(learning, 1)} min={0} max={0.05} step={0.001} onValueChange={setLearning} />
          <LabeledSlider label="Your wage" value={wage} displayValue={wage.toFixed(2)} min={0.1} max={1.5} step={0.01} onValueChange={setWage} tone="amber" />
          <LabeledSlider label="Your cost of capital" value={capital} displayValue={capital.toFixed(2)} min={0.2} max={1.5} step={0.01} onValueChange={setCapital} tone="amber" />
          <LabeledSlider label="Your price of energy (coal)" value={energy} displayValue={energy.toFixed(2)} min={0.05} max={1.5} step={0.01} onValueChange={setEnergy} tone="amber" />
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.id}
              onClick={() => {
                setWage(p.prices.wage);
                setCapital(p.prices.capital);
                setEnergy(p.prices.energy);
              }}
            >
              Copy {p.label}’s prices
            </ActionButton>
          ))}
        </div>
        <DemoNote>
          A stylised model, not data: the hand method uses 10 units of labour and 1 of capital, the machine 3 of labour, 6 of capital and 4 of
          energy. The three economies’ relative prices are illustrative, chosen to follow the ranking in Robert Allen’s comparisons (The British
          Industrial Revolution in Global Perspective, 2009): wages high relative to capital and coal cheap in Britain, less so in France, labour
          cheapest in India. Improvement shrinks capital and energy needs, and labour less, by a fixed share each year.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
