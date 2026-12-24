'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { slice, steadyWave, transmission, wkb } from '@/lib/quantum-mechanics/barriers';
import { HBAR } from '@/lib/quantum-mechanics/units';
import { CanvasBox, DemoCallout, INK, Key, Legend, PlayButtons, clamp, curve, disc, drawArea, drawAxes, drawCurve, fmt, line, makePlot, sci, tick, useCanvas, useRedraw, useSimLoop } from '../shared/kit';
import { Handles, through, useOverlay } from '../shared/Handles';

/** A steady beam meeting a barrier of any shape, and the chance of getting through at every energy. */

const W = 1.6;
const AT = Array.from({ length: 7 }, (_, i) => (i * W) / 6);
const TOP = 3.4;
type Preset = 'wall' | 'hump' | 'pair' | 'slope' | 'own';
const PRESETS: Record<Exclude<Preset, 'own'>, number[]> = {
  wall: [0, 0, 1.6, 1.6, 0, 0, 0],
  hump: [0, 0.9, 1.9, 2.3, 1.9, 0.9, 0],
  pair: [0, 2.6, 0, 0, 0, 2.6, 0],
  slope: [0, 2.6, 2.1, 1.6, 1.1, 0.6, 0],
};
const X0 = -0.9;
const X1 = 2.3;
const plotOf = (w: number, h: number) => makePlot(w, h * 0.55, [X0, X1], [-0.4, TOP], { left: 56, right: 14, top: 14, bottom: 42 });
const xs = Float64Array.from({ length: 700 }, (_, i) => X0 + (i / 699) * (X1 - X0));

export function BarrierDemo() {
  const [preset, setPreset] = useState<Preset>('wall');
  const [shape, setShape] = useState(PRESETS.wall);
  const [E, setE] = useState(0.8);
  const [running, setRunning] = useState(true);
  const [box, width, height] = useOverlay();
  const t = useRef(0);
  const [tickNow, redraw] = useRedraw();
  const steps = useMemo(() => {
    const f = through(AT, shape);
    return slice((x) => clamp(f(x), -0.4, 4), 0, W, 96);
  }, [shape]);
  const wave = useMemo(() => steadyWave(E, steps, xs), [steps, E]);
  const { T, logT } = useMemo(() => transmission(E, steps), [steps, E]);
  const rough = wkb(E, steps);
  const spectrum = useMemo(
    () =>
      Array.from({ length: 420 }, (_, i) => {
        const e = 0.02 + (i / 419) * 2.98;
        return { e, T: transmission(e, steps).logT * Math.LOG10E, w: Math.log10(wkb(e, steps)) };
      }),
    [steps],
  );
  const peak = Math.max(...steps.map((s) => s.V));
  const forbidden = steps.filter((s) => s.V > E).length > 0;
  const floor = -8;

  useSimLoop(
    (dt) => {
      // One turn of the phase in two seconds, whatever the energy.
      t.current += dt * 0.5;
      redraw();
    },
    running,
    box,
  );

  const ref = useCanvas(
    (ctx, w, h) => {
      const p = plotOf(w, h);
      drawAxes(ctx, p, [-0.5, 0, 0.5, 1, 1.5, 2], [0, 1, 2, 3], { xLabel: 'position (nm)', yLabel: 'energy (eV)', fmtX: tick });
      const V: [number, number][] = [[X0, 0], [0, 0], ...steps.map((s, i) => [(i + 0.5) * s.w, s.V] as [number, number]), [W, 0], [X1, 0]];
      drawArea(ctx, p, V, -0.4, INK.potentialSoft);
      drawCurve(ctx, p, V, INK.potential, 2);
      line(ctx, p.left, p.y(E), p.left + p.width, p.y(E), INK.energySoft, 1.5);
      const c = Math.cos(-2 * Math.PI * t.current);
      const s = Math.sin(-2 * Math.PI * t.current);
      const size = 0.3;
      const env = (sign: number) => curve(xs, (i) => E + sign * size * Math.hypot(wave.re[i], wave.im[i]), 3);
      drawCurve(ctx, p, env(1), INK.prob, 1.6);
      drawCurve(ctx, p, env(-1), INK.prob, 1.6);
      drawCurve(ctx, p, curve(xs, (i) => E + size * (wave.re[i] * c - wave.im[i] * s), 2), INK.re, 2);
      ctx.save();
      ctx.translate(0, h * 0.55);
      const q = makePlot(w, h * 0.45, [0, 3], [floor, 0.4], { left: 56, right: 14, top: 10, bottom: 42 });
      drawAxes(ctx, q, [0, 1, 2, 3], [-8, -6, -4, -2, 0], { xLabel: 'energy of the beam (eV)', yLabel: 'chance', fmtY: (v) => (v === 0 ? '1' : `10^{${tick(v)}}`) });
      drawCurve(ctx, q, spectrum.map((r) => [r.e, r.w]), INK.exact, 1.4, [5, 4]);
      drawCurve(ctx, q, spectrum.map((r) => [r.e, r.T]), INK.prob, 2.2);
      const y = Math.max(floor, logT * Math.LOG10E);
      line(ctx, q.x(E), q.top, q.x(E), q.top + q.height, INK.energySoft, 1.5);
      disc(ctx, q.x(E), q.y(y), 5, INK.prob);
      ctx.restore();
    },
    [tickNow, steps, wave, spectrum, E],
  );

  const resonance = forbidden && T > 0.3 && T > 20 * rough;
  return (
    <DemoFrame>
      <CanvasBox>
        <div ref={box} className="relative h-[470px] w-full">
          <canvas ref={ref} className="h-full w-full" role="img" aria-label={`A beam of ${fmt(E, 2)} electronvolts meets a barrier ${fmt(peak, 1)} electronvolts high; the chance of getting through is ${sci(T, 1)}`} />
          {width > 0 && (
            <Handles
              plot={plotOf(width, height)}
              at={AT}
              values={shape}
              min={-0.3}
              max={3.2}
              step={0.1}
              colour={INK.potential}
              name={(i) => `Barrier height at ${fmt(AT[i], 1)} nanometres, in electronvolts`}
              onChange={(i, v) => {
                setPreset('own');
                setShape(shape.map((s, k) => (k === i ? v : s)));
              }}
            />
          )}
        </div>
      </CanvasBox>
      <DemoControls>
        <OptionGroup
          aria-label="Shape of the barrier"
          options={[
            { value: 'wall', label: 'One wall' },
            { value: 'hump', label: 'Wide hump' },
            { value: 'pair', label: 'Two walls' },
            { value: 'slope', label: 'Slope' },
            { value: 'own', label: 'Your own', disabled: preset !== 'own' },
          ]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            if (p !== 'own') setShape(PRESETS[p]);
          }}
        />
        <div className="flex flex-wrap items-end gap-4">
          <LabeledSlider className="min-w-[200px] flex-1" label="Energy of the beam" value={E} displayValue={`${fmt(E, 3)} eV`} min={0.05} max={3} step={0.005} onValueChange={setE} />
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={sci(T, 2)} label="chance of getting through" />
          <DemoStat value={forbidden ? sci(rough, 2) : 'no barrier left'} label="WKB estimate, exp(−2∫κ dx)" />
          <DemoStat value={`${sci(HBAR * 2 * Math.PI / E, 2)} fs`} label="one turn of the phase, shown in two seconds" />
        </div>
        <DemoCallout>
          {resonance ? (
            <>
              A resonance. Each wall alone would stop almost everything, yet {fmt(T * 100, 0)}% gets through both, because at this energy a wave fits between the walls and builds up there. The estimate, which looks only at how thick the walls are, misses it altogether.
            </>
          ) : !forbidden ? (
            <>The beam has more energy than the barrier is high, and a ball would sail over. The wave still loses {fmt((1 - T) * 100, 1)}% to reflection at the change of level.</>
          ) : T < 1e-6 ? (
            <>Only one electron in {sci(1 / T, 0)} gets through. Each extra bit of width or height divides the chance again, so it falls off a cliff rather than sliding down.</>
          ) : preset === 'pair' ? (
            <>Two walls with a space between. Look for the sharp peaks in the second picture and slide the energy onto one.</>
          ) : (
            <>Inside the barrier the wave does not travel. It dies away, and if there is any left at the far side it sets off again with the energy it came with.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>barrier (drag the grips)</Key>
          <Key colour={INK.re}>real part of ψ, moving</Key>
          <Key colour={INK.prob}>size of ψ; chance of getting through</Key>
          <Key colour={INK.exact} dashed>WKB estimate</Key>
        </Legend>
        <DemoNote>
          An electron. The barrier is cut into 96 flat steps, across each of which the equation is solved exactly and the pieces joined. The wave is drawn about the line of its own energy. Chances below 10⁻⁸ sit at the foot of
          the chart.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
