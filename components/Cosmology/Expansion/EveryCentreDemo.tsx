'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, ToggleButton } from '@/components/shared/DemoControls';
import { gaussians } from '@/lib/cosmology/nbody';
import { arrow, Callout, clamp, disc, fmt, INK, Key, LabeledSlider, Legend, line, Stage } from '../shared/kit';

/** Galaxies in a patch of space, clear of each other. */
const FIELD = (() => {
  const g = gaussians(41);
  const out: [number, number][] = [[0, 0]];
  for (let tries = 0; tries < 6000 && out.length < 90; tries++) {
    const p: [number, number] = [2.6 * Math.tanh(g()), 2.1 * Math.tanh(g())];
    if (out.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.27)) out.push(p);
  }
  return out;
})();

/** Two moments of an expanding universe laid over each other, lined up on any galaxy the reader likes. */
export function EveryCentreDemo() {
  const [home, setHome] = useState(0);
  const [grow, setGrow] = useState(1.18);
  const [grid, setGrid] = useState(false);
  const scale = (w: number, h: number) => Math.min(w / 4.4, h / 3.2);
  // The chosen galaxy is drawn where it was, so that the picture does not jump.
  const now = useMemo(() => FIELD.map(([x, y]) => [FIELD[home][0] + (x - FIELD[home][0]) * grow, FIELD[home][1] + (y - FIELD[home][1]) * grow] as const), [home, grow]);
  const pick = (x: number, y: number, w: number, h: number) => {
    const k = scale(w, h);
    let best = 0;
    let d = Infinity;
    FIELD.forEach(([a, b], i) => {
      const e = Math.hypot(w / 2 + a * k - x, h / 2 - b * k - y);
      if (e < d) {
        d = e;
        best = i;
      }
    });
    setHome(best);
  };
  return (
    <DemoFrame>
      <Stage<true>
        label="Galaxies at two times, lined up on the one you chose. All others have moved straight away from it."
        height={(w) => clamp(w * 0.66, 320, 500)}
        pointer={{ start: (x, y, w, h) => (pick(x, y, w, h), true), move: (x, y, _s, w, h) => pick(x, y, w, h) }}
        onKeyDown={(e) => {
          const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
          e.preventDefault();
          setHome((v) => (v + step + FIELD.length) % FIELD.length);
        }}
        draw={(ctx, w, h) => {
          const k = scale(w, h);
          const [X, Y] = [(x: number) => w / 2 + x * k, (y: number) => h / 2 - y * k];
          if (grid)
            for (let i = -8; i <= 8; i++) {
              const [gx, gy] = [FIELD[home][0] + (i * 0.5 - FIELD[home][0]) * grow, FIELD[home][1] + (i * 0.5 - FIELD[home][1]) * grow];
              line(ctx, X(gx), 0, X(gx), h, 'rgba(34, 211, 238, 0.2)');
              line(ctx, 0, Y(gy), w, Y(gy), 'rgba(34, 211, 238, 0.2)');
            }
          FIELD.forEach(([x, y], i) => {
            if (i !== home) arrow(ctx, X(x), Y(y), X(now[i][0]), Y(now[i][1]), 'rgba(148, 163, 184, 0.45)', 1.2, 6);
          });
          FIELD.forEach(([x, y]) => disc(ctx, X(x), Y(y), 3, '#64748b'));
          now.forEach(([x, y], i) => disc(ctx, X(x), Y(y), i === home ? 7 : 4, i === home ? INK.here : INK.model));
          ctx.strokeStyle = INK.light;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(X(FIELD[home][0]), Y(FIELD[home][1]), 13, 0, 2 * Math.PI);
          ctx.stroke();
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour="#64748b" dot>earlier</Key>
          <Key colour={INK.model} dot>later</Key>
          <Key colour={INK.light}>your home galaxy</Key>
        </Legend>
        <LabeledSlider label="How much all distances have grown" value={grow} min={1} max={1.6} step={0.01} displayValue={`× ${fmt(grow, 2)}`} onValueChange={setGrow} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setHome((v) => (v + 37) % FIELD.length)}>Move to another galaxy</ActionButton>
          <ToggleButton pressed={grid} onPressedChange={setGrid}>Show space as a grid</ToggleButton>
        </div>
        <Callout>
          {grow < 1.005 ? <>Nothing has moved yet. Let the distances grow.</> : <>From here, every galaxy has moved straight away, and one twice as far has moved twice as far. Now tap any other galaxy. It sees exactly the same. Everybody seems to be in the middle, so nobody is, and there is no place from which it all flew out.</>}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
