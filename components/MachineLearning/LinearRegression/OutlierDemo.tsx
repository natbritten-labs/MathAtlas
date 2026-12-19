'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { TRUTHS, robustLine, sampleCurve, type RobustLoss } from '@/lib/machine-learning/regression';
import { PlaneView, Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * One point you can drag anywhere, and three lines fitted to all the points: least squares,
 * least absolute deviations and Huber's compromise. Squaring makes one far point count for a lot.
 */

const DOMAIN = { x0: -1.2, x1: 1.2, y0: -2.5, y1: 2.5 };
const COLOURS: Record<RobustLoss, string> = { squares: INK.model, absolute: INK.gradient, huber: INK.truth };
const NAMES: Record<RobustLoss, string> = { squares: 'squared error', absolute: 'absolute error', huber: 'Huber' };

export function OutlierDemo() {
  const base = useMemo(() => sampleCurve(TRUTHS.line.f, 14, 0.12, 5), []);
  const [out, setOut] = useState({ x: 0.85, y: -2 });
  const data = [...base, out];
  const fits = (['squares', 'absolute', 'huber'] as RobustLoss[]).map((k) => ({ k, fit: robustLine(data, k) }));
  const clean = robustLine(base, 'squares');
  const shift = (k: number) => Math.abs(fits[k].fit.w - clean.w);

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView domain={DOMAIN} label="Points with one draggable outlier and three fitted lines" points={[{ ...out, fill: INK.test, r: 8 }]} onDragPoint={(_, x, y) => setOut({ x, y })}>
          {({ sx, sy }) => (
            <g>
              {fits.map(({ k, fit }) => (
                <line key={k} x1={sx(-1.2)} x2={sx(1.2)} y1={sy(fit.b - 1.2 * fit.w)} y2={sy(fit.b + 1.2 * fit.w)} stroke={COLOURS[k]} strokeWidth={2.2} />
              ))}
              {base.map((p, i) => (
                <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={4.5} fill={INK.train} />
              ))}
            </g>
          )}
        </PlaneView>
        <Legend items={[{ colour: INK.test, label: 'the outlier (drag it)' }, ...fits.map(({ k }) => ({ colour: COLOURS[k], label: NAMES[k], line: true }))]} />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Outlier x" value={out.x} displayValue={out.x.toFixed(2)} min={-1.1} max={1.1} step={0.01} onValueChange={(x) => setOut((o) => ({ ...o, x }))} />
          <LabeledSlider label="Outlier y" value={out.y} displayValue={out.y.toFixed(2)} min={-2.4} max={2.4} step={0.01} onValueChange={(y) => setOut((o) => ({ ...o, y }))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {fits.map(({ k, fit }) => (
            <DemoStat key={k} value={fit.w.toFixed(2)} label={`slope, ${NAMES[k]}`} />
          ))}
        </div>
        <DemoCallout>
          {shift(0) < 0.05 ? (
            <>The point sits close to the others&apos; line, so all three fits agree. Drag it far above or below, near one end.</>
          ) : (
            <>
              One point has moved the least-squares slope by {shift(0).toFixed(2)}, against {shift(1).toFixed(2)} for absolute error and {shift(2).toFixed(2)} for Huber. Squaring
              a residual of 2 gives 4, so a single far point can outweigh many near ones; absolute error gives it weight 2, no more than its distance. Points far out along x pull
              hardest, because they have the most leverage over the slope.
            </>
          )}
        </DemoCallout>
        <DemoNote>Absolute-error and Huber fits are computed by iteratively reweighted least squares. Huber&apos;s loss is squared within 0.3 of the line and linear beyond.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
