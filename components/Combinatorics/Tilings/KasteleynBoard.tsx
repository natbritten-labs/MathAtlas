'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { aztecRegion, colours, dominoTilings, hasHole, kasteleynCount, kasteleynMatrix, rectangle, type Region } from '@/lib/combinatorics/dominoes';
import { full } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, Words, pressable, tint, ways } from '../shared/kit';

const N = 8;
const without = (cut: readonly number[]): Region => {
  const r = rectangle(N, N);
  cut.forEach((k) => (r.cells[k] = 0));
  return r;
};
const SHAPES: { name: string; make: () => Region }[] = [
  { name: 'Whole board', make: () => rectangle(N, N) },
  { name: 'Two opposite corners gone', make: () => without([0, 63]) },
  { name: 'Aztec diamond', make: () => aztecRegion(4) },
  { name: 'A letter L', make: () => without(Array.from({ length: 64 }, (_, k) => k).filter((k) => k % 8 >= 4 && k < 32)) },
  { name: 'With two holes', make: () => without([9, 14]) },
];

/** Any region of squares, its domino tilings counted by one determinant and checked by a direct count. */
export function KasteleynBoard() {
  const [region, setRegion] = useState<Region>(() => aztecRegion(4));
  const [held, setHeld] = useState<number | null>(null);
  const [showMatrix, setShowMatrix] = useState(true);
  const rng = useRef(makeRng(14));
  const counter = useMemo(() => dominoTilings(region), [region]);
  const byDeterminant = useMemo(() => kasteleynCount(region), [region]);
  const matrix = useMemo(() => kasteleynMatrix(region), [region]);
  const [dark, light] = colours(region);
  const hole = useMemo(() => hasHole(region), [region]);
  const [tiling, setTiling] = useState<[number, number][] | null>(() => dominoTilings(aztecRegion(4)).sample(makeRng(3)));
  // The place of each square in the rows or columns of the matrix.
  const place = useMemo(() => {
    const at = new Map<number, number>();
    const next = [0, 0];
    region.cells.forEach((v, k) => v && at.set(k, next[((k % N) + Math.floor(k / N)) % 2]++));
    return at;
  }, [region]);
  const isDark = (k: number) => ((k % N) + Math.floor(k / N)) % 2 === 0;
  const chosen = new Set(tiling?.map(([p, q]) => (isDark(p) ? `${place.get(p)},${place.get(q)}` : `${place.get(q)},${place.get(p)}`)));
  const load = (r: Region) => {
    setRegion(r);
    setTiling(dominoTilings(r).sample(rng.current));
    setHeld(null);
  };
  const paint = (k: number, on: boolean) => {
    if (!!region.cells[k] === on) return;
    const cells = region.cells.slice();
    cells[k] = on ? 1 : 0;
    if (cells.some(Boolean)) load({ ...region, cells });
  };
  const board = useRef({ x: 0, y: 0, k: 1 });
  const cellAt = (x: number, y: number) => {
    const b = board.current;
    const [c, r] = [Math.floor((x - b.x) / b.k), Math.floor((y - b.y) / b.k)];
    return c >= 0 && r >= 0 && c < N && r < N ? r * N + c : null;
  };
  const agree = byDeterminant === counter.count;
  return (
    <DemoFrame>
      <div className={showMatrix ? 'grid md:grid-cols-2' : ''}>
        <Stage<{ on: boolean }>
          height={(w) => Math.min(w, 430)}
          label={`A region of ${dark + light} squares with ${ways(counter.count, 'tiling')} by dominoes`}
          drag={{
            start: (x, y) => {
              const k = cellAt(x, y);
              if (k === null) return null;
              const on = !region.cells[k];
              paint(k, on);
              return { on };
            },
            move: (x, y, s) => {
              const k = cellAt(x, y);
              if (k !== null) paint(k, s.on);
            },
          }}
        >
          {(w, h) => {
            const k = (Math.min(w, h) - 24) / N;
            const [x0, y0] = [(w - N * k) / 2, (h - N * k) / 2];
            board.current = { x: x0, y: y0, k };
            return (
              <>
                {Array.from({ length: N * N }, (_, c) => {
                  const on = !!region.cells[c];
                  return (
                    <g key={c} {...pressable(`Row ${Math.floor(c / N) + 1}, column ${(c % N) + 1}${on ? '' : ', missing'}`, () => {}, { pressed: on, onKey: (key) => (key === 'Enter' || key === ' ' ? (paint(c, !on), true) : false) })} onPointerEnter={() => setHeld(c)} onFocus={() => setHeld(c)}>
                      <rect x={x0 + (c % N) * k} y={y0 + Math.floor(c / N) * k} width={k} height={k} fill={on ? (isDark(c) ? '#2b3160' : '#3d4683') : 'transparent'} stroke={on ? INK.background : INK.grid} />
                    </g>
                  );
                })}
                {tiling?.map(([p, q], i) => {
                  const [x, y] = [x0 + (p % N) * k, y0 + Math.floor(p / N) * k];
                  const across = q === p + 1;
                  return <rect key={i} x={x + k * 0.11} y={y + k * 0.11} width={(across ? 2 : 1) * k - k * 0.22} height={(across ? 1 : 2) * k - k * 0.22} rx={k * 0.2} fill={across ? tint(0) : tint(1)} fillOpacity={held === p || held === q ? 1 : 0.78} stroke={held === p || held === q ? INK.point : 'none'} strokeWidth={2.5} style={{ pointerEvents: 'none' }} />;
                })}
              </>
            );
          }}
        </Stage>
        {showMatrix && (
          <Stage height={(w) => Math.min(w, 430)} label={`Kasteleyn’s matrix with ${dark} rows and ${light} columns; its determinant is plus or minus ${full(byDeterminant)}`}>
            {(w, h) => {
              const size = Math.max(dark, light, 1);
              const k = (Math.min(w, h) - 44) / size;
              const [x0, y0] = [(w - light * k) / 2, 30 + (h - 44 - dark * k) / 2];
              const row = held !== null && region.cells[held] && isDark(held) ? place.get(held)! : -1;
              const column = held !== null && region.cells[held] && !isDark(held) ? place.get(held)! : -1;
              return (
                <>
                  <Words x={w / 2} y={13} size={11} colour={INK.dim}>rows: dark squares, columns: light squares</Words>
                  <rect x={x0} y={y0} width={light * k} height={dark * k} fill={INK.panel} />
                  {row >= 0 && <rect x={x0} y={y0 + row * k} width={light * k} height={k} fill={INK.pointSoft} />}
                  {column >= 0 && <rect x={x0 + column * k} y={y0} width={k} height={dark * k} fill={INK.pointSoft} />}
                  {matrix.flatMap((r, i) => r.map((v, j) => {
                    if (v === BigInt(0)) return null;
                    const used = chosen.has(`${i},${j}`);
                    const [x, y] = [x0 + j * k, y0 + i * k];
                    return (
                      <g key={`${i},${j}`}>
                        <rect x={x + 0.5} y={y + 0.5} width={k - 1} height={k - 1} fill={v > BigInt(0) ? INK.good : INK.warn} opacity={used ? 1 : 0.42} stroke={used ? INK.exact : 'none'} strokeWidth={1.5} />
                        {k > 10.5 && <path d={v > BigInt(0) ? `M${x + k * 0.28},${y + k / 2}h${k * 0.44}M${x + k / 2},${y + k * 0.28}v${k * 0.44}` : `M${x + k * 0.28},${y + k / 2}h${k * 0.44}`} stroke={INK.background} strokeWidth={1.6} />}
                      </g>
                    );
                  }))}
                </>
              );
            }}
          </Stage>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {SHAPES.map((s) => <ActionButton key={s.name} onClick={() => load(s.make())}>{s.name}</ActionButton>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setTiling(counter.sample(rng.current))} disabled={counter.count < BigInt(2)}>Another tiling</ActionButton>
          <ToggleButton pressed={showMatrix} onPressedChange={setShowMatrix}>Show the matrix</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={dark === light ? full(byDeterminant) : 'not square'} label={`size of the determinant, ${dark} × ${light}`} tone={agree ? 'teal' : 'rose'} />
          <DemoStat value={full(counter.count)} label="tilings, counted one square at a time" />
        </div>
        <DemoCallout>
          {dark !== light
            ? `There are ${dark} dark squares and ${light} light ones. A domino always covers one of each, so no tiling exists, and the matrix is not even square.`
            : !agree
              ? 'The determinant is wrong here. This region has holes, and the simple choice of signs is only sure to work without them. The direct count is right.'
              : counter.count === BigInt(0)
                ? 'The colours balance, and still no tiling exists. The determinant knows it: it is 0.'
                : `The bright cells of the matrix are the tiling you see: one in every row and column, since each square is covered once. Each of the ${full(counter.count)} tilings is such a choice. The minus signs are placed so that all of them count with the same sign.${hole ? ' There are missing squares inside, and here the signs happen to work all the same.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
