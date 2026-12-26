'use client';

import React, { useMemo, useRef, useState } from 'react';
import { BOARD, difference, stepTissue, wound } from '@/lib/cellular-automata/nca';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, Key, Legend, OptionGroup, PlayButtons, count, share, useStepper, useStill, useTick } from '../shared/Kit';
import { drawingOf, likeness, paintTissue, seedling, weightsOf, type Training } from './tissue';

const KINDS: { id: Training; name: string; says: string; colour: string }[] = [
  { id: 'grow', name: 'Grow', says: 'judged once, soon after it had grown', colour: INK.warn },
  { id: 'keep', name: 'Keep', says: 'also started from grown pictures', colour: INK.other },
  { id: 'heal', name: 'Heal', says: 'also started from torn pictures', colour: INK.live },
];
const LAST = 1200;

export function ThreeTrainings() {
  const [again, setAgain] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [pace, setPace] = useState<20 | 60>(20);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const picture = drawingOf('heal');
  const make = () => {
    const r = { again, all: KINDS.map((k, i) => ({ id: k.id, t: seedling(), random: mulberry(again * 10 + i + 5), seen: [] as [number, number][] })), step: 0, wounds: [] as number[] };
    // Begin a little way in: the first cell alone is dark on dark.
    for (let k = 0; k < (still ? 90 : 30); k++) advance(r);
    return r;
  };
  const advance = (r: { all: { id: Training; t: ReturnType<typeof seedling>; random: () => number; seen: [number, number][] }[]; step: number }) => {
    for (const a of r.all) {
      if (r.step % 10 === 0) a.seen.push([r.step, likeness(difference(a.t, picture), picture)]);
      stepTissue(a.t, weightsOf(a.id), a.random);
    }
    r.step++;
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.again !== again) held.current = make();
  const r = held.current;
  const over = r.step >= LAST;
  useStepper(pace, running && !over, box, () => { if (r.step < LAST) advance(r); }, redraw, 3);
  const now = r.all.map((a) => likeness(difference(a.t, picture), picture));
  return (
    <DemoFrame>
      <div ref={box} className="grid grid-cols-3 gap-2 p-3" style={{ background: INK.background }}>
        {KINDS.map((k, i) => (
          <div key={k.id} className="min-w-0">
            <p className="text-sm font-medium" style={{ color: k.colour }}>{k.name}</p>
            <CellBoard width={BOARD} height={BOARD} read={() => r.all[i].t.cells} colours={paintTissue(r.all[i].t)} redraw={[tick, again].join()} label={`Butterfly trained to ${k.name.toLowerCase()}`} />
            <p className="mt-1 text-xs text-muted-foreground">{k.says}</p>
          </div>
        ))}
      </div>
      <Chart label="How close each picture is to the drawing" redraw={[tick, again].join()} x={[0, LAST]} y={[0, 1.05]} height={220} xName="steps" yName="closeness to the drawing" series={r.all.map((a, i) => ({ points: a.seen, colour: KINDS[i].colour, width: 2.5, dash: i === 0 ? [7, 4] : i === 1 ? [2, 4] : undefined }))} mark={{ x: 95, says: 'judged by here' }} />
      <DemoControls>
        <Legend>{KINDS.map((k, i) => <Key key={k.id} colour={k.colour} dashed={i < 2}>{k.name}</Key>)}</Legend>
        <PlayButtons running={running && !over} onToggle={() => { if (over) { setAgain(again + 1); setRunning(true); } else setRunning(!running); }} onReset={() => { setAgain(again + 1); setRunning(true); }} resetLabel="Grow again">
          <ActionButton onClick={() => { for (const a of r.all) wound(a.t, 15, 16, 8); r.wounds.push(r.step); redraw(); }}>Tear a wing off all three</ActionButton>
        </PlayButtons>
        <OptionGroup aria-label="Pace" value={pace} onValueChange={setPace} options={[{ value: 20, label: '20 steps a second' }, { value: 60, label: 'Up to 60' }]} />
        <DemoCallout>
          {r.step < 100
            ? 'Up to here there is little to choose between them. All three were trained to reach the drawing within 64 to 95 steps.'
            : now[0] > 0.8
              ? 'The first one was never asked to stop. Watch it as the steps go by.'
              : !r.wounds.length
                ? 'The first has fallen apart. It was rewarded for the picture at one moment, and nobody told it what to do afterwards. Now tear a wing off.'
                : r.step - r.wounds[r.wounds.length - 1] < 100
                  ? 'The wing is growing back, more or less.'
                  : `Closeness now: ${now.map((v, i) => `${KINDS[i].name.toLowerCase()} ${share(v)}`).join(', ')}. ${now[2] > now[1] + 0.02 ? '“Keep” was never shown a wound. It mends a good part all the same, but a scar stays. “Heal” had practice.' : '“Keep” was never shown a wound, and still it mends most of it.'}`}
        </DemoCallout>
        <DemoNote>Three networks of the same form, trained by us on the same drawing. They differ only in what the training started from. Step {count(r.step)} of {count(LAST)}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
