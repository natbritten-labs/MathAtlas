'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { randomRow, stepECA } from '@/lib/computation/cellular';
import { GLIDERS, etherMask, ringPeriod, toRow, widen } from '@/lib/computation/rule110';
import { INK } from '../shared/palette';

/**
 * Rule 110's gliders, each on a ring of ether, run live with their period and speed measured from
 * the run; or a random row, where gliders emerge, collide and settle. The ether filter fades the
 * background so the gliders stand out.
 */

const TARGET_WIDTH = 196;

export function Rule110Demo() {
  const [pick, setPick] = useState<string>('A');
  const [seed, setSeed] = useState(1);
  const [filter, setFilter] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const glider = GLIDERS.find((g) => g.name === pick) ?? null;

  const { rows, masks, width } = useMemo(() => {
    let row: Uint8Array;
    let gens: number;
    if (glider) {
      const base = toRow(glider.ring);
      row = widen(base, Math.max(0, Math.floor((TARGET_WIDTH - base.length) / 14)));
      gens = Math.max(140, Math.min(260, glider.period * 6));
    } else {
      row = randomRow(280, seed);
      gens = 300;
    }
    const rs: Uint8Array[] = [row];
    for (let t = 0; t < gens; t++) rs.push(stepECA(rs[t], 110));
    return { rows: rs, masks: rs.map(etherMask), width: row.length };
  }, [glider, seed]);

  const measured = useMemo(() => (glider ? ringPeriod(rows[0], 100) : null), [glider, rows]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext?.('2d');
    if (!c || !ctx) return;
    c.width = width;
    c.height = rows.length;
    const img = ctx.createImageData(width, rows.length);
    rows.forEach((row, t) =>
      row.forEach((v, i) => {
        const k = (t * width + i) * 4;
        const defect = masks[t][i] === 1;
        let rgb: [number, number, number];
        if (!filter) rgb = v ? [45, 212, 191] : [17, 17, 42];
        else if (defect) rgb = v ? [253, 224, 71] : [70, 60, 20];
        else rgb = v ? [30, 80, 80] : [17, 17, 42];
        img.data[k] = rgb[0];
        img.data[k + 1] = rgb[1];
        img.data[k + 2] = rgb[2];
        img.data[k + 3] = 255;
      }),
    );
    ctx.putImageData(img, 0, 0);
  }, [rows, masks, width, filter]);

  const defects = masks[masks.length - 1].reduce((a, b) => a + b, 0);
  let callout: string;
  if (glider && measured) {
    const dir = measured.shift === 0 ? 'stays put' : `moves ${Math.abs(measured.shift)} cells ${measured.shift > 0 ? 'right' : 'left'}`;
    callout = `Glider ${glider.name}: measured from the run, it repeats every ${measured.period} generations and ${dir} each time, a speed of ${measured.shift}/${measured.period}. The ether around it repeats every 7 generations with a 14-cell pattern. The ring wraps round, so the glider comes back in from the other side.`;
  } else
    callout = `A random row of 280 cells. Within a few dozen generations patches of ether appear, and between them gliders (yellow with the filter on) travel, collide, and annihilate or create new ones. ${defects} of the 280 cells are still outside the ether at the bottom: the collisions go on for a long time. Cook built a universal computer by arranging such collisions precisely.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <canvas
          ref={canvas}
          role="img"
          aria-label={glider ? `Rule 110 glider ${glider.name} on a ring of ${width} cells, ${rows.length - 1} generations.` : `Rule 110 from a random row, ${rows.length - 1} generations.`}
          style={{ width: '100%', aspectRatio: `${width} / ${rows.length}`, maxHeight: 520, imageRendering: 'pixelated', display: 'block', background: INK.panel }}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Start"
          options={[...GLIDERS.map((g) => ({ value: g.name, label: g.name })), { value: 'random', label: 'Random row' }]}
          value={pick}
          onValueChange={setPick}
        />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={filter} onPressedChange={setFilter}>
            Ether filter
          </ToggleButton>
          {!glider && <ActionButton onClick={() => setSeed((s) => s + 1)}>New random row (seed {seed})</ActionButton>}
        </div>
        {glider && measured && (
          <div className="grid grid-cols-3 gap-3">
            <DemoStat value={measured.period} label="Period (generations)" />
            <DemoStat value={measured.shift} label="Cells moved per period" />
            <DemoStat value={width} label="Ring width" />
          </div>
        )}
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The gliders were found by searching rings of ether with a short random insert for rows that return to themselves shifted; their periods and speeds match the catalogue of
          Martínez, McIntosh and Seck Tuoh Mora (2006), whose letters they carry. With the filter on, a cell is yellow when the 14 cells around it are not a stretch of ether.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
