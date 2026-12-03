'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { marketAreas, nearestSite } from '@/lib/economics/economic-geography/central-places';
import { seededRandom } from '@/lib/economics/economic-geography/zipf';
import { SMALL_FONT, TINY_FONT, townHue } from '../shared/map';

/**
 * Market towns on an even plain of customers. Each customer shops at the
 * nearest town, so each town's market area is the set of points closer to it
 * than to any other: a Voronoi cell. Grow the areas outward as circles and
 * watch them meet along straight borders. Then let the towns jostle, each
 * moving to the middle of its own customers (Lloyd's algorithm): out of a
 * random scatter, a honeycomb appears. The range of the good leaves distant
 * customers unserved; the threshold marks towns with too few customers to survive.
 */

const W = 160;
const H = 90;
const GX = 160;
const GY = 90;
const PEOPLE = 200000;
const START = 26;

function scatter(n: number, seed: number): [number, number][] {
  const rand = seededRandom(seed);
  return Array.from({ length: n }, () => [4 + rand() * (W - 8), 4 + rand() * (H - 8)] as [number, number]);
}

export function GrowingMarkets() {
  const [towns, setTowns] = useState(() => scatter(START, 1933));
  const [seed, setSeed] = useState(1933);
  const [range, setRange] = useState(60);
  const [threshold, setThreshold] = useState(4000);
  const [grow, setGrow] = useState(1);
  const [growing, setGrowing] = useState(false);
  const [jostling, setJostling] = useState(false);
  const [steps, setSteps] = useState(0);
  const clock = useRef(0);

  const reach = Math.min(range, grow * 70);
  const noLimit = range >= 60;
  const effective = noLimit && grow >= 1 ? Infinity : reach;

  useAnimationFrame((dt) => {
    if (growing) {
      setGrow((g) => {
        const next = Math.min(1, g + dt / 3);
        if (next >= 1) setGrowing(false);
        return next;
      });
    }
    if (jostling) {
      clock.current += dt;
      if (clock.current < 0.12) return;
      clock.current = 0;
      const { centroids } = marketAreas(towns, W, H, 90, effective);
      let moved = 0;
      const next = towns.map(([x, y], i) => {
        const [cx, cy] = centroids[i];
        moved = Math.max(moved, Math.hypot(cx - x, cy - y));
        return [x + (cx - x) * 0.8, y + (cy - y) * 0.8] as [number, number];
      });
      setTowns(next);
      setSteps((s) => s + 1);
      if (moved < 0.02) setJostling(false);
    }
  }, growing || jostling);

  // who serves each cell of a fixed raster, and how far away they are
  const raster = useMemo(() => {
    const owner = new Int16Array(GX * GY);
    const dist = new Float32Array(GX * GY);
    for (let j = 0; j < GY; j++) {
      for (let i = 0; i < GX; i++) {
        const x = ((i + 0.5) * W) / GX;
        const y = ((j + 0.5) * H) / GY;
        const k = nearestSite(towns, x, y);
        const d = k < 0 ? Infinity : Math.hypot(towns[k][0] - x, towns[k][1] - y);
        owner[j * GX + i] = k < 0 || d > effective ? -1 : k;
        dist[j * GX + i] = d;
      }
    }
    // customers per town, and how many sides each interior market area has
    const count = new Array<number>(towns.length).fill(0);
    const neighbours = towns.map(() => new Set<number>());
    const edge = new Array<boolean>(towns.length).fill(false);
    let unserved = 0;
    for (let j = 0; j < GY; j++) {
      for (let i = 0; i < GX; i++) {
        const k = owner[j * GX + i];
        if (k < 0) {
          unserved++;
          continue;
        }
        count[k]++;
        if (i === 0 || j === 0 || i === GX - 1 || j === GY - 1) edge[k] = true;
        for (const [di, dj] of [[1, 0], [0, 1]]) {
          if (i + di >= GX || j + dj >= GY) continue;
          const m = owner[(j + dj) * GX + i + di];
          if (m === -1) edge[k] = true;
          else if (m !== k) {
            neighbours[k].add(m);
            neighbours[m].add(k);
          }
        }
      }
    }
    const interior = towns.map((_, k) => !edge[k] && count[k] > 0);
    const hexes = interior.filter((ok, k) => ok && neighbours[k].size === 6).length;
    return {
      owner,
      dist,
      people: count.map((c) => (c / (GX * GY)) * PEOPLE),
      unserved: unserved / (GX * GY),
      interior: interior.filter(Boolean).length,
      hexes,
    };
  }, [towns, effective]);

  const failing = raster.people.map((p) => p < threshold);
  const nFailing = failing.filter(Boolean).length;
  const viewRef = useRef<{ s: number; ox: number; oy: number } | null>(null);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const s = Math.min(width / W, height / H);
      const ox = (width - W * s) / 2;
      const oy = (height - H * s) / 2;
      viewRef.current = { s, ox, oy };
      const cw = (W * s) / GX;
      const ch = (H * s) / GY;
      for (let j = 0; j < GY; j++) {
        for (let i = 0; i < GX; i++) {
          const k = raster.owner[j * GX + i];
          const px = ox + i * cw;
          const py = oy + j * ch;
          if (k < 0) {
            ctx.fillStyle = (i + j) % 2 ? '#10101f' : '#0d0d1c';
          } else {
            const near = Math.max(0, 1 - raster.dist[j * GX + i] / 26);
            ctx.fillStyle = townHue(k, 30 + 22 * near, failing[k] ? 0.45 : 0.9);
          }
          ctx.fillRect(px, py, cw + 0.6, ch + 0.6);
        }
      }
      // borders between market areas
      ctx.fillStyle = 'rgba(241, 245, 249, 0.75)';
      for (let j = 0; j < GY; j++) {
        for (let i = 0; i < GX; i++) {
          const k = raster.owner[j * GX + i];
          if (k < 0) continue;
          if (i + 1 < GX && raster.owner[j * GX + i + 1] !== k) ctx.fillRect(ox + (i + 1) * cw - 0.6, oy + j * ch, 1.2, ch + 0.6);
          if (j + 1 < GY && raster.owner[(j + 1) * GX + i] !== k) ctx.fillRect(ox + i * cw, oy + (j + 1) * ch - 0.6, cw + 0.6, 1.2);
        }
      }
      // the towns, sized by their customers
      towns.forEach(([x, y], k) => {
        const px = ox + x * s;
        const py = oy + y * s;
        const r = 2.5 + Math.sqrt(raster.people[k] / PEOPLE) * 14;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, 2 * Math.PI);
        ctx.fillStyle = failing[k] ? 'rgba(10, 10, 26, 0.8)' : '#f8fafc';
        ctx.fill();
        ctx.lineWidth = failing[k] ? 2 : 1.5;
        ctx.strokeStyle = failing[k] ? ECON.deadweightLossLine : 'rgba(10, 10, 26, 0.9)';
        ctx.stroke();
        if (failing[k]) {
          ctx.beginPath();
          ctx.moveTo(px - r * 0.5, py - r * 0.5);
          ctx.lineTo(px + r * 0.5, py + r * 0.5);
          ctx.moveTo(px + r * 0.5, py - r * 0.5);
          ctx.lineTo(px - r * 0.5, py + r * 0.5);
          ctx.stroke();
        }
      });
      if (growing || grow < 1) drawScreenText(ctx, `market areas reach ${Math.round(reach)} km`, ox + 8, oy + 6, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'click to add a town, click a town to close it', width - 10, height - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [raster, towns, failing.join(), growing, grow, reach]
  );

  const click = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = viewRef.current;
    if (!v) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left - v.ox) / v.s;
    const y = (e.clientY - r.top - v.oy) / v.s;
    if (x < 0 || y < 0 || x > W || y > H) return;
    const k = nearestSite(towns, x, y);
    if (k >= 0 && Math.hypot(towns[k][0] - x, towns[k][1] - y) < 3) setTowns(towns.filter((_, i) => i !== k));
    else setTowns([...towns, [x, y]]);
    setSteps(0);
  };

  const served = 1 - raster.unserved;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ aspectRatio: '16 / 9' }}
        role="img"
        aria-label={`${towns.length} towns with their market areas. ${raster.hexes} of ${raster.interior} interior market areas are hexagons. ${nFailing} towns are below the threshold.`}
        onPointerDown={click}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={towns.length} label="towns" />
          <DemoStat value={`${raster.hexes} of ${raster.interior}`} label="inner market areas that are hexagons" tone="teal" />
          <DemoStat value={`${Math.round(served * 100)}%`} label="customers within range of a town" tone="cyan" />
          <DemoStat value={nFailing} label="towns below the threshold" alarming={nFailing > 0} />
        </div>
        <DemoCallout>
          {jostling ? (
            <>Each town is moving to the middle of its own customers. Step {steps}: watch the borders straighten and the cells even out.</>
          ) : steps > 5 && raster.interior > 0 && raster.hexes / raster.interior > 0.5 ? (
            <>
              After {steps} rounds of jostling, {raster.hexes} of the {raster.interior} market areas away from the edge have six
              sides. Nobody planned a honeycomb: it is what you get when every town serves the customers nearest to it and sits
              in the middle of them.
            </>
          ) : nFailing > 0 ? (
            <>
              {nFailing} town{nFailing > 1 ? 's have' : ' has'} fewer than {threshold.toLocaleString('en-US')} customers, the threshold
              needed to stay open. Close {nFailing > 1 ? 'them' : 'it'} and the neighbours’ market areas grow to take up the slack.
            </>
          ) : (
            <>Every customer shops at the nearest town, so every border is a straight line halfway between two towns. Grow the market areas from nothing to see the circles meet, then let the towns jostle.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Range: farthest a customer will travel" value={range} displayValue={noLimit ? 'no limit' : `${range} km`} min={8} max={60} step={1} onValueChange={setRange} />
          <LabeledSlider label="Threshold: customers a town needs" value={threshold} displayValue={threshold.toLocaleString('en-US')} min={0} max={20000} step={500} tone="rose" onValueChange={setThreshold} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { clock.current = 0; setJostling((j) => !j); }}>
            {jostling ? 'Stop' : 'Let the towns jostle'}
          </ActionButton>
          <ActionButton onClick={() => { setGrow(0); setGrowing(true); }}>Grow market areas from nothing</ActionButton>
          <ActionButton disabled={nFailing === 0} onClick={() => setTowns(towns.filter((_, k) => !failing[k]))}>Close failing towns</ActionButton>
          <ActionButton onClick={() => setTowns([...towns, scatter(1, seed + towns.length * 31)[0]])}>Add a town</ActionButton>
          <ActionButton onClick={() => { setSeed(seed + 1); setTowns(scatter(START, seed + 1)); setSteps(0); setJostling(false); }}>New random towns</ActionButton>
        </div>
        <DemoNote>
          {W} × {H} km of evenly spread customers, {PEOPLE.toLocaleString('en-US')} in all. Market areas are Voronoi cells;
          jostling is Lloyd’s algorithm. Sides are counted for market areas that touch neither the map edge nor unserved land.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
