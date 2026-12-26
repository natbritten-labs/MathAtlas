'use client';

import React, { useMemo, useRef, useState } from 'react';
import { CREATURE, creature, CREATURE_RULE, fateOf, newSmooth, stamp, stepSmooth, type Fate } from '@/lib/cellular-automata/lenia';
import { CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, Legend, PlayButtons, Stats, Swatch, count, share, useCanvas, useSimLoop, useStill, useTick } from '../shared/Kit';
import { paintSmooth } from './colours';

const COLS = 21;
const ROWS = 15;
const MIDDLE = Array.from({ length: COLS }, (_, i) => +(0.09 + 0.006 * i).toFixed(3));
const SPREAD = Array.from({ length: ROWS }, (_, j) => +(0.024 - 0.001 * j).toFixed(3));
const COLOUR: Record<Fate, string> = { dies: '#1e293b', spreads: '#7c3aed', stays: '#2dd4bf', swims: '#fbbf24' };
const SIGN: Record<Fate, string> = { dies: '', spreads: '+', stays: '•', swims: '→' };
const SAY: Record<Fate, string> = { dies: 'fades away', spreads: 'grows and spreads without end', stays: 'holds together but goes nowhere', swims: 'holds together and swims' };
/** From the middle outwards, so that the interesting part comes first. */
const ORDER = Array.from({ length: COLS * ROWS }, (_, k) => k).sort((a, b) => Math.hypot((a % COLS) - 10, Math.floor(a / COLS) - 9) - Math.hypot((b % COLS) - 10, Math.floor(b / COLS) - 9));

export function WhereTheyLive() {
  const [at, setAt] = useState<[number, number]>([10, 9]);
  const fates = useRef<(Fate | null)[]>(new Array(COLS * ROWS).fill(null));
  const done = useRef(0);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [again, setAgain] = useState(0);
  const tag = [...at, again].join();
  const rule = { ...CREATURE_RULE, middle: MIDDLE[at[0]], spread: SPREAD[at[1]] };
  const make = () => {
    const world = newSmooth(110, 80);
    stamp(world, creature(), CREATURE, 55, 40);
    return { tag, world, steps: 0 };
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  useSimLoop(
    () => {
      const until = performance.now() + 7;
      while (done.current < ORDER.length && performance.now() < until) {
        const k = ORDER[done.current++];
        fates.current[k] = fateOf(creature(), CREATURE, { ...CREATURE_RULE, middle: MIDDLE[k % COLS], spread: SPREAD[Math.floor(k / COLS)] }, 200).fate;
      }
      if (running) {
        stepSmooth(r.world, rule);
        r.steps++;
      }
      redraw();
    },
    running || done.current < ORDER.length,
    box,
  );
  const ref = useCanvas(
    (ctx, w, h) => {
      const [l, t] = [46, 24];
      const [cw, ch] = [(w - l - 8) / COLS, (h - t - 40) / ROWS];
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = INK.text;
      ctx.textAlign = 'left';
      ctx.fillText('spread', 6, 14);
      ctx.textAlign = 'center';
      ctx.fillText('middle', l + (w - l) / 2, h - 6);
      ctx.textBaseline = 'middle';
      fates.current.forEach((f, k) => {
        const [x, y] = [l + (k % COLS) * cw, t + Math.floor(k / COLS) * ch];
        ctx.fillStyle = f ? COLOUR[f] : '#0f1020';
        ctx.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
        if (f && SIGN[f] && cw > 9) {
          ctx.fillStyle = f === 'spreads' ? '#ede9fe' : '#0a0a1a';
          ctx.fillText(SIGN[f], x + cw / 2, y + ch / 2 + 0.5);
        }
      });
      ctx.fillStyle = INK.dim;
      ctx.textAlign = 'right';
      for (const j of [0, 4, 9, 14]) ctx.fillText(SPREAD[j].toFixed(3), l - 5, t + (j + 0.5) * ch);
      ctx.textAlign = 'center';
      for (const i of [0, 5, 10, 15, 20]) ctx.fillText(MIDDLE[i].toFixed(2), l + (i + 0.5) * cw, h - 26);
      ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(l + at[0] * cw, t + at[1] * ch, cw, ch);
    },
    [tick, tag],
  );
  const choose = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const q = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - q.left - 46) / ((q.width - 54) / COLS));
    const j = Math.floor((e.clientY - q.top - 24) / ((q.height - 64) / ROWS));
    if (i >= 0 && j >= 0 && i < COLS && j < ROWS) setAt([i, j]);
  };
  const fate = fates.current[at[1] * COLS + at[0]];
  const known = fates.current.filter(Boolean);
  const swim = known.filter((f) => f === 'swims').length;
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={ref} role="img" aria-label="What becomes of the swimmer for each pair of settings" className="block w-full cursor-pointer" style={{ height: 330 }} onPointerDown={choose} />
        <div className="flex flex-col justify-center p-2">
          <CellBoard width={110} height={80} read={() => r.world.cells} colours={paintSmooth} smooth redraw={[tick, tag].join()} label="The swimmer under the chosen rule" boxRef={box} />
          <p className="mt-1 text-xs text-muted-foreground">The swimmer under the rule you chose, step {count(r.steps)}</p>
        </div>
      </div>
      <DemoControls>
        <Legend>
          <Swatch colour={COLOUR.swims}>→ swims</Swatch>
          <Swatch colour={COLOUR.stays}>• stays</Swatch>
          <Swatch colour={COLOUR.spreads}>+ spreads</Swatch>
          <Swatch colour={COLOUR.dies}>fades</Swatch>
        </Legend>
        <LabeledSlider label="Middle" min={0} max={COLS - 1} value={at[0]} displayValue={MIDDLE[at[0]].toFixed(3)} onValueChange={(i) => setAt([i, at[1]])} />
        <LabeledSlider label="Spread" min={0} max={ROWS - 1} value={ROWS - 1 - at[1]} displayValue={SPREAD[at[1]].toFixed(3)} onValueChange={(j) => setAt([at[0], ROWS - 1 - j])} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setAgain(again + 1)} resetLabel="Put it back" />
        <Stats>
          <DemoStat value={`${count(known.length)} of ${count(COLS * ROWS)}`} label="rules tried" />
          <DemoStat value={share(known.length ? swim / known.length : 0)} label="of them let it swim" />
        </Stats>
        <DemoCallout>
          {fate ? `With middle ${rule.middle.toFixed(3)} and spread ${rule.spread.toFixed(3)} it ${SAY[fate]}. ` : 'This rule has not been tried yet. '}
          {fate === 'swims' ? 'Step to the side on the map: the band where it can live is narrow. On one side it starves, on the other it runs riot.' : fate ? 'Move towards the gold band.' : ''}
        </DemoCallout>
        <DemoNote>Every square is one rule. The same swimmer is put into it and judged after 200 steps in a world of 96 × 96 cells, so a slow decline can be missed. Other creatures live in other parts of the map.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
