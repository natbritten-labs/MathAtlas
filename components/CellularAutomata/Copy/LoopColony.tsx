'use client';

import React, { useMemo, useRef, useState } from 'react';
import { bodies, erase, newColony, sprinkle, stepColony } from '@/lib/cellular-automata/loops';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, GROUND, LabeledSlider, Legend, OptionGroup, PlayButtons, Stats, Swatch, count, rgb, several, useStepper, useStill, useTick, useWide, type Rgb } from '../shared/Kit';

const HEX = ['', '#94a3b8', '#334155', '#fb7185', '#2dd4bf', '#a78bfa', '#38bdf8', '#fbbf24', '#e2e8f0'];
const COLOURS: Rgb[] = HEX.map((h) => (h ? rgb(h) : GROUND));
const KINDS = {
  langton: { name: 'Langton’s loop, 1984', copy: 151 },
  evoloop: { name: 'Evoloop, 1999', copy: 0 },
};
type Kind = keyof typeof KINDS;

export function LoopColony() {
  const wide = useWide();
  const [w, h] = wide ? [200, 110] : [110, 110];
  const [kind, setKind] = useState<Kind>('langton');
  const [again, setAgain] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(60);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [kind, again, w].join();
  const make = () => ({ tag, c: newColony(kind, w, h), hurt: 0, seed: 1 });
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  useStepper(speed, running, box, () => stepColony(r.c), redraw, 60);
  const all = bodies(r.c);
  const loops = all.filter((b) => b.cells >= 20);
  const alive = loops.filter((b) => b.alive);
  const sizes = alive.map((b) => b.cells).sort((a, b) => a - b);
  const g = r.c.generation;
  const wrong = kind === 'langton' ? 'Langton’s rule has no way of dealing with damage, so a hurt loop may freeze or fill up with rubbish.' : 'Evoloop clears away what is damaged, so the colony usually recovers.';
  return (
    <DemoFrame>
      <CellBoard width={w} height={h} read={() => r.c.cells} colours={COLOURS} redraw={[tick, tag].join()} label="A colony of loops that copy themselves. Draw to rub cells out." boxRef={box} onPaint={(x, y) => { erase(r.c, x - 2, y - 2, 5); r.hurt++; redraw(); }} />
      <DemoControls>
        <Legend>
          <Swatch colour={HEX[2]}>sheath</Swatch>
          <Swatch colour={HEX[1]}>core</Swatch>
          <Swatch colour={HEX[7]}>signal “go on”</Swatch>
          <Swatch colour={HEX[4]}>signal “turn”</Swatch>
        </Legend>
        <OptionGroup aria-label="Kind of loop" value={kind} onValueChange={setKind} options={(Object.keys(KINDS) as Kind[]).map((k) => ({ value: k, label: KINDS[k].name }))} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setAgain(again + 1)} resetLabel="Start again">
          <ActionButton onClick={() => { const n = kind === 'langton' ? 151 : 1000; for (let k = 0; k < n; k++) stepColony(r.c); redraw(); }}>{kind === 'langton' ? 'Skip one copy' : 'Skip 1,000 steps'}</ActionButton>
          <ActionButton onClick={() => { sprinkle(r.c, 10, g + r.seed++); r.hurt++; redraw(); }}>Ten random errors</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Steps a second" min={5} max={1500} step={5} value={speed} displayValue={count(speed)} onValueChange={setSpeed} />
        <Stats>
          <DemoStat value={count(g)} label="steps" />
          <DemoStat value={count(alive.length)} label="separate bodies with signals" />
          <DemoStat value={count(loops.length - alive.length)} label="empty shells" />
          <DemoStat value={sizes.length ? count(sizes[sizes.length >> 1]) : '–'} label="cells in a typical body" />
        </Stats>
        <DemoCallout>
          {!alive.length
            ? 'No signals are left. The colony is dead.'
            : r.hurt
              ? `You have interfered ${several(r.hurt, 'time')}. ${wrong}`
              : kind === 'langton'
                ? g < 151
                  ? 'The signals run round the loop and drive the arm forward. After four turns the arm closes, and the new loop gets its own copy of the signals.'
                  : loops.length === alive.length
                    ? 'There are several loops now, and each sends out arms of its own. So far all of them are running.'
                    : 'Loops in the crowd find no room for another arm, lose their signals and stay behind as empty shells. Only the rim goes on growing, a little like a coral.'
                : g < 2000
                  ? 'These loops can also dissolve. When two collide, the wreck is cleared away, and sometimes a loop of another size comes out of it.'
                  : 'Collisions produce variants, and small loops copy themselves faster. In the long run they tend to take over. Nobody wrote that aim into the rule.'}
        </DemoCallout>
        <DemoNote>Draw on the board to rub out a patch. Opposite edges are joined. Bodies that touch are counted as one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
