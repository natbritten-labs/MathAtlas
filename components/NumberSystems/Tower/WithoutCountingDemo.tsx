'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, ToggleButton } from '@/components/shared/DemoControls';
import { randomSource } from '@/lib/number-systems/hypercomplex';
import { BOLD, Callout, disc, fade, INK, Key, label, LabeledSlider, Legend, line, Stage } from '../shared/kit';

type Spot = [number, number];
interface Field { sheep: Spot[]; stones: Spot[] }
/** Two crowds of nearly the same size, scattered without touching. */
function scatter(seed: number): Field {
  const r = randomSource(seed * 97 + 3);
  const n = 17 + Math.floor(r() * 9);
  const m = n + [0, -2, 3, -1, 0, 1, 2][seed % 7];
  const crowd = (count: number, gap: number): Spot[] => {
    const out: Spot[] = [];
    for (let tries = 0; out.length < count; tries++) {
      const p: Spot = [0.05 + 0.9 * r(), 0.07 + 0.86 * r()];
      if (out.every((s) => Math.hypot(s[0] - p[0], s[1] - p[1]) > gap * 0.9995 ** tries)) out.push(p);
    }
    return out;
  };
  return { sheep: crowd(n, 0.17), stones: crowd(m, 0.17) };
}
const H = 330;
const where = (herd: 'sheep' | 'stones', [x, y]: Spot, w: number, spread: number): Spot => {
  const half = w / 2;
  const s = herd === 'stones' ? spread : 1;
  const cx = herd === 'sheep' ? half / 2 : half + half / 2;
  return [cx + (x - 0.5) * (half - 26) * s, H / 2 + 8 + (y - 0.5) * (H - 40) * s];
};
export function WithoutCountingDemo() {
  const [seed, setSeed] = useState(2);
  const [spread, setSpread] = useState(0.62);
  const [pairs, setPairs] = useState<[number, number][]>([[0, 0], [1, 1], [2, 2]]);
  const [held, setHeld] = useState<number | null>(null);
  const [counted, setCounted] = useState(false);
  const { sheep, stones } = useMemo(() => scatter(seed), [seed]);
  const usedA = new Set(pairs.map((p) => p[0]));
  const usedB = new Set(pairs.map((p) => p[1]));
  const free = { a: sheep.length - pairs.length, b: stones.length - pairs.length };
  const done = free.a === 0 || free.b === 0;
  const reset = (s = seed) => { setSeed(s); setPairs([]); setHeld(null); setCounted(false); };
  const pairOff = (count: number) => {
    const next = pairs.slice();
    for (let k = 0; k < count; k++) {
      const i = sheep.findIndex((_, j) => !next.some((p) => p[0] === j));
      const j = stones.findIndex((_, t) => !next.some((p) => p[1] === t));
      if (i < 0 || j < 0) break;
      next.push([i, j]);
    }
    setPairs(next);
    setHeld(null);
  };
  const tap = (x: number, y: number, w: number) => {
    const near = (herd: 'sheep' | 'stones', list: Spot[], used: Set<number>) => {
      let [best, d] = [-1, 26];
      list.forEach((p, i) => { if (used.has(i)) return; const [X, Y] = where(herd, p, w, spread); const t = Math.hypot(X - x, Y - y); if (t < d) [best, d] = [i, t]; });
      return best;
    };
    const a = near('sheep', sheep, usedA);
    if (a >= 0) return setHeld(a);
    const b = near('stones', stones, usedB);
    if (b >= 0 && held !== null) { setPairs([...pairs, [held, b]]); setHeld(null); }
  };
  return (
    <DemoFrame>
      <Stage
        height={() => H}
        label={`Sheep on one side, pebbles on the other. ${pairs.length} pairs made, ${free.a} sheep and ${free.b} pebbles without a partner.`}
        pointer={{ start: (x, y, w) => { tap(x, y, w); return true; }, move: () => {} }}
        draw={(ctx, w) => {
          line(ctx, w / 2, 0, w / 2, H, INK.grid);
          for (const [i, j] of pairs) line(ctx, ...where('sheep', sheep[i], w, spread), ...where('stones', stones[j], w, spread), fade(INK.good, 0.5), 1.4);
          sheep.forEach((p, i) => {
            const [x, y] = where('sheep', p, w, spread);
            const c = usedA.has(i) ? INK.good : INK.one;
            ctx.save();
            ctx.globalAlpha = usedA.has(i) ? 0.55 : 1;
            for (const [dx, dy, r] of [[-4, 0, 5], [0, -3, 5], [4, 0, 5], [0, 2, 5]]) disc(ctx, x + dx, y + dy, r, c);
            disc(ctx, x + 9, y - 3, 3, INK.exact);
            line(ctx, x - 3, y + 6, x - 3, y + 11, c, 1.6);
            line(ctx, x + 3, y + 6, x + 3, y + 11, c, 1.6);
            ctx.restore();
            if (held === i) { ctx.beginPath(); ctx.arc(x, y, 16, 0, 2 * Math.PI); ctx.strokeStyle = INK.exact; ctx.lineWidth = 2; ctx.stroke(); }
          });
          stones.forEach((p, j) => {
            const [x, y] = where('stones', p, w, spread);
            ctx.save();
            ctx.globalAlpha = usedB.has(j) ? 0.55 : 1;
            ctx.fillStyle = usedB.has(j) ? INK.good : INK.two;
            ctx.beginPath();
            ctx.ellipse(x, y, 7, 5, 0.3 + j, 0, 2 * Math.PI);
            ctx.fill();
            ctx.restore();
          });
          label(ctx, counted ? `${sheep.length} sheep` : 'sheep', 8, 13, INK.one, 'left', BOLD);
          label(ctx, counted ? `${stones.length} pebbles` : 'pebbles', w - 8, 13, INK.two, 'right', BOLD);
        }}
      />
      <Legend>
        <Key colour={INK.one}>sheep without a partner</Key>
        <Key colour={INK.two}>pebbles without a partner</Key>
        <Key colour={INK.good}>a pair</Key>
      </Legend>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done} onClick={() => pairOff(1)}>Pair one off</ActionButton>
          <ActionButton disabled={done} onClick={() => pairOff(99)}>Pair them all off</ActionButton>
          <ActionButton onClick={() => reset(seed + 1)}>Another herd</ActionButton>
          <ActionButton disabled={!pairs.length} onClick={() => reset()}>Undo the pairs</ActionButton>
          <ToggleButton pressed={counted} onPressedChange={setCounted}>Show the counts</ToggleButton>
        </div>
        <LabeledSlider label="How far apart the pebbles lie" value={spread} min={0.4} max={1} step={0.01} displayValue={`${Math.round(100 * spread)}%`} onValueChange={setSpread} />
        <Callout>
          {!done ? (held !== null ? 'Now tap a pebble for this sheep.' : 'Which is the larger crowd? It is hard to see. Tap a sheep and then a pebble to make a pair, or let the button do it, and never mind the numbers.')
            : free.a === 0 && free.b === 0 ? 'Every sheep has a pebble and no pebble is left. There are as many of one as of the other, and we know it without having counted either.'
              : free.a > 0 ? `All the pebbles are used up and ${free.a === 1 ? 'a sheep is' : 'some sheep are'} left over. There are more sheep. A shepherd who put a pebble in a bag for each sheep in the morning would know that something had joined the flock.`
                : `Every sheep has a pebble, but ${free.b === 1 ? 'a pebble is' : 'some pebbles are'} left over. There are fewer sheep. A shepherd who put a pebble in a bag for each sheep in the morning would go and look.`}
        </Callout>
        <DemoNote>Spreading the pebbles out makes them look like more. The pairs do not care.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
