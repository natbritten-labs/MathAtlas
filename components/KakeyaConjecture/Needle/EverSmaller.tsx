'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { type Point, UnionAreaJob, rotate } from '@/lib/kakeya/geometry';
import { DELTOID_AREA, DISC_AREA, PAL_AREA } from '@/lib/kakeya/needle';
import { bestBoundAlpha, perronBound, perronTriangles } from '@/lib/kakeya/perron';
import { INK, makeView, superscript, tracePolygon, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, grouped } from '../shared/format';

/**
 * Besicovitch's answer, measured. A Perron tree on a triangle of height 1 and base 2 holds a unit
 * segment in every direction of a 90° fan; two copies at right angles cover every direction. The
 * area of one tree is computed exactly (in chunks), and the needle set's area is at most twice
 * that, plus Pál joins that cost as little as you like.
 */

/** Simply connected needle sets with area approaching π(5 − 2√2)/24 (Bloom and Schoenberg, 1965). */
const BLOOM_SCHOENBERG = (Math.PI * (5 - 2 * Math.SQRT2)) / 24;
const MAX_K = 9;

/** The least depth at which the textbook bound, with its best α, puts two trees below `target`. */
function depthToBeat(target: number): number | null {
  for (let k = 1; k <= 200; k++) {
    const a = bestBoundAlpha(k);
    if (2 * perronBound(k, a) < target) return k;
  }
  return null;
}

export function EverSmaller() {
  const [k, setK] = useState(5);
  const [alpha, setAlpha] = useState(() => Number(bestBoundAlpha(5).toFixed(3)));
  const tree = useMemo(() => perronTriangles({ k, alpha }), [k, alpha]);
  const job = useRef<{ job: UnionAreaJob; key: string } | null>(null);
  const key = `${k}:${alpha}`;
  if (!job.current || job.current.key !== key) job.current = { job: new UnionAreaJob(tree), key };
  const [, setTick] = useState(0);
  const running = !job.current.job.done;
  useChunkedLoop(
    (budget) => {
      const more = job.current!.job.step(budget);
      setTick((t) => (t + 1) % 1_000_000);
      return more;
    },
    running,
    { budgetMs: 12 }
  );
  const j = job.current.job;
  const treeArea = j.done ? j.area : null;
  const needleBound = treeArea === null ? null : 2 * treeArea;
  const beatDeltoid = useMemo(() => depthToBeat(DELTOID_AREA), []);

  const pictureRef = useCanvas(
    (ctx, width, height) => {
      // The second copy is turned 90° about the point (1, 0.35), so the two fans together cover every direction.
      const pivot: Point = [1, 0.35];
      const turned = tree.map((t) => t.map((p) => {
        const q = rotate([p[0] - pivot[0], p[1] - pivot[1]], Math.PI / 2);
        return [q[0] + pivot[0], q[1] + pivot[1]] as Point;
      }));
      const view = makeView(width, height, [-0.2, 2.2], [-0.7, 1.4], 10);
      ctx.globalCompositeOperation = 'lighter';
      for (const t of turned) {
        tracePolygon(ctx, view, t);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.fill();
      }
      for (const t of tree) {
        tracePolygon(ctx, view, t);
        ctx.fillStyle = 'rgba(232, 121, 249, 0.22)';
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    [tree]
  );

  const bars = useMemo(
    () => [
      { label: 'Disc', value: DISC_AREA, colour: INK.muted },
      { label: 'Pál’s triangle', value: PAL_AREA, colour: INK.muted },
      { label: 'Deltoid', value: DELTOID_AREA, colour: INK.muted },
      { label: 'Bloom–Schoenberg (1965)', value: BLOOM_SCHOENBERG, colour: INK.data },
      { label: `Two Perron trees, 2${superscript(k)} slivers`, value: needleBound, colour: INK.accent },
    ],
    [k, needleBound]
  );

  const barsRef = useCanvas(
    (ctx, width, height) => {
      const left = Math.min(190, width * 0.45);
      const right = 54;
      const rowH = (height - 16) / bars.length;
      const scale = (width - left - right) / 1.6;
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      bars.forEach((b, i) => {
        const y = 8 + i * rowH + rowH / 2;
        ctx.fillStyle = INK.text;
        ctx.textAlign = 'right';
        ctx.fillText(b.label, left - 8, y, left - 12);
        if (b.value === null) {
          ctx.fillStyle = INK.dim;
          ctx.textAlign = 'left';
          ctx.fillText('computing…', left + 4, y);
          return;
        }
        ctx.fillStyle = b.colour;
        ctx.fillRect(left, y - rowH * 0.3, Math.max(1, b.value * scale), rowH * 0.6);
        ctx.fillStyle = INK.text;
        ctx.textAlign = 'left';
        ctx.fillText(fixed(b.value, 3), left + b.value * scale + 6, y);
      });
      // The deltoid's level, for reference.
      ctx.strokeStyle = INK.dim;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(left + DELTOID_AREA * scale, 4);
      ctx.lineTo(left + DELTOID_AREA * scale, height - 4);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    [bars]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <canvas ref={pictureRef} className="h-[260px] w-full rounded" role="img" aria-label="Two Perron trees at right angles, pink and blue; between them they hold a unit segment in every direction" />
        <canvas ref={barsRef} className="h-[260px] w-full rounded" role="img" aria-label="Bars comparing the areas of the disc, Pál's triangle, the deltoid, the Bloom–Schoenberg sets and the two Perron trees" />
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pb-4 sm:grid-cols-4">
        <DemoStat value={grouped(2 ** k)} label="slivers per tree" />
        <DemoStat value={treeArea === null ? `${(100 * j.progress).toFixed(0)}%` : fixed(treeArea, 4)} label="exact area of one tree (the triangle had 1)" tone="fuchsia" />
        <DemoStat value={needleBound === null ? '–' : fixed(needleBound, 4)} label="needle set: at most twice that, plus ε" tone="fuchsia" />
        <DemoStat value={beatDeltoid === null ? '–' : `2^${beatDeltoid}`} label="slivers the textbook bound needs to beat the deltoid" tone="violet" />
      </div>
      <DemoControls>
        <LabeledSlider label="Levels of slicing, k" min={0} max={MAX_K} step={1} value={k} onValueChange={(v) => { setK(v); setAlpha(Number(bestBoundAlpha(v).toFixed(3))); }} />
        <LabeledSlider label="Overlap factor α" min={0.5} max={0.99} step={0.005} value={alpha} displayValue={alpha.toFixed(3)} onValueChange={setAlpha} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setAlpha(Number(bestBoundAlpha(k).toFixed(3)))}>Use the textbook α for this depth</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.accent}>a tree covering directions 45° to 135°</Key>
          <Key colour={INK.area}>the same tree turned 90°</Key>
          <Key colour={INK.data}>published construction</Key>
        </Legend>
        <SmallerCallout k={k} bound={needleBound} beat={beatDeltoid} />
        <DemoNote>
          The tree’s area is computed exactly by cutting the plane into horizontal slabs at every vertex and every crossing of two edges, where the union’s width
          changes linearly. Depths 8 and 9 take a moment and are computed in chunks. The textbook bound says one tree has area at most α<sup>2k</sup> + 2(1 − α) times the
          triangle; the violet figure is the least depth at which that bound, doubled, falls below π/8.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SmallerCallout({ k, bound, beat }: { k: number; bound: number | null; beat: number | null }) {
  if (bound === null) return <DemoCallout>Computing the exact area of the union…</DemoCallout>;
  if (k === 0) {
    return (
      <DemoCallout>
        With no slicing, each copy is a whole triangle of area 1, and the two together are no better than a disc. Raise k to slice and slide.
      </DemoCallout>
    );
  }
  if (bound > DISC_AREA) {
    return (
      <DemoCallout>
        At {k} {k === 1 ? 'level' : 'levels'} the two trees still total {fixed(bound, 3)}, more than the disc. The slivers overlap more with every level; keep going.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="emerald">
      At {k} levels the needle set has area at most {fixed(bound, 3)}{bound < PAL_AREA ? ', already below Pál’s triangle' : ''}. The area falls slowly, roughly like
      1/k, but it never stops falling: the textbook bound alone shows that {beat === null ? 'enough' : `2^${beat}`} slivers beat Kakeya’s deltoid, and more beat any
      area you name. The cost is hidden elsewhere: the Pál joins between slivers send the needle a long way out.
    </DemoCallout>
  );
}
