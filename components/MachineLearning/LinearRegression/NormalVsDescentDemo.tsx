'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { TRUTHS, fitLine, lineGradientDescent, lineStepLimit, meanSquaredError, sampleCurve, type Sample } from '@/lib/machine-learning/regression';
import { PlaneView, Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * Two routes to the same line. The normal equations give the least-squares line in one solve;
 * gradient descent walks to it through parameter space. Shifting the inputs away from zero makes
 * the loss valley long and thin, and descent slows down.
 */

const DATA_DOMAIN = { x0: -0.2, x1: 3.2, y0: -1.5, y1: 2.5 };

export function NormalVsDescentDemo() {
  const [seed, setSeed] = useState(2);
  const [extra, setExtra] = useState<Sample[]>([]);
  const [steps, setSteps] = useState(40);
  const [centred, setCentred] = useState(false);
  const base = useMemo(() => sampleCurve(TRUTHS.line.f, 12, 0.3, seed).map((p) => ({ x: 1.5 + 1.4 * p.x, y: p.y })), [seed]);
  const data = useMemo(() => [...base, ...extra], [base, extra]);
  const mean = data.reduce((a, p) => a + p.x, 0) / data.length;
  const used = useMemo(() => (centred ? data.map((p) => ({ x: p.x - mean, y: p.y })) : data), [data, centred, mean]);
  const exact = fitLine(used);
  const limit = lineStepLimit(used);
  const path = useMemo(() => lineGradientDescent(used, { b: -1, w: -1 }, 0.9 * limit, steps), [used, limit, steps]);
  const last = path[path.length - 1];
  const gap = Math.hypot(last.b - exact.b, last.w - exact.w);
  const lossExact = meanSquaredError(used, (x) => exact.b + exact.w * x);
  // Back to the original x for drawing.
  const toLine = (b: number, w: number) => (centred ? { b: b - w * mean, w } : { b, w });
  const L1 = toLine(exact.b, exact.w);
  const L2 = toLine(last.b, last.w);
  const pDomain = { x0: exact.b - 2.5, x1: exact.b + 2.5, y0: exact.w - 2.5, y1: exact.w + 2.5 };
  const heat = useMemo(() => {
    let hi = 0;
    for (let i = 0; i <= 10; i++) hi = Math.max(hi, meanSquaredError(used, (x) => pDomain.x0 + i * 0.5 + (pDomain.y0 + i * 0.5) * x));
    const span = Math.log(1 + hi) || 1;
    return (b: number, w: number): [number, number, number, number] => {
      const t = Math.min(1, Math.log(1 + meanSquaredError(used, (x) => b + w * x) - lossExact) / span);
      return [12 + 80 * t, 16 + 56 * t, 34 + 120 * t, 255];
    };
  }, [used, lossExact, pDomain.x0, pDomain.y0]);
  const cond = (() => {
    const n = used.length;
    const mx = used.reduce((a, p) => a + p.x, 0) / n;
    const mxx = used.reduce((a, p) => a + p.x * p.x, 0) / n;
    const tr = 1 + mxx;
    const disc = Math.sqrt(Math.max(0, tr * tr - 4 * (mxx - mx * mx)));
    return (tr + disc) / Math.max(1e-12, tr - disc);
  })();

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2" style={{ background: INK.background }}>
        <div className="space-y-1">
          <PlaneView domain={DATA_DOMAIN} label="Data with the exact least-squares line and the gradient descent line" maxSize={320} onTap={(x, y) => setExtra((e) => [...e, { x, y }].slice(-20))}>
            {({ sx, sy }) => (
              <g>
                <line x1={sx(-0.2)} x2={sx(3.2)} y1={sy(L1.b - 0.2 * L1.w)} y2={sy(L1.b + 3.2 * L1.w)} stroke={INK.truth} strokeWidth={4} opacity={0.6} />
                <line x1={sx(-0.2)} x2={sx(3.2)} y1={sy(L2.b - 0.2 * L2.w)} y2={sy(L2.b + 3.2 * L2.w)} stroke={INK.model} strokeWidth={2} />
                {data.map((p, i) => (
                  <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={4.5} fill={i >= base.length ? INK.pick : INK.train} />
                ))}
              </g>
            )}
          </PlaneView>
          <p className="text-center text-xs text-muted-foreground">the data (tap to add points)</p>
        </div>
        <div className="space-y-1">
          <PlaneView domain={pDomain} label="Loss over intercept and slope, with the descent path" maxSize={320} heat={heat} heatVersion={used} axes={false}>
            {({ sx, sy }) => (
              <g>
                <path d={pathThrough(path.map((p) => [sx(p.b), sy(p.w)]))} fill="none" stroke={INK.model} strokeWidth={1.8} />
                <circle cx={sx(exact.b)} cy={sy(exact.w)} r={6} fill={INK.truth} />
                <circle cx={sx(last.b)} cy={sy(last.w)} r={4} fill={INK.model} />
              </g>
            )}
          </PlaneView>
          <p className="text-center text-xs text-muted-foreground">loss over {centred ? 'intercept (centred)' : 'intercept b'} → and slope w ↑</p>
        </div>
        <div className="sm:col-span-2">
          <Legend
            items={[
              { colour: INK.truth, label: 'normal equations (exact)', line: true },
              { colour: INK.model, label: `gradient descent after ${path.length - 1} steps`, line: true },
            ]}
          />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Gradient descent steps" value={steps} min={0} max={400} onValueChange={(v) => setSteps(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={centred} onPressedChange={setCentred}>
            Centre x first
          </ToggleButton>
          <ActionButton onClick={() => setExtra((e) => e.slice(0, -1))} disabled={extra.length === 0}>
            Remove added point
          </ActionButton>
          <ActionButton onClick={() => (setExtra([]), setSeed((s) => s + 1))}>New data</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={gap < 1e-9 ? '< 10⁻⁹' : gap.toExponential(1)} label="distance from the exact answer" />
          <DemoStat value={cond.toFixed(1)} label="condition number of the loss" />
          <DemoStat value={(0.9 * limit).toFixed(3)} label="step size (90% of the limit)" />
        </div>
        <DemoCallout>
          {gap < 1e-6 ? (
            <>After {path.length - 1} steps gradient descent agrees with the normal equations to {gap < 1e-9 ? 'nine or more' : 'six or more'} decimal places: two methods, one answer.</>
          ) : centred ? (
            <>
              With x centred, the loss bowl is nearly round (condition number {cond.toFixed(1)}), so descent heads almost straight for the answer. Still {gap.toExponential(1)} away
              after {path.length - 1} steps.
            </>
          ) : (
            <>
              The inputs sit between 0 and 3, far from zero, so changing the slope also changes the predictions&apos; average, and the valley in the right-hand plot is long and
              tilted (condition number {cond.toFixed(1)}). Descent crawls along it. Try &ldquo;Centre x first&rdquo;.
            </>
          )}
        </DemoCallout>
        <DemoNote>The step size is 90% of the largest stable one, 2/λmax of the loss&apos;s Hessian, recomputed whenever the data change.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
