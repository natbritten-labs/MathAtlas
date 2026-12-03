'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import {
  hierarchyCounts,
  latticePoint,
  levelGeometry,
  marketHexagon,
  placeLevel,
  type K,
} from '@/lib/economics/economic-geography/central-places';
import { SMALL_FONT, TINY_FONT, withAlpha } from '../shared/map';

/**
 * Christaller's nested hexagons. Villages sit on a triangular lattice, each
 * with a small hexagonal market area. One village in K is also a town, with
 * a market area K times as large for goods people travel further for; one
 * town in K is also a city, and so on. Choose K and the number of levels,
 * and the hierarchy draws itself in, smallest areas first.
 */

const HEIGHT = 440;
const LEVEL_COLOR = ['#64748b', '#2dd4bf', '#fbbf24', '#fb7185'];
const LEVEL_NAME = ['village', 'town', 'city', 'regional capital'];

const PRINCIPLE: Record<K, { name: string; why: string }> = {
  3: {
    name: 'marketing principle',
    why: 'Each village sits at a corner where three town market areas meet, so its custom is split three ways: a town serves itself plus a third of each of its six neighbouring villages, 1 + 6 × ⅓ = 3 village areas. This packs in as many towns as possible, so customers travel least.',
  },
  4: {
    name: 'transport principle',
    why: 'Villages sit halfway along the straight roads between towns, on the edges of the town market areas, so each is split two ways: 1 + 6 × ½ = 4. As many places as possible lie on the main roads.',
  },
  7: {
    name: 'administrative principle',
    why: 'All six neighbouring villages lie wholly inside the town’s area, so nothing is split between two administrations: 1 + 6 = 7. Tidy for government, though customers travel further.',
  },
};

export function ChristallerHierarchy() {
  const [k, setK] = useState<K>(3);
  const [levels, setLevels] = useState(2);
  const [highlight, setHighlight] = useState(true);
  const [reveal, setReveal] = useState(0);

  useAnimationFrame((dt) => setReveal((r) => Math.min(levels + 1, r + dt * 1.6)), reveal < levels + 1);

  const top = levelGeometry(k, levels);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      // scale so that the top-level market area fills about half the height
      const unit = Math.min(64, (Math.min(width, height) * 0.62) / top.spacing);
      const cx = width / 2;
      const cy = height / 2;
      const P = (x: number, y: number): [number, number] => [cx + x * unit, cy - y * unit];
      const reach = Math.ceil(Math.hypot(width, height) / unit / 1.6) + 2;
      const places: { x: number; y: number; level: number }[] = [];
      for (let a = -reach * 2; a <= reach * 2; a++) {
        for (let b = -reach * 2; b <= reach * 2; b++) {
          const [x, y] = latticePoint(a, b);
          const [px, py] = P(x, y);
          if (px < -unit * top.spacing || px > width + unit * top.spacing || py < -unit * top.spacing || py > height + unit * top.spacing) continue;
          places.push({ x, y, level: placeLevel(a, b, k, levels) });
        }
      }
      // the highlighted top-level area: everything inside counts toward the hierarchy
      const topHex = marketHexagon(0, 0, top.spacing, top.rotation);
      if (highlight && reveal > levels) {
        ctx.beginPath();
        topHex.forEach(([x, y], i) => (i ? ctx.lineTo(...P(x, y)) : ctx.moveTo(...P(x, y))));
        ctx.closePath();
        ctx.fillStyle = withAlpha(LEVEL_COLOR[levels], 0.12);
        ctx.fill();
      }
      // market areas, from villages up; each level fades in after the one below
      for (let l = 0; l <= levels; l++) {
        const alpha = Math.max(0, Math.min(1, reveal - l));
        if (alpha <= 0) continue;
        const g = levelGeometry(k, l);
        ctx.strokeStyle = withAlpha(LEVEL_COLOR[l], (l === 0 ? 0.35 : 0.85) * alpha);
        ctx.lineWidth = l === 0 ? 1 : 1.2 + l * 0.9;
        for (const p of places) {
          if (p.level < l) continue;
          const hex = marketHexagon(p.x, p.y, g.spacing, g.rotation);
          ctx.beginPath();
          hex.forEach(([x, y], i) => (i ? ctx.lineTo(...P(x, y)) : ctx.moveTo(...P(x, y))));
          ctx.closePath();
          ctx.stroke();
        }
      }
      // the places themselves
      for (const p of places) {
        const alpha = Math.max(0, Math.min(1, reveal - p.level + 0.3));
        const [px, py] = P(p.x, p.y);
        const r = 1.8 + p.level * 2.4;
        if (p.level > 0) {
          ctx.save();
          ctx.shadowColor = LEVEL_COLOR[p.level];
          ctx.shadowBlur = 6 + p.level * 4;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, 2 * Math.PI);
          ctx.fillStyle = withAlpha(LEVEL_COLOR[p.level], alpha);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, r, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
          ctx.fill();
        }
      }
      for (let l = levels; l >= 0; l--) {
        const y = 10 + (levels - l) * 16;
        ctx.beginPath();
        ctx.arc(16, y + 6, 2 + l * 1.6, 0, 2 * Math.PI);
        ctx.fillStyle = l ? LEVEL_COLOR[l] : 'rgba(203, 213, 225, 0.75)';
        ctx.fill();
        drawScreenText(ctx, `${LEVEL_NAME[l]}${l ? `: area × ${Math.pow(k, l)}` : ''}`, 28, y, { color: ECON.text, font: SMALL_FONT });
      }
      drawScreenText(ctx, `K = ${k}, the ${PRINCIPLE[k].name}`, width - 10, 10, { color: LEVEL_COLOR[Math.min(levels, 3)], align: 'right', font: SMALL_FONT });
      drawScreenText(ctx, 'every place also offers all lower-order goods', width - 10, height - 16, { color: ECON.muted, align: 'right', font: TINY_FONT });
    },
    [k, levels, highlight, reveal]
  );

  const counts = hierarchyCounts(k, levels);
  const angle = (levelGeometry(k, 1).rotation * 180) / Math.PI;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Christaller hierarchy with K = ${k} and ${levels} levels above the villages: nested hexagonal market areas, each ${k} times the area of the level below.`}
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {counts.map((c, i) => (
            <DemoStat key={i} value={c} label={`${LEVEL_NAME[levels - i]}${c === 1 ? '' : 's'} per ${LEVEL_NAME[levels]} area`} tone={([undefined, 'teal', 'amber', 'rose'] as const)[levels - i]} />
          ))}
        </div>
        <DemoCallout>
          <strong>K = {k}:</strong> {PRINCIPLE[k].why} Each level up, centres are √{k} ≈ {Math.sqrt(k).toFixed(2)} times as far apart
          {angle > 0.1 ? ` and their hexagons are turned ${angle.toFixed(1)}°` : ', with hexagons facing the same way'}.
        </DemoCallout>
        <div className="flex flex-wrap items-end gap-4">
          <OptionGroup
            aria-label="Christaller's K"
            options={([3, 4, 7] as K[]).map((v) => ({ value: v, label: `K = ${v}` }))}
            value={k}
            onValueChange={(v) => { setK(v); setReveal(0); }}
          />
          <LabeledSlider className="min-w-48 flex-1" label="Levels above the villages" value={levels} min={1} max={3} step={1} onValueChange={(v) => { setLevels(v); setReveal(0); }} />
          <ToggleButton pressed={highlight} onPressedChange={setHighlight}>
            Shade one top-level area
          </ToggleButton>
        </div>
        <DemoNote>
          Counts include places shared with neighbouring areas in proportion (a K = 3 village on a corner counts as a third).
          Together they make Kⁿ village-sized areas, so the counts add up to {Math.pow(k, levels)} for {levels} level{levels > 1 ? 's' : ''}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
