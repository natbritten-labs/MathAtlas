'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { preference, shifted, universeOf } from '@/lib/cosmology/fits';
import { dimming } from '@/lib/relativity/cosmology';
import { flatUniverse } from '@/lib/cosmology/universe';
import { UNION3_INVERSE_COVARIANCE, UNION3_MU, UNION3_Z } from '@/lib/relativity/data/union3';
import { arrow, Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, Stage, useTask } from '../shared/kit';

const ERRORS = UNION3_Z.map((_, i) => 1 / Math.sqrt(UNION3_INVERSE_COVARIANCE[(i * (i + 3)) / 2]));
const average = (v: readonly number[]) => v.reduce((a, x, i) => a + x / ERRORS[i] ** 2, 0) / ERRORS.reduce((a, e) => a + 1 / e ** 2, 0);
const ALL = { supernovae: true, rulers: true, cmb: true } as const;
const REAL = preference(ALL);
const WHERE = [{ value: '0.12', label: 'z up to 0.1' }, { value: '0.22', label: 'z up to 0.2' }, { value: '0.42', label: 'z up to 0.4' }] as const;
const MOST_SHIFT = 0.12;
const AMOUNTS = Array.from({ length: 49 }, (_, i) => -MOST_SHIFT + (2 * MOST_SHIFT * i) / 48);
/** How small a mistake with nearby supernovae would undo, or strengthen, the case for changing dark energy. */
export function HideMistakeDemo() {
  const [shift, setShift] = useState(0);
  const [below, setBelow] = useState<(typeof WHERE)[number]['value']>('0.12');
  const z = Number(below);
  const now = useMemo(() => preference(ALL, shifted(shift, z)), [shift, z]);
  const { result: scan, busy } = useTask('shifts', { amounts: AMOUNTS, below: z }, below);
  const flat = useMemo(() => flatUniverse(REAL.constant), []);
  const points = useMemo(() => {
    const mu = shifted(shift, z);
    const model = dimming(flat, UNION3_Z);
    // Only differences between the points count, so their common height is set to fit the constant.
    const height = average(UNION3_MU.map((m, i) => m - model[i]));
    return UNION3_Z.map((v, i) => [v, mu[i] - height - model[i], ERRORS[i]] as const);
  }, [shift, z, flat]);
  const best = useMemo(() => {
    const zs = Array.from({ length: 60 }, (_, i) => 0.03 * (2.5 / 0.03) ** (i / 59));
    const [m, c] = [dimming(universeOf('evolving', now.at), zs), dimming(flat, zs)];
    // The height of the curve is free as well: set it to pass through the points as they are now.
    const model = dimming(universeOf('evolving', now.at), UNION3_Z);
    const fixed = dimming(flat, UNION3_Z);
    const height = average(points.map(([, y], i) => y - (model[i] - fixed[i])));
    return zs.map((v, i) => [v, m[i] - c[i] + height] as [number, number]);
  }, [now, flat, points]);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Supernovae, compared with a constant">
          <Stage
            label="Differences between supernova brightness and the best universe with constant dark energy"
            height={(w) => clamp(w * 0.95, 310, 400)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0.03, 2.5], y: [-0.24, 0.24], logX: true, xTicks: [0.05, 0.1, 0.5, 1, 2], yTicks: [-0.2, -0.1, 0, 0.1, 0.2], xName: 'redshift', yName: 'fainter ↑, magnitudes', left: 40 });
              ctx.fillStyle = 'rgba(34, 211, 238, 0.09)';
              ctx.fillRect(c.left, c.top, c.X(z) - c.left, c.bottom - c.top);
              c.level(0, INK.standard, [4, 4], 1.4);
              c.curve(best, INK.energy, 2.4);
              points.forEach(([x, y, e]) => c.dot(x, y, x < z ? INK.model : INK.data, 3.6, e));
              if (Math.abs(shift) > 0.004) arrow(ctx, c.X(0.036), c.Y(0), c.X(0.036), c.Y(shift), INK.model, 2, 7);
            }}
          />
        </Panel>
        <Panel title="Evidence that dark energy changes">
          <Stage
            label="Strength of the evidence against the size of the shift"
            height={(w) => clamp(w * 0.95, 310, 400)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-MOST_SHIFT, MOST_SHIFT], y: [0, 6], xTicks: [-0.1, -0.05, 0, 0.05, 0.1], yTicks: [0, 1, 2, 3, 4, 5, 6], xName: 'shift of the nearby supernovae, magnitudes', yName: 'standard errors, σ', left: 30 });
              c.level(5, INK.light, [4, 4], 1.4);
              if (scan && !busy) c.curve(scan, INK.energy, 2.6);
              c.dot(shift, now.sigmas, INK.model, 6);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.model} dot>supernovae you shift</Key>
          <Key colour={INK.standard} dashed>constant dark energy</Key>
          <Key colour={INK.energy}>best changing one</Key>
          <Key colour={INK.light} dashed>usual bar for a discovery</Key>
        </Legend>
        <LabeledSlider label="Shift the nearby supernovae" value={shift} min={-MOST_SHIFT} max={MOST_SHIFT} step={0.002} displayValue={`${fmt(100 * (10 ** (Math.abs(shift) / 2.5) - 1), 1)}% ${shift > 0 ? 'fainter' : shift < 0 ? 'brighter' : ''}`} onValueChange={setShift} />
        <OptionGroup aria-label="Which supernovae" value={below} onValueChange={setBelow} options={WHERE} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setShift(0)}>As published</ActionButton>
          <ActionButton onClick={() => setShift(-0.04)}>4% brighter</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fmt(now.sigmas, 1)} σ`} label={`as published: ${fmt(REAL.sigmas, 1)} σ`} />
          <DemoStat value={`${fmt(now.at[0], 2).replace('-', '−')}, ${fmt(now.at[1], 1).replace('-', '−')}`} label="best w_{0} and w_{a}" />
          <DemoStat value={now.drop > 41 ? 'under 1 in a billion' : `1 in ${Number(Math.exp(now.drop / 2).toPrecision(2)).toLocaleString('en-US')}`} label="chance of this by luck, if it is constant (bell curve)" />
        </div>
        <Callout>
          {Math.abs(shift) < 0.003 ? <>The nearest supernovae were found by other telescopes than the far ones, and matching the two is hard. How large would a mistake have to be to matter? Try.</> : now.sigmas < REAL.sigmas - 0.4 ? <>A shift of {fmt(100 * (10 ** (Math.abs(shift) / 2.5) - 1), 1)}%, and the evidence drops to {fmt(now.sigmas, 1)}σ. Teams work hard to rule out mistakes of a few percent, and corrections in 2025 and 2026 did bring some results down.</> : now.sigmas > REAL.sigmas + 0.4 ? <>In this direction the evidence would grow to {fmt(now.sigmas, 1)}σ. A mistake can hide an effect as well as fake one.</> : <>This shift hardly matters.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Union3, DESI DR2 and the angle of the spots seen by Planck. The rulers and the microwave background, without any supernovae, also lean towards a change, by about 3σ in DESI’s own analysis. A mistake here would not explain that.</p>
      </DemoControls>
    </DemoFrame>
  );
}
