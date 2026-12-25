'use client';

import React, { useMemo, useState } from 'react';
import { patternAt, zones, type Circle } from '@/lib/measure-theory/families';
import { Board, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, HUES, INK, OptionGroup, clamp, count, pixels, rgb } from '../shared/kit';

const START: Circle[] = [{ x: 0.62, y: 0.6, r: 0.34 }, { x: 1.02, y: 0.62, r: 0.34 }, { x: 0.82, y: 0.32, r: 0.27 }, { x: 1.4, y: 0.4, r: 0.22 }];
const [W, H] = [440, 264];
const NAMES = ['A', 'B', 'C', 'D'];
/** Where round its circle each letter stands. */
const LETTER = [2.4, 0.75, -1.9, -0.8];

export function SigmaAlgebraDemo() {
  const [circles, setCircles] = useState(START.slice(0, 3));
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set([1, 2, 4]));
  const found = useMemo(() => zones(circles), [circles]);
  const atoms = found.length;
  const lit = found.filter((z) => chosen.has(z.pattern));
  const picture = useMemo(() => {
    const [on, off] = [rgb(INK.set), rgb('#1e293b')];
    return pixels(W, H, (i, j, data, at) => {
      const p = patternAt(circles, (i / W) * 1.8 - 0.05, 1.03 - (j / H) * 1.08);
      const yes = chosen.has(p);
      // Each zone gets its own shade, and the lit ones a fine hatching as well as a colour.
      const shade = yes ? ((i + j) % 6 < 1 ? 1 : 0.62 + 0.05 * (p % 5)) : 0.55 + 0.06 * (p % 8);
      const c = yes ? on : off;
      for (let k = 0; k < 3; k++) data[at + k] = c[k] * shade;
      data[at + 3] = 255;
    });
  }, [circles, chosen]);
  const draw = ({ ctx, x, y, width, height }: Pen) => {
    ctx.imageSmoothingEnabled = true;
    if (picture) ctx.drawImage(picture, 0, 0, width, height);
    circles.forEach((c, i) => {
      ctx.strokeStyle = HUES[i + 1];
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x(c.x), y(c.y), c.r * (x(1) - x(0)), 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = HUES[i + 1];
      ctx.font = 'italic 700 17px ui-serif, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(NAMES[i], x(c.x + (c.r + 0.05) * Math.cos(LETTER[i])), y(c.y + (c.r + 0.05) * Math.sin(LETTER[i])));
    });
  };
  const toggle = (x: number, y: number) => {
    const p = patternAt(circles, x, y);
    setChosen((old) => {
      const next = new Set(old);
      if (!next.delete(p)) next.add(p);
      return next;
    });
  };
  const name = (p: number) => circles.map((_, i) => ((p >> i) & 1 ? NAMES[i] : `not ${NAMES[i]}`)).join(', ');
  return (
    <DemoFrame>
      <Board
        view={[-0.05, 1.75, -0.05, 1.03]}
        aspect={1.8 / 1.08}
        draw={draw}
        onTap={toggle}
        label="Overlapping circles that cut a sheet into zones"
        handles={circles.map((c, i) => ({ id: `circle${i}`, label: `circle ${NAMES[i]}`, x: c.x, y: c.y, colour: HUES[i + 1], step: 0.03, onMove: (x: number, y: number) => setCircles((old) => old.map((o, k) => (k === i ? { ...o, x: clamp(x, o.r - 0.05, 1.75 - o.r), y: clamp(y, o.r - 0.05, 1.03 - o.r) } : o))) }))}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Number of circles" value={circles.length} onValueChange={(n) => (setCircles((old) => START.slice(0, n).map((c, i) => old[i] ?? c)), setChosen(new Set()))} options={[1, 2, 3, 4].map((n) => ({ value: n, label: n === 1 ? '1 circle' : `${n} circles` }))} />
          <ActionButton onClick={() => setChosen(new Set(found.filter((z) => !chosen.has(z.pattern)).map((z) => z.pattern)))}>Take the complement</ActionButton>
          <ActionButton onClick={() => setChosen(new Set())}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={circles.length} label="yes-or-no questions" />
          <DemoStat value={atoms} label="zones they can tell apart" />
          <DemoStat value={count(2 ** atoms)} label="sets that can be described" />
        </div>
        <DemoCallout>
          {lit.length === 0
            ? 'Tap zones to light them. Drag the circles by their middles.'
            : `You have described ${lit.length === 1 ? `the zone “${name(lit[0].pattern)}”` : `a union of ${lit.length} zones`}, one of ${count(2 ** atoms)} sets. Someone who can only ask whether a point is in ${NAMES.slice(0, circles.length).join(', ')} can answer for each of these and for no others.`}{' '}
          {atoms < 2 ** circles.length ? `Overlap them all and there can be up to ${circles.length === 4 ? 14 : 2 ** circles.length} zones.` : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
