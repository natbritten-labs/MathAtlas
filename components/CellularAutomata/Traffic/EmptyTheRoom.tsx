'use client';

import React, { useMemo, useRef, useState } from 'react';
import { emptying, newRoom, peopleIn, stepRoom } from '@/lib/cellular-automata/traffic';
import { ActionButton, CellBoard, Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, LabeledSlider, Legend, OptionGroup, PlayButtons, Stats, Swatch, ToggleButton, count, rgb, several, share, useSimLoop, useStepper, useStill, useTick, type Rgb } from '../shared/Kit';

const [W, H] = [32, 23];
const COLOURS: Rgb[] = [[16, 16, 38], rgb(INK.live), rgb(INK.wall)];
const DOORS = [1, 2, 3, 4, 5, 6, 7];
const CROWDS = [{ value: 0, label: 'Calm' }, { value: 0.3, label: 'Pushing' }, { value: 0.6, label: 'Shoving' }];

export function EmptyTheRoom() {
  const [door, setDoor] = useState(2);
  const [people, setPeople] = useState(220);
  const [push, setPush] = useState(0.3);
  const [pillar, setPillar] = useState(false);
  const [again, setAgain] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [door, people, push, pillar, again].join();
  const make = () => ({ tag, room: newRoom(W, H, door, people, { push, pillar, seed: again + 1 }) });
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const room = held.current.room;
  const inside = peopleIn(room);
  useStepper(8, running && inside > 0, box, () => { if (peopleIn(room)) stepRoom(room); }, redraw, 4);
  // Average times for every door, with and without the pillar.
  const key = [people, push].join();
  const runs = useRef<{ key: string; done: number; plain: number[]; post: number[] }>({ key: '', done: 0, plain: [], post: [] });
  if (runs.current.key !== key) runs.current = { key, done: 0, plain: DOORS.map(() => 0), post: DOORS.map(() => 0) };
  const t = runs.current;
  const REPEATS = 12;
  useSimLoop(
    () => {
      const until = performance.now() + 8;
      while (t.done < REPEATS * DOORS.length && performance.now() < until) {
        const i = t.done % DOORS.length;
        const seed = 100 + Math.floor(t.done / DOORS.length);
        t.plain[i] += emptying(newRoom(W, H, DOORS[i], people, { push, seed })) ?? 5000;
        t.post[i] += emptying(newRoom(W, H, DOORS[i], people, { push, seed, pillar: true })) ?? 5000;
        t.done++;
      }
      redraw();
    },
    t.done < REPEATS * DOORS.length,
    box,
  );
  const n = Math.floor(t.done / DOORS.length);
  const mean = (list: number[]) => (n ? DOORS.map((d, i): [number, number] => [d, list[i] / (n + (i < t.done % DOORS.length ? 1 : 0))]) : []);
  const [plain, post] = [mean(t.plain), mean(t.post)];
  const here = plain[door - 1]?.[1];
  const other = post[door - 1]?.[1];
  /** Share of the time that a door one place wider saves. */
  const gain = t.done >= DOORS.length * 3 && here ? (door < 7 ? 1 - plain[door][1] / here : 0) : null;
  const high = Math.max(100, ...plain.map((q) => q[1]), ...post.map((q) => q[1])) * 1.1;
  return (
    <DemoFrame>
      <CellBoard width={W} height={H} read={() => room.cells} colours={COLOURS} redraw={[tick, tag].join()} label="A room full of people with a door on the side" boxRef={box} />
      <Chart label="Steps until the room is empty, against the width of the door" redraw={[tick, key].join()} x={[0.5, 7.5]} y={[0, high]} height={210} xName="width of the door" yName="steps to empty the room" series={[{ points: plain, colour: INK.live, width: 2.5 }, { points: post, colour: INK.other, width: 2, dash: [6, 4] }]} mark={{ x: door }} />
      <DemoControls>
        <Legend>
          <Swatch colour={INK.live}>person</Swatch>
          <Swatch colour={INK.wall}>wall or pillar</Swatch>
          <Key colour={INK.live}>without a pillar</Key>
          <Key colour={INK.other} dashed>with a pillar near the door</Key>
        </Legend>
        <PlayButtons running={running && inside > 0} onToggle={() => { if (!inside) { setAgain(again + 1); setRunning(true); } else setRunning(!running); }}>
          <ActionButton onClick={() => { setAgain(again + 1); setRunning(true); }}>Fill the room again</ActionButton>
          <ToggleButton pressed={pillar} onPressedChange={setPillar}>Pillar near the door</ToggleButton>
        </PlayButtons>
        <OptionGroup aria-label="The crowd" value={push} onValueChange={setPush} options={CROWDS} />
        <LabeledSlider label="Width of the door" min={1} max={7} value={door} onValueChange={setDoor} />
        <LabeledSlider label="People" min={10} max={400} step={10} value={people} onValueChange={setPeople} />
        <Stats>
          <DemoStat value={count(inside)} label="still inside" />
          <DemoStat value={count(room.step)} label="steps so far" />
          <DemoStat value={here ? count(Math.round(here)) : '–'} label="steps on average, no pillar" />
          <DemoStat value={other ? count(Math.round(other)) : '–'} label="with a pillar" />
        </Stats>
        <DemoCallout>
          {push === 0 ? 'Nobody loses time in quarrels.' : `When several people want the same place, a quarrel blocks it in ${share(push)} of cases. The more they shove, the longer everybody waits.`}{' '}
          {gain === null ? '' : door === 7 ? 'This is the widest door you can have here.' : gain >= 0.05 ? `One more place in the door would save about ${share(gain)} of the time.` : 'A wider door would hardly help, because people first have to walk there.'}
          {pillar && here && other ? ` The pillar ${Math.abs(other - here) < 0.05 * here ? 'makes no clear difference' : other < here ? 'helps a little' : 'costs a little time'} in this model.` : ''}
        </DemoCallout>
        <DemoNote>{n ? `Averages of ${several(n, 'room')} per point.` : 'The first rooms are still being timed.'} Some experiments and other models have found that an obstacle near an exit can speed people up; this simple rule does not show it, and it is no guide to the safety of a real building.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
