'use client';

import React from 'react';
import { DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { GW_CATALOGUES } from '@/lib/black-holes/data/catalogue';
import { CanvasBox, INK, label, useCanvas } from '../shared/kit';

/** The number of gravitational-wave detections in each catalogue release, cumulative. */
export function CatalogueChart() {
  const max = Math.max(...GW_CATALOGUES.map((c) => c.total));
  const ref = useCanvas((ctx, width, height) => {
    const left = 90;
    const right = width - 50;
    const rowH = (height - 16) / GW_CATALOGUES.length;
    GW_CATALOGUES.forEach((c, i) => {
      const y = 8 + i * rowH + rowH / 2;
      const w = ((right - left) * c.total) / max;
      ctx.fillStyle = INK.data;
      ctx.fillRect(left, y - rowH * 0.3, w, rowH * 0.6);
      label(ctx, c.name, left - 8, y - 6, INK.text, 'right');
      label(ctx, `to ${c.end}`, left - 8, y + 8, INK.dim, 'right');
      label(ctx, String(c.total), left + w + 6, y, INK.text);
    });
  }, []);
  const last = GW_CATALOGUES[GW_CATALOGUES.length - 1];
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[190px] w-full" role="img" aria-label={`Gravitational-wave detections by catalogue: ${GW_CATALOGUES.map((c) => `${c.name} ${c.total}`).join(', ')}`} />
      </CanvasBox>
      <div className="p-4">
        <DemoNote>
          Cumulative candidates with a probability of astrophysical origin of at least one half, by catalogue release; {last.name} covers observations to {last.end}. Sources: LIGO–Virgo–KAGRA
          catalogue papers GWTC-1 (arXiv:1811.12907), GWTC-2 (arXiv:2010.14527), GWTC-3 (arXiv:2111.03606), GWTC-4.0 (arXiv:2508.18082) and GWTC-5.0 (arXiv:2605.27225, May 2026). Later detections have been issued as public
          alerts and are not yet catalogued.
        </DemoNote>
      </div>
    </DemoFrame>
  );
}
