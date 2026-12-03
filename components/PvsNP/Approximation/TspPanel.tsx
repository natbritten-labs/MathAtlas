'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  TSP_HARD_CASE,
  advanceHeldKarp,
  christofidesTour,
  createHeldKarp,
  distanceMatrix,
  doubleTreeTour,
  edgesLength,
  heldKarpTour,
  tourLength,
  type HeldKarp,
  type Point,
  type TourConstruction,
} from '@/lib/pnp/approximation';
import { INK, disc, label, pointerPos, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { grouped, times } from './shared';

/**
 * Cities in the plane. The optimal tour comes from Held–Karp (exponential,
 * run in slices); the two heuristics are built step by step: spanning tree,
 * (matching on its odd vertices,) Euler walk, short-cuts.
 */

const WORLD_W = 1.6;
const PAD = 26;
const MIN_CITIES = 4;
const MAX_CITIES = 12;
/** Lengths are shown in units of 1/100 of the picture's height. */
const UNIT = 100;

type Method = 'double' | 'christofides';

interface Frame {
  tree: number;
  odd: boolean;
  matching: number;
  walk: number;
  tour: boolean;
  caption: string;
}

function framesFor(c: TourConstruction, method: Method): Frame[] {
  const frames: Frame[] = [{ tree: 0, odd: false, matching: 0, walk: 0, tour: false, caption: 'The cities.' }];
  const all = c.tree.length;
  for (let k = 1; k <= all; k++) {
    frames.push({
      tree: k,
      odd: false,
      matching: 0,
      walk: 0,
      tour: false,
      caption: `Minimum spanning tree: edge ${k} of ${all}. The whole tree is shorter than any tour, because a tour with one leg removed is a spanning tree.`,
    });
  }
  if (method === 'christofides') {
    frames.push({
      tree: all,
      odd: true,
      matching: 0,
      walk: 0,
      tour: false,
      caption: `${c.odd.length} cities meet an odd number of tree edges (ringed). An Euler walk needs every degree even.`,
    });
    for (let k = 1; k <= c.matching.length; k++) {
      frames.push({
        tree: all,
        odd: true,
        matching: k,
        walk: 0,
        tour: false,
        caption: `Pair the odd cities as cheaply as possible: matching edge ${k} of ${c.matching.length}. The matching costs at most half the best tour.`,
      });
    }
  }
  for (let k = 1; k < c.walk.length; k++) {
    frames.push({
      tree: all,
      odd: false,
      matching: c.matching.length,
      walk: k,
      tour: false,
      caption:
        method === 'double'
          ? `Walk round the tree, along each edge once in each direction: step ${k} of ${c.walk.length - 1}.`
          : `Euler walk over tree plus matching, each edge once: step ${k} of ${c.walk.length - 1}.`,
    });
  }
  frames.push({
    tree: all,
    odd: false,
    matching: c.matching.length,
    walk: 0,
    tour: true,
    caption: 'Short-cut: skip every city already visited. Straight lines are never longer than detours, so the tour is no longer than the walk.',
  });
  return frames;
}

function randomCities(count: number, seed: number): Point[] {
  const rng = mulberry32(seed);
  const points: Point[] = [];
  while (points.length < count) {
    const candidate: Point = [0.06 + (WORLD_W - 0.12) * rng(), 0.08 + 0.84 * rng()];
    if (points.every(([x, y]) => Math.hypot(x - candidate[0], y - candidate[1]) > 0.12)) points.push(candidate);
  }
  return points;
}

const HARD: Point[] = TSP_HARD_CASE.map(([x, y]) => [x + (WORLD_W - 1) / 2, y + 0.06]);

function geometry(width: number, height: number) {
  const scale = Math.max(1, Math.min((width - 2 * PAD) / WORLD_W, height - 2 * PAD));
  const ox = (width - WORLD_W * scale) / 2;
  const oy = (height - scale) / 2;
  return {
    px: ([x, y]: Point): [number, number] => [ox + x * scale, oy + y * scale],
    world: (x: number, y: number): Point => [
      Math.min(WORLD_W, Math.max(0, (x - ox) / scale)),
      Math.min(1, Math.max(0, (y - oy) / scale)),
    ],
  };
}

export function TspPanel() {
  const [points, setPoints] = useState<Point[]>(() => randomCities(10, 4));
  const [seed, setSeed] = useState(4);
  const [method, setMethod] = useState<Method>('christofides');
  const [frame, setFrame] = useState(Number.MAX_SAFE_INTEGER);
  const [playing, setPlaying] = useState(false);
  const [showOptimal, setShowOptimal] = useState(true);
  const n = points.length;

  const d = useMemo(() => distanceMatrix(points), [points]);
  const doubled = useMemo(() => doubleTreeTour(d), [d]);
  const christofides = useMemo(() => christofidesTour(d), [d]);
  const construction = method === 'double' ? doubled : christofides;
  const frames = useMemo(() => framesFor(construction, method), [construction, method]);
  const at = Math.min(frame, frames.length - 1);
  const current = frames[at];

  // The exact optimum, by Held–Karp in slices.
  const jobRef = useRef<HeldKarp | null>(null);
  const [optimal, setOptimal] = useState<{ d: number[][]; tour: number[]; length: number } | null>(null);
  const [searching, setSearching] = useState(false);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    jobRef.current = createHeldKarp(d);
    setProgress(0);
    setSearching(true);
  }, [d]);
  useChunkedLoop(
    (budgetMs) => {
      const job = jobRef.current;
      if (!job) return false;
      const start = performance.now();
      let more = true;
      while (more && performance.now() - start < budgetMs) more = advanceHeldKarp(job, 256);
      setProgress(job.mask / job.total);
      if (more) return true;
      setOptimal({ d: job.d as number[][], ...heldKarpTour(job) });
      return false;
    },
    searching,
    { budgetMs: 8, onDone: () => setSearching(false) },
  );
  const best = optimal && optimal.d === d ? optimal : null;

  // Playback.
  const clock = useRef(0);
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.32) return;
    clock.current = 0;
    const last = frames.length - 1;
    setFrame(Math.min(at + 1, last));
    if (at + 1 >= last) setPlaying(false);
  }, playing);

  const drag = useRef<number | null>(null);
  const edit = (next: Point[]) => {
    setPoints(next);
    setPlaying(false);
    setFrame(Number.MAX_SAFE_INTEGER);
  };

  const lengths = {
    tree: edgesLength(d, construction.tree),
    double: tourLength(d, doubled.tour),
    christofides: tourLength(d, christofides.tour),
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const { px } = geometry(width, height);
      const at2 = (v: number) => px(points[v]);
      const line = (u: number, v: number, colour: string, lineWidth: number, dash: number[] = []) => {
        const [x1, y1] = at2(u);
        const [x2, y2] = at2(v);
        ctx.strokeStyle = colour;
        ctx.lineWidth = lineWidth;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
      };

      if (showOptimal && best && best.tour.length === n) {
        best.tour.forEach((v, i) => line(v, best.tour[(i + 1) % n], INK.hard, 5, [2, 7]));
      }
      const treeColour = current.tour ? 'rgba(148, 163, 184, 0.28)' : INK.text;
      construction.tree.slice(0, current.tree).forEach(([u, v]) => line(u, v, treeColour, current.tour ? 1.2 : 2));
      construction.matching.slice(0, current.matching).forEach(([u, v]) => line(u, v, current.tour ? INK.witnessSoft : INK.witness, current.tour ? 1.2 : 3));

      // The Euler walk so far, drawn a little to the right of each edge so that both directions show.
      for (let i = 0; i < current.walk; i++) {
        const [x1, y1] = at2(construction.walk[i]);
        const [x2, y2] = at2(construction.walk[i + 1]);
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const ox = (-(y2 - y1) / len) * 4;
        const oy = ((x2 - x1) / len) * 4;
        ctx.strokeStyle = INK.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1 + ox, y1 + oy);
        ctx.lineTo(x2 + ox, y2 + oy);
        ctx.stroke();
        // Arrow head at the far end.
        const hx = x2 + ox - ((x2 - x1) / len) * 9;
        const hy = y2 + oy - ((y2 - y1) / len) * 9;
        ctx.fillStyle = INK.accent;
        ctx.beginPath();
        ctx.moveTo(x2 + ox - ((x2 - x1) / len) * 3, y2 + oy - ((y2 - y1) / len) * 3);
        ctx.lineTo(hx + ox * 0.9, hy + oy * 0.9);
        ctx.lineTo(hx - ox * 0.9, hy - oy * 0.9);
        ctx.closePath();
        ctx.fill();
      }
      if (current.tour) construction.tour.forEach((v, i) => line(v, construction.tour[(i + 1) % n], INK.easy, 2.6));

      points.forEach((p, v) => {
        const [x, y] = px(p);
        if (current.odd && construction.odd.includes(v)) {
          ctx.strokeStyle = INK.witness;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, 11, 0, 2 * Math.PI);
          ctx.stroke();
        }
        const walker = current.walk > 0 && construction.walk[current.walk] === v;
        disc(ctx, x, y, walker ? 8 : 6, walker ? INK.accent : INK.text);
        label(ctx, String(v + 1), x + 10, y - 10, INK.dim);
      });
    },
    [points, construction, current, best, showOptimal, n],
  );

  const ratio = (length: number) => (best ? times(length / best.length) : '…');
  const shown = method === 'double' ? lengths.double : lengths.christofides;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block h-[340px] w-full cursor-crosshair touch-none sm:h-[420px]"
          role="img"
          aria-label={`${n} cities. ${
            best ? `Optimal tour ${grouped(best.length * UNIT)}.` : 'Optimal tour being computed.'
          } Doubled-tree tour ${grouped(lengths.double * UNIT)}, Christofides tour ${grouped(lengths.christofides * UNIT)}.`}
          onPointerDown={(e) => {
            const [x, y] = pointerPos(e);
            const { px, world } = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            let nearest = -1;
            let distance = 22;
            points.forEach((p, v) => {
              const [qx, qy] = px(p);
              const gap = Math.hypot(qx - x, qy - y);
              if (gap < distance) {
                distance = gap;
                nearest = v;
              }
            });
            if (nearest >= 0) {
              drag.current = nearest;
              e.currentTarget.setPointerCapture(e.pointerId);
            } else if (n < MAX_CITIES) edit([...points, world(x, y)]);
          }}
          onPointerMove={(e) => {
            if (drag.current === null) return;
            const [x, y] = pointerPos(e);
            const { world } = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
            const moved = world(x, y);
            edit(points.map((p, v) => (v === drag.current ? moved : p)));
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Approximation algorithm"
            options={[
              { value: 'double', label: 'Doubled tree (≤ 2 ×)' },
              { value: 'christofides', label: 'Christofides (≤ 1.5 ×)' },
            ]}
            value={method}
            onValueChange={(next) => {
              setMethod(next);
              setPlaying(false);
              setFrame(Number.MAX_SAFE_INTEGER);
            }}
          />
          <ToggleButton pressed={showOptimal} onPressedChange={setShowOptimal} tone="rose">
            Show the optimal tour
          </ToggleButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && at >= frames.length - 1) setFrame(0);
              clock.current = 0;
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play the construction'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setFrame(at >= frames.length - 1 ? 0 : at + 1);
            }}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setPlaying(false);
              setFrame(0);
            }}
          >
            Reset
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(seed + 1);
              edit(randomCities(Math.max(8, Math.min(n, MAX_CITIES)), seed + 1));
            }}
          >
            New instance
          </ActionButton>
          <ActionButton onClick={() => edit(HARD)}>Worst case</ActionButton>
          <ActionButton onClick={() => edit(points.slice(0, -1))} disabled={n <= MIN_CITIES}>
            Remove a city
          </ActionButton>
        </div>
        <p className="text-sm text-foreground" aria-live="polite">
          <span className="text-muted-foreground">
            Step {at} of {frames.length - 1}.
          </span>{' '}
          {current.caption}
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={best ? grouped(best.length * UNIT) : `${Math.round(100 * progress)}%`}
            label={best ? `optimal tour (Held–Karp, ${grouped(2 ** (n - 1))} subsets)` : 'of the subsets searched'}
            tone="rose"
          />
          <DemoStat value={grouped(lengths.tree * UNIT)} label="spanning tree: a lower bound on the optimum" tone="indigo" />
          <DemoStat value={`${grouped(lengths.double * UNIT)} = ${ratio(lengths.double)}`} label="doubled-tree tour (guarantee 2 ×)" tone="cyan" />
          <DemoStat
            value={`${grouped(lengths.christofides * UNIT)} = ${ratio(lengths.christofides)}`}
            label="Christofides tour (guarantee 1.5 ×)"
            tone="cyan"
          />
        </div>
        <DemoCallout tone="cyan">
          {method === 'double' ? (
            <>
              The walk round the tree is exactly twice the tree, {grouped(2 * lengths.tree * UNIT)}, and the tree is
              shorter than the best tour. So the short-cut tour, {grouped(shown * UNIT)}, is below twice the optimum
              without the algorithm ever knowing what the optimum is.
            </>
          ) : (
            <>
              Tree plus matching is {grouped((lengths.tree + edgesLength(d, christofides.matching)) * UNIT)}: less than
              the optimum for the tree, and at most half the optimum for the matching. The short-cut tour,{' '}
              {grouped(shown * UNIT)}, is therefore within 1.5 × of a number the algorithm never computes.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Drag a city to move it; tap empty space to add one (up to {MAX_CITIES}, the cap that keeps the exact search
          instant). Rose dots: the optimal tour, found by exponential search. White: spanning tree. Amber: matching on
          the odd cities. Indigo arrows: the Euler walk. Sky: the tour the algorithm returns. Lengths are in hundredths of
          the picture’s height. “Worst case” is a zigzag tuned by search to be bad for both algorithms; the bounds 2 and
          1.5 are only approached with many more cities. The matching is found here by exhaustive dynamic programming;
          the real algorithm uses Edmonds’ polynomial-time matching.
        </DemoNote>
      </DemoControls>
    </>
  );
}
