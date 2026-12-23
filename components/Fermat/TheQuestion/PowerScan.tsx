'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { exactDiff, scanPowers } from '@/lib/fermat/triples';
import { num } from '@/lib/fermat/text';
import { CellGrid } from '../shared/CellGrid';
import { Board, Ink, Key, WRAP_STAT, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

/** Every pair up to N, coloured by how close xⁿ + yⁿ comes to a perfect n-th power. Hits are decided in exact arithmetic. */
export function PowerScan() {
  const [n, setN] = useState(3);
  const [N, setMax] = useState(36);
  const [pick, setPick] = useState({ x: 9, y: 10 });
  const scan = useMemo(() => scanPowers(n, N, 5), [n, N]);
  const x = Math.min(pick.x, N);
  const y = Math.min(pick.y, N);
  const root = (Math.max(x, y) * (1 + (Math.min(x, y) / Math.max(x, y)) ** n) ** (1 / n));
  const z = Math.round(root);
  const diff = exactDiff(x, y, z, n);
  const e = superscript(n);

  const hitKeys = useMemo(() => new Set(scan.hits.flatMap((h) => [`${h.x},${h.y}`, `${h.y},${h.x}`])), [scan]);
  const colour = useCallback(
    (i: number, j: number) => {
      if (hitKeys.has(`${i},${j}`)) return INK.z;
      const off = Math.abs(scan.offsets[(i - 1) * N + j - 1]);
      const top = Math.max(i, j);
      const trivial = Math.round(top * (1 + (Math.min(i, j) / top) ** n) ** (1 / n)) <= top;
      if (trivial) return 'rgba(148,163,184,0.10)';
      const near = Math.max(0, 1 - off * 2);
      return `rgba(251,191,36,${(0.06 + 0.9 * near ** 5).toFixed(3)})`;
    },
    [hitKeys, scan, N, n],
  );

  const best = scan.misses[0];
  const callout =
    n === 2
      ? `With squares the grid is dotted with ${scan.hits.length} exact hits among ${num(scan.pairs)} pairs, such as 3² + 4² = 5². They line up on rays, because doubling or tripling a triple gives another.`
      : `No exact hit among ${num(scan.pairs)} pairs of ${n === 3 ? 'cubes' : `${n}th powers`}. ${
          best ? `The closest miss here is ${best.x}${e} + ${best.y}${e}, which differs from ${best.z}${e} by ${num(best.diff)}.` : ''
        } The search could go on for ever and still say nothing about the next pair. An empty table is a reason to look for a proof. It is not one.`;

  return (
    <DemoFrame>
      <Board>
        <CellGrid count={N} colour={colour} picked={{ x, y }} onPick={(px, py) => setPick({ x: px, y: py })} label={`Pairs x, y up to ${N}, coloured by how close x to the ${n} plus y to the ${n} is to a perfect power.`} />
        <Key items={[[INK.z, 'exact hit'], [INK.data, 'brighter: closer to a perfect power'], ['rgba(148,163,184,0.35)', 'x too small to matter'], [INK.picked, 'your pair']]} />
        <p className="text-center font-serif text-base sm:text-lg">
          <Ink c={INK.x}>{x}{e}</Ink> + <Ink c={INK.y}>{y}{e}</Ink> = <Ink c={INK.z}>{z}{e}</Ink>{' '}
          {diff !== BigInt(0) && <Ink c={INK.fails}>{diff > BigInt(0) ? '+' : '−'} {num(diff > BigInt(0) ? diff : -diff)}</Ink>}
        </p>
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Exponent n" value={n} min={2} max={9} onValueChange={setN} />
          <LabeledSlider label="Search x and y up to" value={N} min={12} max={80} step={4} onValueChange={setMax} />
          <LabeledSlider label="Your x" value={x} min={1} max={N} onValueChange={(v) => setPick({ x: v, y })} />
          <LabeledSlider label="Your y" value={y} min={1} max={N} onValueChange={(v) => setPick({ x, y: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={num(scan.pairs)} label="pairs tried" />
          <DemoStat value={scan.hits.length} label="exact hits" alarming={scan.hits.length === 0} />
          <DemoStat className={WRAP_STAT} value={root.toFixed(6)} label="n-th root of your sum" tone="amber" />
        </div>
        {scan.misses.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            Closest misses:
            {scan.misses.map((h) => (
              <ActionButton key={`${h.x}-${h.y}`} onClick={() => setPick({ x: h.x, y: h.y })} aria-label={`Pick ${h.x} and ${h.y}`}>
                {h.x}, {h.y}
              </ActionButton>
            ))}
          </div>
        )}
        <DemoCallout tone={n === 2 ? 'emerald' : 'amber'}>{callout}</DemoCallout>
        <DemoNote>Closeness is the distance from the n-th root of the sum to the nearest whole number. Floating point only picks the candidates; every hit and every difference shown is exact.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
