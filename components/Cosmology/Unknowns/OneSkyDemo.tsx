'use client';

import { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { PLANCK_LOW } from '@/lib/cosmology/data/planck';
import { skyMap, type SkyMap } from '@/lib/cosmology/map';
import { EXPECTED_LOW } from '@/lib/cosmology/unknowns';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';
import { SHADES } from '../shared/shades';

const TOP = 29;
const MOST = 3000;
const REAL = PLANCK_LOW.map((b) => b[1]);
/** The sky on an oval, all of it at once. */
function oval(m: SkyMap): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const [W, H] = [400, 200];
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  if (!c) return cv;
  const img = c.createImageData(W, H);
  for (let j = 0; j < H; j++) {
    const q = Math.asin(1 - (2 * (j + 0.5)) / H);
    const lat = Math.asin(clamp((2 * q + Math.sin(2 * q)) / Math.PI, -1, 1));
    const row = clamp((0.5 - lat / Math.PI) * m.height - 0.5, 0, m.height - 1);
    const [r0, r1] = [Math.floor(row), Math.min(m.height - 1, Math.floor(row) + 1)];
    for (let i = 0; i < W; i++) {
      const lon = ((2 * (i + 0.5)) / W - 1) / Math.max(1e-6, Math.cos(q));
      if (Math.abs(lon) > 1) continue;
      const col = ((lon + 1) / 2) * m.width;
      const [c0, c1] = [Math.floor(col) % m.width, (Math.floor(col) + 1) % m.width];
      const [u, v] = [col - Math.floor(col), row - r0];
      const t = (1 - v) * ((1 - u) * m.values[c0 + m.width * r0] + u * m.values[c1 + m.width * r0]) + v * ((1 - u) * m.values[c0 + m.width * r1] + u * m.values[c1 + m.width * r1]);
      const s = 3 * Math.round(127.5 * (1 + clamp(t / 110, -1, 1)));
      const at = 4 * (i + W * j);
      img.data[at] = SHADES[s];
      img.data[at + 1] = SHADES[s + 1];
      img.data[at + 2] = SHADES[s + 2];
      img.data[at + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  return cv;
}
/** Draw thousands of skies from the same recipe, and ask whether ours is an unusual one. */
export function OneSkyDemo() {
  const [l, setL] = useState(2);
  const [running, setRunning] = useRunning();
  const [n, setN] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const skies = useRef<{ all: Float64Array[]; picture: HTMLCanvasElement | null }>({ all: [], picture: null });
  const wait = useRef(0);
  const add = (many: number) => {
    const s = skies.current;
    for (let i = 0; i < many && s.all.length < MOST; i++) {
      const m = skyMap(EXPECTED_LOW, TOP, 64, 1000 + 7 * s.all.length);
      s.all.push(m.strength);
      // Only the last of a batch is looked at.
      if (i === many - 1 || s.all.length === MOST) s.picture = oval(m);
    }
    setN(s.all.length);
  };
  // Something to count from the start, also for those who want no motion.
  useEffect(() => {
    if (!skies.current.all.length) add(running ? 1 : 400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useSimLoop((dt) => {
    if (skies.current.all.length >= MOST) return setRunning(false);
    wait.current += dt;
    const slow = skies.current.all.length < 8;
    if (wait.current < (slow ? 0.7 : 0.12)) return;
    wait.current = 0;
    add(slow ? 1 : 5);
  }, running, box);
  const all = skies.current.all;
  const last = all[n - 1];
  const real = REAL[l - 2];
  const weaker = all.filter((s) => s[l] <= real).length;
  const low = weaker <= n / 2;
  const beyond = low ? weaker : n - weaker;
  const share = n ? beyond / n : 0;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="A sky the same laws could have made">
            <Stage
              label={`Made-up microwave sky number ${n}, large patterns only`}
              height={(w) => clamp(w * 0.86, 230, 380)}
              draw={(ctx, w, h) => {
                const p = skies.current.picture;
                if (!p) return;
                const a = Math.min(w * 0.96, (h - 24) * 2);
                ctx.imageSmoothingEnabled = true;
                ctx.drawImage(p, (w - a) / 2, (h - a / 2) / 2, a, a / 2);
              }}
            />
          </Panel>
          <Panel title="Strength of its patterns">
            <Stage
              label="Strength of large patterns: the real sky, this made-up sky, and all made so far"
              height={(w) => clamp(w * 0.86, 290, 380)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [1.4, 29.6], y: [0, 2800], xTicks: [2, 5, 10, 15, 20, 25], yTicks: [0, 500, 1000, 1500, 2000, 2500], xName: 'patterns around the sky: few →  many', yName: 'strength, μK²', left: 40 });
                ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
                ctx.fillRect(c.X(l - 0.5), c.top, c.X(l + 0.5) - c.X(l - 0.5), c.bottom - c.top);
                // A few hundred skies are enough to see how much they scatter.
                c.inside(() => {
                  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
                  all.slice(-260).forEach((s, i) => {
                    for (let q = 2; q <= TOP; q++) ctx.fillRect(c.X(q) - 3 + ((i * 7) % 6), c.Y(s[q]) - 0.7, 1.5, 1.5);
                  });
                });
                c.curve(EXPECTED_LOW.map((v, q) => [q, v] as [number, number]).slice(2), INK.standard, 2, [5, 4]);
                if (last) c.curve(Array.from({ length: TOP - 1 }, (_, i) => [i + 2, last[i + 2]] as [number, number]), INK.model, 1.6);
                REAL.forEach((v, i) => c.dot(i + 2, v, INK.data, i + 2 === l ? 6 : 3.5));
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.data} dot>the real sky, Planck</Key>
          <Key colour={INK.model}>this made-up sky</Key>
          <Key colour={INK.standard} dashed>average that the standard model expects</Key>
          <Key colour={INK.old} dot>other made-up skies</Key>
        </Legend>
        <LabeledSlider label="Pattern to compare, l (about 180°/l wide)" value={l} min={2} max={TOP} step={1} displayValue={`${l}: ${fmt(180 / l, 0)}°`} onValueChange={setL} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => add(1)} disabled={n >= MOST}>One more sky</ActionButton>
          <ActionButton onClick={() => setL(2)}>The broadest pattern</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n.toLocaleString('en-GB')} label="skies made" />
          <DemoStat value={beyond.toLocaleString('en-GB')} label={`are ${low ? 'as weak as' : 'as strong as'} ours at l = ${l}`} />
          <DemoStat value={n ? `${fmt(100 * share, 1)}%` : '…'} label="of them all" />
          <DemoStat value="1" label="real sky that we will ever see" />
        </div>
        <Callout>
          {n < 100 ? <>Each sky follows the same laws and starts from other random ripples. Let some more come in before you judge ours.</>
            : beyond === 0 ? <>None of {n.toLocaleString('en-GB')} skies is as {low ? 'weak' : 'strong'} as ours in this pattern.</>
              : share < 0.07 ? <>Only about {fmt(100 * share, 0)} in a hundred skies are as {low ? 'weak' : 'strong'} as ours in this pattern. That looks odd. But there are {REAL.length} patterns on this chart, and one or two of them have to be the oddest.</>
                : <>Nothing odd here: {fmt(100 * share, 0)}% of the skies are as {low ? 'weak' : 'strong'} as ours in this pattern, or more so.</>}
        </Callout>
        <p className="text-xs leading-relaxed text-muted-foreground">Colours run from 110 millionths of a degree colder than average, blue, to as much warmer, red. Only patterns wider than six degrees are drawn. Planck’s values: arXiv:1907.12875.</p>
      </DemoControls>
    </DemoFrame>
  );
}
