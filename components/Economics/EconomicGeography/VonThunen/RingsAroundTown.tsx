'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, makeView, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { seededRandom } from '@/lib/economics/economic-geography/zipf';
import { THUNEN_CROPS, bidRent, landRent, landUse, thunenRings, type Crop } from '@/lib/economics/economic-geography/von-thunen';
import { LAND, SMALL_FONT, TINY_FONT, TOWN, WILD, dollars, ease, num, withAlpha } from '../shared/map';

/**
 * The isolated state seen from above, with its cross-section beneath. Every
 * farm on the plain grows whichever crop bids the most rent at its distance
 * from town; the bid-rent lines below share the map's horizontal scale, so
 * each ring on the map sits directly above the stretch of line that wins it.
 * Changing a price or the freight rate eases the whole landscape to its new
 * pattern, rings swelling and shrinking as crops outbid one another.
 */

const MAX_D = 110;
const MAP_HEIGHT = 380;
const SECTION_HEIGHT = 230;
const FARMS = 1400;
const RENT_TOP = 1000;

export function RingsAroundTown() {
  const [prices, setPrices] = useState(() => THUNEN_CROPS.map((c) => c.price));
  const [freight, setFreight] = useState(1);
  const [selected, setSelected] = useState(0);
  const [visit, setVisit] = useState(30);
  // what is drawn eases toward the controls, so the rings visibly migrate
  const [shown, setShown] = useState(() => ({ prices: THUNEN_CROPS.map((c) => c.price), freight: 1 }));
  const moving = shown.freight !== freight || shown.prices.some((p, i) => p !== prices[i]);

  useAnimationFrame((dt) => {
    setShown((s) => ({ prices: s.prices.map((p, i) => ease(p, prices[i], dt, 0.25)), freight: ease(s.freight, freight, dt, 0.25) }));
  }, moving);

  const crops: Crop[] = useMemo(() => THUNEN_CROPS.map((c, i) => ({ ...c, price: shown.prices[i] })), [shown.prices]);
  const rings = thunenRings(crops, MAX_D, shown.freight);
  const target: Crop[] = THUNEN_CROPS.map((c, i) => ({ ...c, price: prices[i] }));
  const targetRings = thunenRings(target, MAX_D, freight);
  const edge = targetRings.length ? targetRings[targetRings.length - 1].to : 0;
  const visitUse = landUse(target, visit, freight);

  // scattered farmsteads, fixed once, coloured by what their land grows
  const farms = useMemo(() => {
    const rand = seededRandom(1826);
    return Array.from({ length: FARMS }, () => {
      const r = MAX_D * Math.sqrt(rand());
      const a = 2 * Math.PI * rand();
      return [r * Math.cos(a), r * Math.sin(a), rand()] as const;
    });
  }, []);

  const { canvasRef: mapRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const scale = (width - 40) / (2 * MAX_D);
      const cx = width / 2;
      const cy = height / 2;
      // clip to the map window: the plain extends beyond the canvas top and bottom
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(cx, cy, MAX_D * scale, 0, 2 * Math.PI);
      ctx.fillStyle = WILD;
      ctx.fill();
      for (let k = rings.length - 1; k >= 0; k--) {
        ctx.beginPath();
        ctx.arc(cx, cy, rings[k].to * scale, 0, 2 * Math.PI);
        if (rings[k].from > 0) ctx.arc(cx, cy, rings[k].from * scale, 0, 2 * Math.PI, true);
        ctx.fillStyle = withAlpha(LAND[rings[k].crop], 0.32);
        ctx.fill('evenodd');
      }
      // farmsteads: little marks in the colour of the crop that wins their land
      for (const [x, y, jitter] of farms) {
        const d = Math.hypot(x, y);
        const use = landUse(crops, d, shown.freight);
        const px = cx + x * scale;
        const py = cy + y * scale;
        if (py < -4 || py > height + 4) continue;
        if (use < 0) {
          if (jitter < 0.25) {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
            ctx.fillRect(px, py, 1.5, 1.5);
          }
          continue;
        }
        ctx.fillStyle = LAND[use];
        if (use === 1) {
          // trees
          ctx.beginPath();
          ctx.arc(px, py, 1.6 + jitter, 0, 2 * Math.PI);
          ctx.fill();
        } else if (use === 2) {
          // furrows of grain
          ctx.fillRect(px - 2, py, 4, 1.2);
        } else if (use === 3) {
          if (jitter < 0.55) ctx.fillRect(px, py, 2, 2);
        } else {
          ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
        }
      }
      // ring boundaries
      for (const ring of rings) {
        ctx.beginPath();
        ctx.arc(cx, cy, ring.to * scale, 0, 2 * Math.PI);
        ctx.strokeStyle = withAlpha(LAND[ring.crop], 0.8);
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      // the farm being visited
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, visit * scale, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(cx + visit * scale, cy, 5, 0, 2 * Math.PI);
      ctx.fillStyle = TOWN;
      ctx.fill();
      ctx.strokeStyle = ECON.background;
      ctx.stroke();
      ctx.restore();
      // the town
      ctx.save();
      ctx.shadowColor = '#fde68a';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      ctx.restore();
      drawScreenText(ctx, 'market town', cx, cy - 10, { color: '#fde68a', align: 'center', baseline: 'bottom', font: SMALL_FONT });
      THUNEN_CROPS.forEach((c, i) => {
        ctx.fillStyle = LAND[i];
        ctx.fillRect(10, 12 + i * 16, 9, 9);
        drawScreenText(ctx, c.name, 24, 10 + i * 16, { color: rings.some((r) => r.crop === i) ? ECON.text : ECON.muted, font: SMALL_FONT });
      });
      drawScreenText(ctx, `${MAX_D} km`, width - 10, height - 18, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [rings, crops, visit, shown.freight]
  );

  const { canvasRef: sectionRef } = useCanvas(
    (ctx, width, height) => {
      // same horizontal scale as the map: a slice straight through the town
      const pad = 20;
      const view = makeView({ xMin: -MAX_D - pad / ((width - 40) / (2 * MAX_D)), xMax: MAX_D + pad / ((width - 40) / (2 * MAX_D)), yMin: -RENT_TOP * 0.12, yMax: RENT_TOP }, width, height);
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      // ground line and gridlines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 1;
      for (let r = 200; r <= RENT_TOP; r += 200) {
        ctx.beginPath();
        ctx.moveTo(0, view.sy(r));
        ctx.lineTo(width, view.sy(r));
        ctx.stroke();
        drawScreenText(ctx, dollars(r), 4, view.sy(r) - 12, { color: ECON.muted, font: TINY_FONT });
      }
      // the land-use strip along the ground
      for (const ring of rings) {
        ctx.fillStyle = withAlpha(LAND[ring.crop], 0.55);
        for (const sgn of [-1, 1]) {
          const a = view.sx(sgn * ring.from);
          const b = view.sx(sgn * ring.to);
          ctx.fillRect(Math.min(a, b), view.sy(0), Math.abs(b - a), 7);
        }
      }
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, view.sy(0));
      ctx.lineTo(width, view.sy(0));
      ctx.stroke();
      // each crop's bid-rent line, on both sides of town
      crops.forEach((c, i) => {
        ctx.strokeStyle = withAlpha(LAND[i], i === selected ? 0.95 : 0.5);
        ctx.lineWidth = i === selected ? 2 : 1.25;
        ctx.setLineDash([5, 4]);
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(view.sx(0), view.sy(bidRent(c, 0, shown.freight)));
          const far = Math.min(MAX_D, Math.max(0, (c.price - c.cost) / (c.freight * shown.freight)) * 1.15);
          ctx.lineTo(view.sx(sgn * far), view.sy(bidRent(c, far, shown.freight)));
          ctx.stroke();
        }
        ctx.setLineDash([]);
      });
      // the winning envelope, coloured by the winner: the profile of the "tent"
      for (const ring of rings) {
        ctx.strokeStyle = LAND[ring.crop];
        ctx.lineWidth = 3.5;
        for (const sgn of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(view.sx(sgn * ring.from), view.sy(bidRent(crops[ring.crop], ring.from, shown.freight)));
          ctx.lineTo(view.sx(sgn * ring.to), view.sy(bidRent(crops[ring.crop], ring.to, shown.freight)));
          ctx.stroke();
        }
      }
      // the farm being visited: each crop's offer for its land
      const vx = view.sx(visit);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(vx, view.sy(0));
      ctx.lineTo(vx, 0);
      ctx.stroke();
      crops.forEach((c, i) => {
        const r = bidRent(c, visit, shown.freight);
        if (r <= 0) return;
        ctx.beginPath();
        ctx.arc(vx, view.sy(r), 3.5, 0, 2 * Math.PI);
        ctx.fillStyle = LAND[i];
        ctx.fill();
      });
      drawScreenText(ctx, `farm ${num(visit, 0)} km out`, vx + 6, 6, { color: ECON.text, font: SMALL_FONT });
      drawScreenText(ctx, 'bid rent, $ per hectare per year', width - 8, 6, { color: ECON.muted, align: 'right', font: SMALL_FONT });
      drawScreenText(ctx, 'distance from town', width - 8, view.sy(0) + 10, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [rings, crops, selected, visit, shown.freight]
  );

  const c = target[selected];
  const winner = visitUse >= 0 ? THUNEN_CROPS[visitUse].name.toLowerCase() : 'nothing: wilderness';

  return (
    <DemoFrame>
      <canvas
        ref={mapRef}
        className="block w-full"
        style={{ height: MAP_HEIGHT }}
        role="img"
        aria-label={`Map of land use around a market town: ${targetRings.map((r) => `${THUNEN_CROPS[r.crop].name} from ${num(r.from, 0)} to ${num(r.to, 0)} km`).join('; ')}.`}
      />
      <canvas
        ref={sectionRef}
        className="block w-full border-t"
        style={{ height: SECTION_HEIGHT }}
        role="img"
        aria-label={`Cross-section through the town showing each crop's bid-rent line. At ${num(visit, 0)} km the highest bid is from ${winner}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {THUNEN_CROPS.map((crop, i) => {
            const r = targetRings.find((x) => x.crop === i);
            return (
              <DemoStat
                key={crop.name}
                value={r ? `${num(r.from, 0)}–${num(r.to, 0)} km` : 'none'}
                label={crop.name.toLowerCase()}
                tone={(['emerald', 'teal', 'amber', 'orange'] as const)[i]}
              />
            );
          })}
        </div>
        <DemoCallout>
          At the farm {num(visit, 0)} km out, the best offer for the land comes from <strong>{winner}</strong>
          {visitUse >= 0 ? <>, at {dollars(landRent(target, visit, freight))} a hectare a year</> : null}. Farming stops{' '}
          {num(edge, 0)} km from town, where even the cheapest crop to haul no longer covers its freight.
          {moving ? ' The rings are moving to the new prices…' : ''}
        </DemoCallout>
        <OptionGroup
          aria-label="Crop to adjust"
          options={THUNEN_CROPS.map((crop, i) => ({ value: i, label: crop.name, tone: (['emerald', 'teal', 'amber', 'orange'] as const)[i] }))}
          value={selected}
          onValueChange={setSelected}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider
            label={`Market price of ${c.name.toLowerCase()} ($/t)`}
            value={prices[selected]}
            displayValue={dollars(prices[selected])}
            min={Math.round(c.cost * 0.9)}
            max={Math.round(THUNEN_CROPS[selected].price * 1.8)}
            step={1}
            onValueChange={(v) => setPrices((p) => p.map((x, i) => (i === selected ? v : x)))}
          />
          <LabeledSlider label="Freight rates (× today’s)" value={freight} displayValue={`× ${num(freight, 2)}`} min={0.4} max={2.5} step={0.05} onValueChange={setFreight} />
          <LabeledSlider label="Visit a farm (km from town)" value={visit} displayValue={`${visit} km`} min={0} max={MAX_D} step={1} onValueChange={setVisit} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setPrices(THUNEN_CROPS.map((x) => x.price)); setFreight(1); }}>Reset prices and freight</ActionButton>
          <ActionButton onClick={() => setFreight(0.5)}>Build a railway (halve freight)</ActionButton>
        </div>
        <DemoNote>
          Illustrative numbers. Bid rent = yield × (price − cost) − yield × freight × distance, per hectare per year. Crops with
          heavy, bulky or perishable output per hectare have steep lines, so they win near town and lose quickly further out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
