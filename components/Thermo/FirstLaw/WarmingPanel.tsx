'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { WARMING, WARMING_STAGES, WARMING_TOTAL, warmedWater } from '@/lib/thermo/first-law';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { SimButtons, clamp } from '../shared/ui';
import { line, useRedraw } from './shared';

/** One kilogram of water from ice at −20 °C to steam at 120 °C: temperature against heat, with the two plateaus. */

const COLOURS = ['#93c5fd', '#38bdf8', '#3b82f6', '#fb923c', '#fb7185'];
const MARGIN = { left: 48, right: 14, top: 18, bottom: 40 };

export function WarmingPanel() {
  const [power, setPower] = useState(2);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const heat = useRef(30);
  const clock = useRef(0);
  const dragging = useRef(false);

  const advance = (dt: number) => {
    clock.current += dt;
    // Two minutes of heating pass in each second.
    if (!dragging.current) heat.current = Math.min(WARMING_TOTAL, heat.current + power * dt * 120);
    if (heat.current >= WARMING_TOTAL && !dragging.current) setRunning(false);
    redraw();
  };
  useAnimationLoop(advance, running);

  const q = heat.current;
  const w = warmedWater(q);
  const stage = WARMING_STAGES[w.stage];
  const bounds = WARMING_STAGES.reduce<number[]>((out, s) => [...out, out[out.length - 1] + s.heat], [0]);

  const plotFor = (width: number, height: number) => makePlot(width, height, [0, WARMING_TOTAL], [-30, 130], MARGIN);
  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      drawAxes(ctx, plot, [0, 1000, 2000, 3000], [-20, 0, 20, 40, 60, 80, 100, 120], {
        xLabel: 'heat supplied to 1 kg (kJ)',
        yLabel: 'temperature (°C)',
        fmtY: (v) => fixed(v, 0),
      });
      WARMING_STAGES.forEach((s, i) => {
        drawCurve(ctx, plot, [[bounds[i], s.from], [bounds[i + 1], s.to]], COLOURS[i], i === w.stage ? 4 : 2);
        ctx.fillStyle = COLOURS[i];
        ctx.globalAlpha = 0.35;
        ctx.fillRect(plot.x(bounds[i]), plot.top + plot.height - 10, plot.x(bounds[i + 1]) - plot.x(bounds[i]), 10);
        ctx.globalAlpha = 1;
      });
      label(ctx, 'melting', plot.x(bounds[1]) + 8, plot.y(0) + 14, COLOURS[1]);
      label(ctx, 'boiling', plot.x((bounds[3] + bounds[4]) / 2), plot.y(100) - 14, COLOURS[3], 'center');
      line(ctx, plot.x(q), plot.top, plot.x(q), plot.top + plot.height, INK.muted, 1, [3, 4]);
      disc(ctx, plot.x(q), plot.y(w.celsius), 8, INK.accent);
    },
    [tick],
  );

  const beakerRef = useCanvas(
    (ctx, width, height) => {
      const bw = Math.min(150, width * 0.6);
      const left = (width - bw) / 2;
      const bottom = height - 42;
      const full = Math.min(120, height * 0.5);
      const t = clock.current;
      const level = full * w.liquid;
      // Liquid, with ice floating in it.
      ctx.fillStyle = 'rgba(59, 130, 246, 0.45)';
      ctx.fillRect(left, bottom - level, bw, level);
      if (w.ice > 0.001) {
        // Ice takes up 9% more room than the water it becomes.
        const area = w.ice * bw * full * 1.09;
        const iceW = Math.min(bw - 8, Math.sqrt(area));
        const iceH = area / Math.max(1, iceW);
        const y = Math.min(bottom, bottom - level + iceH * 0.92);
        ctx.fillStyle = 'rgba(191, 219, 254, 0.85)';
        ctx.fillRect(left + (bw - iceW) / 2, y - iceH, iceW, iceH);
        label(ctx, 'ice', width / 2, y - iceH / 2, '#1e3a8a', 'center');
      }
      // Bubbles while boiling, steam above.
      if (w.stage === 3 && w.liquid > 0.02) {
        for (let i = 0; i < 14; i++) {
          const y = (t * 60 + i * 37) % Math.max(8, level);
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
          ctx.beginPath();
          ctx.arc(left + 8 + ((i * 53) % Math.max(1, bw - 16)), bottom - y, 3, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      const steam = Math.round(w.steam * 60);
      for (let i = 0; i < steam; i++) {
        const x = left + (((i * 0.618 + t * 0.05 * Math.sin(i)) % 1) + 1) % 1 * bw;
        const y = 14 + (((i * 0.7549 - t * 0.15) % 1) + 1) % 1 * Math.max(10, bottom - level - 22);
        disc(ctx, x, y, 2.5, 'rgba(226, 232, 240, 0.6)');
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 3;
      ctx.strokeRect(left - 2, 8, bw + 4, bottom - 6);
      ctx.fillStyle = INK.hot;
      ctx.fillRect(left, bottom + 8, bw, 5);
      label(ctx, `${fixed(w.celsius, 1)} °C`, width / 2, bottom + 28, INK.text, 'center');
    },
    [tick],
  );

  const set = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const plot = plotFor(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    heat.current = clamp(plot.xInv(pointerPos(e)[0]), 0, WARMING_TOTAL);
    redraw();
  };

  return (
    <>
      <div className="grid sm:grid-cols-[2fr_1fr]" style={{ background: INK.background }}>
        <canvas
          ref={chartRef}
          className="h-[300px] w-full cursor-ew-resize touch-none"
          role="img"
          aria-label={`Temperature against heat supplied. After ${fixed(q, 0)} kilojoules: ${fixed(w.celsius, 0)} degrees, ${stage.name}.`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            set(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) set(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
        <canvas ref={beakerRef} className="h-[230px] w-full sm:h-[300px]" role="img" aria-label={`A closed vessel: ${fixed(100 * w.ice, 0)} per cent ice, ${fixed(100 * w.liquid, 0)} per cent water, ${fixed(100 * w.steam, 0)} per cent steam`} />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && heat.current >= WARMING_TOTAL) heat.current = 0;
            setRunning((r) => !r);
          }}
          onStep={() => advance(0.1)}
          onReset={() => {
            heat.current = 0;
            redraw();
          }}
          resetLabel="Back to ice"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Heat supplied (or drag along the graph)"
            value={q}
            displayValue={`${fixed(q, 0)} kJ`}
            min={0}
            max={WARMING_TOTAL}
            step={1}
            onValueChange={(v) => {
              heat.current = v;
              redraw();
            }}
          />
          <LabeledSlider label="Power of the heater" value={power} displayValue={`${fixed(power, 1)} kW`} min={0.5} max={5} step={0.5} onValueChange={setPower} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(w.celsius, 1)} °C`} label="temperature" />
          <DemoStat value={stage.name} label="what the heat is doing now" tone="orange" />
          <DemoStat value={`${fixed(q / power / 60, 1)} min`} label={`at ${fixed(power, 1)} kW; the whole way takes ${fixed(WARMING_TOTAL / power / 60, 0)} min`} />
          <DemoStat value={`${fixed((100 * q) / WARMING_TOTAL, 0)} %`} label={`of the ${fixed(WARMING_TOTAL, 0)} kJ needed in all`} tone="rose" />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[380px] text-left text-xs">
            <caption className="sr-only">Heat taken by each stage</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">stage</th>
                <th className="py-1 pr-3 font-normal">from</th>
                <th className="py-1 pr-3 font-normal">to</th>
                <th className="py-1 pr-3 font-normal">heat</th>
                <th className="py-1 font-normal">share of the total</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {WARMING_STAGES.map((s, i) => (
                <tr key={s.name} className={`border-t ${i === w.stage ? 'font-bold' : ''}`}>
                  <td className="py-1 pr-3 font-sans" style={{ color: COLOURS[i] }}>{s.name}</td>
                  <td className="py-1 pr-3">{fixed(s.from, 0)} °C</td>
                  <td className="py-1 pr-3">{fixed(s.to, 0)} °C</td>
                  <td className="py-1 pr-3">{fixed(s.heat, 0)} kJ</td>
                  <td className="py-1">{fixed((100 * s.heat) / WARMING_TOTAL, 1)} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          {w.stage === 1 || w.stage === 3 ? (
            <>
              Heat is pouring in and the temperature does not move. The energy is going into pulling molecules {w.stage === 1 ? 'out of the crystal' : 'away from one another'}, not into making them faster, until the last of the{' '}
              {w.stage === 1 ? 'ice' : 'water'} is gone.
            </>
          ) : (
            <>Here every kilojoule raises the temperature. Boiling the water away takes more than five times the heat of warming it from freezing to boiling: that is why a kettle comes to the boil in minutes and takes so long to boil dry.</>
          )}
        </DemoCallout>
        <DemoNote>
          One kilogram at one atmosphere, stirred so that it has one temperature throughout, with all the steam kept. Specific heats are taken as constant: ice 2.1, water 4.18, steam 2.0 kJ/(kg K); latent heats
          334 and 2257 kJ/kg. The volume of steam is not to scale: at 100 °C it fills about 1,600 times the space of the water it came from. Starts at {fixed(WARMING.from, 0)} °C, ends at {WARMING.to} °C.
          See also:{' '}
          <Link href="/thermodynamics/phase-changes" className="text-primary underline underline-offset-2">
            Phase Changes
          </Link>
          .
        </DemoNote>
      </DemoControls>
    </>
  );
}
