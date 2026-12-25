'use client';

import React, { useMemo, useState } from 'react';
import { solveByCutting } from '@/lib/schanuel/zero';
import { ActionButton, Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, pathThrough, Plot, Stat, Verdict } from '../shared/Kit';
import { INK } from '../shared/palette';

const [LO, HI] = [-1, 3];
const EMPTY = '#475569';
const COLOUR = { none: EMPTY, one: INK.good, open: INK.free };
/** The solution inside a piece that is proved to hold exactly one. */
function solutionIn(c: number, lo: number, hi: number): number {
  const f = (x: number) => Math.exp(x) - c * x;
  let [a, b] = [lo, hi];
  for (let k = 0; k < 60; k++) {
    const m = (a + b) / 2;
    if (f(m) * f(a) > 0) a = m;
    else b = m;
  }
  return a;
}
/** Does e^x = c·x have a solution? A computer can prove yes or no, except at one value of c. */
export function HowManySolutions() {
  const [c, setC] = useState(2.8);
  const [exact, setExact] = useState(false);
  const [depth, setDepth] = useState(14);
  const slope = exact ? Math.E : c;
  const rows = useMemo(() => solveByCutting(slope, LO, HI, depth), [slope, depth]);
  const one = rows.flat().filter((x) => x.kind === 'one').length;
  const open = rows[rows.length - 1].filter((x) => x.kind === 'open').length;
  const H = Math.min(24, 200 / Math.max(8, rows.length));
  return (
    <DemoFrame>
      <Board>
        <Plot height={240} label={`The curve e to the x and the line c times x with c ${exact ? 'equal to e' : `= ${c}`}`} x={[LO, HI]} y={[-1, 9]} xLabel="x" yLabel="y">
          {(s) => (
            <g>
              <path d={pathThrough(Array.from({ length: 200 }, (_, k): [number, number] => {
                const x = LO + ((Math.log(9) - LO) * k) / 199;
                return [s.x(x), s.y(Math.exp(x))];
              }))} stroke={INK.path} strokeWidth={2.8} fill="none" />
              <line x1={s.x(-1 / slope)} y1={s.y(-1)} x2={s.x(Math.min(HI, 9 / slope))} y2={s.y(Math.min(9, HI * slope))} stroke={INK.input} strokeWidth={2.8} />
              {rows.flat().filter((x) => x.kind === 'one').map((x) => ({ lo: x.lo, at: solutionIn(slope, x.lo, x.hi) })).map(({ lo, at }) => <circle key={lo} cx={s.x(at)} cy={s.y(slope * at)} r={6} fill={INK.good} stroke={INK.background} strokeWidth={2} />)}
            </g>
          )}
        </Plot>
        <Key items={[[INK.path, 'e to the power x'], [INK.input, 'c times x']]} />
        <Plot height={rows.length * H + 50} label="The interval is cut in two again and again. Each row shows the pieces left." x={[LO, HI]} y={[0, rows.length]} yTicks={[]} xLabel="x" yLabel="cuts, from the top down">
          {(s) => (
            <g>
              {rows.map((row, k) => row.map((cell) => (
                <rect key={`${k},${cell.lo}`} x={s.x(cell.lo)} width={Math.max(2.5, s.x(cell.hi) - s.x(cell.lo) - 0.8)} y={s.y(rows.length - k)} height={Math.max(3, Math.abs(s.y(1) - s.y(0)) - 2)} fill={COLOUR[cell.kind]} />
              )))}
            </g>
          )}
        </Plot>
        <Key items={[[EMPTY, 'proved: no solution inside'], [INK.good, 'proved: exactly one'], [INK.free, 'not settled, cut again']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="c" value={c} min={0.5} max={5} step={0.01} onValueChange={(v) => (setC(v), setExact(false))} displayValue={exact ? 'e' : c.toFixed(2)} />
        <LabeledSlider label="Cuts allowed" value={depth} min={2} max={20} step={1} onValueChange={setDepth} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setExact(true)} disabled={exact}>Set c to e exactly</ActionButton>
          <ActionButton onClick={() => (setC(2.72), setExact(false))}>Just above e</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat value={open ? `${one} so far` : `${one}`} label="solutions proved" />
          <Stat value={`${open}`} label={open === 1 ? 'piece not settled' : 'pieces not settled'} />
        </div>
        <DemoCallout>
          {exact ? (
            <><Verdict good={null}>It never ends.</Verdict> The line touches the curve at x = 1 and does not cross it. However often you cut, the pieces around 1 stay amber. To finish, the computer has to know that e<sup>1</sup> − <i>e</i> · 1 is exactly 0, and that is a zero test.</>
          ) : open ? (
            <><Verdict good={null}>Not finished.</Verdict> A few pieces are still open. Allow more cuts.</>
          ) : one ? (
            <><Verdict good>Settled: {one === 1 ? 'one solution' : `${one} solutions`}.</Verdict> It took {rows.length} rows. The closer c comes to <i>e</i>, the more rows it takes.</>
          ) : (
            <><Verdict good>Settled: no solution.</Verdict> Every piece is excluded, after {rows.length} {rows.length === 1 ? 'row' : 'rows'}. The closer c comes to <i>e</i>, the more rows it takes.</>
          )}
        </DemoCallout>
        <DemoNote>For each piece the page finds upper and lower limits of e<sup>x</sup> − cx, rounded outwards, so a gray or green piece is a proof. The picture covers x from {String(LO).replace('-', '−')} to {HI}. All solutions for these c lie there.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
