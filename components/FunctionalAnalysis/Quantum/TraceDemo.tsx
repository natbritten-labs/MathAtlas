'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { commutator, oscillatorPair } from '@/lib/functional-analysis/calculus';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, cellText, clamp, fmt, INK, Key, label, LabeledSlider, Legend, SMALL, Stage } from '../shared/kit';

type M = number[][];
const NAMES = ['D, “take the slope”', 'X, “multiply by x”', 'DX − XD'];
function grid(ctx: CanvasRenderingContext2D, m: M, x: number, y: number, side: number, diagonal: boolean, mark: [number, number] | null) {
  const n = m.length;
  const u = side / n;
  const top = Math.max(1, ...m.flat().map(Math.abs));
  m.forEach((row, i) => row.forEach((v, j) => {
    const a = clamp(Math.abs(v) / top, 0, 1) ** 0.6;
    ctx.fillStyle = Math.abs(v) < 1e-9 ? 'rgba(148, 163, 184, 0.1)' : v > 0 ? `rgba(45, 212, 191, ${0.15 + 0.6 * a})` : `rgba(251, 146, 60, ${0.15 + 0.6 * a})`;
    ctx.fillRect(x + j * u + 0.5, y + i * u + 0.5, u - 1, u - 1);
    if (diagonal && i === j) { ctx.strokeStyle = INK.two; ctx.lineWidth = 1.4; ctx.strokeRect(x + j * u + 1, y + i * u + 1, u - 2, u - 2); }
    if (mark && mark[0] === i && mark[1] === j) { ctx.strokeStyle = INK.exact; ctx.lineWidth = 2; ctx.strokeRect(x + j * u + 1, y + i * u + 1, u - 2, u - 2); }
    if (u > 21) cellText(ctx, fmt(v, Math.abs(v) < 10 && u > 27 ? 1 : 0), x + (j + 0.5) * u, y + (i + 0.5) * u, Math.abs(v) < 1e-9 ? INK.text : a > 0.5 ? INK.background : INK.exact);
  }));
}
export function TraceDemo() {
  const [n, setN] = useState(5);
  const [pair, setPair] = useState<{ D: M; X: M }>(() => oscillatorPair(5));
  const [seed, setSeed] = useState(1);
  const [mark, setMark] = useState<[number, number, number]>([0, 0, 0]);
  const [seen, setSeen] = useState(false);
  const c = useMemo(() => commutator(pair.D, pair.X), [pair]);
  const trace = c.reduce((s, r, i) => s + r[i], 0);
  const ones = c.filter((r, i) => r.every((v, j) => Math.abs(v - (i === j ? 1 : 0)) < 1e-9)).length;
  const reset = (k: number) => { setN(k); setPair(oscillatorPair(k)); setMark([0, 0, 0]); };
  const random = () => {
    const rng = makeRng(100 + seed);
    const make = () => Array.from({ length: n }, () => Array.from({ length: n }, () => Math.round(rng.gaussian() * 20) / 10));
    setPair({ D: make(), X: make() });
    setSeed((s) => s + 1);
  };
  const bumpUp = ([g, i, j]: [number, number, number], by: number) =>
    setPair((p) => { const k = g ? 'X' : 'D'; return { ...p, [k]: p[k].map((r, a) => (a === i ? r.map((v, b) => (b === j ? clamp(v + by, -9, 9) : v)) : r)) }; });
  // Three grids abreast, or the result below the two factors on a phone.
  const place = (w: number) => {
    const wide = w >= 620;
    const gap = 14;
    const side = Math.floor(wide ? (w - 4 * gap) / 3 : (w - 3 * gap) / 2);
    const big = wide ? side : Math.min(w - 2 * gap, 300);
    return { wide, boxes: [{ x: gap, y: 28, side }, { x: 2 * gap + side, y: 28, side }, wide ? { x: 3 * gap + 2 * side, y: 28, side } : { x: (w - big) / 2, y: 62 + side, side: big }], height: wide ? side + 40 : side + big + 76 };
  };
  return (
    <DemoFrame>
      <Stage<number>
        label={`Two matrices and DX − XD. The diagonal of the result adds up to ${fmt(trace, 2)}. Arrow keys choose a cell; plus and minus change it.`}
        height={(w) => place(w).height}
        onKeyDown={(e) => {
          const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
          const by = { '+': 1, '=': 1, '-': -1 }[e.key];
          if (!step && !by) return;
          e.preventDefault();
          setSeen(true);
          if (by) bumpUp(mark, by);
          else setMark(([g, i, j]) => { let [q, k] = [g, j + step![1]]; if (k >= n && g === 0) [q, k] = [1, 0]; if (k < 0 && g === 1) [q, k] = [0, n - 1]; return [q, clamp(i + step![0], 0, n - 1), clamp(k, 0, n - 1)]; });
        }}
        pointer={{
          start: (x, y, w) => {
            place(w).boxes.slice(0, 2).forEach((b, g) => {
              const [i, j] = [Math.floor(((y - b.y) / b.side) * n), Math.floor(((x - b.x) / b.side) * n)];
              if (i >= 0 && j >= 0 && i < n && j < n) { setMark([g, i, j]); setSeen(true); bumpUp([g, i, j], 1); }
            });
            return 0;
          },
          move: () => {},
        }}
        draw={(ctx, w) => {
          const { boxes } = place(w);
          [pair.D, pair.X, c].forEach((m, g) => {
            const b = boxes[g];
            label(ctx, w < 620 && g < 2 ? NAMES[g].slice(0, 1) : NAMES[g], b.x + b.side / 2, b.y - 13, g === 2 ? INK.two : INK.dim, 'center', SMALL);
            grid(ctx, m, b.x, b.y, b.side, g === 2, seen && mark[0] === g ? [mark[1], mark[2]] : null);
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.out}>positive</Key>
          <Key colour={INK.gap}>negative</Key>
          <Key colour={INK.two}>the diagonal of DX − XD</Key>
        </Legend>
        <LabeledSlider label="Rows" value={n} min={2} max={12} onValueChange={reset} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={random}>Two random matrices</ActionButton>
          <ActionButton onClick={() => reset(n)}>Back to slope and x</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(trace, 2)} label="sum of the diagonal, always" />
          <DemoStat value={n} label="the sum it would need, for all 1s" />
          <DemoStat value={`${ones} of ${n}`} label="rows that are as they should be" />
        </div>
        <Callout tone={ones === n - 1 ? undefined : 'orange'}>
          {ones === n - 1
            ? <>Slope and multiplication obey DX − XD = 1 on functions. Cut down to {n} rows, all but one come out right, and the last pays for the rest with {fmt(1 - n, 0)}. More rows push the debt further down and make it bigger. Tap a cell of D or X to add 1 to it, and try to do better.</>
            : <>Change whatever you like: the diagonal of DX − XD adds up to 0, because DX and XD have the same diagonal sum. All 1s would add up to {n}. So no finite matrices obey this rule, and quantum mechanics can’t be done with them.</>}
        </Callout>
        <DemoNote>In quantum mechanics momentum is P = −iħD, and the rule reads XP − PX = iħ. D and X are written in the energy levels of an oscillator. No pair of bounded operators on an infinite-dimensional space obeys the rule either; the proof is in the text.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
