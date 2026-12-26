'use client';

import React, { useMemo, useRef, useState } from 'react';
import { soup } from '@/lib/cellular-automata/census';
import { Hashlife } from '@/lib/cellular-automata/hashlife';
import { PARTS } from '@/lib/cellular-automata/parts';
import { LONG_LIVED } from '@/lib/cellular-automata/patterns';
import { readPattern } from '@/lib/cellular-automata/rle';
import { LIFE, parseRule, type LifeRule } from '@/lib/cellular-automata/rules';
import { Tiles } from '@/lib/cellular-automata/tiles';
import type { Cells } from '@/lib/cellular-automata/rle';
import { Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, Key, Legend, OptionGroup, PlayButtons, count, useSimLoop, useTick } from '../shared/Kit';

const FIELDS = {
  gun: { name: 'Glider gun', rule: LIFE, cells: () => readPattern(PARTS.gosper.rle).cells },
  acorn: { name: 'Acorn', rule: LIFE, cells: () => readPattern(LONG_LIVED[1].rle).cells },
  soup: { name: 'Random patch', rule: LIFE, cells: () => soup(200, 3) },
  wild: { name: 'A rule that never calms down', rule: parseRule('B2/S') as LifeRule, cells: () => soup(12, 3) },
} satisfies Record<string, { name: string; rule: LifeRule; cells: () => Cells }>;
type Id = keyof typeof FIELDS;
const LAST = 40;
const TIME = 6000;

export function TwoPrograms() {
  const [id, setId] = useState<Id>('gun');
  const [running, setRunning] = useState(true);
  const [round, setRound] = useState(0);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const make = () => ({ of: `${id} ${round}`, plain: new Tiles(FIELDS[id].cells(), FIELDS[id].rule), clever: new Hashlife(FIELDS[id].cells(), FIELDS[id].rule), a: [] as [number, number][], b: [] as [number, number][], ta: 0, tb: 0, ga: 0, j: 0, full: false });
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.of !== `${id} ${round}`) held.current = make();
  const r = held.current;
  const cleverDone = r.full || r.j > LAST || r.tb > TIME;
  const plainDone = r.ta > TIME;
  const done = cleverDone && plainDone;
  useSimLoop(
    () => {
      if (!plainDone) {
        const from = performance.now();
        let next = r.a.length ? r.a[r.a.length - 1][1] * 1.15 : 1;
        while (performance.now() < from + 6) {
          r.plain.step(1);
          r.ga++;
          if (r.ga >= next) {
            r.a.push([Math.max(0.05, r.ta + performance.now() - from), r.ga]);
            next = r.ga * 1.15;
          }
        }
        r.ta += performance.now() - from;
      }
      if (!cleverDone) {
        const until = performance.now() + 6;
        while (performance.now() < until && r.j <= LAST) {
          const from = performance.now();
          const p = r.clever.advance(r.j, until - from);
          r.tb += performance.now() - from;
          if (p === 'full') {
            r.full = true;
            break;
          }
          if (p !== 'done') break;
          r.b.push([Math.max(0.05, r.tb), r.clever.generation]);
          r.j++;
        }
      }
      redraw();
    },
    running && !done,
    box,
  );
  const gb = r.clever.generation;
  const ahead = gb > r.ga ? 'Hashlife' : 'the plain program';
  return (
    <DemoFrame>
      <div ref={box}>
        <Chart label="Generation reached against computing time for two programs" redraw={tick} logX logY x={[0.05, 1e4]} y={[1, 1e13]} height={320} xName="computing time, milliseconds" yName="generation reached" series={[{ points: r.a, colour: INK.other, width: 3, dash: [7, 4] }, { points: r.b, colour: INK.live, width: 3 }]} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.live}>Hashlife, remembers squares</Key>
          <Key colour={INK.other} dashed>Plain, works out every busy cell</Key>
        </Legend>
        <OptionGroup aria-label="Pattern" value={id} onValueChange={(v) => { setId(v); setRunning(true); }} options={(Object.keys(FIELDS) as Id[]).map((k) => ({ value: k, label: FIELDS[k].name }))} />
        <PlayButtons running={running && !done} onToggle={() => { if (done) { setRound(round + 1); setRunning(true); } else setRunning(!running); }} />
        <DemoCallout>
          The plain program is at generation {count(r.ga)}, Hashlife at {count(gb)}{gb === r.ga ? '.' : `. So ${ahead} is ahead.`}{' '}
          {r.full
            ? 'Hashlife has filled its memory and stopped. This pattern hardly ever repeats itself, so there is nothing worth remembering.'
            : r.j > LAST
              ? 'Hashlife has finished: each doubling of its stride cost it hardly anything.'
              : done
                ? 'Both have used up their time.'
                : 'Both get the same amount of time.'}
        </DemoCallout>
        <DemoNote>These are measurements from your own device, taken now, so they vary a little. “A rule that never calms down” is B2/S, called Seeds: a cell is born with exactly two live neighbours and always dies at once. Hashlife may use about {count(Math.round(r.clever.maxNodes / 1e6))} million squares, and each program about six seconds.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
