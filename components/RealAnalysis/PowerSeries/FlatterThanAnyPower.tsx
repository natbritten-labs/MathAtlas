'use client';

import React, { useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { flatLog, overtakes } from '@/lib/real-analysis/taylor';
import { INK, Key, Legend, MARGIN, Stage, Stat, DemoCallout, axes, caption, clamp, count, disc, graphOf, line, makeFrame, plain, trace } from '../shared/kit';

const power = (v: number) => (v > -3 ? plain(Number((10 ** v).toPrecision(3))) : `10^${count(Math.round(v)).replace('-', '−')}`);

/** e^(−1/x²) against xⁿ: the window is always scaled so that the power fills it. */
export function FlatterThanAnyPower() {
  const [n, setN] = useState(12);
  const [z, setZ] = useState(0);
  const w = 10 ** -z;
  const cross = overtakes(n);
  // f(wu)/wⁿ, through logarithms because both numbers may be too small to hold
  const scaled = (u: number) => (u === 0 ? 0 : Math.exp(clamp(-1 / (w * u) ** 2 + n * z * Math.LN10, -700, 700)));
  const under = w <= cross;
  return (
    <DemoFrame>
      <Stage
        height={(width) => clamp(width * 0.52, 300, 400)}
        label={`e to the minus 1 over x squared, and x to the ${n}, for x between minus ${power(-z)} and ${power(-z)}`}
        frame={(W, h) => makeFrame(W, h, [-1, 1], [-0.25, 1.25], { ...MARGIN, left: 62, top: 26 })}
        deps={[n, z]}
        draw={(ctx, f) => {
          axes(ctx, f, [-1, -0.5, 0, 0.5, 1], [0, 1], (u) => (Math.abs(u) === 0.5 ? '' : u === 0 ? '0' : `${u < 0 ? '−' : ''}${power(-z)}`), (v) => (v ? power(-n * z) : '0'));
          trace(ctx, f, graphOf((u) => Math.abs(u) ** n, f, 2), INK.other, 2.4);
          trace(ctx, f, graphOf(scaled, f, 2), INK.curve, 3, [], 8);
          if (cross < w) for (const s of [1, -1]) {
            line(ctx, f.x((s * cross) / w), f.top, f.x((s * cross) / w), f.y(0), INK.point, 1.4, [5, 4]);
            disc(ctx, f.x((s * cross) / w), f.y((cross / w) ** n), 4.5, INK.point);
          }
          caption(ctx, 'value', 8, 11);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>
            e<sup>−1/x²</sup>, and 0 at 0
          </Key>
          <Key colour={INK.other}>
            |x|<sup>{n}</sup>
          </Key>
          {cross < w && <Key colour={INK.point}>closer to 0 than this, the green curve is lower</Key>}
        </Legend>
        <LabeledSlider label="Power n" value={n} min={1} max={60} onValueChange={setN} />
        <LabeledSlider label="Zoom towards 0" displayValue={`${count(Math.round(1 / w))}×`} value={z} min={0} max={4} step={0.01} onValueChange={setZ} tone="amber" />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={power(flatLog(z))} label={`green value at the edge, x = ${power(-z)}`} />
          <Stat value={power(-n * z)} label="blue value at the edge" tone="blue" />
        </div>
        <DemoCallout>
          {under
            ? 'In this window the green curve is below the blue one all the way. However large you make n, there is always such a window. So at 0 the green function is flatter than every power of x.'
            : `Close enough to 0, the green curve is below the blue one: here for every x nearer to 0 than ${plain(Number(cross.toPrecision(3)))}. Zoom in until that part fills the window.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
