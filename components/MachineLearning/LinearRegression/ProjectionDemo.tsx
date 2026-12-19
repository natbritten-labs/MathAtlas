'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, WRAP_STAT } from '@/components/CollatzConjecture/shared/chart';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { dot, leastSquares } from '@/lib/machine-learning/linalg';
import { Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * Least squares with three examples, seen in the space of all possible data. The targets form one
 * vector y in 3D; every line's predictions lie in the plane spanned by (1, 1, 1) and the inputs
 * x. The best line's predictions ŷ are the foot of the perpendicular from y to that plane.
 */

const X = [-1, 0.4, 1];
type V3 = [number, number, number];

function projector(yaw: number, pitch: number, scale: number, cx: number, cy: number) {
  const cy_ = Math.cos(yaw);
  const sy_ = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return (v: V3): [number, number] => {
    const x1 = cy_ * v[0] - sy_ * v[1];
    const y1 = sy_ * v[0] + cy_ * v[1];
    const z2 = cp * v[2] + sp * y1;
    return [cx + scale * x1, cy - scale * z2];
  };
}

export function ProjectionDemo() {
  const [y, setY] = useState<V3>([0.2, 1.4, 0.6]);
  const [yaw, setYaw] = useState(-0.7);
  const w = useMemo(() => leastSquares(X.map((x) => [1, x]), y)!, [y]);
  const yhat = X.map((x) => w[0] + w[1] * x) as V3;
  const r = y.map((v, i) => v - yhat[i]) as V3;
  const ones: V3 = [1, 1, 1];
  const xs = X as V3;
  const orth = [dot(r, ones), dot(r, xs)];
  const rss = dot(r, r);
  const drag = useSinglePointerDrag<{ x0: number; yaw0: number }, SVGSVGElement>({
    onStart: (e) => ({ x0: e.clientX, yaw0: yaw }),
    onMove: (e, s) => setYaw(Math.max(-3, Math.min(3, s.yaw0 + (e.clientX - s.x0) / 120))),
  });

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
          <PixelSvg height={(wd) => Math.min(340, wd * 0.85)} label="The target vector y, the plane of possible predictions, and the projection ŷ">
            {(wd, h) => {
              const P = projector(yaw, 0.45, Math.min(wd, h) / 3.6, wd / 2, h * 0.62);
              const span = (a: number, b: number): V3 => [a * ones[0] + b * xs[0], a * ones[1] + b * xs[1], a * ones[2] + b * xs[2]];
              const corners = [span(-0.4, -1), span(1.6, -1), span(1.6, 1), span(-0.4, 1)].map(P);
              const axis = (v: V3, label: string) => {
                const [a, b] = P([0, 0, 0]);
                const [c, d] = P(v);
                return (
                  <g key={label}>
                    <line x1={a} y1={b} x2={c} y2={d} stroke={INK.axis} strokeWidth={1} />
                    <text x={c + 4} y={d} fontSize={FONT.tick} fill={INK.dim}>
                      {label}
                    </text>
                  </g>
                );
              };
              const [ox, oy] = P([0, 0, 0]);
              const [px, py] = P(y);
              const [hx, hy] = P(yhat);
              return (
                <svg x={0} y={0} width={wd} height={h} style={{ touchAction: 'pinch-zoom', cursor: 'grab' }} {...drag}>
                  <rect width={wd} height={h} fill="transparent" />
                  <polygon points={corners.map((c) => c.join(',')).join(' ')} fill="rgba(52,211,153,0.12)" stroke={INK.modelDim} />
                  {axis([2, 0, 0], 'example 1')}
                  {axis([0, 2, 0], 'example 2')}
                  {axis([0, 0, 2], 'example 3')}
                  <line x1={ox} y1={oy} x2={hx} y2={hy} stroke={INK.model} strokeWidth={2.5} />
                  <line x1={ox} y1={oy} x2={px} y2={py} stroke={INK.train} strokeWidth={2.5} />
                  <line x1={hx} y1={hy} x2={px} y2={py} stroke={INK.test} strokeWidth={2} strokeDasharray="5 3" />
                  <circle cx={px} cy={py} r={5} fill={INK.train} />
                  <circle cx={hx} cy={hy} r={5} fill={INK.model} />
                  <text x={px + 7} y={py - 6} fontSize={FONT.label} fill={INK.train}>
                    y
                  </text>
                  <text x={hx + 7} y={hy + 14} fontSize={FONT.label} fill={INK.model}>
                    ŷ
                  </text>
                </svg>
              );
            }}
          </PixelSvg>
        <Legend
          items={[
            { colour: INK.train, label: 'targets y', line: true },
            { colour: INK.model, label: 'predictions ŷ of the best line', line: true },
            { colour: INK.test, label: 'residual y − ŷ', line: true, dashed: true },
            { colour: INK.modelDim, label: 'every line’s possible predictions' },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <LabeledSlider
              key={i}
              label={`y at x = ${X[i]}`}
              value={y[i]}
              displayValue={y[i].toFixed(2)}
              min={-1.5}
              max={2}
              step={0.01}
              onValueChange={(v) => setY((old) => old.map((o, k) => (k === i ? v : o)) as V3)}
            />
          ))}
        </div>
        <LabeledSlider label="Turn the view (or drag the picture)" value={yaw} displayValue={`${Math.round((yaw * 180) / Math.PI)}°`} min={-3} max={3} step={0.01} onValueChange={setYaw} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat className={WRAP_STAT} value={`${w[1].toFixed(2)}x ${w[0] < 0 ? '−' : '+'} ${Math.abs(w[0]).toFixed(2)}`} label="best line" />
          <DemoStat value={rss.toFixed(4)} label="|y − ŷ|², the squared error" />
          <DemoStat value={Math.max(Math.abs(orth[0]), Math.abs(orth[1])) < 1e-9 ? '0 and 0' : `${orth[0].toExponential(1)}`} label="residual · 1 and residual · x" />
        </div>
        <DemoCallout>
          {rss < 1e-6 ? (
            <>The three points lie exactly on a line, so y is already in the plane: ŷ = y and the residual vanishes.</>
          ) : (
            <>
              The dashed residual meets the plane at a right angle: its dot products with (1, 1, 1) and with x = ({X.join(', ')}) are both zero, to rounding. Any other point of the
              plane is further from y, which is exactly the statement that no other line has smaller squared error.
            </>
          )}
        </DemoCallout>
        <DemoNote>One axis per example. A line y = b + wx predicts b·(1, 1, 1) + w·x, so its predictions range over the plane spanned by those two vectors.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
