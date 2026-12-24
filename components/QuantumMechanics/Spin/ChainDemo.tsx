'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { chain, type Magnet } from '@/lib/quantum-mechanics/spin';
import { CanvasBox, DemoCallout, INK, Key, Legend, label, line, percent, useCanvas } from '../shared/kit';

/** Magnets in a row, each turned by the reader, each passing on one of its beams or both. */

type Pass = 'up' | 'down' | 'both';
interface Row {
  degrees: number;
  pass: Pass;
}
const START: Row[] = [
  { degrees: 0, pass: 'up' },
  { degrees: 90, pass: 'up' },
  { degrees: 0, pass: 'up' },
];
const same = (a: Row, b: Row) => (a.degrees - b.degrees) % 360 === 0;

export function ChainDemo() {
  const [rows, setRows] = useState(START);
  const stages = useMemo(() => {
    // A magnet whose beams are joined again unseen leaves the state as it was: it drops out of the chain.
    const active = rows.map((r, i) => i === 2 || r.pass !== 'both');
    const out = chain(rows.filter((_, i) => active[i]).map((r): Magnet => ({ angle: (r.degrees * Math.PI) / 180, keep: r.pass === 'down' ? 'down' : 'up' })));
    let k = 0;
    let arriving = 1;
    return rows.map((r, i) => {
      if (!active[i]) return { arriving, up: NaN, down: NaN, on: arriving };
      const s = out[k++];
      const here = arriving;
      arriving = r.pass === 'down' ? s.down : s.up;
      return { arriving: here, up: s.up, down: s.down, on: arriving };
    });
  }, [rows]);
  const set = (i: number, change: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...change } : r)));
  const last = stages[2];

  const ref = useCanvas(
    (ctx, w, h) => {
      const xs = [0.2, 0.47, 0.74].map((f) => f * w);
      const mid = h / 2 + 4;
      const rise = Math.min(48, h * 0.17);
      const r = Math.min(24, w * 0.062);
      const width = (f: number) => Math.max(0.8, 13 * Math.sqrt(f));
      ctx.lineCap = 'round';
      label(ctx, 'oven', 6, mid - 20, INK.dim);
      line(ctx, 8, mid, xs[0] - r, mid, INK.prob, width(1));
      rows.forEach((row, i) => {
        const s = stages[i];
        const x = xs[i];
        const a = x + r;
        const b = i < 2 ? xs[i + 1] - r : w - 46;
        const turn = i < 2 ? a + (b - a) * 0.5 : b;
        for (const dir of ['up', 'down'] as const) {
          const joined = i < 2 && row.pass === 'both';
          const share = joined ? s.arriving / 2 : s[dir];
          const y = mid + (dir === 'up' ? -rise : rise);
          if (share < 1e-4) continue;
          const open = i === 2 || joined || row.pass === dir;
          const colour = open ? INK.prob : 'rgba(52, 211, 153, 0.35)';
          line(ctx, a, mid, turn, y, colour, width(share));
          if (i < 2 && open) line(ctx, turn, y, b, mid, colour, width(share));
          if (i < 2 && !open) line(ctx, turn + 3, y - 11, turn + 3, y + 11, INK.wall, 4);
          if (!joined) label(ctx, percent(share, Math.abs(share * 100 - Math.round(share * 100)) > 0.05 ? 1 : 0), i === 2 ? w - 4 : turn, y + (dir === 'up' ? -17 : 18), open ? INK.text : INK.dim, i === 2 ? 'right' : 'center');
          else if (dir === 'up') label(ctx, 'joined', turn, y - 17, INK.dim, 'center');
        }
        ctx.beginPath();
        ctx.arc(x, mid, r, 0, 2 * Math.PI);
        ctx.fillStyle = INK.background;
        ctx.fill();
        ctx.strokeStyle = INK.potential;
        ctx.lineWidth = 2;
        ctx.stroke();
        // The arrow is the direction this magnet asks about, seen along the beam.
        const t = (row.degrees * Math.PI) / 180;
        const [dx, dy] = [Math.sin(t) * r * 0.72, -Math.cos(t) * r * 0.72];
        line(ctx, x - dx, mid - dy, x + dx, mid + dy, INK.potential, 2.4);
        ctx.beginPath();
        ctx.arc(x + dx, mid + dy, 3.6, 0, 2 * Math.PI);
        ctx.fillStyle = INK.potential;
        ctx.fill();
        label(ctx, `${row.degrees}°`, x, mid + r + 14, INK.potential, 'center');
      });
    },
    [rows, stages],
  );

  const [a, b, c] = rows;
  const back = same(a, c) && a.pass === 'up' && last.down > 0.005;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[270px] w-full" role="img" aria-label={`Three magnets at ${rows.map((r) => `${r.degrees} degrees`).join(', ')}; ${percent(last.up)} of the atoms leave the last one up and ${percent(last.down)} leave it down`} />
      </CanvasBox>
      <DemoControls>
        {rows.map((r, i) => (
          <div key={i} className="grid items-end gap-3 sm:grid-cols-2">
            <LabeledSlider label={`Tilt of magnet ${i + 1}`} value={r.degrees} displayValue={`${r.degrees}°`} min={0} max={180} step={5} onValueChange={(v) => set(i, { degrees: v })} />
            {i < 2 && (
              <OptionGroup
                aria-label={`What magnet ${i + 1} passes on`}
                options={[
                  { value: 'up', label: 'Pass on up' },
                  { value: 'down', label: 'Pass on down' },
                  ...(i === 1 ? [{ value: 'both' as const, label: 'Join both again' }] : []),
                ]}
                value={r.pass}
                onValueChange={(v) => set(i, { pass: v as Pass })}
              />
            )}
          </div>
        ))}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(last.arriving)} label="reach the last magnet" />
          <DemoStat value={percent(last.up)} label="leave it up" />
          <DemoStat value={percent(last.down)} label="leave it down" />
        </div>
        <DemoCallout>
          {b.pass === 'both' ? (
            <>
              The middle magnet’s two beams are brought together again with no record of which one each atom took. {same(a, c) ? `The last magnet then finds what the first one passed on, every time, as if the middle one were not there.` : 'The chances at the last magnet depend on the first and last tilts only.'}
            </>
          ) : back ? (
            <>
              Magnet 1 passed on only atoms that were up. Magnet 3 asks the very same question, and {percent(last.down / last.arriving, 0)} of the atoms that reach it now answer down. Magnet 2 asked a different question in between, and its answer replaced the first one.
            </>
          ) : same(b, a) && b.pass === a.pass ? (
            <>Magnets 1 and 2 ask the same question and get the same answer from every atom: repeating a measurement at once repeats its result.</>
          ) : last.arriving < 0.005 ? (
            <>Magnet 2 asks the same question as magnet 1 and passes on only the opposite answer. No atom gives it.</>
          ) : (
            <>Between one magnet and the next, only the angle matters. At an angle θ from the last answer, the chance of the same answer is cos²(θ/2).</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.prob}>beam; thicker for more atoms</Key>
          <Key colour={INK.potential}>magnet, with the direction it measures</Key>
          <Key colour={INK.wall}>a beam stopped</Key>
        </Legend>
        <DemoNote>Shares are of all the atoms that leave the oven, computed from two-part states. Each magnet is drawn as seen along the beam, and up means along its arrow.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
