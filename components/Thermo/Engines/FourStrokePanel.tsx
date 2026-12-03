'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  AIR_GAMMA,
  crankTravel,
  dieselCutoff,
  dieselEfficiency,
  idealFourStroke,
  ottoEfficiency,
  roundedFourStroke,
  type FourStrokeOptions,
} from '@/lib/thermo/cycles';
import { INK, disc, drawAxes, drawCurve, heatColour, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { line, useFrames } from './shared';

/** The four-stroke engine: crank, valves and the pressure–volume loop, ideal and rounded, petrol and diesel. */

const SWEPT = 5e-4; // m³
const ROD = 0.28;
const INTAKE_T = 293.15;
const INTAKE_P = 1.0e5;
const KNOCK = 12;
const STROKES = ['Intake', 'Compression', 'Power', 'Exhaust'];

type Kind = 'otto' | 'diesel';

const START: Record<Kind, { ratio: number; heat: number }> = { otto: { ratio: 10, heat: 1.8 }, diesel: { ratio: 18, heat: 1.2 } };
const RATIOS: Record<Kind, [number, number]> = { otto: [4, 18], diesel: [14, 26] };

export function FourStrokePanel() {
  const [kind, setKind] = useState<Kind>('otto');
  const [ratio, setRatio] = useState(START.otto.ratio);
  const [heat, setHeat] = useState(START.otto.heat); // MJ per kg of air
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [rounded, setRounded] = useState(true);
  const [angle, setAngle] = useState(0);

  const options: FourStrokeOptions = useMemo(
    () => ({ kind, ratio, heatPerKg: heat * 1e6, swept: SWEPT, rod: ROD, intakeT: INTAKE_T, intakeP: INTAKE_P }),
    [kind, ratio, heat],
  );
  const ideal = useMemo(() => idealFourStroke(options), [options]);
  const real = useMemo(() => roundedFourStroke(options), [options]);
  const shown = rounded ? real : ideal;

  const turn = (dt: number) => setAngle((a) => (a + dt * 200) % 720);
  useFrames((dt) => turn(dt * (slow ? 0.25 : 1)), running);

  const stroke = Math.min(3, Math.floor(angle / 180));
  const sample = shown.samples.reduce((best, s) => (Math.abs(s.angle - angle) < Math.abs(best.angle - angle) ? s : best), shown.samples[0]);
  const trapped = angle > 180 && angle < (rounded ? 500 : 540);
  const charge = (INTAKE_P * (SWEPT * ratio)) / (ratio - 1) / INTAKE_T; // PV/T of the trapped gas
  const temperature = trapped ? (sample.P * sample.V) / charge : stroke === 0 ? INTAKE_T : 800;

  const engineRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const bore = Math.min(96, width * 0.3);
      const strokePx = 78;
      const top = 48;
      const headroom = Math.max(5, strokePx / (ratio - 1));
      const crown = top + headroom + strokePx * crankTravel(angle, ROD);
      const crankY = top + headroom + strokePx + 100;
      const crankR = strokePx / 2;
      // Gas, coloured by temperature.
      ctx.fillStyle = heatColour(clamp((temperature - 250) / 2300, 0.02, 1));
      ctx.globalAlpha = 0.75;
      ctx.fillRect(cx - bore / 2, top, bore, crown - top);
      ctx.globalAlpha = 1;
      // Cylinder walls and head.
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - bore / 2 - 9, top - 4, 9, headroom + strokePx + 34);
      ctx.fillRect(cx + bore / 2, top - 4, 9, headroom + strokePx + 34);
      ctx.fillRect(cx - bore / 2 - 9, top - 12, bore + 18, 12);
      // Valves.
      const openIn = stroke === 0 ? 9 * Math.sin((Math.PI * angle) / 180) : 0;
      const openOut = stroke === 3 ? 9 * Math.sin((Math.PI * (angle - 540)) / 180) : 0;
      for (const [x, lift, colour] of [
        [cx - bore * 0.25, openIn, INK.cold],
        [cx + bore * 0.25, openOut, INK.hot],
      ] as [number, number, string][]) {
        const drop = Math.min(lift, headroom + 4);
        ctx.fillStyle = INK.background;
        ctx.fillRect(x - bore * 0.14, top - 12, bore * 0.28, 12);
        line(ctx, x, top - 34 + drop, x, top + drop, colour, 3);
        line(ctx, x - bore * 0.15, top + drop, x + bore * 0.15, top + drop, colour, 4);
      }
      label(ctx, 'air in', cx - bore * 0.25, 8, INK.cold, 'center');
      label(ctx, 'out', cx + bore * 0.25, 8, INK.hot, 'center');
      // Spark plug or injector.
      const firing = angle > 345 && angle < (kind === 'otto' ? 375 : 410);
      line(ctx, cx, top - 26, cx, top, firing ? INK.work : '#94a3b8', 4);
      if (firing && kind === 'otto') disc(ctx, cx, top + 3, 5, INK.work);
      if (firing && kind === 'diesel') for (const k of [-2, -1, 0, 1, 2]) line(ctx, cx, top, cx + k * 9, top + 10, INK.work, 1.5);
      // Piston, rod and crank.
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - bore / 2 + 1, crown, bore - 2, 24);
      const a = (angle * Math.PI) / 180;
      const px = cx + crankR * Math.sin(a);
      const py = crankY - crankR * Math.cos(a);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, crankY, crankR, 0, 2 * Math.PI);
      ctx.stroke();
      line(ctx, cx, crown + 12, px, py, '#cbd5e1', 6);
      line(ctx, cx, crankY, px, py, INK.work, 7);
      disc(ctx, cx, crankY, 6, INK.work);
      disc(ctx, px, py, 5, INK.text);
      STROKES.forEach((name, i) => label(ctx, name, 10, height - 78 + i * 18, i === stroke ? INK.accent : INK.dim));
      label(ctx, trapped ? `gas about ${fixed(temperature, 0)} K` : 'valve open', width - 10, height - 14, INK.energy, 'right');
    },
    [angle, options, rounded],
  );

  const pvRef = useCanvas(
    (ctx, width, height) => {
      const pTop = Math.max(...ideal.samples.map((s) => s.P), ...real.samples.map((s) => s.P)) / 1e5;
      const vTop = Math.max(...ideal.samples.map((s) => s.V)) * 1e6;
      const plot = makePlot(width, height, [0, 1.06 * vTop], [0, 1.06 * pTop], { left: 48, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, vTop, 4), niceTicks(0, pTop, 4), { xLabel: 'volume (cm^3)', yLabel: 'pressure (bar)' });
      const pts = (run: typeof ideal): [number, number][] => run.samples.map((s) => [s.V * 1e6, s.P / 1e5]);
      drawCurve(ctx, plot, pts(ideal), INK.exact, 1.75, [6, 4]);
      if (rounded) drawCurve(ctx, plot, [...pts(real), pts(real)[0]], INK.measured, 2);
      disc(ctx, plot.x(sample.V * 1e6), plot.y(sample.P / 1e5), 6, INK.accent);
    },
    [angle, options, rounded],
  );

  const [least, most] = RATIOS[kind];
  const effPlot = (width: number, height: number) =>
    makePlot(width, height, [2, 26], [0.2, 0.75], { left: 60, right: 12, top: 14, bottom: 38 });
  const effRef = useCanvas(
    (ctx, width, height) => {
      const plot = effPlot(width, height);
      if (kind === 'otto') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
        ctx.fillRect(plot.x(KNOCK), plot.top, plot.x(26) - plot.x(KNOCK), plot.height);
        label(ctx, 'petrol likely to knock', plot.x(KNOCK) + 6, plot.top + plot.height - 12, INK.work);
      }
      drawAxes(ctx, plot, [5, 10, 15, 20, 25], [0.2, 0.3, 0.4, 0.5, 0.6, 0.7], {
        xLabel: 'compression ratio',
        yLabel: 'ideal efficiency',
        fmtY: (v) => `${Math.round(100 * v)}%`,
      });
      const grid = Array.from({ length: 97 }, (_, i) => 2 + i / 4);
      drawCurve(ctx, plot, grid.map((r) => [r, ottoEfficiency(r, AIR_GAMMA)]), INK.exact, 2, [6, 4]);
      drawCurve(
        ctx,
        plot,
        grid.map((r) => {
          const c = dieselCutoff(r, heat * 1e6, INTAKE_T);
          return [r, c < r ? dieselEfficiency(r, c, AIR_GAMMA) : NaN];
        }),
        INK.energy,
        2,
      );
      label(ctx, 'Otto', plot.x(6.2), plot.y(ottoEfficiency(6, AIR_GAMMA)) - 14, INK.exact, 'right');
      label(ctx, 'Diesel', plot.x(22), plot.y(dieselEfficiency(22, dieselCutoff(22, heat * 1e6, INTAKE_T), AIR_GAMMA)) + 16, INK.energy);
      disc(ctx, plot.x(ratio), plot.y(ideal.efficiency), 6, INK.accent);
      if (rounded) disc(ctx, plot.x(ratio), plot.y(real.efficiency), 5, INK.measured);
    },
    [options, rounded],
  );
  const dragging = useRef(false);
  const dragRatio = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = effPlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    setRatio(clamp(Math.round(plot.xInv(px) * 2) / 2, least, most));
  };

  return (
    <div>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={engineRef} className="h-[330px] w-full" role="img" aria-label={`A four-stroke engine in section, on its ${STROKES[stroke].toLowerCase()} stroke`} />
        <canvas ref={pvRef} className="h-[330px] w-full" role="img" aria-label="Pressure against volume in the cylinder: the ideal loop dashed and a rounded schematic one" />
      </div>
      <DemoControls>
        <div style={{ background: INK.background }} className="overflow-hidden rounded-md">
          <canvas
            ref={effRef}
            className="h-[210px] w-full cursor-ew-resize touch-none"
            role="img"
            aria-label="Ideal efficiency against compression ratio for the Otto and Diesel cycles; drag to change the ratio"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragging.current = true;
              dragRatio(e);
            }}
            onPointerMove={(e) => {
              if (dragging.current) dragRatio(e);
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
          />
        </div>
        <OptionGroup
          options={[
            { value: 'otto' as const, label: 'Petrol (Otto)' },
            { value: 'diesel' as const, label: 'Diesel' },
          ]}
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            setRatio(START[k].ratio);
            setHeat(START[k].heat);
          }}
          aria-label="Kind of engine"
        />
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => turn(0.05)}
          onReset={() => setAngle(0)}
          slow={slow}
          onSlow={setSlow}
        >
          <ToggleButton pressed={rounded} onPressedChange={setRounded}>
            Rounded, with losses
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Compression ratio" value={ratio} displayValue={fixed(ratio, 1)} min={least} max={most} step={0.5} onValueChange={setRatio} />
          <LabeledSlider label="Fuel heat per kilogram of air" value={heat} displayValue={`${fixed(heat, 1)} MJ/kg`} min={0.6} max={2} step={0.1} tone="rose" onValueChange={setHeat} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(100 * ideal.efficiency, 1)}%`} label={kind === 'otto' ? 'ideal efficiency, 1 − r^{1−γ}' : 'ideal efficiency of this Diesel cycle'} tone="teal" />
          <DemoStat value={`${fixed(100 * real.efficiency, 1)}%`} label="rounded loop: schematic" />
          <DemoStat value={`${fixed(ideal.work, 0)} J`} label="ideal work per cylinder per two turns" tone="amber" />
          <DemoStat value={`${fixed(ideal.compressed, 0)} K`} label="ideal temperature after compression alone" tone="rose" />
        </div>
        <DemoCallout>
          {kind === 'otto'
            ? ratio > KNOCK
              ? 'More compression is more efficient, but it also heats the mixture. Too much, and the unburnt petrol ahead of the flame goes off by itself: knock. Ordinary petrol engines stay at about 9 to 13, depending on the fuel and the design.'
              : 'The spark fires near the top and the gas is hot before the piston has moved far. Only the compression ratio enters the ideal efficiency; drag it along the curve.'
            : 'A diesel engine compresses air alone, so it cannot knock in that way, and squeezes it so hard that the injected fuel lights without a spark. The fuel burns while the piston moves, which costs a little; the high ratio more than pays for it.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.exact} dashed>
            ideal loop, and Otto’s efficiency
          </Key>
          <Key colour={INK.measured}>rounded loop, schematic</Key>
          <Key colour={INK.energy}>Diesel’s efficiency for this much fuel</Key>
          <Key colour={INK.accent}>now</Key>
        </Legend>
        <DemoNote>
          Half a litre of air drawn in at 20 °C and 1 bar, treated as an ideal gas with γ = 1.4 throughout. The rounded loop is a
          schematic model with gradual burning, heat lost to walls at 420 K, an exhaust valve that opens early and pressure lost in the valves; it
          still leaves out friction, unburnt fuel, part throttle and the real gas’s smaller γ, so real engines do worse. The knock limit is rough.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
