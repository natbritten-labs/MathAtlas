'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeDataset, VIEW, type LabeledPoint } from '@/lib/machine-learning/datasets';
import { linearWeights, supportVectors, svmScore, trainSvm, type KernelKind } from '@/lib/machine-learning/kernels';
import { PlaneView, Legend, shade } from '../shared/PlaneView';
import { contourSegments } from '../shared/contour';
import { CLASS_HEX, CLASS_RGB, INK } from '../shared/palette';

/**
 * A soft-margin support vector machine trained by SMO whenever anything changes. Solid line: the
 * decision boundary (score 0). Dashed lines: the margin (score ±1). Ringed points are the support
 * vectors, the only training points the boundary depends on.
 */

const DOMAIN = { x0: -VIEW, x1: VIEW, y0: -VIEW, y1: VIEW };
type Preset = 'gap' | 'moons' | 'rings';
type Kind = Exclude<KernelKind, 'sigmoid'>;

function preset(p: Preset): LabeledPoint[] {
  if (p === 'gap') return makeDataset('blobs', 40, 0, 8).map((q) => ({ ...q, x: q.x * 1.2, y: q.y * 1.2 }));
  if (p === 'moons') return makeDataset('moons', 80, 0.15, 8);
  return makeDataset('rings', 80, 0.08, 8);
}

export function SvmDemo() {
  const [which, setWhich] = useState<Preset>('gap');
  const [points, setPoints] = useState<LabeledPoint[]>(() => preset('gap'));
  const [kind, setKind] = useState<Kind>('linear');
  const [logC, setLogC] = useState(2);
  const [logGamma, setLogGamma] = useState(0);
  const [label, setLabel] = useState(1);
  const C = 10 ** logC;
  const gamma = 10 ** logGamma;
  const model = useMemo(
    () =>
      trainSvm(
        points.map((p) => [p.x, p.y]),
        points.map((p) => (p.label === 1 ? 1 : -1)),
        { kind, degree: 3, gamma },
        C,
        20000,
      ),
    [points, kind, gamma, C],
  );
  const sv = useMemo(() => new Set(supportVectors(model)), [model]);
  const score = useMemo(() => (x: number, y: number) => svmScore(model, [x, y]), [model]);
  const lines = useMemo(() => [-1, 0, 1].map((lv) => ({ lv, segs: contourSegments(score, DOMAIN, 60, lv) })), [score]);
  const heat = useMemo(
    () => (x: number, y: number) => {
      const s = score(x, y);
      return shade(CLASS_RGB[s > 0 ? 1 : 0], Math.abs(s) < 1 ? 0.14 : 0.3);
    },
    [score],
  );
  const errors = points.filter((p) => (score(p.x, p.y) > 0 ? 1 : 0) !== p.label).length;
  const w = kind === 'linear' && points.length ? linearWeights(model) : null;
  const margin = w ? 2 / Math.hypot(w[0], w[1]) : null;
  const atBound = model.alpha.filter((a) => a >= C - 1e-6).length;
  const bothClasses = points.some((p) => p.label === 0) && points.some((p) => p.label === 1);

  let callout: React.ReactNode;
  if (!bothClasses) callout = <>Add points of both classes to train the machine.</>;
  else if (kind === 'linear' && which === 'rings' && errors > points.length / 4)
    callout = <>A linear SVM still draws a straight line, and no straight line separates a ring from its centre: {errors} errors. Switch to the Gaussian kernel.</>;
  else if (kind === 'rbf' && gamma >= 20)
    callout = (
      <>
        With γ = {gamma.toFixed(0)} each Gaussian bump is narrower than the gaps between points, so {sv.size} of {points.length} points are support vectors and each sits in an
        island of its own. Zero training errors, and a boundary that would generalise badly. This is the kernel version of k = 1.
      </>
    );
  else if (C < 0.1)
    callout = (
      <>
        A small C (= {C.toFixed(2)}) makes violations cheap: the margin widens and {atBound} points sit inside it or on the wrong side, each with its multiplier at the cap α = C.
        The boundary is now an average over many points rather than a few.
      </>
    );
  else
    callout = (
      <>
        {sv.size} of {points.length} points are support vectors (ringed). The boundary depends only on them: tap to add a point well away from the dashed lines and nothing moves;
        add one inside the margin and it does.
        {margin !== null && errors === 0 ? ` The margin is ${margin.toFixed(2)} wide, the widest strip between the classes.` : ''}
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={DOMAIN}
          label="Training points, the SVM decision boundary and margin, with support vectors ringed"
          heat={heat}
          heatVersion={model}
          heatCells={72}
          points={points.map((p, i) => ({ x: p.x, y: p.y, fill: CLASS_HEX[p.label], r: 4, ring: sv.has(i) ? INK.pick : undefined }))}
          onTap={(x, y) => setPoints((ps) => [...ps, { x, y, label }].slice(-120))}
        >
          {({ sx, sy }) => (
            <g>
              {lines.map(({ lv, segs }) =>
                segs.map((s, i) => (
                  <line
                    key={`${lv}-${i}`}
                    x1={sx(s[0])}
                    y1={sy(s[1])}
                    x2={sx(s[2])}
                    y2={sy(s[3])}
                    stroke={lv === 0 ? INK.model : INK.modelDim}
                    strokeWidth={lv === 0 ? 2.5 : 1.5}
                    strokeDasharray={lv === 0 ? undefined : '4 3'}
                  />
                )),
              )}
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            { colour: CLASS_HEX[0], label: 'class −1' },
            { colour: CLASS_HEX[1], label: 'class +1' },
            { colour: INK.model, label: 'boundary, score 0', line: true },
            { colour: INK.modelDim, label: 'margin, score ±1', line: true, dashed: true },
            { colour: INK.pick, label: 'support vector', hollow: true },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<Preset>
          aria-label="Starting data"
          value={which}
          onValueChange={(p) => {
            setWhich(p);
            setPoints(preset(p));
          }}
          options={[
            { value: 'gap', label: 'Two clouds' },
            { value: 'moons', label: 'Moons' },
            { value: 'rings', label: 'Ring' },
          ]}
        />
        <OptionGroup<Kind>
          aria-label="Kernel"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'linear', label: 'Linear' },
            { value: 'polynomial', label: 'Polynomial, degree 3' },
            { value: 'rbf', label: 'Gaussian' },
          ]}
        />
        <OptionGroup<number>
          aria-label="Class of the next tapped point"
          value={label}
          onValueChange={setLabel}
          options={[
            { value: 0, label: 'Tap adds class −1', tone: 'cyan' },
            { value: 1, label: 'Tap adds class +1', tone: 'orange' },
          ]}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Penalty C" value={logC} displayValue={C < 1 ? C.toFixed(2) : C.toFixed(0)} min={-2} max={3} step={0.1} onValueChange={setLogC} />
          <LabeledSlider
            label="Gaussian width γ"
            value={logGamma}
            displayValue={gamma < 1 ? gamma.toFixed(2) : gamma.toFixed(1)}
            min={-1}
            max={2}
            step={0.1}
            onValueChange={setLogGamma}
            disabled={kind !== 'rbf'}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setPoints((ps) => ps.slice(0, -1))} disabled={points.length === 0}>
            Remove last point
          </ActionButton>
          <ActionButton onClick={() => setPoints(preset(which))}>Reset points</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${sv.size}/${points.length}`} label="support vectors" />
          <DemoStat value={String(errors)} label="training errors" />
          <DemoStat value={margin !== null ? margin.toFixed(2) : '—'} label={kind === 'linear' ? 'margin width 2/|w|' : 'margin width (linear only)'} />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Trained by sequential minimal optimisation ({model.iterations.toLocaleString('en-US')} pair updates). Score f(x) = Σ αᵢyᵢk(xᵢ, x) + b; the Gaussian kernel is e
          <sup>−γ|a − b|²</sup>.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
