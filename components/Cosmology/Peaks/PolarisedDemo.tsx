'use client';

import { useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { PLANCK_EE, PLANCK_TE, PLANCK_TT } from '@/lib/cosmology/data/planck';
import { PLANCK } from '@/lib/cosmology/recombination';
import { Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, layout, Legend, SMALL, Stage, useTask, type Axes } from '../shared/kit';

const X = { x: [30, 1200] as [number, number], xTicks: [200, 400, 600, 800, 1000], left: 42 };
const ROWS = [
  { key: 'tt', name: 'temperature, μK²', data: PLANCK_TT, axes: { ...X, xText: () => '', y: [0, 6600], yTicks: [0, 2000, 4000, 6000], yName: 'temperature, μK²' } as Axes, height: 160 },
  { key: 'te', name: 'both together, μK²', data: PLANCK_TE, axes: { ...X, xText: () => '', y: [-170, 150], yTicks: [-100, 0, 100], yName: 'temperature and polarisation together, μK²' } as Axes, height: 160 },
  { key: 'ee', name: 'polarisation, μK²', data: PLANCK_EE, axes: { ...X, xText: (l: number) => `${fmt(180 / l, l > 500 ? 2 : 1)}°`, y: [0, 48], yTicks: [0, 20, 40], xName: 'size on the sky', yName: 'polarisation, μK²' } as Axes, height: 190 },
] as const;
/** Predict the polarisation from the temperature, then look. */
export function PolarisedDemo() {
  const [open, setOpen] = useState(false);
  const [l, setL] = useState(310);
  const [baryons, setBaryons] = useState(PLANCK.baryons);
  const { result, busy } = useTask('sky', { recipe: { ...PLANCK, baryons }, top: 1200 }, String(baryons));
  const drag = (x: number, w: number, h: number) => setL(clamp(Math.round(layout(w, h, ROWS[0].axes).atX(x)), 30, 1190));
  const at = (k: 'tt' | 'te' | 'ee') => result?.[k][l] ?? NaN;
  // Is the marker near a high point of one curve and a low point of the other?
  const rank = (k: 'tt' | 'ee') => {
    if (!result) return 0.5;
    const near = Array.from(result[k].slice(Math.max(30, l - 170), Math.min(1200, l + 170)));
    const [lo, hi] = [Math.min(...near), Math.max(...near)];
    return (at(k) - lo) / (hi - lo);
  };
  const [rt, re] = [rank('tt'), rank('ee')];
  return (
    <DemoFrame>
      <div className="px-2 pt-2">
        {ROWS.map((r) => (
          <Stage<true>
            key={r.key}
            label={`Spectrum: ${r.name}`}
            height={() => r.height}
            pointer={{ start: (x, _y, w, h) => (drag(x, w, h), true), move: (x, _y, _s, w, h) => drag(x, w, h) }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, r.axes);
              if (r.key === 'te') c.level(0, INK.axis);
              if (r.key === 'tt' || open) r.data.filter((b) => b[0] < 1200).forEach(([x, y, e]) => c.dot(x, y, INK.data, 2.6, e));
              if (result) c.curve(Array.from({ length: 1171 }, (_, i) => [i + 30, result[r.key][i + 30]]), INK.model, 2.4);
              else label(ctx, 'Computing…', (c.left + c.right) / 2, (c.top + c.bottom) / 2, INK.dim, 'center', SMALL);
              c.upright(l, INK.here, [4, 4], 1.2);
            }}
          />
        ))}
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.model}>computed</Key>
          <Key colour={INK.data} dot>measured by Planck</Key>
        </Legend>
        <ToggleButton pressed={open} onPressedChange={setOpen}>Show the measured polarisation</ToggleButton>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Size on the sky" value={l} min={30} max={1190} step={1} displayValue={`${fmt(180 / l, 2)}°`} onValueChange={setL} />
          <LabeledSlider label="Ordinary matter" value={baryons} min={0.008} max={0.05} step={0.0005} displayValue={`${fmt(baryons / PLANCK.baryons, 2)} × real`} onValueChange={setBaryons} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={result ? `${fmt(Math.sqrt(Math.max(0, at('tt'))), 0)} μK` : '…'} label="temperature spots of this size" />
          <DemoStat value={result ? `${fmt(Math.sqrt(Math.max(0, at('ee'))), 1)} μK` : '…'} label="polarisation of this size" />
          <DemoStat value={result ? `${fmt(Math.sqrt(Math.max(0, at('ee')) / Math.max(1e-9, at('tt'))) * 100, 0)}%` : '…'} label="the second, of the first" />
        </div>
        <Callout>
          {busy ? <>Computing…</> : !open ? <>The recipe was chosen for the temperature. From it, the two lower curves follow with nothing left to adjust. Think about what you expect, then look at the measurements.</> : Math.abs(baryons / PLANCK.baryons - 1) > 0.12 ? <>With the wrong amount of ordinary matter, all three curves miss.</> : rt < 0.35 && re > 0.65 ? <>Here the temperature is in a valley and the polarisation at a peak. The two are out of step, because heat shows how far the gas has been squeezed and polarisation shows how fast it moves. A swing is fastest in the middle.</> : rt > 0.65 && re < 0.35 ? <>Here it is the other way round: the gas had stopped at the end of its swing, so its light is hot and hardly polarised.</> : <>The points lie on curves that were computed without them. This is one of the strongest signs that the picture of sound waves is right.</>}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
