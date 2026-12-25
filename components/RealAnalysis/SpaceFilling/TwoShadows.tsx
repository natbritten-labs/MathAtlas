'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { pointAt } from '@/lib/real-analysis/space-filling';
import { INK, Key, Legend, Stage, Stat, DemoCallout, axes, caption, clamp, count, disc, equalScales, line, makeFrame, sci, trace, type Frame } from '../shared/kit';

const DEEPEST = 10;

/** The curve as two ordinary graphs: one for each coordinate, and rough at every scale. */
export function TwoShadows() {
  const [at, setAt] = useState(0.3);
  const [z, setZ] = useState(0);
  const long = 4 ** -z;
  const lo = clamp(at - long / 2, 0, 1 - long);
  const [x, y] = pointAt('hilbert', at);
  const pts = useMemo(() => {
    // halfway through its time in a small square the curve is at the middle of it
    const step = 4 ** -(Math.floor(z) + 5);
    const first = Math.floor(lo / step);
    return Array.from({ length: Math.ceil(long / step) }, (_, i) => {
      const t = (first + i + 0.5) * step;
      const [a, b] = pointAt('hilbert', t);
      return [t, a, b] as [number, number, number];
    });
  }, [lo, long, z]);
  // each picture keeps its own height in view: half as tall for every quarter of the time
  const middle = (k: 1 | 2) => {
    let [a, b] = [Infinity, -Infinity];
    for (const p of pts) [a, b] = [Math.min(a, p[k]), Math.max(b, p[k])];
    return (a + b) / 2;
  };
  const tall = 1.12 * 2 ** -z;
  const mids = [middle(1), middle(2)];
  const part = (w: number, h: number, k: 0 | 1): Frame =>
    makeFrame(w, h, [lo, lo + long], [mids[k] - tall / 2, mids[k] + tall / 2], { left: 16, right: 14, top: k ? h / 2 + 26 : 26, bottom: k ? 14 : h / 2 + 8 });
  const small = 1e-9;
  const steep = Math.abs(pointAt('hilbert', Math.min(1, at + small))[0] - x);
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[minmax(0,1fr)_260px]">
        <Stage
          height={(w) => (w > 420 ? 440 : 380)}
          label={`The two coordinates of Hilbert's curve between time ${lo.toFixed(4)} and ${(lo + long).toFixed(4)}`}
          frame={(w, h) => part(w, h, 0)}
          deps={[pts, at]}
          scrub={(t) => Number.isFinite(t) && setAt(clamp(t, 0, 1))}
          draw={(ctx, f) => {
            const g = part(f.w, f.h, 1);
            [f, g].forEach((p, k) => {
              axes(ctx, p, [], []);
              line(ctx, p.left, p.top + p.height, p.left + p.width, p.top + p.height, INK.axis);
              trace(ctx, p, pts.map((s): [number, number] => [s[0], s[k + 1]]), k ? INK.other : INK.curve, 1.8);
              line(ctx, p.x(at), p.top, p.x(at), p.top + p.height, INK.point, 1.3, [4, 4]);
              disc(ctx, p.x(at), p.y(k ? y : x), 5, INK.point);
              caption(ctx, k ? 'up, against time' : 'across, against time', 8, p.top - 13);
            });
          }}
        />
        <Stage
          height={(w) => (w > 300 ? 300 : 440)}
          className="border-t border-white/10 sm:border-l sm:border-t-0"
          label="The stretch of the square that the curve covers in this time"
          frame={(w, h) => equalScales(w, h, [mids[0] - tall / 2, mids[0] + tall / 2], [mids[1] - tall / 2, mids[1] + tall / 2], { left: 10, right: 10, top: 26, bottom: 10 })}
          deps={[pts, at]}
          draw={(ctx, f) => {
            trace(ctx, f, pts.map((s): [number, number] => [s[1], s[2]]), 'rgba(226, 232, 240, 0.6)', 1.3);
            line(ctx, f.x(x), f.y(y), f.x(x), f.top + f.height, INK.curve, 1.6, [4, 4]);
            line(ctx, f.x(x), f.y(y), f.left, f.y(y), INK.other, 1.6, [4, 4]);
            disc(ctx, f.x(x), f.y(y), 5.5, INK.point);
            caption(ctx, 'covered in this time', 8, 11);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.curve}>position across</Key>
          <Key colour={INK.other}>position up</Key>
          <Key colour={INK.point}>the moment you hold: drag it</Key>
        </Legend>
        <LabeledSlider label="Time" displayValue={at.toFixed(5)} value={at} min={0} max={1} step={0.0005} onValueChange={setAt} tone="amber" />
        <LabeledSlider label="Zoom" displayValue={`time × ${count(Math.round(4 ** z))}, height × ${count(Math.round(2 ** z))}`} value={z} min={0} max={DEEPEST} step={0.02} onValueChange={setZ} />
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={z >= DEEPEST} onClick={() => setZ(Math.min(DEEPEST, Math.floor(z) + 1))}>One level deeper</ActionButton>
          <ActionButton onClick={() => setZ(0)}>All of it</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={sci(long)} label="share of the time in view = share of the area covered" />
          <Stat value={sci(steep / small)} label="slope across, over the next billionth of the time" tone="blue" alarming />
        </div>
        <DemoCallout>
          Stretch the time by 4 and the height by 2, and the picture is as rough as before. A smooth graph would have flattened out into a line. So both coordinates are continuous, and neither has a derivative anywhere.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
