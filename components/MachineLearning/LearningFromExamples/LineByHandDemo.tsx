'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { TRUTHS, fitLine, lineGradientDescent, lineStepLimit, meanSquaredError, sampleCurve } from '@/lib/machine-learning/regression';
import { PlaneView, Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';

/**
 * Fit a line by hand: drag its two handles (or use the sliders) and watch the squared errors and
 * their mean, the loss. Then hand the job to gradient descent and watch it walk to the best line.
 */

const DOMAIN = { x0: -1.25, x1: 1.25, y0: -1.6, y1: 1.6 };

export function LineByHandDemo() {
  const [seed, setSeed] = useState(3);
  const data = useMemo(() => sampleCurve(TRUTHS.line.f, 16, 0.25, seed), [seed]);
  const best = useMemo(() => fitLine(data), [data]);
  const bestLoss = meanSquaredError(data, (x) => best.b + best.w * x);
  const [line, setLine] = useState({ b: 0.6, w: -0.5 });
  const [path, setPath] = useState<{ b: number; w: number; loss: number }[] | null>(null);
  const [frame, setFrame] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const loss = meanSquaredError(data, (x) => line.b + line.w * x);

  const clock = useRef(0);
  useLoop(ref, path !== null, (dt) => {
    clock.current += dt;
    if (!path || clock.current < 0.06) return;
    clock.current = 0;
    const next = frame + 1;
    if (next >= path.length) {
      setPath(null);
      return;
    }
    setFrame(next);
    setLine({ b: path[next].b, w: path[next].w });
  });

  const startDescent = () => {
    const p = lineGradientDescent(data, line, 0.5 * lineStepLimit(data), 60);
    clock.current = 0;
    setFrame(0);
    setPath(p);
  };
  const handles = [
    { x: -1, y: line.b - line.w, fill: INK.model, r: 8 },
    { x: 1, y: line.b + line.w, fill: INK.model, r: 8 },
  ];
  const onDrag = (i: number, _x: number, y: number) => {
    setPath(null);
    const yl = i === 0 ? y : line.b - line.w;
    const yr = i === 1 ? y : line.b + line.w;
    setLine({ b: (yl + yr) / 2, w: (yr - yl) / 2 });
  };
  const ratio = loss / bestLoss;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView domain={DOMAIN} label="Data points with a line you can drag; vertical segments show each error" points={handles} onDragPoint={onDrag}>
          {({ sx, sy }) => (
            <g>
              {data.map((p, i) => {
                const yhat = line.b + line.w * p.x;
                const e = Math.abs(sy(p.y) - sy(yhat));
                return (
                  <g key={i}>
                    <rect x={sx(p.x)} y={Math.min(sy(p.y), sy(yhat))} width={e} height={e} fill="rgba(251,113,133,0.12)" stroke="rgba(251,113,133,0.5)" />
                    <circle cx={sx(p.x)} cy={sy(p.y)} r={4.5} fill={INK.train} />
                  </g>
                );
              })}
              <line x1={sx(-1.25)} x2={sx(1.25)} y1={sy(line.b - 1.25 * line.w)} y2={sy(line.b + 1.25 * line.w)} stroke={INK.model} strokeWidth={2.5} />
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            { colour: INK.train, label: 'examples' },
            { colour: INK.model, label: 'your line (drag the big dots)', line: true },
            { colour: INK.test, label: 'squared errors' },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Slope w" value={line.w} displayValue={line.w.toFixed(2)} min={-2} max={2} step={0.01} onValueChange={(w) => (setPath(null), setLine({ ...line, w }))} />
          <LabeledSlider label="Intercept b" value={line.b} displayValue={line.b.toFixed(2)} min={-1.5} max={1.5} step={0.01} onValueChange={(b) => (setPath(null), setLine({ ...line, b }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={startDescent} disabled={path !== null}>
            Let gradient descent fit it
          </ActionButton>
          <ActionButton onClick={() => (setPath(null), setSeed((s) => s + 1))}>New examples</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={loss.toFixed(4)} label="loss: mean squared error" />
          <DemoStat value={bestLoss.toFixed(4)} label="smallest possible loss" />
          <DemoStat value={String(frame)} label="gradient steps taken" />
        </div>
        <DemoCallout>
          {path !== null ? (
            <>
              Gradient descent is walking downhill: each step moves w and b a little against the slope of the loss. After {frame} steps the loss is {loss.toFixed(4)}, against
              the best possible {bestLoss.toFixed(4)}.
            </>
          ) : ratio < 1.01 ? (
            <>This is the best line: no slope and intercept make the mean squared error smaller. Learning, here, is exactly this search, done by a machine.</>
          ) : ratio < 1.5 ? (
            <>Close: your loss is {((ratio - 1) * 100).toFixed(0)}% above the best possible. Each shaded square is one error squared; the loss is their average area.</>
          ) : (
            <>
              Your line&apos;s loss is {ratio.toFixed(1)} times the best possible. Drag the handles to shrink the squares, or press the button to let gradient descent do it.
            </>
          )}
        </DemoCallout>
        <DemoNote>The examples come from a hidden straight line plus random noise, so even the best line cannot pass through them all.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
