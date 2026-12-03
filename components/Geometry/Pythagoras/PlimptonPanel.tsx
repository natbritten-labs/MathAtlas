'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { DEG, vec } from '@/lib/geometry/core';
import { PLIMPTON_322, YBC_7289, fromSexagesimal, toSexagesimal, wholeThirdSide } from '@/lib/geometry/pythagoras';
import { makeBoard } from '../shared/board';
import { INK, SIDES, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { group } from './format';

/**
 * Plimpton 322's fifteen rows as triangles, with the long side the tablet
 * leaves out computed back; and YBC 7289's value of √2.
 */

const ROWS = PLIMPTON_322.map((r) => {
  const long = wholeThirdSide(r.short, r.diagonal);
  return { ...r, long, angle: long ? Math.atan2(r.short, long) / DEG : NaN };
});

const base60 = (n: number) => toSexagesimal(n).join(',');
const YBC = fromSexagesimal(YBC_7289);

export function PlimptonPanel() {
  const [selected, setSelected] = useState(4);
  const row = ROWS[selected - 1];

  const fanRef = useCanvas(
    (ctx, width, height) => {
      const board = makeBoard(ctx, width, height, { xMin: -0.12, xMax: 1.3, yMin: -0.14, yMax: 1.08 });
      board.grid(0.25);
      const O = vec(0, 0);
      const X = vec(1, 0);
      for (const r of ROWS) {
        if (!r.long || r.row === selected) continue;
        board.polygon([O, X, vec(1, r.short / r.long)], { colour: 'rgba(148, 163, 184, 0.45)', width: 1 });
      }
      if (row.long) {
        const top = vec(1, row.short / row.long);
        board.polygon([O, X, top], { fill: 'rgba(52, 211, 153, 0.12)', colour: 'none' });
        board.segment(O, X, { colour: SIDES[0], width: 3 });
        board.segment(X, top, { colour: SIDES[1], width: 3 });
        board.segment(O, top, { colour: SIDES[2], width: 3 });
        board.angle(X, O, top, { colour: INK.angle, radiusPx: 12 });
        board.angle(O, X, top, { colour: INK.angle, radiusPx: 40, text: `${fixed(row.angle, 1)}°` });
        board.text(vec(0.5, 0), `long side ${group(row.long)}`, { colour: SIDES[0], align: 'center', dy: 18 });
        board.text(vec(1, top.y / 2), `short ${group(row.short)}`, { colour: SIDES[1], dx: 8, dy: 4 });
        board.text(vec(0.5, top.y / 2), `diagonal ${group(row.diagonal)}`, { colour: SIDES[2], align: 'right', dx: -10, dy: -10 });
      }
      board.text(vec(-0.1, 1.06), `Row ${selected} of 15, scaled so the long side is 1`, { colour: INK.muted, dy: 4 });
    },
    [selected],
  );

  const tabletRef = useCanvas(
    (ctx, width, height) => {
      const board = makeBoard(ctx, width, height, { xMin: -0.9, xMax: 1.9, yMin: -0.45, yMax: 1.45 });
      const s = [vec(0, 0), vec(1, 0), vec(1, 1), vec(0, 1)];
      board.polygon(s, { colour: INK.measured, width: 2 });
      board.segment(s[0], s[2], { colour: INK.result, width: 2.5 });
      board.segment(s[1], s[3], { colour: INK.construct, width: 1.5 });
      board.text(vec(0.5, 1), 'side 1', { colour: INK.measured, align: 'center', dy: -8 });
      board.text(vec(0.5, 0.5), '1;24,51,10', { colour: INK.result, align: 'center', dy: -8 });
    },
    [],
  );

  return (
    <>
      <div className="grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" style={{ background: INK.background }}>
        <canvas
          ref={fanRef}
          className="h-[300px] w-full"
          role="img"
          aria-label={`All fifteen rows of Plimpton 322 drawn as right triangles with the long side scaled to 1. Row ${selected}: short side ${row.short}, diagonal ${row.diagonal}, long side ${row.long}, angle ${fixed(row.angle, 1)} degrees.`}
        />
        <canvas
          ref={tabletRef}
          className="h-[200px] w-full md:h-[300px]"
          role="img"
          aria-label="YBC 7289: a square of side 1 with its diagonals, the diagonal marked 1;24,51,10 in base 60."
        />
      </div>
      <DemoControls>
        <div className="relative max-h-[320px] overflow-auto rounded-md border">
          <table className="w-full min-w-[560px] text-right font-mono text-xs tabular-nums">
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr>
                <th className="px-2 py-1.5 text-left font-sans font-medium">Row</th>
                <th className="px-2 py-1.5 font-sans font-medium">Short side (base 60)</th>
                <th className="px-2 py-1.5 font-sans font-medium">Short side</th>
                <th className="px-2 py-1.5 font-sans font-medium">Diagonal (base 60)</th>
                <th className="px-2 py-1.5 font-sans font-medium">Diagonal</th>
                <th className="px-2 py-1.5 font-sans font-medium">Long side, computed</th>
                <th className="px-2 py-1.5 font-sans font-medium">Angle</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr
                  key={r.row}
                  className={r.row === selected ? 'bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-muted/50'}
                >
                  <td className="px-2 py-1 text-left">
                    <button
                      type="button"
                      className="w-full text-left underline-offset-2 hover:underline"
                      aria-pressed={r.row === selected}
                      onClick={() => setSelected(r.row)}
                    >
                      {r.row}
                    </button>
                  </td>
                  <td className="px-2 py-1">{base60(r.short)}</td>
                  <td className="px-2 py-1">{group(r.short)}</td>
                  <td className="px-2 py-1">{base60(r.diagonal)}</td>
                  <td className="px-2 py-1">{group(r.diagonal)}</td>
                  <td className="px-2 py-1 text-emerald-600 dark:text-emerald-400">{r.long ? group(r.long) : '— (not whole)'}</td>
                  <td className="px-2 py-1">{fixed(r.angle, 1)}°</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="short^2" value={group(row.short ** 2)} tone="rose" />
          <DemoStat label="long^2 (computed long side)" value={row.long ? group(row.long ** 2) : '—'} tone="cyan" />
          <DemoStat label="short^2 + long^2" value={row.long ? group(row.short ** 2 + row.long ** 2) : '—'} />
          <DemoStat label="diagonal^2" value={group(row.diagonal ** 2)} tone="amber" />
        </div>
        <DemoCallout>
          {selected === 4
            ? 'Row 4 is the famous one: short side 12709 and diagonal 18541, and the long side they imply is exactly 13500. Whole-number right triangles this large, written down nearly four thousand years ago.'
            : `Row ${selected}: ${row.short}² + ${row.long ?? '—'}² = ${row.diagonal}². Choose row 4 for the tablet’s most famous entry.`}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat label="YBC 7289: 1;24,51,10 in decimal" value={fixed(YBC, 8)} tone="emerald" />
          <DemoStat label="√2" value={fixed(Math.SQRT2, 8)} tone="teal" />
          <DemoStat label="difference" value={`${fixed((Math.SQRT2 - YBC) * 1e7, 1)} × 10⁻⁷`} />
        </div>
        <Legend>
          <Key colour={SIDES[1]}>short side (on the tablet)</Key>
          <Key colour={SIDES[2]}>diagonal (on the tablet)</Key>
          <Key colour={SIDES[0]}>long side (computed, not on the tablet)</Key>
        </Legend>
        <DemoNote>
          Numbers in base 60 are written digit by digit with commas, so 3,31,49 means 3 × 3600 + 31 × 60 + 49 = 12709; in
          1;24,51,10 the semicolon marks the whole part, so it is 1 + 24/60 + 51/3600 + 10/216000. The tablet has no symbol for
          the point; scholars read its place from context. The angle is the one opposite the short side.
        </DemoNote>
      </DemoControls>
    </>
  );
}
