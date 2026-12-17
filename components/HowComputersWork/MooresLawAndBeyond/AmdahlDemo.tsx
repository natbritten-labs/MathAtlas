'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, linear, pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { amdahl, amdahlLimit } from '@/lib/computers/trends';
import { INK } from '../shared/palette';

/**
 * Amdahl's law: a program with a fraction p that can run in parallel, on n cores. The chart shows
 * speedup against the number of cores for the chosen p (yellow) and some reference fractions, and a
 * bar shows how the remaining run time splits between the serial and the parallel part.
 */

const REFERENCES = [0.5, 0.9, 0.95, 0.99];
const MAX_POWER = 10;
const pctText = (p: number) => `${+(p * 100).toFixed(1)}%`;
const limitText = (p: number) => (p >= 1 ? 'no limit' : `${+amdahlLimit(p).toFixed(1)}×`);

export function AmdahlDemo() {
  const [percent, setPercent] = useState(90);
  const [power, setPower] = useState(4);
  const p = percent / 100;
  const n = 2 ** power;
  const speedup = amdahl(p, n);
  const serial = 1 - p;
  const parallel = p / n;
  const total = serial + parallel;
  const efficiency = speedup / n;

  const callout =
    n === 1 ? (
      <>One core: no speedup yet. Add cores with the slider.</>
    ) : (
      <>
        With {n} cores, the parallel {pctText(p)} of the work takes 1/{n} of its old time, but the serial {pctText(serial)} takes as long as ever. The program runs{' '}
        <strong style={{ color: INK.one }}>{speedup.toFixed(2)} times</strong> as fast, using each core at {(efficiency * 100).toFixed(0)}% of its potential.{' '}
        {p >= 1 ? (
          <>With no serial part at all, the speedup is the number of cores. Real programs always have some serial part: reading input, setup, combining results.</>
        ) : serial / total > 0.5 ? (
          <>
            The serial part is now <strong style={{ color: INK.fault }}>{((serial / total) * 100).toFixed(0)}% of the run time</strong>, and no number of cores can take the speedup
            past {limitText(p)}.
          </>
        ) : (
          <>No number of cores can take the speedup past {limitText(p)}, the limit set by the serial part.</>
        )}
      </>
    );

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <PixelSvg height={(w) => Math.min(300, Math.max(230, w * 0.55))} label="Speedup against number of cores, both on log scales">
          {(w, h) => {
            const box = { left: 40, right: w - 50, top: 14, bottom: h - 38 };
            const sx = linear(0, MAX_POWER, box.left, box.right);
            const sy = linear(0, MAX_POWER, box.bottom, box.top);
            const curve = (q: number) => Array.from({ length: 41 }, (_, i) => [sx(i / 4), sy(Math.log2(amdahl(q, 2 ** (i / 4))))] as const);
            return (
              <g>
                <Axes
                  box={box}
                  x={sx}
                  y={sy}
                  xTicks={w < 420 ? [0, 2, 4, 6, 8, 10] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]}
                  yTicks={[0, 2, 4, 6, 8, 10]}
                  formatX={(v) => String(2 ** v)}
                  formatY={(v) => `${2 ** v}×`}
                  xLabel="cores"
                  yLabel="speedup"
                />
                <path
                  d={pathThrough([
                    [sx(0), sy(0)],
                    [sx(MAX_POWER), sy(MAX_POWER)],
                  ])}
                  stroke={INK.dim}
                  strokeDasharray="3 4"
                  fill="none"
                />
                {REFERENCES.map((q) => {
                  const pts = curve(q);
                  const end = pts[pts.length - 1];
                  return (
                    <g key={q}>
                      <path d={pathThrough(pts)} stroke={INK.machineDim} strokeWidth={1.5} fill="none" />
                      <text x={end[0] + 4} y={end[1] + 4} fontSize={FONT.tick} fill={INK.dim}>
                        {pctText(q)}
                      </text>
                    </g>
                  );
                })}
                {p < 1 && amdahlLimit(p) <= 2 ** MAX_POWER && (
                  <line x1={box.left} x2={box.right} y1={sy(Math.log2(amdahlLimit(p)))} y2={sy(Math.log2(amdahlLimit(p)))} stroke={INK.one} strokeDasharray="5 4" opacity={0.6} />
                )}
                <path d={pathThrough(curve(p))} stroke={INK.one} strokeWidth={2.5} fill="none" />
                <circle cx={sx(power)} cy={sy(Math.log2(speedup))} r={6} fill={INK.one} />
              </g>
            );
          }}
        </PixelSvg>
        <PixelSvg height={46} label="Run time on the chosen number of cores, split into the serial and parallel parts">
          {(w) => {
            const left = 40;
            const width = w - left - 50;
            return (
              <g fontSize={FONT.tick}>
                <text x={0} y={14} fill={INK.dim}>
                  1 core
                </text>
                <rect x={left} y={4} width={width * serial} height={14} fill={INK.fault} opacity={0.85} />
                <rect x={left + width * serial} y={4} width={width * p} height={14} fill={INK.selected} opacity={0.85} />
                <text x={0} y={38} fill={INK.dim}>
                  {n} {n === 1 ? 'core' : 'cores'}
                </text>
                <rect x={left} y={28} width={width * serial} height={14} fill={INK.fault} opacity={0.85} />
                <rect x={left + width * serial} y={28} width={Math.max(0.5, width * parallel)} height={14} fill={INK.selected} opacity={0.85} />
                <text x={left + width * total + 4} y={39} fill={INK.text}>
                  {(total * 100).toFixed(total < 0.1 ? 1 : 0)}%
                </text>
              </g>
            );
          }}
        </PixelSvg>
        <DemoNote className="mt-2">
          Bars: run time, rose for the serial part and blue for the parallel part. Purple curves are fixed parallel fractions; the dotted diagonal is perfect scaling.
        </DemoNote>
      </div>
      <DemoControls>
        <LabeledSlider label="Parallel fraction p" value={percent} displayValue={`${percent}%`} min={0} max={100} onValueChange={(v) => setPercent(Math.round(v))} />
        <LabeledSlider label="Cores" value={power} displayValue={String(n)} min={0} max={MAX_POWER} onValueChange={(v) => setPower(Math.round(v))} />
        <div className="grid grid-cols-3 gap-2">
          <DemoStat value={`${speedup.toFixed(2)}×`} label="speedup" />
          <DemoStat value={limitText(p)} label="limit with unlimited cores" />
          <DemoStat value={`${(efficiency * 100).toFixed(0)}%`} label="use of each core" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
