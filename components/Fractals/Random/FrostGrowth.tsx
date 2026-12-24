'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fitLine } from '@/lib/fractals/dimension';
import { Cluster } from '@/lib/fractals/random';
import { CanvasBox, DemoCallout, INK, PlayButtons, count, disc, drawAxes, drawCurve, line, makePlot, pixels, useCanvas, useSimLoop } from '../shared/kit';

const SIDE = 561;
const FIRST = 2500;
const MOST = 20000;

/** Particles wander in one at a time and stick where they touch. */
export function FrostGrowth() {
  const [stick, setStick] = useState(100);
  const [seed, setSeed] = useState(2);
  const [n, setN] = useState(0);
  const [running, setRunning] = useState(false);
  const cluster = useRef<Cluster | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const grow = (until: number, budget: number) => {
    const c = cluster.current!;
    const end = performance.now() + budget;
    while (c.xs.length < until && c.add()) if (performance.now() > end) break;
    setN(c.xs.length);
    return c.full || c.xs.length >= MOST;
  };
  // A first cluster to look at, grown in short slices.
  useEffect(() => {
    cluster.current = new Cluster(SIDE, seed, stick / 100);
    let timer: ReturnType<typeof setTimeout>;
    const slice = () => {
      const c = cluster.current!;
      if (!grow(FIRST, 12) && c.xs.length < FIRST) timer = setTimeout(slice, 0);
    };
    slice();
    return () => clearTimeout(timer);
  }, [seed, stick]);
  useSimLoop(() => {
    if (grow(MOST, 9)) setRunning(false);
  }, running && n >= FIRST, box);

  const fit = useMemo(() => {
    const c = cluster.current;
    if (!c || n < 400) return null;
    // From well above one cell to well inside the growing rim.
    const radii: number[] = [];
    for (let r = 4; r <= c.radius * 0.6; r *= 1.35) radii.push(r);
    const mass = c.massWithin(radii);
    const l = fitLine(radii.map(Math.log), mass.map(Math.log));
    return l ? { radii, mass, ...l } : null;
  }, [n]);

  const ref = useCanvas((ctx, w, h) => {
    const c = cluster.current;
    if (!c) return;
    const half = Math.min(SIDE >> 1, Math.ceil(c.radius) + 4);
    const size = 2 * half + 1;
    const mid = SIDE >> 1;
    const picture = pixels(size, size, (i, j, data, at) => {
      const t = c.grid[(mid - half + j) * SIDE + mid - half + i];
      if (!t) return;
      const s = t / c.xs.length;
      // Early arrivals pale, late ones deep teal to blue.
      data[at] = 226 - 190 * s;
      data[at + 1] = 240 - 80 * s;
      data[at + 2] = 240 - 10 * s;
      data[at + 3] = 255;
    });
    const side = Math.min(w, h) - 8;
    ctx.imageSmoothingEnabled = size > side;
    if (picture) ctx.drawImage(picture, (w - side) / 2, (h - side) / 2, side, side);
  }, [n]);
  const chart = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [0.4, 2.4], [1, 4.4], { left: 44, right: 12, top: 26, bottom: 40 });
    drawAxes(ctx, plot, [1, 2], [1, 2, 3, 4], { fmtX: (v) => String(10 ** v), fmtY: (v) => count(10 ** v), xLabel: 'distance from the seed' });
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText('particles within that distance', 8, 15);
    if (!fit) return;
    const at = (r: number) => (fit.intercept + fit.slope * Math.log(r)) / Math.LN10;
    const ends = [fit.radii[0], fit.radii[fit.radii.length - 1]];
    drawCurve(ctx, plot, ends.map((r): [number, number] => [Math.log10(r), at(r)]), INK.point, 2);
    fit.radii.forEach((r, k) => disc(ctx, plot.x(Math.log10(r)), plot.y(Math.log10(fit.mass[k])), 3.5, INK.shape));
    line(ctx, plot.x(Math.log10(cluster.current!.radius)), plot.top, plot.x(Math.log10(cluster.current!.radius)), plot.top + plot.height, INK.muted, 1, [4, 4]);
  }, [fit]);

  const done = !!cluster.current && (cluster.current.full || n >= MOST);
  return (
    <DemoFrame>
      <div ref={box} className="grid md:grid-cols-[1.5fr_1fr]">
        <CanvasBox><canvas ref={ref} className="block h-80 w-full sm:h-96" role="img" aria-label={`A cluster of ${n} particles`} /></CanvasBox>
        <CanvasBox className="border-t md:border-l md:border-t-0"><canvas ref={chart} className="block h-56 w-full md:h-96" role="img" aria-label="Particles within a distance of the seed" /></CanvasBox>
      </div>
      <DemoControls>
        <PlayButtons running={running} onToggle={() => setRunning(!running && !done)} onReset={() => (setRunning(false), setSeed((s) => s + 1))} resetLabel="New cluster" />
        <LabeledSlider label="Chance of sticking at a touch" displayValue={`${stick}%`} value={stick} min={2} max={100} onValueChange={(v) => (setRunning(false), setStick(v))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(n)} label="particles" />
          <DemoStat value={fit ? fit.slope.toFixed(2) : '—'} label="dimension measured, slope of the amber line" tone="amber" />
        </div>
        <DemoCallout>
          {done
            ? 'The cluster has reached the size this demo allows.'
            : stick < 25
              ? 'Particles that seldom stick slip into the gaps, and the branches grow thicker, the more so the lower the chance. A larger cluster would look feathery again from farther away.'
              : 'Tips catch the wanderers before they can get into the gaps, so tips grow and gaps stay empty. Large simulations give a dimension of about 1.71. One small cluster can be a tenth off.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
