'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { hardyRamanujan, limitCurve, partitionCount, randomPartition, type Partition } from '@/lib/combinatorics/partitions';
import { log10Big, show } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Key, Legend, clamp, count, disc, label, line, several, tint, useCanvas, useSimLoop } from '../shared/kit';

const SIZES = [10, 30, 100, 300, 1000, 3000, 10_000, 100_000, 1_000_000];
const LAST_EXACT = 3000;
const REACH = 3.6;

/** Random partitions of a large number, all equally likely, all scaled to the same area, over the curve they settle on. */
export function PartitionLimitShape() {
  const [at, setAt] = useState(4);
  const n = SIZES[at];
  const rng = useRef(makeRng(41));
  const [shapes, setShapes] = useState<Partition[]>(() => Array.from({ length: 4 }, () => randomPartition(n, rng.current) ?? [n]));
  const [probe, setProbe] = useState(0.7);
  const [raining, setRaining] = useState(false);
  const clock = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const root = Math.sqrt(n);
  const now = shapes[0];
  const add = (m = n, keep = shapes) => {
    const p = randomPartition(m, rng.current);
    if (p) setShapes([p, ...keep].slice(0, 12));
  };
  useSimLoop((dt) => {
    clock.current += dt;
    if (clock.current > 0.3) {
      clock.current = 0;
      add();
    }
  }, raining, box);

  const longer = Math.max(1, Math.round(probe * root));
  const parts = useMemo(() => now.filter((v) => v >= longer).length, [now, longer]);
  const expected = limitCurve(longer / root) * root;
  const exact = useMemo(() => (n <= LAST_EXACT ? partitionCount(n) : null), [n]);

  const frame = (w: number, h: number) => {
    return { scale: (w - 62) / REACH, up: (h - 66) / REACH, left: 44, base: h - 40 };
  };
  const size = useRef<[number, number]>([600, 480]);
  const ref = useCanvas((ctx, w, h) => {
    size.current = [w, h];
    const { scale, up, left, base } = frame(w, h);
    const X = (v: number) => left + v * scale;
    const Y = (v: number) => base - v * up;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, 0, w - left, base + 1);
    ctx.clip();
    // The diagram stands on its largest part: part number i lies at height i.
    for (let s = shapes.length - 1; s >= 0; s--) {
      const p = shapes[s];
      ctx.beginPath();
      ctx.moveTo(X(0), Y(0));
      ctx.lineTo(X(p[0] / root), Y(0));
      for (let i = 0; i < p.length; ) {
        let j = i;
        while (j < p.length && p[j] === p[i]) j++;
        ctx.lineTo(X(p[i] / root), Y(j / root));
        ctx.lineTo(X((p[j] ?? 0) / root), Y(j / root));
        i = j;
      }
      ctx.closePath();
      if (s === 0) {
        ctx.fillStyle = INK.mainSoft;
        ctx.fill();
      }
      ctx.strokeStyle = s === 0 ? INK.main : tint(s);
      ctx.globalAlpha = s === 0 ? 1 : 0.32;
      ctx.lineWidth = s === 0 ? 2 : 1.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Squares, while they are large enough to see.
    if (up / root > 5) {
      ctx.strokeStyle = 'rgba(251,146,60,0.45)';
      ctx.lineWidth = 1;
      now.forEach((v, i) => {
        for (let c = 0; c < v; c++) ctx.strokeRect(X(c / root), Y((i + 1) / root), scale / root, up / root);
      });
    }
    ctx.strokeStyle = INK.exact;
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const x = 0.012 + ((REACH + 0.6) * i) / 240;
      ctx.lineTo(X(x), Y(limitCurve(x)));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    line(ctx, left, base, w - 12, base, INK.axis);
    line(ctx, left, base, left, 22, INK.axis);
    const px = X(longer / root);
    line(ctx, px, base, px, Y(Math.max(parts, expected) / root) - 8, INK.point, 1.5, [3, 3]);
    disc(ctx, px, Y(parts / root), 6, INK.point);
    ctx.fillStyle = INK.point;
    ctx.beginPath();
    ctx.moveTo(px, base + 2);
    ctx.lineTo(px - 7, base + 13);
    ctx.lineTo(px + 7, base + 13);
    ctx.fill();
    for (const v of [1, 2, 3]) {
      if (Math.abs(X(v) - px) > 26) label(ctx, count(Math.round(v * root)), X(v), base + 13, INK.dim, 'center');
      label(ctx, count(Math.round(v * root)), left - 6, Y(v), INK.dim, 'right');
    }
    label(ctx, 'number of the part, largest first', Math.max(8, left - 36), 12, INK.dim);
    label(ctx, 'size of the part →', w - 12, base + 29, INK.dim, 'right');
  }, [shapes, longer, parts, expected, n]);

  const move = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const { scale, left } = frame(size.current[0], size.current[1]);
    setProbe(clamp((e.clientX - r.left - left) / scale, 1 / root, REACH - 0.1));
  };
  const drag = useSinglePointerDrag<true, HTMLDivElement>({
    onStart: (e) => {
      move(e);
      return true;
    },
    onMove: move,
  });
  return (
    <DemoFrame>
      <div ref={box} style={{ background: INK.background, touchAction: 'pan-y pinch-zoom' }} className="cursor-ew-resize" {...drag}>
        <canvas ref={ref} className="block h-[24rem] w-full sm:h-[32rem]" role="img" aria-label={`A random partition of ${count(n)} with ${several(now.length, 'part')}, the largest ${count(now[0])}, drawn over the limit curve`} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.main}>the newest partition</Key>
          <Key colour={INK.other}>older ones</Key>
          <Key colour={INK.exact} dashed>limit curve</Key>
        </Legend>
        <LabeledSlider label="Number to split up" min={0} max={SIZES.length - 1} value={at} displayValue={count(n)} onValueChange={(v) => { setAt(v); add(SIZES[v], []); }} />
        <LabeledSlider label="Part size at the marker" min={1} max={Math.max(2, Math.floor((REACH - 0.1) * root))} value={longer} displayValue={count(longer)} onValueChange={(v) => setProbe(v / root)} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => add()}>Another random partition</ActionButton>
          <ActionButton onClick={() => setRaining(!raining)}>{raining ? 'Stop' : 'Keep them coming'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="max-sm:col-span-2">
            <DemoStat value={exact ? show(exact, 9) : `≈ 10^{${count(Math.round(hardyRamanujan(n)))}}`} label={`partitions of ${count(n)}`} />
          </div>
          <DemoStat value={count(parts)} label={`parts of at least ${count(longer)} in the newest`} tone="amber" />
          <DemoStat value={expected < 10 ? expected.toFixed(1) : count(Math.round(expected))} label="read off the curve" tone="cyan" />
        </div>
        <DemoCallout>
          {n < 100
            ? 'With so few squares every draw looks different, and the curve is only a rough guide. Move the size up and the outlines close in on it.'
            : exact
              ? `The estimate that Hardy and Ramanujan found in 1918 gives ${(10 ** (hardyRamanujan(n) - Math.floor(log10Big(exact)))).toFixed(2)} × 10^{${Math.floor(log10Big(exact))}} for the count, ${(100 * (10 ** (hardyRamanujan(n) - log10Big(exact)) - 1)).toFixed(1)}% too high. Each of these partitions had the same chance to be drawn.`
              : `Among all partitions of ${count(n)}, nearly every one has this outline. The curve says that e to the power −cx plus e to the power −cy is 1, with c = π/√6 and both directions measured in units of √n.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
