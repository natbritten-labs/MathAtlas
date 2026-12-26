'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Hashlife } from '@/lib/cellular-automata/hashlife';
import { GROWERS, LONG_LIVED } from '@/lib/cellular-automata/patterns';
import { PARTS } from '@/lib/cellular-automata/parts';
import { readPattern } from '@/lib/cellular-automata/rle';
import { Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, Key, Legend, OptionGroup, PlayButtons, count, useSimLoop, useTick } from '../shared/Kit';
import { LifeView, cameraFor, type Camera } from '../shared/LifeView';

const RUNNERS = [
  { id: 'twenty', name: 'Twenty cells', rle: GROWERS[3].rle, colour: INK.warn, says: 'It keeps sending out new builders, and each of them builds for ever. In the long run doubling the time multiplies the cells by four, which is as fast as anything can grow on a plane.' },
  { id: 'ten', name: 'Ten cells', rle: GROWERS[0].rle, colour: INK.live, says: 'One engine that leaves blocks behind it: twice the time gives twice the cells.' },
  { id: 'gun', name: 'Glider gun', rle: PARTS.gosper.rle, colour: INK.other, says: 'One new glider every 30 generations, so the count climbs along a straight line.' },
  { id: 'acorn', name: 'Acorn', rle: LONG_LIVED[1].rle, colour: INK.third, says: 'It looks like a winner at first. After 5,206 generations it is burnt out, and stays at 633 cells.' },
] as const;
const LAST = 20;

export function GrowthRace() {
  const first = useMemo(() => RUNNERS.map((r) => ({ life: new Hashlife(readPattern(r.rle).cells), seen: [[1, readPattern(r.rle).cells.length]] as [number, number][], full: false })), []);
  const all = useRef(first);
  const [pick, setPick] = useState<(typeof RUNNERS)[number]['id']>('twenty');
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const done = all.current.every((r) => r.seen.length > LAST || r.full);
  useSimLoop(
    () => {
      // Each runner goes from one power of two to the next; the one furthest behind moves.
      const next = all.current.filter((r) => !r.full && r.seen.length <= LAST).sort((a, b) => a.seen.length - b.seen.length)[0];
      if (!next) return;
      const k = next.seen.length;
      const p = next.life.advance(k === 1 ? 1 : k - 1, 8);
      if (p === 'full') next.full = true;
      if (p !== 'done') return;
      next.seen.push([2 ** k, next.life.population]);
      redraw();
    },
    running && !done,
    box,
  );
  const i = RUNNERS.findIndex((r) => r.id === pick);
  const r = all.current[i];
  const s = r.seen;
  const [a, b] = [s[Math.max(0, s.length - 2)], s[s.length - 1]];
  return (
    <DemoFrame>
      <LifeView read={() => r.life} camera={camera ?? cameraFor(r.life.bounds(), box.current?.clientWidth || 700, 300)} onCamera={setCamera} redraw={[tick, pick].join()} boxRef={box} height={300} colour={[parseInt(RUNNERS[i].colour.slice(1, 3), 16), parseInt(RUNNERS[i].colour.slice(3, 5), 16), parseInt(RUNNERS[i].colour.slice(5, 7), 16)]} label={`${RUNNERS[i].name} after ${count(r.life.generation)} generations`} />
      <Chart label="Live cells against generations, both on logarithmic scales" redraw={tick} logX logY x={[1, 2 ** LAST]} y={[1, 1e9]} xName="generation" yName="live cells" series={RUNNERS.map((q, k) => ({ points: all.current[k].seen, colour: q.colour, width: q.id === pick ? 3.5 : 1.8 }))} />
      <DemoControls>
        <Legend>{RUNNERS.map((q) => <Key key={q.id} colour={q.colour}>{q.name}</Key>)}</Legend>
        <OptionGroup aria-label="Pattern shown" value={pick} onValueChange={(v) => { setPick(v); setCamera(null); }} options={RUNNERS.map((q) => ({ value: q.id, label: q.name }))} />
        <PlayButtons running={running && !done} onToggle={() => {
          if (done) {
            all.current = RUNNERS.map((q) => ({ life: new Hashlife(readPattern(q.rle).cells), seen: [[1, readPattern(q.rle).cells.length]], full: false }));
            setRunning(true);
            redraw();
          } else setRunning(!running);
        }} />
        <DemoCallout>
          <strong>{RUNNERS[i].name}:</strong> {count(b[1])} live cells after {count(r.life.generation)} generations. {RUNNERS[i].says} {s.length > 3 && `Over the last doubling the count went up by a factor of ${(b[1] / a[1]).toFixed(2)}.`} {r.full && 'The memory was full, so this one stopped early.'}
        </DemoCallout>
        <DemoNote>On these scales a straight climb of slope 1 means steady growth, and slope 2 means growth like the square of the time.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
