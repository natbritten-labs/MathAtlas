'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { clamp, drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { THUNEN_CROPS, bidRent, freightDistance, type Crop } from '@/lib/economics/economic-geography/von-thunen';
import { LAND, RIVER, SMALL_FONT, TINY_FONT, WILD, mix, num } from '../shared/map';

/**
 * Von Thünen's own map had more than one market. Here the city sits on a
 * navigable river and a smaller town, paying lower prices, can be dragged
 * anywhere. Each patch of land goes to the crop and market that bid most for
 * it, so the city's rings stretch along the river while the small town grows
 * its own little set of rings wherever it is put, and the two systems meet
 * along a seam where farmers are indifferent between them.
 */

const HEIGHT = 420;
/** the map shows x ∈ [−W, W] km and a matching height */
const W = 160;
const CELL = 4;
const LAND_DIM = LAND.map((c) => mix(WILD, c, 0.35));

/** The winning crop (or −1) and which market buys it (0 city, 1 town) at a point. */
function bestUse(x: number, y: number, town: [number, number], townCrops: Crop[], ratio: number | null) {
  let best = -1;
  let market = 0;
  let rent = 0;
  const dCity = freightDistance(x, y, 0, 0, ratio);
  const dTown = freightDistance(x, y, town[0], town[1], ratio);
  THUNEN_CROPS.forEach((c, i) => {
    const r0 = bidRent(c, dCity);
    const r1 = bidRent(townCrops[i], dTown);
    if (r0 > rent) {
      rent = r0;
      best = i;
      market = 0;
    }
    if (r1 > rent) {
      rent = r1;
      best = i;
      market = 1;
    }
  });
  return { use: best, market, rent };
}

export function RiverAndRivalTown() {
  const [river, setRiver] = useState(true);
  const [ratio, setRatio] = useState(0.35);
  const [town, setTown] = useState<[number, number]>([-70, 75]);
  const [townPrice, setTownPrice] = useState(0.9);
  const viewRef = useRef<{ cx: number; cy: number; scale: number } | null>(null);
  const dragging = useRef(false);

  const r = river ? ratio : null;
  const townCrops = THUNEN_CROPS.map((c) => ({ ...c, price: c.price * townPrice }));

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const scale = width / (2 * W);
      const cx = width / 2;
      const cy = height / 2;
      viewRef.current = { cx, cy, scale };
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const top = bidRent(THUNEN_CROPS[0], 0);
      // paint the land: crop colour, brighter where rent is higher; the town's land a touch darker
      const cols = Math.ceil(width / CELL);
      const rows = Math.ceil(height / CELL);
      const markets = new Int8Array(cols * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const px = i * CELL;
          const py = j * CELL;
          const x = (px + CELL / 2 - cx) / scale;
          const y = (cy - py - CELL / 2) / scale;
          const { use, market, rent } = bestUse(x, y, town, townCrops, r);
          markets[j * cols + i] = use < 0 ? -1 : market;
          if (use < 0) {
            ctx.fillStyle = WILD;
          } else {
            const t = 0.35 + 0.65 * Math.sqrt(rent / top);
            ctx.fillStyle = market === 0 ? mix(LAND_DIM[use], LAND[use], t) : mix(LAND_DIM[use], LAND[use], t * 0.8);
          }
          ctx.fillRect(px, py, CELL, CELL);
        }
      }
      // the seam between the two markets' hinterlands
      ctx.fillStyle = 'rgba(248, 250, 252, 0.6)';
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const m = markets[j * cols + i];
          if (m < 0) continue;
          const left = i > 0 ? markets[j * cols + i - 1] : -1;
          const up = j > 0 ? markets[(j - 1) * cols + i] : -1;
          if (left >= 0 && left !== m) ctx.fillRect(i * CELL - 1, j * CELL, 2, CELL);
          if (up >= 0 && up !== m) ctx.fillRect(i * CELL, j * CELL - 1, CELL, 2);
        }
      }
      if (river) {
        ctx.save();
        ctx.shadowColor = RIVER;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = RIVER;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.lineTo(width, cy);
        ctx.stroke();
        ctx.restore();
        drawScreenText(ctx, 'navigable river', width - 10, cy + 6, { color: RIVER, align: 'right', font: SMALL_FONT });
      }
      const marker = (x: number, y: number, size: number, label: string, color: string) => {
        const px = cx + x * scale;
        const py = cy - y * scale;
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, 2 * Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = ECON.background;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        drawScreenText(ctx, label, px, py - size - 4, { color, align: 'center', baseline: 'bottom', font: SMALL_FONT });
      };
      marker(0, 0, 7, 'city', '#fde68a');
      marker(town[0], town[1], 5.5, 'small town (drag me)', '#f8fafc');
      THUNEN_CROPS.forEach((c, i) => {
        ctx.fillStyle = LAND[i];
        ctx.fillRect(10, 12 + i * 16, 9, 9);
        drawScreenText(ctx, c.name, 24, 10 + i * 16, { color: ECON.text, font: SMALL_FONT });
      });
      drawScreenText(ctx, `${2 * W} km across`, width - 10, height - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [river, ratio, town, townPrice]
  );

  const moveTo = (px: number, py: number) => {
    const v = viewRef.current;
    if (!v) return;
    const halfH = v.cy / v.scale;
    setTown([clamp((px - v.cx) / v.scale, -W + 5, W - 5), clamp((v.cy - py) / v.scale, -halfH + 5, halfH - 5)]);
  };
  const pos = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const b = e.currentTarget.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };

  // which market buys from the farm halfway between the city and the town
  const mid = bestUse(town[0] / 2, town[1] / 2, town, townCrops, r);
  const onRiver = Math.abs(town[1]) < 8 && river;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-grab touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Land-use map with a city${river ? ' on a river' : ''} and a smaller town ${num(Math.hypot(town[0], town[1]), 0)} km away. Each has its own rings of crops.`}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(...pos(e));
        }}
        onPointerMove={(e) => dragging.current && moveTo(...pos(e))}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${num(Math.hypot(town[0], town[1]), 0)} km`} label="small town from the city, as the crow flies" />
          <DemoStat value={`${num(freightDistance(town[0], town[1], 0, 0, r), 0)} km`} label="freight-equivalent distance" tone="cyan" />
          <DemoStat value={mid.use < 0 ? 'wilderness' : mid.market === 0 ? 'the city' : 'the town'} label="buys from the farm halfway between" />
        </div>
        <DemoCallout>
          {onRiver ? (
            <>The small town sits on the river too, so its rings stretch along the water as well, and it competes with the city for the whole riverbank.</>
          ) : (
            <>
              The small town pays {Math.round(townPrice * 100)}% of city prices, so its rings are smaller, but near it the saving on
              freight outweighs the lower price. The pale seam marks farms that would earn the same selling to either market.
              {river ? ' The river pulls the city’s hinterland out along the water, far past the town.' : ''}
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-end">
            <ToggleButton pressed={river} onPressedChange={setRiver} tone="cyan">
              River through the city
            </ToggleButton>
          </div>
          <LabeledSlider label="River freight (share of overland)" value={ratio} displayValue={`${Math.round(ratio * 100)}%`} min={0.1} max={0.9} step={0.05} disabled={!river} tone="cyan" onValueChange={setRatio} />
          <LabeledSlider label="Small town’s prices (share of city’s)" value={townPrice} displayValue={`${Math.round(townPrice * 100)}%`} min={0.6} max={1} step={0.01} onValueChange={setTownPrice} />
          <LabeledSlider label="Town east–west (km)" value={Math.round(town[0])} min={-W + 5} max={W - 5} step={1} onValueChange={(v) => setTown([v, town[1]])} />
          <LabeledSlider label="Town north–south (km)" value={Math.round(town[1])} min={-90} max={90} step={1} onValueChange={(v) => setTown([town[0], v])} />
        </div>
        <DemoNote>
          Drag the small town or use the sliders. Every patch of land is colour-coded by the crop that bids the most for it,
          counting both markets, and brighter where the rent is higher. Freight to either market goes by the cheapest route,
          river included, so a town away from the water pays for the haul down to it. Illustrative crops as above.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
