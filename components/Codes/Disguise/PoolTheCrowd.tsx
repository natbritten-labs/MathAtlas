'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestGroup, dorfmanCost } from '@/lib/codes/puzzles';
import { makeRng } from '@/lib/codes/random';
import { entropy2 } from '@/lib/codes/channel';
import { Axes, Board, Caption, Key, Panels, PixelSvg, linear, pathThrough, percent } from '../shared/Kit';
import { PaintGrid } from '../shared/PaintGrid';
import { INK } from '../shared/palette';

const COLS = 30;
const PEOPLE = 600;
const BIGGEST = 30;

/** Dorfman's scheme: test a group at once and test its members only when the group is positive. */
export function PoolTheCrowd() {
  const [tenths, setTenths] = useState(20);
  const [group, setGroup] = useState(5);
  const [seed, setSeed] = useState(1);
  const p = tenths / 1000;
  const ill = useMemo(() => {
    const rng = makeRng(seed);
    return Array.from({ length: PEOPLE }, () => rng() < p);
  }, [p, seed]);
  const { tests, retested, groups } = useMemo(() => {
    let count = 0;
    let bad = 0;
    let all = 0;
    const again = new Array<boolean>(PEOPLE).fill(false);
    for (let at = 0; at < PEOPLE; at += group) {
      const members = Array.from({ length: Math.min(group, PEOPLE - at) }, (_, i) => at + i);
      count++;
      all++;
      if (members.length > 1 && members.some((i) => ill[i])) {
        count += members.length;
        bad++;
        members.forEach((i) => (again[i] = true));
      }
    }
    return { tests: count, retested: again, groups: { bad, all } };
  }, [group, ill]);
  const colour = useCallback((i: number) => (ill[i] ? INK.hit : retested[i] ? INK.check : Math.floor(i / group) % 2 ? 'rgba(56,189,248,0.42)' : 'rgba(56,189,248,0.26)'), [group, ill, retested]);
  const best = bestGroup(p, BIGGEST);
  const expected = dorfmanCost(p, group);
  const count = ill.filter(Boolean).length;

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div className="space-y-2">
            <Caption>First picture: {PEOPLE} people in groups of {group}</Caption>
            <PaintGrid cols={COLS} rows={PEOPLE / COLS} colour={colour} max={420} label={`${PEOPLE} people, ${count} infected, in groups of ${group}.`} />
          </div>
          <div className="space-y-2">
            <Caption>Second picture: tests needed, on average, for each group size</Caption>
            <PixelSvg height={(w) => Math.min(290, w * 0.68)} label={`Average tests per person. Best group size ${best}.`}>
              {(w, h) => {
                const box = { left: 40, right: w - 10, top: 10, bottom: h - 34 };
                const x = linear(1, BIGGEST, box.left, box.right);
                const y = linear(0, 1.25, box.bottom, box.top);
                return (
                  <>
                    <Axes box={box} x={x} y={y} xTicks={[1, 5, 10, 15, 20, 25, 30]} yTicks={[0, 0.25, 0.5, 0.75, 1]} xLabel="people in a group" formatY={(v) => `${100 * v}%`} />
                    <path d={pathThrough(Array.from({ length: BIGGEST }, (_, i) => [x(i + 1), y(dorfmanCost(p, i + 1))] as const))} fill="none" stroke={INK.data} strokeWidth={2} />
                    <circle cx={x(best)} cy={y(dorfmanCost(p, best))} r={5} fill={INK.fixed} />
                    <circle cx={x(group)} cy={y(expected)} r={7} fill="none" stroke={INK.picked} strokeWidth={2.5} />
                  </>
                );
              }}
            </PixelSvg>
          </div>
        </Panels>
        <Key items={[[INK.hit, 'infected'], [INK.check, 'healthy, but tested again'], [INK.data, 'cleared with the group'], [INK.fixed, 'best size'], [INK.picked, 'your size']]} />
      </Board>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Chance that a person is infected" value={tenths} displayValue={`${(tenths / 10).toFixed(1)}%`} min={1} max={400} onValueChange={setTenths} />
          <LabeledSlider label="People in a group" value={group} min={1} max={BIGGEST} onValueChange={setGroup} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Another crowd</ActionButton>
          <ActionButton onClick={() => setGroup(best)}>Use the best size</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={tests} label={`tests used for ${PEOPLE} people`} tone="emerald" />
          <DemoStat value={percent(expected)} label="tests per person, on average" />
          <DemoStat value={percent(entropy2(p))} label="the least any scheme could need" tone="rose" />
        </div>
        <DemoCallout tone={tests < PEOPLE ? 'emerald' : 'amber'}>
          {group === 1
            ? 'Groups of one mean one test each. Try larger groups.'
            : tests >= PEOPLE
              ? `${groups.bad} of the ${groups.all} groups were positive and had to be tested one by one. This took ${tests} tests, no better than testing everyone. ${best === 1 ? 'With so many infected, no group size helps.' : `Groups of ${best} would be better.`}`
              : `${groups.bad} of the ${groups.all} groups were positive and were tested one by one. The rest were cleared with a single test each, which saved ${PEOPLE - tests} tests. ${group === best ? 'On average this is the best group size.' : `On average the best size here is ${best}.`}`}
        </DemoCallout>
        <DemoNote>The last figure is the entropy of the infections, Shannon’s measure of how much there is to find out. Real tests can miss an infection diluted by others, which limits the size of a group.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
