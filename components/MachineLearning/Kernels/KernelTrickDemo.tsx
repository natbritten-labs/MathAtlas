'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, WRAP_STAT, superscript } from '@/components/CollatzConjecture/shared/chart';
import { gramMatrix, kernel, polynomialFeatureCount, polynomialFeatures, type KernelKind } from '@/lib/machine-learning/kernels';
import { symmetricEigen } from '@/lib/machine-learning/linalg';
import { PlaneView, Legend } from '../shared/PlaneView';
import { MatrixGrid, divergingColour } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * Two halves. First, the polynomial kernel (1 + a·b)^d computed two ways: by building the explicit
 * feature vectors φ(a), φ(b) and taking their dot product, and by the formula, which never builds
 * them. Second, the Gram matrix of eight points under a chosen kernel, and its eigenvalues: a valid
 * kernel's Gram matrix never has a negative one.
 */

const DOMAIN = { x0: -1.5, x1: 1.5, y0: -1.5, y1: 1.5 };
const EIGHT: [number, number][] = [
  [0.2, 0.1],
  [-0.6, 0.5],
  [0.9, -0.3],
  [-0.2, -0.8],
  [0.5, 0.9],
  [-1.0, -0.2],
  [0.1, 0.4],
  [0.7, 0.6],
];
const INPUTS = [
  { n: 2, label: 'a point in the plane' },
  { n: 784, label: 'a 28 × 28 image' },
  { n: 150528, label: 'a 224 × 224 colour image' },
];

function big(v: number): string {
  if (v < 1e6) return Math.round(v).toLocaleString('en-US');
  const e = Math.floor(Math.log10(v));
  return `${(v / 10 ** e).toFixed(1)} × 10${superscript(e)}`;
}

export function KernelTrickDemo() {
  const [a, setA] = useState<[number, number]>([0.8, 0.3]);
  const [b, setB] = useState<[number, number]>([-0.4, 0.9]);
  const [d, setD] = useState(3);
  const [kind, setKind] = useState<KernelKind>('rbf');
  const fa = polynomialFeatures(a, d);
  const fb = polynomialFeatures(b, d);
  const explicit = fa.reduce((s, v, i) => s + v * fb[i], 0);
  const direct = kernel({ kind: 'polynomial', degree: d }, a, b);
  const G = useMemo(() => gramMatrix({ kind, degree: 2, gamma: 1 }, EIGHT), [kind]);
  const rel = Math.abs(explicit - direct) / Math.max(1e-300, Math.abs(direct));
  const eig = useMemo(() => symmetricEigen(G).values, [G]);
  const minEig = Math.min(...eig);
  const scale = Math.max(...G.flat().map(Math.abs), 1e-9);

  const callout =
    minEig < -1e-9 ? (
      <>
        The sigmoid &ldquo;kernel&rdquo; tanh(a·b − 1) has a negative eigenvalue here ({minEig.toFixed(3)}), so no feature map can produce it: there is no φ with φ(a)·φ(a) =
        tanh(|a|² − 1) &lt; 0 for a short vector a. It was widely used anyway, because of its resemblance to a neural network, but the SVM&apos;s optimisation is then no longer
        guaranteed to be convex.
      </>
    ) : (
      <>
        Smallest eigenvalue {minEig.toFixed(4)} ≥ 0, as it must be: Σ c<sub>i</sub>c<sub>j</sub>k(x<sub>i</sub>, x<sub>j</sub>) = |Σ c<sub>i</sub>φ(x<sub>i</sub>)|² can never be
        negative. Meanwhile the explicit and kernel computations above {rel === 0 ? 'agree exactly' : `differ only by rounding, a relative ${rel.toExponential(0)}`}, though the kernel takes a dot product of length 2 and the explicit route one of length {polynomialFeatureCount(2, d)}.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView
          domain={DOMAIN}
          label="Two draggable points a and b"
          maxSize={260}
          points={[
            { x: a[0], y: a[1], fill: INK.pick, r: 7 },
            { x: b[0], y: b[1], fill: INK.gradient, r: 7 },
          ]}
          onDragPoint={(i, x, y) => (i === 0 ? setA([x, y]) : setB([x, y]))}
        >
          {({ sx, sy }) => (
            <g fontSize={FONT.tick} fill={INK.text}>
              <text x={sx(a[0]) + 10} y={sy(a[1]) - 8}>
                a
              </text>
              <text x={sx(b[0]) + 10} y={sy(b[1]) - 8}>
                b
              </text>
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            { colour: INK.pick, label: `a = (${a[0].toFixed(2)}, ${a[1].toFixed(2)})` },
            { colour: INK.gradient, label: `b = (${b[0].toFixed(2)}, ${b[1].toFixed(2)})` },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Degree d of (1 + a·b)^d" value={d} displayValue={String(d)} min={1} max={8} step={1} onValueChange={(v) => setD(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={String(fa.length)} label="features in φ(a)" />
          <DemoStat className={WRAP_STAT} value={explicit.toPrecision(7)} label="φ(a)·φ(b), built explicitly" />
          <DemoStat className={WRAP_STAT} value={direct.toPrecision(7)} label="(1 + a·b)^d, never built" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" style={{ color: INK.text }}>
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="py-1 pr-3 font-normal">Input</th>
                <th className="py-1 pr-3 font-normal">features of degree ≤ {d}</th>
                <th className="py-1 font-normal">kernel cost</th>
              </tr>
            </thead>
            <tbody>
              {INPUTS.map((r) => (
                <tr key={r.n} className="border-t border-border/50">
                  <td className="py-1 pr-3">{r.label}</td>
                  <td className="py-1 pr-3 font-mono">{big(polynomialFeatureCount(r.n, d))}</td>
                  <td className="py-1 font-mono">{r.n.toLocaleString('en-US')} + 1</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-2 border-t border-border/60 pt-3">
          <OptionGroup<KernelKind>
            aria-label="Kernel for the Gram matrix"
            value={kind}
            onValueChange={setKind}
            options={[
              { value: 'linear', label: 'Linear a·b' },
              { value: 'polynomial', label: '(1 + a·b)²' },
              { value: 'rbf', label: 'Gaussian e^(−|a−b|²)' },
              { value: 'sigmoid', label: 'tanh(a·b − 1)' },
            ]}
          />
          <div className="mx-auto max-w-sm">
            <MatrixGrid
              values={G}
              colour={(v) => divergingColour(v / scale)}
              label="Gram matrix of eight points under the chosen kernel"
              rowLabels={EIGHT.map((_, i) => `x${i + 1}`)}
              format={(v) => v.toFixed(1)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-xs" aria-label="Eigenvalues of the Gram matrix">
            {eig.map((v, i) => (
              <span key={i} className="rounded px-1.5 py-0.5" style={{ background: INK.panel, color: v < -1e-9 ? INK.test : INK.model }}>
                {v.toFixed(3)}
              </span>
            ))}
          </div>
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Drag a and b. The eight points for the Gram matrix are fixed; green cells are positive entries, rose negative, and the chips list the matrix&apos;s eigenvalues, negative
          ones in rose.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
