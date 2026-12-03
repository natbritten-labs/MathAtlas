'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { irreversibilityLedger } from '@/lib/thermo/cycles';
import { INK, label, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { line } from './shared';

/** Where the missing work went: each irreversible step's entropy, times the cold temperature, is work lost. */

const HEAT = 1000; // J per cycle from the hot reservoir
const COLD = 300; // K
const THROTTLED = 0.1; // moles

interface Settings {
  leak: number;
  hotGap: number;
  coldGap: number;
  throttleRatio: number;
  friction: number;
}
const USUAL: Settings = { leak: 0.06, hotGap: 80, coldGap: 15, throttleRatio: 1.5, friction: 0.12 };
const PERFECT: Settings = { leak: 0, hotGap: 0, coldGap: 0, throttleRatio: 1, friction: 0 };

const SHORT = ['leak', 'hot gap', 'throttling', 'cold gap', 'friction'];

export function LedgerPanel() {
  const [hot, setHot] = useState(800);
  const [s, setS] = useState<Settings>(USUAL);
  const change = (next: Partial<Settings>) => setS((old) => ({ ...old, ...next }));
  const ledger = irreversibilityLedger({ hot, cold: COLD, heat: HEAT, throttledMoles: THROTTLED, ...s });
  const lost = ledger.rows.reduce((t, r) => t + r.lost, 0);
  const entropy = ledger.rows.reduce((t, r) => t + r.entropy, 0);

  const ref = useCanvas(
    (ctx, width, height) => {
      const columns = [
        { name: 'ideal', from: 0, to: ledger.ideal, colour: INK.exact },
        ...ledger.rows.map((row, i) => {
          const before = ledger.ideal - ledger.rows.slice(0, i).reduce((t, r) => t + r.lost, 0);
          return { name: SHORT[i], from: before - row.lost, to: before, colour: INK.entropy };
        }),
        { name: 'work', from: 0, to: ledger.work, colour: INK.work },
      ];
      const top = 26;
      const bottom = height - 42;
      const lowest = Math.min(0, ledger.work);
      const highest = Math.max(ledger.ideal, 1);
      const y = (v: number) => bottom - ((v - lowest) / (highest - lowest)) * (bottom - top);
      const left = 10;
      const pitch = (width - 20) / columns.length;
      const small = pitch < 64 ? '10px ui-sans-serif, system-ui, sans-serif' : undefined;
      line(ctx, left, y(0), width - 10, y(0), INK.axis, 1);
      columns.forEach((c, i) => {
        const x = left + i * pitch;
        const a = y(Math.max(c.from, c.to));
        const b = y(Math.min(c.from, c.to));
        ctx.fillStyle = c.colour;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x + pitch * 0.14, a, pitch * 0.72, Math.max(1.5, b - a));
        ctx.globalAlpha = 1;
        const value = i === 0 || i === columns.length - 1 ? c.to : c.from - c.to;
        label(ctx, `${fixed(value, 0)} J`, x + pitch / 2, a - 9, c.colour, 'center', small);
        label(ctx, c.name, x + pitch / 2, bottom + (i % 2 && small ? 28 : 14), INK.text, 'center', small);
        if (i < columns.length - 1) {
          const level = i === 0 ? c.to : c.from;
          line(ctx, x + pitch * 0.86, y(level), x + pitch * 1.14, y(level), INK.dim, 1, [2, 3]);
        }
      });
    },
    [hot, s],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[290px] w-full"
          role="img"
          aria-label={`From ${fixed(ledger.ideal, 0)} joules of ideal work, ${fixed(lost, 0)} joules are lost to five irreversible steps, leaving ${fixed(ledger.work, 0)}`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setS(PERFECT)}>Make everything reversible</ActionButton>
          <ActionButton onClick={() => setS(USUAL)}>Back to a real engine</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Hot reservoir (cold is 300 K)" value={hot} displayValue={`${hot} K`} min={600} max={1500} step={10} tone="rose" onValueChange={setHot} />
          <LabeledSlider label="Heat leaking straight to the cold" value={s.leak} displayValue={`${fixed(100 * s.leak, 0)}% of the heat`} min={0} max={0.3} step={0.01} onValueChange={(leak) => change({ leak })} />
          <LabeledSlider label="Temperature drop at the hot end" value={s.hotGap} displayValue={`${s.hotGap} K`} min={0} max={150} step={5} onValueChange={(hotGap) => change({ hotGap })} />
          <LabeledSlider label="Temperature drop at the cold end" value={s.coldGap} displayValue={`${s.coldGap} K`} min={0} max={60} step={1} onValueChange={(coldGap) => change({ coldGap })} />
          <LabeledSlider label="Throttling: pressure ratio lost in the valves" value={s.throttleRatio} displayValue={fixed(s.throttleRatio, 2)} min={1} max={2.5} step={0.05} onValueChange={(throttleRatio) => change({ throttleRatio })} />
          <LabeledSlider label="Friction" value={s.friction} displayValue={`${fixed(100 * s.friction, 0)}% of the work`} min={0} max={0.4} step={0.01} onValueChange={(friction) => change({ friction })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(100 * (ledger.work / HEAT), 1)}%`} label="efficiency" alarming={ledger.work <= 0} />
          <DemoStat value={`${fixed(100 * (ledger.ideal / HEAT), 1)}%`} label="Carnot’s limit" tone="teal" />
          <DemoStat value={`${fixed(entropy, 3)} J/K`} label="entropy generated per cycle" tone="violet" />
          <DemoStat value={`${fixed(lost, 0)} J`} label={`work lost: ${COLD} K × entropy generated`} tone="violet" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Entropy generated and work lost at each step</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">step</th>
                <th className="py-1 pr-3 font-normal">entropy generated</th>
                <th className="py-1 font-normal">work lost</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {ledger.rows.map((row) => (
                <tr key={row.name} className="border-t">
                  <td className="py-1 pr-3 font-sans">{row.name}</td>
                  <td className="whitespace-nowrap py-1 pr-3">{fixed(row.entropy, 3)} J/K</td>
                  <td className="whitespace-nowrap py-1">{fixed(row.lost, 1)} J</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {ledger.work <= 0
            ? 'So much is lost that nothing is left over: this engine would have to be pushed.'
            : lost < 1e-6
              ? 'With every step reversible no entropy is generated, nothing is lost, and the engine delivers Carnot’s share of its heat.'
              : `No energy is missing: ${HEAT} J came in, ${fixed(ledger.work, 0)} J left as work and ${fixed(ledger.heatOut, 0)} J as heat at 300 K. What has been lost is the chance to do work, and each step’s share is the entropy it made, times the cold temperature.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact}>work of a reversible engine</Key>
          <Key colour={INK.entropy}>lost, cold temperature × entropy generated</Key>
          <Key colour={INK.work}>work delivered</Key>
        </Legend>
        <DemoNote>
          Each cycle draws {HEAT} J from the hot reservoir. Throttling lets {THROTTLED} mole of ideal gas expand through a narrow opening without
          doing work. Friction turns part of the engine’s work into heat at the cold temperature. The other steps are those of a Carnot cycle.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
