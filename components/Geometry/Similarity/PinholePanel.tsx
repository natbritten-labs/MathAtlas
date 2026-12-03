'use client';

import React from 'react';
import { type Vec, dist, vec } from '@/lib/geometry/core';
import { pinholeImage } from '@/lib/geometry/congruence';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { fmt, sideLabel } from './shared';

/**
 * A pinhole camera: the object and its upside-down image make similar
 * triangles that meet at the hole, so image ÷ depth = object ÷ distance.
 */

const HOLE = vec(0, 0);
const GROUND = -1.6;
const VIEW: View = { xMin: -8.6, xMax: 5.4, yMin: -3.6, yMax: 3.8 };
const BOX_HALF = 2.9;
const LIGHT = 'rgba(253, 230, 138, 0.8)';

type Id = 'top' | 'screen';

export function PinholePanel() {
  const { ref, points, bind } = useBoard<Id>({
    view: VIEW,
    initial: { top: vec(-5.5, 1.6), screen: vec(2.4, BOX_HALF - 0.35) },
    constrain: (id, p, all) => {
      const next =
        id === 'top'
          ? vec(Math.max(-7.7, Math.min(-1, p.x)), Math.max(GROUND + 0.4, Math.min(3.2, p.y)))
          : vec(Math.max(0.6, Math.min(4.4, p.x)), BOX_HALF - 0.35);
      const top = id === 'top' ? next : all.top;
      const screen = id === 'screen' ? next : all.screen;
      // The image must land on the screen, inside the box.
      const img = pinholeImage(vec(top.x, GROUND), top, HOLE, screen.x);
      return img && Math.abs(img.top.y) <= BOX_HALF - 0.1 && Math.abs(img.foot.y) <= BOX_HALF - 0.1 ? next : all[id];
    },
    draw: (b, pts) => {
      const top = pts.top;
      const foot = vec(top.x, GROUND);
      const f = pts.screen.x;
      const img = pinholeImage(foot, top, HOLE, f);
      b.grid(1);
      b.segment(vec(VIEW.xMin - 2, GROUND), vec(-0.4, GROUND), { colour: INK.axis, width: 1.5 });
      // The box, with a hole in its front wall and the screen as its back wall.
      const wall = { colour: INK.measured, width: 2.5 };
      b.segment(vec(0, 0.08), vec(0, BOX_HALF), wall);
      b.segment(vec(0, -0.08), vec(0, -BOX_HALF), wall);
      b.segment(vec(0, BOX_HALF), vec(f, BOX_HALF), wall);
      b.segment(vec(0, -BOX_HALF), vec(f, -BOX_HALF), wall);
      b.segment(vec(f, -BOX_HALF), vec(f, BOX_HALF), { colour: INK.other, width: 3 });
      if (img) {
        b.polygon([top, foot, HOLE], { colour: 'none', fill: INK.accentSoft });
        b.polygon([img.top, img.foot, HOLE], { colour: 'none', fill: INK.otherSoft });
        b.segment(top, img.top, { colour: LIGHT, width: 1.25 });
        b.segment(foot, img.foot, { colour: LIGHT, width: 1.25 });
        b.arrow(img.foot, img.top, INK.other, 3);
        sideLabel(b, img.foot, img.top, HOLE, `h = ${fmt(dist(img.foot, img.top))}`, INK.other);
      }
      // Distances along the axis through the hole.
      b.segment(vec(top.x, -3.1), vec(0, -3.1), { colour: INK.dim, width: 1 });
      b.text(vec(top.x / 2, -3.1), `d = ${fmt(-top.x)}`, { colour: INK.text, align: 'center', dy: -6 });
      b.segment(vec(0, -3.1), vec(f, -3.1), { colour: INK.dim, width: 1 });
      b.text(vec(f / 2, -3.1), `f = ${fmt(f)}`, { colour: INK.text, align: 'center', dy: -6 });
      b.arrow(foot, top, INK.measured, 3);
      sideLabel(b, foot, top, HOLE, `H = ${fmt(top.y - GROUND)}`, INK.measured);
      b.point(HOLE, INK.text, 2.5);
      b.handle(top, 'object');
      b.handle(pts.screen, 'screen');
    },
  });

  const top: Vec = points.top;
  const foot = vec(top.x, GROUND);
  const f = points.screen.x;
  const img = pinholeImage(foot, top, HOLE, f);
  const objH = top.y - GROUND;
  const d = -top.x;
  const h = img ? dist(img.top, img.foot) : NaN;

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label="A pinhole camera. Drag the top of the object to change its height and distance, and drag the screen to change the depth of the box; or focus the picture and use the arrow keys, with Space to switch."
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fmt(objH)} ÷ ${fmt(d)}`} label="object height H ÷ distance d" />
          <DemoStat value={fmt(objH / d, 3)} label="H ÷ d" tone="blue" />
          <DemoStat value={Number.isFinite(h) ? `${fmt(h)} ÷ ${fmt(f)}` : '—'} label="image height h ÷ depth f" />
          <DemoStat value={Number.isFinite(h) ? fmt(h / f, 3) : '—'} label="h ÷ f" tone="emerald" />
        </div>
        <DemoCallout>
          Light from the top of the object passes through the hole and lands low on the screen; light from the foot lands high. The two triangles meet at the hole with equal angles there, so they are similar, and the image is {Number.isFinite(h) ? fmt(h / objH, 3) : '—'} times the object’s height, the same as f ÷ d = {fmt(f / d, 3)}. Move the object twice as far away and its image is half as tall.
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>points you drag</Key>
          <Key colour={INK.measured}>the object</Key>
          <Key colour={INK.other}>its image on the screen, upside down</Key>
          <Key colour={LIGHT}>rays of light through the hole</Key>
        </Legend>
        <DemoNote>Lengths in units, measured from the drawing. An eye works the same way, with a lens in place of the hole.</DemoNote>
      </DemoControls>
    </>
  );
}
