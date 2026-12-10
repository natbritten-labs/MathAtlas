'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import {
  type MultiplicityStats,
  type PlanarFamily,
  MAX_TUBE_DEPTH,
  MIN_TUBE_DEPTH,
  downsampleMax,
  multiplicityStats,
  planarFamily,
  rasterize,
} from '@/lib/kakeya/maximal';
import { FONT, INK, drawAxes, heat, intTicks, label, makePlot, makeView, niceTicks, useCanvas } from '../shared/canvas';
import { fixed, grouped, percent } from '../shared/format';
import { drawHeatBar, drawHeatGrid } from './heatImage';

/**
 * One δ-tube per direction, placed at random, as a bush, or packed into a Perron tree. A raster
 * counts how many tubes cover each point; the heat map shows the count and the histogram shows how
 * much of the union is covered once, twice, and so on.
 */

const FAMILIES: { value: PlanarFamily; label: string }[] = [
  { value: 'random', label: 'Random positions' },
  { value: 'bush', label: 'Bush' },
  { value: 'perron', label: 'Perron tree' },
];

export function TubeOverlap() {
  const [kind, setKind] = useState<PlanarFamily>('perron');
  const [k, setK] = useState(6);
  const [seed, setSeed] = useState(1);
  const family = useMemo(() => planarFamily(kind, k, seed), [kind, k, seed]);
  // Pixels of side δ/3 (δ/2 for the two largest families, to keep the work under a frame or two).
  const raster = useMemo(() => rasterize(family.polygons, family.delta / (k >= 8 ? 2 : 3)), [family, k]);
  const stats = useMemo(() => multiplicityStats(raster), [raster]);
  const n = family.tubes.length;

  const ref = useCanvas(
    (ctx, width, height) => {
      const x1 = raster.x0 + raster.nx * raster.h;
      const y1 = raster.y0 + raster.ny * raster.h;
      const view = makeView(width, height - 22, [raster.x0, x1], [raster.y0, y1], 10);
      const px = view.x(raster.x0);
      const py = view.y(y1);
      const pw = view.x(x1) - px;
      const ph = view.y(raster.y0) - py;
      const grid = downsampleMax(raster, Math.max(1, Math.round(pw * 1.5)), Math.max(1, Math.round(ph * 1.5)));
      drawHeatGrid(ctx, grid, { x: px, y: py, w: pw, h: ph }, stats.maxMultiplicity);
      // Leave room for the right-hand label ("128 tubes") so it is never clipped.
      ctx.font = FONT;
      const maxText = `${stats.maxMultiplicity} tubes`;
      const textW = ctx.measureText(maxText).width;
      const barW = Math.min(160, width * 0.4);
      const barX = width - 8 - textW - 6 - barW;
      drawHeatBar(ctx, barX, height - 14, barW, 8);
      label(ctx, '1', barX - 8, height - 10, INK.dim, 'right');
      label(ctx, maxText, width - 8, height - 10, INK.dim, 'right');
      label(ctx, `δ = 1/${n}`, 8, height - 10, INK.dim);
    },
    [raster, stats, n]
  );

  const refHist = useCanvas(
    (ctx, width, height) => {
      const hist = stats.histogram;
      const maxM = Math.max(1, hist.length - 1);
      const shares = hist.map((c) => (stats.covered ? c / stats.covered : 0));
      const top = Math.max(0.05, ...shares);
      const plot = makePlot(width, height, [0.5, maxM + 0.5], [0, top * 1.08], { left: 44, right: 10, top: 12, bottom: 34 });
      drawAxes(ctx, plot, intTicks(1, maxM, 8), niceTicks(0, top, 4), { xLabel: 'tubes covering the point', fmtY: (v) => `${Math.round(v * 100)}%` });
      const bw = Math.max(1, (plot.x(1) - plot.x(0)) * 0.8);
      for (let m = 1; m <= maxM; m++) {
        if (!shares[m]) continue;
        ctx.fillStyle = heat(m / maxM);
        const y = plot.y(shares[m]);
        ctx.fillRect(plot.x(m) - bw / 2, y, bw, plot.y(0) - y);
      }
      const mean = stats.covered ? stats.sumArea / stats.unionArea : 0;
      if (mean > 0) {
        ctx.strokeStyle = INK.text;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(plot.x(mean), plot.top);
        ctx.lineTo(plot.x(mean), plot.y(0));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, `mean ${fixed(mean, 2)}`, Math.min(plot.x(mean) + 4, width - 70), plot.top + 8, INK.text);
      }
    },
    [stats]
  );

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[300px] w-full rounded"
          role="img"
          aria-label={`Heat map of how many of ${n} tubes of width 1/${n} cover each point, for the ${kind} arrangement`}
        />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
          <canvas
            ref={refHist}
            className="h-[200px] w-full rounded"
            role="img"
            aria-label="Histogram: the share of the union covered by exactly one, two, three or more tubes"
          />
          <div className="grid grid-cols-2 content-start gap-3">
            <DemoStat value={grouped(n)} label="tubes, one per direction" tone="amber" />
            <DemoStat value={fixed(stats.sumArea, 3)} label="Σ|T| (exactly 1 before rastering)" tone="amber" />
            <DemoStat value={fixed(stats.unionArea, 3)} label="area of the union" tone="cyan" />
            <DemoStat value={stats.unionArea > 0 ? `${fixed(stats.sumArea / stats.unionArea, 2)}×` : '–'} label="compression Σ|T| / |∪T|" tone="fuchsia" />
            <DemoStat value={grouped(stats.maxMultiplicity)} label="most tubes through one point" />
            <DemoStat value={percent(stats.covered ? (stats.histogram[1] ?? 0) / stats.covered : 0)} label="of the union covered once" />
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup options={FAMILIES} value={kind} onValueChange={setKind} aria-label="Arrangement of the tubes" />
        <LabeledSlider
          label="Tubes N = 2ᵏ (width δ = 1/N)"
          min={MIN_TUBE_DEPTH}
          max={MAX_TUBE_DEPTH}
          value={k}
          displayValue={`${grouped(n)}`}
          onValueChange={setK}
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={kind !== 'random'}>
            New random positions
          </ActionButton>
        </div>
        <Legend>
          <Key colour={heat(0.05)}>covered by one tube</Key>
          <Key colour={heat(0.5)}>by about half the most</Key>
          <Key colour={heat(1)}>by the most tubes</Key>
        </Legend>
        <OverlapCallout kind={kind} n={n} stats={stats} />
        <DemoNote>
          Each tube is a 1 × δ rectangle around a unit segment; the directions are those of the slivers of a Perron tree, spread over the quarter turn from 45° to
          135° and at least δ apart. The raster has pixels of side δ/3 (δ/2 for N ≥ 256), and a pixel counts as covered by a tube when its centre lies inside it, so areas carry a
          discretisation error of a few per cent.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function OverlapCallout({ kind, n, stats }: { kind: PlanarFamily; n: number; stats: MultiplicityStats }) {
  const comp = stats.unionArea > 0 ? stats.sumArea / stats.unionArea : 0;
  if (kind === 'random') {
    return (
      <DemoCallout>
        Placed at random, the {grouped(n)} tubes mostly miss each other: {percent(stats.covered ? (stats.histogram[1] ?? 0) / stats.covered : 0)} of the union is
        covered by a single tube, and the union keeps most of the total area. Random tubes do not compress. Try the bush or the Perron tree.
      </DemoCallout>
    );
  }
  if (kind === 'bush') {
    return (
      <DemoCallout tone="amber">
        Every tube passes through one point, so the multiplicity there is {grouped(stats.maxMultiplicity)}, all of them. Away from the centre the tubes fan out and
        cover the plane only once. The union fills two opposite sectors of a disc, with area about {fixed(stats.unionArea, 3)}, and stays that size however many
        tubes there are. Heavy overlap in one place, none elsewhere.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="fuchsia">
      The Perron tree spreads its overlap out: the histogram has weight at many multiplicities, the mean is {fixed(comp, 2)} tubes per point, and the union has
      area {fixed(stats.unionArea, 3)}. {n >= 256 ? 'Push the slider down and back up: each doubling of N shaves a little more off, and the area tends to zero, but only like one over the number of halvings.' : 'Double N a few times and watch the union shrink, slowly.'} How
      much tubes can pile up, and over how large a region, is the whole question.
    </DemoCallout>
  );
}
