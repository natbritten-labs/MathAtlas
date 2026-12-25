'use client';

import React, { useMemo, useState } from 'react';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, Key, LabeledSlider, OptionGroup, pathThrough, Plot, Stat, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const [E, PI] = [Math.E, Math.PI];
/** Each quantity f(x, y), with the curve f = const drawn by solving for y. */
const THINGS = [
  { id: 'sum', label: 'e + π', f: (x: number, y: number) => x + y, y: (x: number, c: number) => [c - x] },
  { id: 'product', label: 'eπ', f: (x: number, y: number) => x * y, y: (x: number, c: number) => (x === 0 ? [] : [c / x]) },
  { id: 'difference', label: 'π − e', f: (x: number, y: number) => y - x, y: (x: number, c: number) => [c + x] },
  { id: 'ratio', label: 'π/e', f: (x: number, y: number) => y / x, y: (x: number, c: number) => [c * x] },
  { id: 'squares', label: 'e^2 + π^2', f: (x: number, y: number) => x * x + y * y, y: (x: number, c: number) => (c - x * x < 0 ? [] : [Math.sqrt(c - x * x), -Math.sqrt(c - x * x)]) },
  { id: 'mixed', label: 'e^2 − π', f: (x: number, y: number) => x * x - y, y: (x: number, c: number) => [x * x - c] },
] as const;
type Id = (typeof THINGS)[number]['id'];

/** If two quantities built from e and π were both algebraic, then e and π would be too. */
export function CrossingCurves() {
  const [a, setA] = useState<Id>('sum');
  const [b, setB] = useState<Id>('product');
  const [half, setHalf] = useState(6);
  const [A, B] = [THINGS.find((t) => t.id === a)!, THINGS.find((t) => t.id === b)!];
  const [ca, cb] = [A.f(E, PI), B.f(E, PI)];
  const same = a === b;
  const crossings = useMemo(() => {
    if (same) return [];
    const out: [number, number][] = [[E, PI]];
    // Walk along the first curve and look for sign changes of the second quantity.
    for (const branch of [0, 1]) {
      let last: { x: number; v: number } | null = null;
      for (let i = 0; i <= 8000; i++) {
        const x = -8 + (16 * i) / 8000 + 1.2345e-5;
        const y = A.y(x, ca)[branch];
        const v = y === undefined ? NaN : B.f(x, y) - cb;
        if (last && Number.isFinite(v) && last.v * v < 0 && Math.abs(v - last.v) < 3) {
          let [lo, hi, flo] = [last.x, x, last.v];
          for (let k = 0; k < 50; k++) {
            const m = (lo + hi) / 2;
            const fm = B.f(m, A.y(m, ca)[branch] ?? NaN) - cb;
            if (fm * flo > 0) [lo, flo] = [m, fm];
            else hi = m;
          }
          const [px, py] = [lo, A.y(lo, ca)[branch]];
          if (py !== undefined && !out.some(([u, w]) => Math.hypot(u - px, w - py) < 1e-3)) out.push([px, py]);
        }
        last = Number.isFinite(v) ? { x, v } : null;
      }
    }
    return out;
  }, [A, B, ca, cb, same]);
  const trace = (t: (typeof THINGS)[number], c: number, sx: (v: number) => number, sy: (v: number) => number) => [0, 1].map((branch) => {
    let previous: number | undefined;
    return pathThrough(Array.from({ length: 801 }, (_, k): [number, number] => {
      const x = -half + (2 * half * k) / 800;
      const y = t.y(x, c)[branch];
      const jump = previous !== undefined && y !== undefined && Math.abs(y - previous) > half;
      previous = y;
      return y === undefined || Math.abs(y) > 4 * half || jump ? [NaN, NaN] : [sx(x), sy(y)];
    }));
  });
  const options = THINGS.map((t) => ({ value: t.id, label: t.label }));
  return (
    <DemoFrame>
      <Board>
        <Plot height={360} left={30} label={`The curves ${A.label} = constant and ${B.label} = constant, crossing at the point (e, π)`} x={[-half, half]} y={[-half, half]} xLabel="x" yLabel="y">
          {(s) => (
            <g>
              <clipPath id="crossing-window"><rect x={s.box.left} y={s.box.top} width={s.box.right - s.box.left} height={s.box.bottom - s.box.top} /></clipPath>
              <g clipPath="url(#crossing-window)" fill="none" strokeWidth={2.8}>
                {trace(A, ca, s.x, s.y).map((d, i) => <path key={`a${i}`} d={d} stroke={INK.path} />)}
                {trace(B, cb, s.x, s.y).map((d, i) => <path key={`b${i}`} d={d} stroke={INK.other} strokeDasharray={same ? '10 8' : undefined} />)}
                {crossings.map(([x, y], i) => <circle key={i} cx={s.x(x)} cy={s.y(y)} r={7} fill={i ? INK.slate : INK.free} stroke={INK.background} strokeWidth={2} />)}
              </g>
              <text x={s.x(E) + 11} y={s.y(PI) - 9} fontSize={14} fontWeight={600} fill={INK.free}>(e, π)</text>
            </g>
          )}
        </Plot>
        <Key items={[[INK.path, <React.Fragment key="a">first quantity keeps its value</React.Fragment>], [INK.other, 'second keeps its value'], [INK.slate, 'other crossings']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="First quantity" value={a} onValueChange={setA} options={options} />
        <OptionGroup aria-label="Second quantity" value={b} onValueChange={setB} options={options} />
        <LabeledSlider label="Size of the window" value={half} min={4} max={8} step={0.5} onValueChange={setHalf} />
        <Stat value={same ? 'the same curve' : `${crossings.length}`} label={same ? 'pick two different quantities' : crossings.length === 1 ? 'crossing' : 'crossings'} />
        <DemoCallout>
          {same ? (
            <>Both curves are the same, so this tells you nothing about the point.</>
          ) : (
            <>Suppose {withMath(A.label)} and {withMath(B.label)} were both algebraic. Then both curves would have algebraic equations, and curves like that cross only at algebraic points. But <i>e</i> is not algebraic. So at least one of the two is transcendental. The argument cannot say which.</>
          )}
        </DemoCallout>
        <DemoNote>This works for any two quantities whose curves are really different. So at most one of the six could be algebraic. If e and π are completely free of each other, none is.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
