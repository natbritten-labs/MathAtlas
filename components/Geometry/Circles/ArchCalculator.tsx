'use client';

import React, { useState } from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { vec } from '@/lib/geometry/core';
import { archRadius } from '@/lib/geometry/circles';
import { makeBoard } from '../shared/board';
import { INK, useCanvas } from '../shared/canvas';

/**
 * Find the radius of an arch, or of a broken plate, from a chord across the
 * piece and the height of the arc above the chord's midpoint. It is the
 * intersecting chords theorem: (c/2)² = h × (2r − h).
 */

export function ArchCalculator() {
  const [c, setC] = useState(6);
  const [h, setH] = useState(1.5);
  const r = archRadius(c, h);

  const ref = useCanvas(
    (ctx, width, height) => {
      if (r === null) return;
      const centre = vec(0, h - r);
      // Show the whole circle unless it is much bigger than the piece; then frame the piece.
      const whole = r <= 2.5 * Math.max(c, h);
      const view = whole
        ? { xMin: -r * 1.25, xMax: r * 1.25, yMin: h - 2 * r - r * 0.12, yMax: h + r * 0.2 }
        : { xMin: -0.7 * c, xMax: 0.7 * c, yMin: -0.45 * c, yMax: h + 0.25 * c };
      const b = makeBoard(ctx, width, height, view);
      b.circle(centre, r, { colour: INK.exact, width: 1.25, dash: [6, 5] });
      // The surviving piece: the arc above the chord.
      const half = Math.asin(Math.min(1, c / 2 / r));
      const top = Math.PI / 2;
      const span = h <= r ? half : Math.PI - half;
      b.arc(centre, r, top - span, top + span, { colour: INK.result, width: 5 });
      const L = vec(-c / 2, 0);
      const R = vec(c / 2, 0);
      const M = vec(0, 0);
      const T = vec(0, h);
      b.segment(L, R, { colour: INK.measured, width: 2 });
      b.segment(M, T, { colour: INK.tangent, width: 2 });
      b.text(vec(c / 4, 0), `c = ${fixed(c, 2)} m`, { colour: INK.measured, align: 'center', dy: 16 });
      b.text(vec(0, h / 2), `h = ${fixed(h, 2)} m`, { colour: INK.tangent, dx: 8, dy: 4 });
      if (whole) {
        b.segment(centre, R, { colour: INK.exact, width: 1.5 });
        b.point(centre, INK.exact, 4);
        b.text(centre, `r = ${fixed(r, 2)} m`, { colour: INK.exact, dx: 8, dy: 16 });
      } else {
        b.text(vec(0, -0.3 * c), `the centre is ${fixed(r, 1)} m below the top, off the picture`, { colour: INK.exact, align: 'center' });
      }
    },
    [c, h, r],
  );

  return (
    <div className="border-t">
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[220px] w-full sm:h-[260px]"
          role="img"
          aria-label={`An arc with a chord of ${fixed(c, 2)} metres rising ${fixed(h, 2)} metres, and the full circle it belongs to, of radius ${r === null ? 'unknown' : `${fixed(r, 2)} metres`}.`}
        />
      </div>
      <DemoControls>
        <p className="text-sm font-medium">Radius from a piece of a circle</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Chord c across the piece" value={c} displayValue={`${fixed(c, 2)} m`} min={0.1} max={10} step={0.1} onValueChange={setC} />
          <LabeledSlider label="Height h of the arc above the chord’s middle" value={h} displayValue={`${fixed(h, 2)} m`} min={0.05} max={5} step={0.05} tone="amber" onValueChange={setH} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="r = (c^2/4 + h^2) / 2h" value={r === null ? '—' : `${fixed(r, 3)} m`} tone="teal" />
          <DemoStat label="diameter" value={r === null ? '—' : `${fixed(2 * r, 3)} m`} />
          <DemoStat label="(c/2)^2" value={`${fixed((c / 2) ** 2, 3)} m²`} />
          <DemoStat label="h × (2r − h)" value={r === null ? '—' : `${fixed(h * (2 * r - h), 3)} m²`} />
        </div>
        <DemoNote>
          Measure straight across a broken plate or an arch, and how far the curve rises above the middle of that line.
          The height is part of a diameter, cut by the chord into h and 2r − h, so by the crossing-chords rule (c/2)² =
          h × (2r − h), which solves to the radius. A height of more than half the chord means more than a semicircle
          survives.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
