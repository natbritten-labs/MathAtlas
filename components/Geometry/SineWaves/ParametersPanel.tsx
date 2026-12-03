'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, toDegrees, vec } from '@/lib/geometry/core';
import { type Sinusoid, evaluateSinusoid, sampleFeatures, sinusoidFeatures } from '@/lib/geometry/waves';
import { type Board, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { plusText, radiansText, shiftText, xText } from './format';

/**
 * y = A sin(B(x − C)) + D with a slider for each number, and three handles
 * on the curve: K at the first peak after x = C (where B(x − C) = π/2; a
 * trough when A is negative) moves the wave sideways and sets A; M on the
 * midline at x = C sets D; N at the next peak sets the period, keeping K put.
 * Every reading in the table is measured off the sampled curve and set
 * beside the value the formula predicts.
 */

const VIEW = { xMin: -3.9, xMax: 13.0, yMin: -5.8, yMax: 5.8 };
/** Ranges of the four numbers. */
const A_MAX = 3;
const B_MIN = 0.5;
const B_MAX = 4;
const C_MAX = Math.PI;
const D_MAX = 2;
/** Handles stay this far inside the view. */
const EDGE = 0.7;
/** The stretch of x the measurements are taken over. */
const MEASURE: [number, number] = [-Math.PI, 4 * Math.PI];

type Unit = 'rad' | 'deg';
const UNITS: { value: Unit; label: string }[] = [
  { value: 'rad', label: 'x in radians' },
  { value: 'deg', label: 'x in degrees' },
];

const INITIAL: Sinusoid = { A: 2, B: 1, C: Math.PI / 4, D: 1 };

const keyX = (s: Sinusoid) => s.C + Math.PI / (2 * s.B);
const nextX = (s: Sinusoid) => keyX(s) + (2 * Math.PI) / s.B;
const handlesFor = (s: Sinusoid): Record<'K' | 'M' | 'N', Vec> => ({
  K: vec(keyX(s), s.A + s.D),
  M: vec(s.C, s.D),
  N: vec(nextX(s), s.A + s.D),
});
const nVisible = (s: Sinusoid) => nextX(s) <= VIEW.xMax - EDGE;

export function ParametersPanel() {
  const [wave, setWaveState] = useState<Sinusoid>(INITIAL);
  const [unit, setUnit] = useState<Unit>('rad');
  const waveRef = React.useRef(wave);
  waveRef.current = wave;

  const { ref, setPoints, bind } = useBoard<'K' | 'M' | 'N'>({
    view: VIEW,
    initial: handlesFor(INITIAL),
    draggable: (id) => id !== 'N' || nVisible(waveRef.current),
    constrain: (id, p) => {
      const s = waveRef.current;
      let next: Sinusoid = s;
      if (id === 'K') {
        const C = clamp(p.x - Math.PI / (2 * s.B), -C_MAX, C_MAX);
        next = { ...s, C, A: clamp(p.y - s.D, -A_MAX, A_MAX) };
      } else if (id === 'M') {
        next = { ...s, D: clamp(p.y, -D_MAX, D_MAX) };
      } else {
        // Keep K where it is: choose B for the new period, then C so the peak stays.
        const xK = keyX(s);
        const room = VIEW.xMax - EDGE - xK;
        const period = clamp(p.x - xK, (2 * Math.PI) / B_MAX, Math.min((2 * Math.PI) / B_MIN, room));
        const B = (2 * Math.PI) / period;
        next = { ...s, B, C: clamp(xK - Math.PI / (2 * B), -C_MAX, C_MAX) };
      }
      setWave(next, false);
      return handlesFor(next)[id];
    },
    deps: [wave, unit],
    draw: (b) => drawGraph(b, waveRef.current, unit),
  });

  function setWave(next: Sinusoid, moveHandles = true) {
    waveRef.current = next;
    setWaveState(next);
    if (moveHandles) setPoints(handlesFor(next));
  }
  // After a drag, the other handles follow.
  React.useEffect(() => {
    setPoints(handlesFor(wave));
  }, [wave, setPoints]);

  const f = sinusoidFeatures(wave);
  const m = sampleFeatures((x) => evaluateSinusoid(wave, x), MEASURE[0], MEASURE[1], 6000);
  const period = f.period ?? Number.NaN;
  const dp = unit === 'deg' ? 1 : 2;
  const cText = unit === 'deg' ? fixed(toDegrees(wave.C), 1) : fixed(wave.C, 2);
  const shift = shiftText('x', unit === 'deg' ? toDegrees(wave.C) : wave.C, dp);
  const equation = `y = ${fixed(wave.A, 1)} sin(${fixed(wave.B, 2)}(${shift}${unit === 'deg' && shift !== 'x' ? '°' : ''}))${plusText(wave.D, 1)}`;

  const rows: [string, string, string][] = [
    ['amplitude', `|A| = ${fixed(f.amplitude, 2)}`, fixed((m.max - m.min) / 2, 2)],
    [
      'period',
      unit === 'deg' ? `360° ÷ B = ${fixed(toDegrees(period), 1)}°` : `2π ÷ B = ${fixed(period, 2)}`,
      m.period === null ? '—' : unit === 'deg' ? `${fixed(toDegrees(m.period), 1)}°` : fixed(m.period, 2),
    ],
    ['midline', `D = ${fixed(f.midline, 2)}`, fixed((m.max + m.min) / 2, 2)],
    ['maximum', `D + |A| = ${fixed(f.max, 2)}`, fixed(m.max, 2)],
    ['minimum', `D − |A| = ${fixed(f.min, 2)}`, fixed(m.min, 2)],
  ];

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[340px] w-full touch-none sm:h-[420px]"
          aria-label={`The graph of ${equation}, with the faint graph of y = sin x for comparison. Drag K to move the peak (it sets the phase shift and the amplitude), M to move the midline, and N to change the period; or focus the picture, press Space to choose a handle and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={UNITS} value={unit} onValueChange={setUnit} aria-label="Unit of x" />
          <ActionButton onClick={() => setWave({ A: 1, B: 1, C: 0, D: 0 })}>Back to y = sin x</ActionButton>
          <ActionButton onClick={() => setWave(INITIAL)}>Reset</ActionButton>
        </div>
        <div className="overflow-x-auto rounded-md border bg-muted/30 px-3 py-2 text-center font-mono text-sm" style={{ color: INK.sine }}>
          {equation}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="A, amplitude (stretches up and down)" value={wave.A} min={-A_MAX} max={A_MAX} step={0.1} displayValue={fixed(wave.A, 1)} onValueChange={(A) => setWave({ ...wave, A })} />
          <LabeledSlider
            label="B, squeeze (repeats B times as often)"
            value={wave.B}
            min={B_MIN}
            max={B_MAX}
            step={0.05}
            displayValue={fixed(wave.B, 2)}
            onValueChange={(B) => setWave({ ...wave, B })}
          />
          <LabeledSlider
            label="C, phase shift (slides sideways)"
            value={wave.C}
            min={-C_MAX}
            max={C_MAX}
            step={Math.PI / 48}
            displayValue={unit === 'deg' ? `${cText}°` : radiansText(wave.C)}
            onValueChange={(C) => setWave({ ...wave, C })}
          />
          <LabeledSlider label="D, midline (lifts up and down)" value={wave.D} min={-D_MAX} max={D_MAX} step={0.1} displayValue={fixed(wave.D, 1)} onValueChange={(D) => setWave({ ...wave, D })} />
        </div>
        <div className="relative overflow-x-auto rounded-md border">
          <table className="w-full min-w-[360px] text-left text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-2 py-1.5 font-medium" />
                <th className="px-2 py-1.5 font-medium" style={{ color: INK.exact }}>
                  from the formula
                </th>
                <th className="px-2 py-1.5 font-medium">measured off the graph</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map(([name, formula, measured]) => (
                <tr key={name} className="border-b last:border-0">
                  <td className="px-2 py-1 font-sans text-muted-foreground">{name}</td>
                  <td className="px-2 py-1" style={{ color: INK.exact }}>
                    {formula}
                  </td>
                  <td className="px-2 py-1">{measured}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DemoCallout>
          The wave rises through its midline at x = C = {xText(wave.C, unit)}, peaks a quarter period later at{' '}
          {xText(keyX(wave), unit)}, and repeats every {unit === 'deg' ? `${fixed(toDegrees(period), 1)}°` : radiansText(period)} of x
          {unit === 'deg' ? ` (${radiansText(period)} radians)` : ` (${fixed(toDegrees(period), 1)}°)`}, because B(x − C) must grow
          by a full turn, 2π, and that takes 2π ÷ B.
          {wave.A < 0 ? ' A is negative, so the wave is turned upside down: K is now a trough, and the amplitude is |A|.' : ''}
          {wave.A === 0 ? ' With A = 0 the wave is flattened onto its midline.' : ''}
          {!nVisible(wave) ? ' The next peak is off the graph, so N is hidden; make B bigger to bring it back.' : ''}
        </DemoCallout>
        <Legend>
          <Key colour={INK.sine}>y = A sin(B(x − C)) + D</Key>
          <Key colour={INK.construct} dashed>
            y = sin x, for comparison
          </Key>
          <Key colour={INK.result}>midline, amplitude and period</Key>
          <Key colour={INK.handle}>K, M, N: drag them</Key>
        </Legend>
        <DemoNote>
          Drag K to slide the peak (it changes C and A), M to raise the midline (D), and N to set the period (B, with K held
          still), or use the sliders. Switching x to degrees only relabels the axis: the curve is the same, and a period of 2π
          radians is 360°. The measured column reads the highest and lowest points and the spacing of rising midline
          crossings off the drawn curve between x = −π and 4π.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function drawGraph(b: Board, s: Sinusoid, unit: Unit) {
  const { xMin, xMax, yMin, yMax } = b.visible;
  const f = sinusoidFeatures(s);

  // Grid and axes, with ticks every quarter or half turn of x.
  const step = b.scale * (Math.PI / 2) < 44 ? Math.PI : Math.PI / 2;
  for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
    b.segment(vec(x, yMin), vec(x, yMax), { colour: INK.grid, width: 1 });
    if (Math.abs(x) > 1e-9) b.text(vec(x, 0), xText(x, unit).replace('.0°', '°'), { colour: INK.dim, align: 'center', dy: 14 });
  }
  for (let y = Math.ceil(yMin); y <= yMax; y++) {
    b.segment(vec(xMin, y), vec(xMax, y), { colour: INK.grid, width: 1 });
    if (y !== 0 && y % 2 === 0) b.text(vec(0, y), y < 0 ? `−${-y}` : String(y), { colour: INK.dim, align: 'right', dx: -5, dy: 4 });
  }
  b.segment(vec(xMin, 0), vec(xMax, 0), { colour: INK.axis, width: 1 });
  b.segment(vec(0, yMin), vec(0, yMax), { colour: INK.axis, width: 1 });
  b.text(vec(xMax, 0), 'x', { colour: INK.muted, align: 'right', dx: -4, dy: -6 });

  const curve = (g: (x: number) => number): Vec[] => {
    const n = 900;
    return Array.from({ length: n + 1 }, (_, i) => {
      const x = xMin + ((xMax - xMin) * i) / n;
      return vec(x, g(x));
    });
  };

  // y = sin x, faint, for comparison.
  b.path(curve(Math.sin), { colour: INK.construct, width: 1.25, dash: [5, 4] });

  // Midline, maximum and minimum.
  b.line(vec(0, f.midline), vec(1, f.midline), { colour: INK.result, width: 1.25, dash: [7, 5] });
  if (f.amplitude > 0) {
    for (const y of [f.max, f.min]) b.line(vec(0, y), vec(1, y), { colour: 'rgba(52, 211, 153, 0.35)', width: 1, dash: [2, 4] });
  }
  b.text(vec(xMax, f.midline), 'midline y = D', { colour: INK.result, align: 'right', dx: -6, dy: f.amplitude > 0.6 ? -6 : 16 });

  b.path(curve((x) => evaluateSinusoid(s, x)), { colour: INK.sine, width: 3 });

  // The amplitude, from the midline to K, and the period, from K to N.
  const K = vec(keyX(s), s.A + s.D);
  const N = vec(nextX(s), s.A + s.D);
  if (Math.abs(s.A) > 0.25) {
    const foot = vec(K.x, s.D);
    b.arrow(foot, K, INK.result, 1.5);
    b.text(vec(K.x, s.D + s.A / 2), `|A| = ${fixed(Math.abs(s.A), 1)}`, { colour: INK.result, dx: 8, dy: 4 });
  }
  if (nVisible(s)) {
    const y = K.y + (s.A >= 0 ? 0.55 : -0.55);
    b.segment(vec(K.x, y), vec(N.x, y), { colour: INK.result, width: 1.25 });
    b.segment(vec(K.x, y - 0.18), vec(K.x, y + 0.18), { colour: INK.result, width: 1.25 });
    b.segment(vec(N.x, y - 0.18), vec(N.x, y + 0.18), { colour: INK.result, width: 1.25 });
    const per = f.period ?? 0;
    b.text(vec((K.x + N.x) / 2, y), `period ${unit === 'deg' ? `${fixed(toDegrees(per), 0)}°` : radiansText(per)}`, {
      colour: INK.result,
      align: 'center',
      dy: s.A >= 0 ? -6 : 16,
    });
    b.handle(N, 'N');
  }
  b.handle(vec(s.C, s.D), 'M');
  b.handle(K, 'K');
}
