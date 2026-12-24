'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { flatten } from '@/lib/fractals/coast';
import { KOCH, curveInWindow } from '@/lib/fractals/curves';
import { coast } from '@/lib/fractals/data/coasts';
import { CanvasBox, DemoCallout, INK, count, polyline, useCanvas, useSimLoop } from '../shared/kit';

const MAX = 6;

interface Shape {
  name: string;
  /** Middle and half-width of the first view, and the point to close in on. */
  middle: [number, number];
  half: number;
  focus: [number, number];
  /** The curve inside a window as runs of x, y measured from the focus. */
  runs: (cx: number, cy: number, half: number, pixel: number) => number[][];
}

function shapes(): Shape[] {
  const a = 0.7;
  const map = coast('great-britain');
  const km = flatten(map.points);
  // A point of the Ardnamurchan coast, in the west of Scotland.
  let near = 0;
  for (let k = 0, best = Infinity; k < map.points.length / 2; k++) {
    const d = Math.hypot((map.points[2 * k] + 5.9) * 0.55, map.points[2 * k + 1] - 56.72);
    if (d < best) [best, near] = [d, k];
  }
  const [px, py] = [km[2 * near], km[2 * near + 1]];
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let k = 0; k < km.length; k += 2) [x0, x1, y0, y1] = [Math.min(x0, km[k]), Math.max(x1, km[k]), Math.min(y0, km[k + 1]), Math.max(y1, km[k + 1])];
  const star = Array.from({ length: 11 }, (_, k) => {
    const r = k % 2 ? 0.42 : 1;
    const t = Math.PI / 2 + (k * Math.PI) / 5;
    return [r * Math.cos(t), r * Math.sin(t)];
  });
  return [
    {
      name: 'A circle', middle: [0, 0], half: 1.15, focus: [Math.cos(a), Math.sin(a)],
      runs: (_x, _y, half) => {
        // Differences of angles, written so that nothing cancels however close the view is.
        const span = Math.min(Math.PI, 4 * half);
        return [Array.from({ length: 241 }, (_, k) => span * (k / 120 - 1)).flatMap((t) => [-2 * Math.sin(a + t / 2) * Math.sin(t / 2), 2 * Math.cos(a + t / 2) * Math.sin(t / 2)])];
      },
    },
    { name: 'A star', middle: [0, 0.05], half: 1.15, focus: [star[4][0], star[4][1]], runs: () => [star.flatMap(([x, y]) => [x - star[4][0], y - star[4][1]])] },
    { name: 'The coast of Great Britain', middle: [(x0 + x1) / 2, (y0 + y1) / 2], half: (0.55 * (y1 - y0)), focus: [px, py], runs: () => [Array.from(km, (v, k) => v - (k % 2 ? py : px))] },
    {
      name: 'A Koch curve', middle: [0.5, 0.14], half: 0.54, focus: [1 / 3, 0],
      runs: (cx, cy, half, pixel) => curveInWindow(KOCH, { x: 1 / 3 + cx, y: cy, half: half * 1.05 }, 1.5 * pixel, 9000).runs.map((r) => r.map((v, k) => (k % 2 ? v : v - 1 / 3))),
    },
  ];
}

function Panel({ shape, zoom }: { shape: Shape; zoom: number }) {
  const ref = useCanvas((ctx, w, h) => {
    const half = shape.half / zoom;
    // The focus drifts to the middle within the first few doublings.
    const k = 1 / zoom ** 1.6;
    const [cx, cy] = [(shape.middle[0] - shape.focus[0]) * k, (shape.middle[1] - shape.focus[1]) * k];
    const unit = Math.min(w, h) / (2 * half);
    const clip = (v: number) => Math.max(-1e6, Math.min(1e6, v));
    for (const run of shape.runs(cx, cy, half, 1 / unit)) {
      const pts: [number, number][] = [];
      for (let i = 0; i < run.length; i += 2) pts.push([clip(w / 2 + (run[i] - cx) * unit), clip(h / 2 - (run[i + 1] - cy) * unit)]);
      polyline(ctx, pts, INK.shape, 1.75);
    }
  }, [shape, zoom]);
  return (
    <figure className="border-white/10 not-last:border-r">
      <canvas ref={ref} className="block aspect-square w-full" role="img" aria-label={`${shape.name}, magnified`} />
      <figcaption className="px-2 pb-2 text-center text-xs text-slate-300">{shape.name}</figcaption>
    </figure>
  );
}

/** Four curves magnified together about one point of each. */
export function ZoomFourShapes() {
  const list = useMemo(shapes, []);
  const [level, setLevel] = useState(0);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    setLevel((v) => Math.min(MAX, v + 0.45 * dt));
    if (level >= MAX) setRunning(false);
  }, running, box);
  const zoom = 10 ** level;

  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox className="grid grid-cols-2 gap-px lg:grid-cols-4">
          {list.map((s) => (
            <Panel key={s.name} shape={s} zoom={zoom} />
          ))}
        </CanvasBox>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Magnification"
          displayValue={`${count(Number(zoom.toPrecision(2)))}×`}
          value={Number(level.toFixed(2))}
          min={0}
          max={MAX}
          step={0.01}
          onValueChange={(v) => {
            setRunning(false);
            setLevel(v);
          }}
        />
        <ActionButton
          primary={!running}
          onClick={() => {
            if (!running && level >= MAX) setLevel(0);
            setRunning(!running);
          }}
        >
          {running ? 'Pause' : 'Zoom in steadily'}
        </ActionButton>
        <DemoCallout>
          {level < 0.6
            ? 'Four curves, all drawn from exact rules or surveyed points. Which of them will still have something to show when they are magnified a million times?'
            : level < 1.6
              ? 'The circle is flattening out. The star has shrunk to a single corner. The coast and the Koch curve are as rough as before.'
              : level < 2.7
                ? 'The circle might as well be a straight line, and the corner looks the same at every size. The coast still turns up new bays, though fewer.'
                : level < 4
                  ? 'The coast has gone straight, but do not blame Scotland. This map holds a point about every two kilometres, and we have zoomed past the map. The real coast goes on.'
                  : 'Only the Koch curve is still producing detail, because it has no stored points to run out of. Each new wiggle is worked out from its rule as you arrive.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
