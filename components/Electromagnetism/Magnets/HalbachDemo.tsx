'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { blocksField, strengthAlong, type Block } from '@/lib/electromagnetism/magnets';
import { mulberry } from '@/lib/electromagnetism/random';
import { DEG, DemoCallout, Grips, INK, Key, Legend, above, arrow, clamp, drawAxes, drawCurve, fmt, line, paintGrid, panel, sci, tick, ticks, useCanvas, useOverlay, written } from '../shared/kit';

/** A row of magnet blocks that can each be turned, and the field on its two sides, shown as iron filings. */

const CELL = 0.01;
const BR = 1.2;
/** Height of the picture in blocks. */
const TALL = 7;
type Preset = 'halbach' | 'alternate' | 'same' | 'own';
const PRESETS: Record<Exclude<Preset, 'own'>, (i: number) => number> = {
  halbach: (i) => (90 * i) % 360,
  alternate: (i) => (i % 2 ? 270 : 90),
  same: () => 90,
};
const row = (p: Exclude<Preset, 'own'>, n: number) => Array.from({ length: n }, (_, i) => PRESETS[p](i));

export function HalbachDemo() {
  const [preset, setPreset] = useState<Preset>('halbach');
  const [turns, setTurns] = useState(() => row('halbach', 9));
  const [box, w, h] = useOverlay();
  const n = turns.length;
  const ph = h * 0.66;
  const s = Math.min(ph / TALL, w / (n + 1.6)) / CELL;
  const blocks = useMemo<Block[]>(() => turns.map((a, i) => ({ x: (i - (n - 1) / 2) * CELL, y: 0, a: CELL / 2, b: CELL / 2, angle: a * DEG, Br: BR })), [turns, n]);
  const half = (n / 2) * CELL;
  const over = strengthAlong(blocks, -half, half, CELL);
  const under = strengthAlong(blocks, -half, half, -CELL);
  const strong = Math.max(over, under);
  const ratio = strong / Math.max(1e-12, Math.min(over, under));

  /** Filings: noise smeared along the field, one row of the result for each two pixels. */
  const filings = useMemo(() => {
    if (!w) return null;
    const nx = Math.min(520, Math.round(w / 1.6));
    const ny = Math.round((nx * ph) / w);
    const gx = Math.ceil(nx / 4) + 2;
    const gy = Math.ceil(ny / 4) + 2;
    const cell = (4 * w) / nx / s;
    const B = new Float32Array(2 * gx * gy);
    for (let j = 0; j < gy; j++)
      for (let i = 0; i < gx; i++) {
        const [bx, by] = blocksField(blocks, i * cell - w / 2 / s, ph / 2 / s - j * cell);
        B[2 * (j * gx + i)] = bx;
        B[2 * (j * gx + i) + 1] = by;
      }
    const at = (x: number, y: number): [number, number] => {
      const [i, j] = [clamp(Math.floor(x / 4), 0, gx - 2), clamp(Math.floor(y / 4), 0, gy - 2)];
      const [f, g] = [x / 4 - i, y / 4 - j];
      const k = 2 * (j * gx + i);
      const mix = (c: number) => (1 - g) * ((1 - f) * B[k + c] + f * B[k + 2 + c]) + g * ((1 - f) * B[k + 2 * gx + c] + f * B[k + 2 * gx + 2 + c]);
      return [mix(0), mix(1)];
    };
    const random = mulberry(4);
    const noise = Float32Array.from({ length: nx * ny }, () => (random() < 0.5 ? 0 : 1));
    const out = new Float32Array(nx * ny);
    const size = new Float32Array(nx * ny);
    const reach = 11;
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const here = at(x, y);
        size[y * nx + x] = Math.hypot(here[0], here[1]);
        let sum = noise[y * nx + x];
        let count = 1;
        for (const way of [1, -1]) {
          let [px, py] = [x + 0.5, y + 0.5];
          for (let q = 0; q < reach; q++) {
            const [bx, by] = at(px, py);
            const l = Math.hypot(bx, by);
            if (l < 1e-9) break;
            px += (way * bx) / l;
            py -= (way * by) / l;
            if (px < 0 || py < 0 || px >= nx || py >= ny) break;
            sum += noise[Math.floor(py) * nx + Math.floor(px)];
            count++;
          }
        }
        // Stretch the contrast that averaging has flattened.
        out[y * nx + x] = clamp(0.5 + (sum / count - 0.5) * Math.sqrt(count) * 0.75, 0, 1);
      }
    return { nx, ny, out, size };
  }, [blocks, w, ph, s]);

  const profile = useMemo(() => [1, -1].map((side) => Array.from({ length: 181 }, (_, i) => { const x = (i / 180 - 0.5) * (w / Math.max(1, s)); return [x * 100, 1000 * Math.hypot(...blocksField(blocks, x, side * CELL))] as [number, number]; })), [blocks, w, s]);
  const most = 1.15 * Math.max(...profile[0].map((p) => p[1]), ...profile[1].map((p) => p[1]), 1);
  const span = w ? (w / s / 2) * 100 : 1;
  const chart = panel(w, h, { x: 0, y: ph, w, h: h - ph }, [-span, span], [0, most], { left: 46, right: 14, top: 30, bottom: 40 });

  const ref = useCanvas(
    (ctx) => {
      if (!w || !filings) return;
      paintGrid(ctx, filings.nx, filings.ny, { x: 0, y: 0, w, h: ph }, (k, c) => {
        const b = clamp(Math.log10(filings.size[k] / 0.004) / 2.2, 0, 1);
        const v = (0.12 + 0.88 * filings.out[k]) * b;
        c[0] = 10 + 60 * v * v;
        c[1] = 10 + 215 * v;
        c[2] = 26 + 175 * v;
      });
      for (const side of [1, -1]) line(ctx, w / 2 - half * s, ph / 2 - side * CELL * s, w / 2 + half * s, ph / 2 - side * CELL * s, side > 0 ? INK.measured : INK.power, 2, side > 0 ? [] : [7, 5]);
      const c = CELL * s;
      blocks.forEach((b, i) => {
        const [x, y] = [w / 2 + b.x * s, ph / 2];
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.fillRect(x - c / 2, y - c / 2, c, c);
        ctx.strokeRect(x - c / 2, y - c / 2, c, c);
        const [u, v] = [Math.cos(turns[i] * DEG) * c * 0.36, Math.sin(turns[i] * DEG) * c * 0.36];
        arrow(ctx, x - u, y + v, x + u, y - v, INK.force, Math.max(2, c * 0.06));
      });
      drawAxes(ctx, chart, ticks(-span, span, 6), ticks(0, most, 3), { xLabel: 'distance along the row (cm)', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'field 1 cm from the middle of the row (mT)');
      drawCurve(ctx, chart, profile[0], INK.measured, 2.4);
      drawCurve(ctx, chart, profile[1], INK.power, 2.4, [7, 5]);
    },
    [filings, blocks, profile, w, h],
  );

  const set = (i: number, a: number) => {
    setPreset('own');
    setTurns(turns.map((t, k) => (k === i ? ((Math.round(a) % 360) + 360) % 360 : t)));
  };
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[480px] w-full overflow-hidden sm:h-[580px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`A row of ${n} magnets with iron filings. The field is ${written(1000 * over)} milliteslas above and ${written(1000 * under)} below.`} />
        {w > 0 && (
          <Blocks
            blocks={blocks.map((b, i) => ({ x: w / 2 + b.x * s, y: ph / 2, size: Math.max(28, CELL * s), angle: turns[i] }))}
            onAim={set}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Arrangement"
          options={[{ value: 'halbach', label: 'Quarter turns' }, { value: 'alternate', label: 'Up and down' }, { value: 'same', label: 'All up' }, { value: 'own', label: 'Your own', disabled: preset !== 'own' }]}
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            if (p !== 'own') setTurns(row(p, n));
          }}
        />
        <LabeledSlider label="Blocks in the row" value={n} displayValue={String(n)} min={2} max={13} step={1} onValueChange={(k) => setTurns(preset === 'own' ? Array.from({ length: k }, (_, i) => turns[i] ?? 90) : row(preset, k))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${sci(over * 1000)} mT`} label="typical field above" />
          <DemoStat value={`${sci(under * 1000)} mT`} label="typical field below" />
          <DemoStat value={ratio > 999 ? 'over 999' : `${fmt(ratio, 1)} ×`} label="stronger side over weaker" />
        </div>
        <DemoCallout>
          {ratio > 4 ? (
            <>
              Nearly all of the field is on one side, {over > under ? 'above' : 'below'} the row. The upright blocks and the level ones add on that side and cancel on the other. {preset === 'halbach' ? 'Turn every level block round and the field changes sides.' : 'You have built a one-sided magnet.'}
            </>
          ) : ratio < 1.05 ? (
            <>Both sides are alike. See if you can turn some of the blocks so that the field comes out on one side only. The best rows of {n} manage {fmt(best(n), 0)} to 1 or so.</>
          ) : (
            <>One side is already {fmt(ratio, 1)} times stronger than the other. Follow the filings: where do the field lines get in one another’s way?</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.B}>filings along the field, brighter where it is strong</Key>
          <Key colour={INK.measured}>above the row</Key>
          <Key colour={INK.power} dashed>below the row</Key>
        </Legend>
        <DemoNote>
          Tap a block to turn it by 45°, or drag from it to aim its arrow, which points to its north pole. The blocks are 1 cm square, reach a long way into the page, and are magnetised like good neodymium, to {BR} T. The field is exact for such blocks. John Mallinson described one-sided magnets in 1973, and Klaus Halbach used them later to steer beams of electrons.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

/** What quarter turns give for a row of this length, with whichever start is best. */
function best(n: number): number {
  let top = 1;
  for (const start of [0, 90]) {
    const b = Array.from({ length: n }, (_, i): Block => ({ x: (i - (n - 1) / 2) * CELL, y: 0, a: CELL / 2, b: CELL / 2, angle: (start + 90 * i) * DEG, Br: BR }));
    const [u, v] = [1, -1].map((side) => strengthAlong(b, (-n / 2) * CELL, (n / 2) * CELL, side * CELL));
    top = Math.max(top, Math.max(u, v) / Math.min(u, v));
  }
  return top;
}

/** Each block is a knob: a tap turns it, a drag or an arrow key aims it. */
function Blocks({ blocks, onAim }: { blocks: { x: number; y: number; size: number; angle: number }[]; onAim: (i: number, degrees: number) => void }) {
  const [moved, setMoved] = useState(false);
  return (
    <Grips
      grips={blocks.map((b, i) => ({ x: b.x, y: b.y, name: `Block ${i + 1}`, value: `north pole at ${b.angle} degrees`, ring: false, size: b.size }))}
      step={40}
      onDown={() => setMoved(false)}
      onMove={(i, x, y) => {
        const [dx, dy] = [x - blocks[i].x, blocks[i].y - y];
        if (Math.hypot(dx, dy) < 10) return;
        setMoved(true);
        onAim(i, 15 * Math.round(Math.atan2(dy, dx) / DEG / 15));
      }}
      onUp={(i) => {
        if (!moved) onAim(i, blocks[i].angle + 45);
      }}
      onKey={(i, k) => {
        if (k !== 'Enter' && k !== ' ') return false;
        onAim(i, blocks[i].angle + 45);
        return true;
      }}
    />
  );
}
