'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { makeRng } from '@/lib/mechanics/numerics';
import { powerLaw } from '@/lib/thermo/ising';
import { Averages } from '@/lib/thermo/criticality';
import { FRACTAL_DIMENSION, SITE_PC, SizeBins, TAU, clustersOf, randomField } from '@/lib/thermo/percolation';
import { INK, drawAxes, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { power } from '../Boltzmann/shared';
import { plusMinus, squareIn } from '../Ising/shared';
import { CLOSED_WORD, SPANNING, clusterWord, drawPower, logAxes, usePixels, word } from './shared';

/** Clusters at and near the edge: at every magnification, by size, and how the largest fills its square. */

const BIG = 512;
const SIZES = [16, 32, 64, 128, 256];
const COUNT_SIDE = 256;
const ROUNDS = 400;
const P_LO = 0.5;
const P_HI = 0.68;
const MARGIN = { left: 56, right: 14, top: 14, bottom: 38 };
const GOLD = word(253, 230, 138);

interface Tallies {
  p: number;
  rng: ReturnType<typeof makeRng>;
  bins: SizeBins;
  largest: Averages[];
  rounds: number;
  next: number;
}

const fresh = (p: number, seed: number): Tallies => ({ p, rng: makeRng(seed), bins: new SizeBins(COUNT_SIDE * COUNT_SIDE), largest: SIZES.map(() => new Averages(1)), rounds: 0, next: 0 });

export function ClusterPanel() {
  const [p, setP] = useState(SITE_PC);
  const [seed, setSeed] = useState(2);
  const [zoom, setZoom] = useState(0);
  const [centre, setCentre] = useState<[number, number]>([0.5, 0.5]);
  const [only, setOnly] = useState(false);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = usePixels();
  const field = useMemo(() => randomField(BIG, makeRng(seed)), [seed]);
  const clusters = useMemo(() => clustersOf(field, BIG, p, true), [field, p]);

  const data = useRef<Tallies | null>(null);
  if (data.current?.p !== p) data.current = fresh(p, 40 + Math.round(1000 * p));
  const d = data.current;
  useChunkedLoop(
    (budget) => {
      const now = data.current as Tallies;
      if (now.rounds >= ROUNDS) return true;
      const deadline = performance.now() + budget;
      while (performance.now() < deadline && now.rounds < ROUNDS) {
        const L = SIZES[now.next];
        const found = clustersOf(randomField(L, now.rng), L, now.p, true);
        now.largest[now.next].add([found.sizes[0] ?? 0]);
        if (L === COUNT_SIDE) {
          for (const s of found.sizes) now.bins.add(s);
          now.bins.sites += L * L;
        }
        now.next = (now.next + 1) % SIZES.length;
        if (now.next === 0) now.rounds++;
      }
      redraw();
      return true;
    },
    visible,
    { budgetMs: 8 },
  );

  const span = BIG / 2 ** zoom;
  const ref = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 6);
      const n = Math.max(8, Math.round(span));
      const x0 = Math.round(centre[0] * BIG - n / 2) + BIG;
      const y0 = Math.round(centre[1] * BIG - n / 2) + BIG;
      const { label: names } = clusters;
      tile.current.draw(
        ctx,
        n,
        n,
        (i) => {
          const name = names[((x0 + (i % n)) % BIG) + BIG * ((y0 + Math.floor(i / n)) % BIG)];
          return name === 0 ? GOLD : only ? CLOSED_WORD : clusterWord(name, false);
        },
        f.x,
        f.y,
        f.side,
        f.side,
      );
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(f.x, f.y, f.side, f.side);
      label(ctx, `${n} sites across`, f.x + f.side - 8, f.y + f.side - 12, INK.text, 'right', SMALL);
    },
    [clusters, zoom, centre, only],
  );
  const start = useRef<{ x: number; y: number; centre: [number, number] }>({ x: 0, y: 0, centre: [0, 0] });
  const pan = useDrag(
    (px, py) => {
      const el = ref.current;
      if (!el) return;
      const { side } = squareIn(el.clientWidth, el.clientHeight, 6);
      const wrap = (v: number) => v - Math.floor(v);
      setCentre([wrap(start.current.centre[0] - ((px - start.current.x) / side) * (span / BIG)), wrap(start.current.centre[1] - ((py - start.current.y) / side) * (span / BIG))]);
    },
    (px, py) => {
      start.current = { x: px, y: py, centre };
    },
  );

  const density = d.bins.density();
  const fitted = density.filter((q) => q.s >= 64 && q.s <= 4000 && q.count >= 5);
  const tau = fitted.length >= 4 ? powerLaw(fitted.map((q) => q.s), fitted).exponent : null;
  const sizesRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [-0.1, 5], [-11.5, -1], MARGIN);
      logAxes(ctx, plot, [0, 1, 2, 3, 4, 5], [-10, -8, -6, -4, -2], 'sites in the cluster, s', 'clusters of that size, per site');
      const anchor = density.find((q) => q.s >= 30 && q.s <= 60);
      if (anchor) drawPower(ctx, plot, Math.log10(anchor.value) + TAU * Math.log10(anchor.s), -TAU, 0, 5);
      for (const q of density) errorDot(ctx, plot, Math.log10(q.s), Math.log10(q.value), Math.min(1, q.error / q.value / Math.LN10), INK.measured, 2.8);
    },
    [tick, p],
  );

  const largest = d.largest.map((a) => a.results()[0]);
  const D = largest.every((v) => v.error > 0) ? powerLaw(SIZES, largest).exponent : null;
  const largestRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [1, 2.6], [0.8, 4.9], MARGIN);
      drawAxes(ctx, plot, SIZES.map(Math.log10), [1, 2, 3, 4], { xLabel: 'side of the square, L', yLabel: 'largest cluster, sites', fmtX: (v) => fixed(10 ** v, 0), fmtY: power });
      const at = largest[2].value;
      const base = Number.isFinite(at) && at > 0 ? Math.log10(at) : NaN;
      if (Number.isFinite(base)) {
        drawPower(ctx, plot, base - FRACTAL_DIMENSION * Math.log10(64), FRACTAL_DIMENSION, 1, 2.6);
        drawPower(ctx, plot, base - 2 * Math.log10(64), 2, 1, 2.6, INK.other, 1.25, [2, 4]);
      }
      largest.forEach((v, k) => {
        if (v.value > 0) errorDot(ctx, plot, Math.log10(SIZES[k]), Math.log10(v.value), v.error / v.value / Math.LN10, SPANNING, 4);
      });
    },
    [tick, p],
  );

  const atEdge = Math.abs(p - SITE_PC) < 0.0015;
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[370px] w-full cursor-grab touch-none md:h-[540px]" role="img" aria-label={`Clusters on a square of ${BIG} by ${BIG} sites, the largest in pale gold, magnified. Drag to move.`} {...pan} />
        <div className="grid sm:grid-cols-2 md:grid-cols-1">
          <canvas ref={sizesRef} className="h-[270px] w-full" role="img" aria-label="Numbers of clusters against their size, both axes marked by factors." />
          <canvas ref={largestRef} className="h-[270px] w-full" role="img" aria-label="Size of the largest cluster against the side of the square, both axes marked by factors." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setP(SITE_PC)} primary={atEdge}>
            At the edge
          </ActionButton>
          <ActionButton onClick={() => setP(0.56)} primary={p === 0.56}>
            Below (0.56)
          </ActionButton>
          <ActionButton onClick={() => setP(0.63)} primary={p === 0.63}>
            Above (0.63)
          </ActionButton>
          <ActionButton onClick={() => setOnly((v) => !v)}>{only ? 'Show every cluster' : 'Show the largest alone'}</ActionButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>Another square</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Share of sites open, p (edge: 0.5927)" value={p} displayValue={fixed(p, 4)} min={P_LO} max={P_HI} step={0.001} onValueChange={setP} tone="rose" />
          <LabeledSlider label="Magnify" value={zoom} displayValue={`× ${sig(2 ** zoom, 2)}`} min={0} max={4} step={0.25} onValueChange={(v) => setZoom(clamp(v, 0, 4))} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={tau ? plusMinus(-tau.value, tau.error) : '—'} label={`power of 1/s fitted from s = 64 to 4,000${atEdge ? '' : ' (a fair fit only at the edge)'}`} />
          <DemoStat value={fixed(TAU, 4)} label="predicted at the edge: τ = 187/91, for large s" tone="teal" />
          <DemoStat value={D ? plusMinus(D.value, D.error) : '—'} label={`power of L in the largest cluster${atEdge ? ': its dimension' : ' (over these sizes)'}`} tone="amber" />
          <DemoStat value={fixed(FRACTAL_DIMENSION, 4)} label="predicted at the edge: D = 91/48" tone="teal" />
        </div>
        <DemoCallout>
          {atEdge
            ? 'Magnify it and it goes on looking the same, holes within holes, until you reach single sites. The largest cluster has a dimension short of two: double the side and it has 3.72 times as many sites, not four. Clusters come in every size, with no typical one.'
            : p < SITE_PC
              ? 'Below the edge the sizes follow the line for a while and then drop away: clusters larger than some size hardly occur, and a larger square only has more of the same.'
              : 'Above the edge one cluster takes a fixed share of the whole, so it grows as the area. The others sit in its holes, and their sizes drop away as they do below the edge.'}
        </DemoCallout>
        <Legend>
          <Key colour={SPANNING}>the largest cluster</Key>
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            slopes −187/91 and 91/48
          </Key>
          <Key colour={INK.other} dashed>
            slope 2, a solid area
          </Key>
        </Legend>
        <DemoNote>
          Squares with opposite edges joined. Cluster counts from {d.rounds.toLocaleString('en-US')} squares of {COUNT_SIDE} × {COUNT_SIDE} (of {ROUNDS}), in ranges each 1.41 times as wide as the last; largest clusters from as many of each side. The size law holds for large s only, so
          a fit that starts at 64 comes out a little low, by about 0.02. The hump at the far end is the largest cluster itself, held in by the square. Errors: the square root of each count, and for the largest clusters the scatter between squares.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
