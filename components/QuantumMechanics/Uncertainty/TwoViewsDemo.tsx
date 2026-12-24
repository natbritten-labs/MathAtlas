'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { usePalette } from '@/components/ComplexAnalysis/shared/usePalette';
import { averages, makeLine, momentumDensity, normalise, zeroWave } from '@/lib/quantum-mechanics/line';
import { CanvasBox, INK, Legend, Key, PhaseKey, drawAxes, drawCurve, drawArea, drawPhaseArea, fmt, label, line, makePlot, tick, useCanvas } from '../shared/kit';

/** One state in position and in momentum, with the spreads of both. */

type Shape = 'gauss' | 'flat' | 'two' | 'lean';
const LINE = makeLine(-12, 12, 1400, () => 0);
const KS = Float64Array.from({ length: 321 }, (_, i) => -8 + i * 0.05);

export function TwoViewsDemo() {
  const palette = usePalette();
  const [shape, setShape] = useState<Shape>('gauss');
  const [width, setWidth] = useState(1);
  const [k0, setK0] = useState(2);
  const [bend, setBend] = useState(0);

  const { w, phi, a, peak } = useMemo(() => {
    const wave = zeroWave(LINE.x.length);
    // The same shape at rest: a steady momentum moves the average and leaves both spreads alone.
    const still = zeroWave(LINE.x.length);
    LINE.x.forEach((x, i) => {
      const u = x / width;
      const f = shape === 'gauss' ? Math.exp((-u * u) / 4) : shape === 'flat' ? 1 / (1 + Math.exp((Math.abs(u) - 1.7) * 9)) : shape === 'two' ? Math.exp(-((u - 1.5) ** 2) / 0.6) + Math.exp(-((u + 1.5) ** 2) / 0.6) : u > -2 ? (u + 2) ** 2 * Math.exp(-1.4 * (u + 2)) : 0;
      const phase = k0 * x + bend * u * u;
      wave.re[i] = f * Math.cos(phase);
      wave.im[i] = f * Math.sin(phase);
      still.re[i] = f * Math.cos(bend * u * u);
      still.im[i] = f * Math.sin(bend * u * u);
    });
    normalise(wave, LINE.h);
    const p = momentumDensity(LINE, wave, KS);
    const rest = averages(LINE, normalise(still, LINE.h));
    let top = 0;
    for (let i = 0; i < LINE.x.length; i++) top = Math.max(top, wave.re[i] ** 2 + wave.im[i] ** 2);
    return { w: wave, phi: p, a: { ...rest, k: rest.k + k0 }, peak: top };
  }, [shape, width, k0, bend]);

  const product = a.dx * a.dk;
  const tight = product < 0.505;

  const ref = useCanvas(
    (ctx, cw, ch) => {
      const H = ch / 2;
      const draw = (x0: number, x1: number, top: number, xLabel: string, ticks: number[]) => {
        const p = makePlot(cw, H, [x0, x1], [0, top * 1.15], { left: 16, right: 14, top: 24, bottom: 40 });
        drawAxes(ctx, p, ticks, [], { xLabel, fmtX: tick });
        return p;
      };
      const bar = (p: ReturnType<typeof draw>, mean: number, d: number, text: string) => {
        const y = p.top + 9;
        line(ctx, p.x(mean - d), y, p.x(mean + d), y, INK.exact, 2);
        for (const e of [-d, d]) line(ctx, p.x(mean + e), y - 4, p.x(mean + e), y + 4, INK.exact, 2);
        label(ctx, text, p.left + 4, 12, INK.text);
      };
      const p1 = draw(-9, 9, Math.max(0.12, peak), 'position (nm)', [-8, -4, 0, 4, 8]);
      drawPhaseArea(ctx, p1, LINE.x, w, palette);
      bar(p1, a.x, a.dx, `Δx = ${fmt(a.dx, 2)} nm`);
      ctx.save();
      ctx.translate(0, H);
      const p2 = draw(-8, 8, Math.max(0.12, ...phi), 'momentum ÷ ħ (1/nm)', [-8, -4, 0, 4, 8]);
      const pts = Array.from(phi, (v, i) => [KS[i], v] as [number, number]);
      drawArea(ctx, p2, pts, 0, INK.probSoft);
      drawCurve(ctx, p2, pts, INK.prob, 2);
      bar(p2, a.k, a.dk, `Δp = ${fmt(a.dk, 2)} ħ/nm`);
      ctx.restore();
    },
    [w, phi, a, peak, palette],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[420px] w-full" role="img" aria-label={`A state with a spread of ${fmt(a.dx, 2)} nanometres in position and ${fmt(a.dk, 2)} per nanometre in momentum`} />
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Shape of the wave"
          options={[
            { value: 'gauss', label: 'Bell curve' },
            { value: 'flat', label: 'Flat top' },
            { value: 'two', label: 'Two humps' },
            { value: 'lean', label: 'Lopsided' },
          ]}
          value={shape}
          onValueChange={setShape}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Width" value={width} displayValue={`× ${fmt(width, 2)}`} min={0.25} max={2} step={0.05} onValueChange={setWidth} />
          <LabeledSlider label="Average momentum" value={k0} displayValue={`${fmt(k0, 1)} ħ/nm`} min={-4} max={4} step={0.1} onValueChange={setK0} />
          <LabeledSlider label="Bend the phase" value={bend} displayValue={fmt(bend, 2)} min={-1} max={1} step={0.05} onValueChange={setBend} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(product, 3)} ħ`} label="Δx × Δp" />
          <DemoStat value="0.500 ħ" label="the least any state can have" />
        </div>
        <DemoCallout>
          {tight ? (
            <>A bell curve with evenly turning phase sits exactly on the limit, at every width. Squeeze it and the momentum spreads by just as much.</>
          ) : Math.abs(bend) > 0.04 ? (
            <>Bending the phase leaves the first picture’s height untouched and widens the second. The wave ripples faster on one side than on the other, so it holds more momenta. A travelling packet ends up like this once it has spread.</>
          ) : shape === 'flat' ? (
            <>The steep sides need very short waves to build, which put long tails on the momentum. The product is {fmt(product / 0.5, 1)} times the least possible.</>
          ) : shape === 'two' ? (
            <>Two humps in position make fringes in momentum. The gap between fringes shrinks as the humps move apart.</>
          ) : (
            <>Any shape but the bell curve comes out above the limit. This one is {fmt(product / 0.5, 2)} times the least possible.</>
          )}
        </DemoCallout>
        <Legend>
          <PhaseKey>phase of ψ; the height is |ψ|²</PhaseKey>
          <Key colour={INK.prob}>chance of each momentum</Key>
          <Key colour={INK.exact}>one spread either side of the average</Key>
        </Legend>
        <DemoNote>The second picture is the squared size of the Fourier transform of the first. Δ is the standard deviation. Momentum is quoted in units of ħ per nanometre.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
