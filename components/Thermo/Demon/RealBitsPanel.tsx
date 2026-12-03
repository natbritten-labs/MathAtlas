'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { sig } from '@/components/QFT/Vacuum/plot';
import { bitsAsFuel } from '@/lib/thermo/demon';
import { line } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';
import { INK, label, useCanvas } from '../shared/canvas';

/** How far real machinery is from the least possible cost of a bit. Orders of magnitude only. */

const ITEMS: { name: string; low: number; high: number; colour: string }[] = [
  { name: 'copying one letter of DNA or RNA in a cell', low: 5e-20, high: 5e-19, colour: INK.free },
  { name: 'switching one logic gate on a modern chip', low: 1e-17, high: 1e-16, colour: INK.measured },
  { name: 'adding two 32-bit numbers', low: 1e-14, high: 2e-13, colour: INK.measured },
  { name: 'fetching one bit from main memory', low: 2e-12, high: 2e-11, colour: INK.measured },
];
const LO = -23;
const HI = -10;

export function RealBitsPanel() {
  const [T, setT] = useState(300);
  const limit = bitsAsFuel(1, T);

  const ref = useCanvas(
    (ctx, w, h) => {
      const left = 14;
      const right = w - 14;
      const bottom = h - 30;
      const px = (log: number) => left + ((log - LO) / (HI - LO)) * (right - left);
      for (let e = LO + 1; e <= HI; e += 3) {
        line(ctx, px(e), 20, px(e), bottom, INK.grid, 1);
        label(ctx, `10^{−${Math.abs(e)}} J`, px(e), bottom + 14, INK.dim, 'center', SMALL);
      }
      const x = px(Math.log10(limit));
      line(ctx, x, 12, x, bottom, INK.exact, 2, [6, 4]);
      label(ctx, `kT ln 2 at ${T} K`, x + 7, 14, INK.exact, 'left', SMALL);
      const pitch = (bottom - 34) / ITEMS.length;
      ITEMS.forEach((item, i) => {
        const y = 40 + i * pitch;
        label(ctx, item.name, left + 4, y, INK.text, 'left', SMALL);
        ctx.fillStyle = item.colour;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(px(Math.log10(item.low)), y + 10, px(Math.log10(item.high)) - px(Math.log10(item.low)), Math.min(14, pitch - 24));
        ctx.globalAlpha = 1;
      });
    },
    [T],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[260px] w-full" role="img" aria-label={`Energy per operation on a logarithmic scale, beside kT ln 2 of ${sig(limit, 3)} joules`} />
      </div>
      <DemoControls>
        <LabeledSlider label="Temperature" value={T} displayValue={`${T} K`} min={1} max={400} step={1} tone="rose" onValueChange={setT} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${sig(limit, 3)} J`} label={`kT ln 2 at ${T} K, the least for wiping one bit`} tone="teal" />
          <DemoStat value={Number((3e-17 / limit).toPrecision(1)).toLocaleString('en-US')} label="times the limit: one logic gate, taking 3 × 10⁻¹⁷ J" />
          <DemoStat value={`${sig(1e20 * limit, 2)} W`} label="least power to wipe 10²⁰ bits a second" tone="amber" />
        </div>
        <DemoCallout>
          A cell copies its genes at tens of kT a letter. A chip spends thousands of kT or more on each gate, since it charges and discharges a wire every time, and gets nothing back. There is
          room for improvement. Cooling the chip lowers the limit, though not the real costs, and the refrigerator has to be paid for.
        </DemoCallout>
        <DemoNote>
          Orders of magnitude, drawn as bars a factor of ten or so wide; the costs of chips vary with the design and fall with time. They are at ordinary temperatures, and only the dashed line
          moves with the slider.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
