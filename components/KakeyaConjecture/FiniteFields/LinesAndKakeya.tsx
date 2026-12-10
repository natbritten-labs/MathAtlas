'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import {
  PRIMES,
  bukhChaoBound,
  directionCount,
  directions,
  dvirBound,
  greedyComplete,
  lineThrough,
  linesInDirection,
  planeMinimum,
  trivialLowerBound,
} from '@/lib/kakeya/finite-field';
import { INK, disc, heat, pointerPos, useCanvas } from '../shared/canvas';
import { grouped } from '../shared/format';
import { drawBoundStrip, type StripMark } from './boundStrip';
import { drawLayers, fieldLayout } from './fieldGrid';

/**
 * Lines in 𝔽_q² and 𝔽_q³. Pick a direction, click a point to choose the line through it in that
 * direction, and build a Kakeya set one direction at a time; the size of the union is compared live
 * with Dvir's and Bukh–Chao's lower bounds.
 */

const vec = (d: readonly number[]) => `(${d.join(', ')})`;

export function LinesAndKakeya() {
  const [n, setN] = useState<2 | 3>(2);
  const [q, setQ] = useState(5);
  const dirs = useMemo(() => directions(q, n), [q, n]);
  const lines = useMemo(() => dirs.map((d) => linesInDirection(d, q)), [dirs, q]);
  const [dir, setDir] = useState(0);
  const [choice, setChoice] = useState<number[]>(() => new Array(directionCount(5, 2)).fill(-1));
  const [hover, setHover] = useState(-1);
  const [seed, setSeed] = useState(1);

  const reset = (nq: number, nn: 2 | 3) => {
    setQ(nq);
    setN(nn);
    setDir(0);
    setHover(-1);
    setChoice(new Array(directionCount(nq, nn)).fill(-1));
  };

  const d = Math.min(dir, dirs.length - 1);
  const safeChoice = choice.length === dirs.length ? choice : new Array(dirs.length).fill(-1);
  const counts = useMemo(() => {
    const c = new Uint16Array(q ** n);
    safeChoice.forEach((j, i) => {
      if (j >= 0) for (const p of lines[i][j]) c[p]++;
    });
    return c;
  }, [safeChoice, lines, q, n]);
  let size = 0;
  let maxCount = 0;
  for (const c of counts) {
    if (c) size++;
    if (c > maxCount) maxCount = c;
  }
  const chosen = safeChoice.filter((j) => j >= 0).length;
  const complete = chosen === dirs.length;
  const dvir = dvirBound(q, n);
  const bukh = bukhChaoBound(q, n);
  const minimum = n === 2 ? planeMinimum(q) : null;
  const hoverLine = hover >= 0 ? lines[d][lineThrough(hover, dirs[d], q)] : null;
  const current = safeChoice[d] >= 0 ? lines[d][safeChoice[d]] : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const L = fieldLayout(width, height, q, n);
      drawLayers(ctx, L);
      const r = Math.max(2, Math.min(9, L.step * 0.3));
      const onCurrent = new Set(current ?? []);
      const onHover = new Set(hoverLine ?? []);
      for (let p = 0; p < q ** n; p++) {
        const [x, y] = L.centre(p);
        const c = counts[p];
        if (c) disc(ctx, x, y, r, maxCount > 1 ? heat(0.25 + (0.75 * (c - 1)) / Math.max(1, maxCount - 1)) : INK.field);
        else disc(ctx, x, y, Math.max(1.5, r * 0.4), INK.muted);
        if (onCurrent.has(p) || onHover.has(p)) {
          ctx.strokeStyle = onCurrent.has(p) ? INK.needle : INK.text;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, r + 3, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
    },
    [q, n, counts, maxCount, current, hoverLine]
  );

  const strip = useCanvas(
    (ctx, width, height) => {
      const marks: StripMark[] = [
        { value: dvir, colour: INK.proved, text: n === 2 ? `Dvir = q(q+1)/2 = ${dvir}` : `Dvir ${dvir}` },
        { value: bukh, colour: INK.proved, text: `Bukh–Chao ${Number.isInteger(bukh) ? bukh : bukh.toFixed(2)}`, dashed: true },
      ];
      if (n === 3) marks.push({ value: trivialLowerBound(q), colour: INK.muted, text: `q(q+1)/2 = ${trivialLowerBound(q)}`, dashed: true });
      if (minimum !== null) marks.push({ value: minimum, colour: INK.data, text: `minimum ${minimum}` });
      if (size > 0) marks.push({ value: size, colour: complete ? INK.field : INK.fieldSoft, text: `${complete ? 'Kakeya set' : 'so far'}: ${size}`, bar: true });
      drawBoundStrip(ctx, width, height, q ** n, marks);
    },
    [q, n, size, complete, dvir, bukh, minimum]
  );

  const choose = (p: number) => {
    if (p < 0) return;
    const next = safeChoice.slice();
    next[d] = lineThrough(p, dirs[d], q);
    setChoice(next);
    // Move on to the next direction without a line, if there is one.
    const after = [...Array(dirs.length).keys()].map((k) => (d + 1 + k) % dirs.length).find((k) => next[k] < 0);
    if (after !== undefined) setDir(after);
  };

  const randomise = () => {
    let s = seed * 2654435761;
    const rand = () => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s / 2147483648;
    };
    setChoice(dirs.map(() => Math.floor(rand() * q ** (n - 1))));
    setSeed((v) => v + 1);
  };

  const qOptions = (n === 2 ? PRIMES : PRIMES.filter((p) => p <= 5)).map((p) => ({ value: p, label: String(p) }));

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <canvas
          ref={ref}
          className="h-[340px] w-full cursor-pointer rounded"
          role="img"
          aria-label={`The points of F_${q}^${n}; points in the chosen lines are coloured, and the line through the pointer in the current direction is ringed`}
          onPointerMove={(e) => {
            const [x, y] = pointerPos(e);
            setHover(fieldLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight, q, n).hit(x, y));
          }}
          onPointerLeave={() => setHover(-1)}
          onClick={(e) => {
            const [x, y] = pointerPos(e);
            choose(fieldLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight, q, n).hit(x, y));
          }}
        />
        <canvas ref={strip} className="h-[110px] w-full rounded" role="img" aria-label="The size of the union on a number line from 0 to q to the n, against the lower bounds" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(size)} label="points in the union" tone="teal" />
          <DemoStat value={`${chosen} / ${dirs.length}`} label="directions with a line" />
          <DemoStat value={grouped(dvir)} label="Dvir’s bound C(q+n−1, n)" tone="emerald" />
          <DemoStat value={grouped(q ** n)} label={`all of F_${q}^${n}`} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Dimension"
            options={[
              { value: 2, label: 'plane F_q²' },
              { value: 3, label: 'space F_q³' },
            ]}
            value={n}
            onValueChange={(v) => reset(v === 3 ? Math.min(q, 5) : q, v as 2 | 3)}
          />
          <span className="text-xs text-muted-foreground">q =</span>
          <OptionGroup aria-label="Field size" options={qOptions} value={q} onValueChange={(v) => reset(v, n)} />
        </div>
        <LabeledSlider
          label="Direction"
          min={0}
          max={dirs.length - 1}
          value={d}
          onValueChange={(v) => setDir(Math.round(v))}
          displayValue={`${vec(dirs[d])}${n === 2 ? (dirs[d][0] === 0 ? ', vertical' : `, slope ${dirs[d][1]}`) : ''}${safeChoice[d] >= 0 ? ' ✓' : ''}`}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setChoice(greedyComplete(safeChoice, q, n))} disabled={complete}>
            Fill the rest greedily
          </ActionButton>
          <ActionButton onClick={randomise}>Random lines</ActionButton>
          <ActionButton onClick={() => setChoice(new Array(dirs.length).fill(-1))} disabled={!chosen}>
            Clear
          </ActionButton>
        </div>
        <Legend>
          <Key colour={INK.field}>points of the chosen lines</Key>
          <Key colour={heat(0.9)}>covered by several lines</Key>
          <Key colour={INK.needle}>the line chosen in this direction</Key>
          <Key colour={INK.proved}>proved lower bounds</Key>
          {minimum !== null && <Key colour={INK.data}>published minimum</Key>}
        </Legend>
        <LinesCallout q={q} n={n} size={size} chosen={chosen} total={dirs.length} dvir={dvir} minimum={minimum} maxCount={maxCount} />
        <DemoNote>
          Prime q only, so arithmetic is ordinary arithmetic mod q. A direction is a nonzero vector with first nonzero entry 1, giving (qⁿ − 1)/(q − 1) directions;
          each has qⁿ⁻¹ parallel lines, which partition the space. Clicking a point picks the line through it in the current direction. “Fill the rest greedily” gives
          each remaining direction the line that adds the fewest new points. In 𝔽<sub>q</sub>³ the layers z = 0, …, q − 1 are drawn side by side.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function LinesCallout({
  q,
  n,
  size,
  chosen,
  total,
  dvir,
  minimum,
  maxCount,
}: {
  q: number;
  n: number;
  size: number;
  chosen: number;
  total: number;
  dvir: number;
  minimum: number | null;
  maxCount: number;
}) {
  if (chosen === 0)
    return (
      <DemoCallout>
        Move the pointer over the grid: the ringed points form the line through it in the current direction, and the q parallel lines in that direction fill the
        whole grid. Click to choose one. A Kakeya set needs a line in each of the {total} directions.
      </DemoCallout>
    );
  if (chosen < total)
    return (
      <DemoCallout>
        {chosen} of {total} directions have a line, covering {size} points. Lines in different directions meet in at most one point, so the trick is to make them
        share points: choose lines that pass through points already coloured.
      </DemoCallout>
    );
  const atMin = minimum !== null && size === minimum;
  if (atMin)
    return (
      <DemoCallout tone="emerald">
        {size} points: this is a smallest possible Kakeya set in 𝔽<sub>{q}</sub>², the size {q % 2 ? 'that Faber’s bound and the Blokhuis–Mazzocca examples pin down' : 'of the published minimum for even q'}.
        It sits {size - dvir} above Dvir’s bound of {dvir}.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="teal">
      A Kakeya set with {size} of the {q ** n} points ({Math.round((100 * size) / q ** n)}%), with up to {maxCount} lines through one point. Dvir’s theorem says no
      choice can go below {dvir}
      {minimum !== null ? `; in the plane the true minimum is ${minimum}` : ''}. Try to get closer, or press Random lines to see how much a careless choice costs.
    </DemoCallout>
  );
}
