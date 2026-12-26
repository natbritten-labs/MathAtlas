'use client';

import React, { useMemo, useRef, useState } from 'react';
import { grainsIn, newPile, settleFast, toppleOnce, type Pile } from '@/lib/cellular-automata/sandpile';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, OptionGroup, PlayButtons, Stats, Swatch, count, several, useSimLoop, useStill, useTick } from '../shared/Kit';
import { SAND, SAND_HEX, paintSand } from './colours';

const N = 101;
type Where = 'middle' | 'random' | 'tap';

export function PourSand() {
  const make = (grains: number) => {
    const pile = newPile(N, N);
    pile.grains[(N * N) >> 1] = grains;
    settleFast(pile);
    return { pile, hot: [] as number[], poured: grains, now: 0, biggest: 0, last: 0, random: mulberry(3) };
  };
  const first = useMemo(() => make(12000), []);
  const held = useRef(first);
  const r = held.current;
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [where, setWhere] = useState<Where>('middle');
  const [speed, setSpeed] = useState(5);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const [toppling, setToppling] = useState(false);
  const drop = (i: number, p: Pile = r.pile) => {
    p.grains[i]++;
    r.poured++;
    if (p.grains[i] >= 4 && !r.hot.includes(i)) r.hot.push(i);
  };
  useSimLoop(
    () => {
      for (let k = 0; k < 2 ** speed; k++) {
        if (r.hot.length) {
          r.now += r.hot.length;
          r.hot = toppleOnce(r.pile, r.hot).next;
          if (!r.hot.length) {
            r.last = r.now;
            r.biggest = Math.max(r.biggest, r.now);
            r.now = 0;
            if (speed < 3) break;
          }
        } else if (running && where !== 'tap') drop(where === 'middle' ? (N * N) >> 1 : Math.floor(r.random() * N * N));
        else {
          setToppling(false);
          break;
        }
      }
      redraw();
    },
    (running && where !== 'tap') || toppling,
    box,
  );
  const inside = grainsIn(r.pile);
  return (
    <DemoFrame>
      <div className="mx-auto w-full max-w-[620px]">
        <CellBoard width={N} height={N} read={() => r.pile.grains} colours={paintSand} redraw={tick} label="A table of sand. Tap to drop ten grains." boxRef={box} onPaint={(x, y) => { for (let k = 0; k < 10; k++) drop(y * N + x); setToppling(true); redraw(); }} />
      </div>
      <DemoControls>
        <Legend>{SAND.map((_, g) => <Swatch key={g} colour={SAND_HEX[g]}>{g === 4 ? 'four or more, toppling' : g === 1 ? '1 grain' : `${g} grains`}</Swatch>)}</Legend>
        <OptionGroup aria-label="Where the sand falls" value={where} onValueChange={setWhere} options={[{ value: 'middle', label: 'Pour in the middle' }, { value: 'random', label: 'Random squares' }, { value: 'tap', label: 'Only where I tap' }]} />
        <PlayButtons running={running && where !== 'tap'} onToggle={() => { if (where === 'tap') setWhere('middle'); setRunning(where === 'tap' || !running); }} onReset={() => { held.current = make(0); redraw(); }} resetLabel="Clear the table">
          <ActionButton onClick={() => { r.pile.grains[(N * N) >> 1] += 5000; r.poured += 5000; r.hot = []; r.now = 0; settleFast(r.pile); redraw(); }}>Add 5,000 in the middle</ActionButton>
          <ActionButton onClick={() => { r.pile.grains.fill(3); r.poured = 3 * N * N; r.hot = []; r.now = 0; redraw(); }}>Three everywhere</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Rounds per frame" min={0} max={9} value={speed} displayValue={count(2 ** speed)} onValueChange={setSpeed} />
        <Stats>
          <DemoStat value={count(r.poured)} label="grains poured" />
          <DemoStat value={count(inside)} label="on the table" />
          <DemoStat value={count(r.last)} label="topplings, last avalanche" />
          <DemoStat value={count(r.biggest)} label="topplings, largest so far" />
        </Stats>
        <DemoCallout>
          {inside / (N * N) > 2.9
            ? 'Every square is as full as it can be. One more grain sets off an avalanche that crosses the whole table.'
            : r.poured > inside
              ? `${several(r.poured - inside, 'grain')} ${r.poured - inside === 1 ? 'has' : 'have'} fallen over the edge. Some grains do nothing, and others set off avalanches of all sizes.`
              : where === 'middle'
                ? 'All the sand is poured on one square, and the rule is the same everywhere. The pattern comes from nothing else.'
                : 'No sand has reached the edge yet. The pile is still filling up.'}
        </DemoCallout>
        <DemoNote>A square with four grains gives one to each neighbour. Beyond the edge, sand is lost. Tap or draw on the table to drop ten grains at a time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
