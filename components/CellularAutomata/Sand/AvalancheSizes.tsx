'use client';

import React, { useMemo, useRef, useState } from 'react';
import { avalanches, doublingBins, newPile, settleFast } from '@/lib/cellular-automata/sandpile';
import { mulberry } from '@/lib/cellular-automata/random';
import { Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, Legend, OptionGroup, PlayButtons, Stats, count, share, useSimLoop, useTick, type Series } from '../shared/Kit';

const SIZES = [16, 32, 64];
const COLOUR: Record<number, string> = { 16: INK.other, 32: INK.fourth, 64: INK.live };
const MOST = 60_000;

export function AvalancheSizes() {
  const [round, setRound] = useState(0);
  const [size, setSize] = useState(64);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const make = () => ({ round, tables: SIZES.map((n) => {
    const pile = newPile(n, n, 3);
    const random = mulberry(n + round);
    for (let k = 0; k < n * n; k++) pile.grains[Math.floor(random() * n * n)]++;
    settleFast(pile);
    return { n, pile, random, sizes: [] as number[], drops: 0 };
  }) });
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.round !== round) held.current = make();
  const tables = held.current.tables;
  const done = tables.every((t) => t.drops >= MOST);
  useSimLoop(
    () => {
      const until = performance.now() + 12;
      while (performance.now() < until) {
        const t = tables.filter((v) => v.drops < MOST).sort((a, b) => a.drops - b.drops)[0];
        if (!t) break;
        for (const a of avalanches(t.pile, 50, t.random)) t.sizes.push(a.topplings);
        t.drops += 50;
      }
      redraw();
    },
    running && !done,
    box,
  );
  const series = tables.map((t): Series => ({ points: doublingBins(t.sizes, t.drops).filter((b) => b[2] >= 5).map(([s, d]) => [s, d]), colour: COLOUR[t.n], width: t.n === size ? 3.5 : 1.8 }));
  const t = tables.find((v) => v.n === size)!;
  const moved = t.sizes.filter((s) => s > 0);
  const big = moved.reduce((a, b) => Math.max(a, b), 0);
  const mean = t.drops ? t.sizes.reduce((a, b) => a + b, 0) / t.drops : 0;
  const all = t.sizes.reduce((a, b) => a + b, 0);
  const top = [...moved].sort((a, b) => b - a).slice(0, Math.ceil(moved.length / 100)).reduce((a, b) => a + b, 0);
  return (
    <DemoFrame>
      <div ref={box}>
        <Chart label="How often avalanches of each size happen, on three tables" redraw={tick} logX logY x={[1, 1e5]} y={[1e-9, 0.2]} height={330} xName="topplings in the avalanche" yName="how often, per grain dropped and per unit of size" series={[...series, { points: [[1, 0.08], [1e5, 0.08 / 1e5 ** 1.05]], colour: INK.exact, dash: [5, 5], width: 1.3 }]} />
      </div>
      <DemoControls>
        <Legend>
          {SIZES.map((n) => <Key key={n} colour={COLOUR[n]}>{n} × {n}</Key>)}
          <Key colour={INK.exact} dashed>a straight line, for the eye</Key>
        </Legend>
        <OptionGroup aria-label="Table" value={size} onValueChange={setSize} options={SIZES.map((n) => ({ value: n, label: `${n} × ${n}` }))} />
        <PlayButtons running={running && !done} onToggle={() => { if (done) { setRound(round + 1); setRunning(true); } else setRunning(!running); }} onReset={() => setRound(round + 1)} resetLabel="Fresh sand" />
        <Stats>
          <DemoStat value={count(t.drops)} label="grains dropped" />
          <DemoStat value={share(t.drops ? moved.length / t.drops : 0)} label="set off an avalanche" />
          <DemoStat value={mean.toFixed(1)} label="topplings per grain, on average" />
          <DemoStat value={count(big)} label="topplings in the largest" />
        </Stats>
        <DemoCallout>
          {t.drops < 2000
            ? 'The counts are still settling.'
            : `On the ${size} × ${size} table the largest one avalanche in a hundred made ${share(top / Math.max(1, all))} of all topplings. The curve falls almost in a straight line until the table is too small for anything larger. On a bigger table the line goes on further.`}
        </DemoCallout>
        <DemoNote>Both scales are logarithmic. Avalanches are counted in bins that double in width; bins with fewer than five are left out. Every grain falls on a random square after the last avalanche is over.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
