'use client';

import React, { useMemo, useRef, useState } from 'react';
import { burnOut, shapeKey } from '@/lib/cellular-automata/census';
import { sortOut } from '@/lib/cellular-automata/gliders';
import { fingerprint } from '@/lib/cellular-automata/universe';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, INK, Legend, PlayButtons, Swatch, count, useStepper, useStill, useTick } from '../shared/Kit';
import { LifeView, cameraFor } from '../shared/LifeView';

type Cell = [number, number];
type Fate = 'dies' | 'still' | 'blinks' | 'flies' | 'long';
interface Start {
  cells: Cell[];
  fate: Fate;
  /** Generation from which it only repeats or flies away. */
  settles: number;
  left: number;
}
/** Every way to fill a 3 × 3 square, counting turned, mirrored and shifted copies once, with what becomes of it. */
function everyStart(): Start[] {
  const seen = new Set<string>();
  const out: Start[] = [];
  for (let k = 1; k < 512; k++) {
    const cells: Cell[] = [];
    for (let i = 0; i < 9; i++) if ((k >> i) & 1) cells.push([i % 3, Math.floor(i / 3)]);
    const key = shapeKey(cells);
    if (seen.has(key)) continue;
    seen.add(key);
    // Small ones are followed one generation at a time until a position comes back.
    const life = new Tiles(cells);
    const past = [fingerprint(life.cells())];
    let settles = -1;
    let period = 0;
    while (life.generation < 60 && settles < 0) {
      life.step(1);
      const now = fingerprint(life.cells());
      const back = past.indexOf(now);
      if (back >= 0) {
        settles = back;
        period = life.generation - back;
      }
      past.push(now);
    }
    if (settles >= 0) {
      out.push({ cells, settles, left: life.population, fate: !life.population ? 'dies' : period === 1 ? 'still' : 'blinks' });
      continue;
    }
    const ash = burnOut(cells, 3000);
    const { rest } = sortOut(ash.life.cells());
    out.push({ cells, settles: ash.settled ?? 3000, left: ash.life.population, fate: rest.length || ash.life.population > 5 ? 'long' : 'flies' });
  }
  return out.sort((a, b) => a.settles - b.settles || a.cells.length - b.cells.length);
}
const FATES: Record<Fate, { colour: string; name: string }> = {
  dies: { colour: '#64748b', name: 'dies out' },
  still: { colour: INK.live, name: 'becomes still' },
  blinks: { colour: INK.other, name: 'ends up blinking' },
  flies: { colour: INK.fourth, name: 'is a glider' },
  long: { colour: INK.warn, name: 'takes longer than 60' },
};

export function TinyStarts() {
  const all = useMemo(everyStart, []);
  const [pick, setPick] = useState(all.length - 1);
  const s = all[pick];
  const life = useRef<{ of: Start; l: Tiles } | null>(null);
  if (life.current?.of !== s) life.current = { of: s, l: new Tiles(s.cells) };
  const l = life.current.l;
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState({ x: 1.5, y: 1.5, zoom: 14 });
  const speed = s.settles > 60 ? 45 : 5;
  const over = l.generation >= s.settles + 24;
  useStepper(speed, running && !over, box, () => l.step(1), () => {
    const want = cameraFor(l.bounds(), box.current?.clientWidth || 500, 260, 1.3);
    if (want.zoom < camera.zoom) setCamera(want);
    redraw();
  }, 4);
  const choose = (i: number) => {
    if (i === pick) life.current = { of: s, l: new Tiles(s.cells) };
    setPick(i);
    setCamera({ x: 1.5, y: 1.5, zoom: 14 });
    setRunning(true);
    redraw();
  };
  const tally = Object.fromEntries(Object.keys(FATES).map((f) => [f, all.filter((x) => x.fate === f).length])) as Record<Fate, number>;
  return (
    <DemoFrame>
      <LifeView read={() => l} camera={camera} onCamera={setCamera} redraw={[tick, pick].join()} boxRef={box} height={260} label="The chosen start running on an unlimited plane" />
      <DemoControls>
        <div className="grid grid-cols-8 gap-1 sm:grid-cols-12 lg:grid-cols-[repeat(17,minmax(0,1fr))]" role="group" aria-label="Every start that fits in three by three cells">
          {all.map((x, i) => (
            <button key={i} type="button" onClick={() => choose(i)} aria-pressed={i === pick} aria-label={`Start with ${x.cells.length} cells that ${FATES[x.fate].name}`} className={`rounded border p-0.5 ${i === pick ? 'border-white ring-2 ring-primary' : 'border-white/10'}`} style={{ background: '#0a0a1a' }}>
              <svg viewBox="-0.3 -0.3 3.6 3.6" className="block w-full" aria-hidden>
                {x.cells.map(([a, b]) => <rect key={`${a},${b}`} x={a + 0.06} y={b + 0.06} width={0.88} height={0.88} fill={FATES[x.fate].colour} />)}
              </svg>
            </button>
          ))}
        </div>
        <Legend>{(Object.keys(FATES) as Fate[]).map((f) => <Swatch key={f} colour={FATES[f].colour}>{FATES[f].name} ({tally[f]})</Swatch>)}</Legend>
        <PlayButtons running={running && !over} onToggle={() => (over ? choose(pick) : setRunning(!running))} onReset={() => choose(pick)} resetLabel="Start again" />
        <DemoCallout>
          Generation {count(l.generation)}, with {count(l.population)} live {l.population === 1 ? 'cell' : 'cells'}. This start{' '}
          {s.fate === 'dies' ? `dies out after ${s.settles} ${s.settles === 1 ? 'generation' : 'generations'}` : s.fate === 'flies' ? 'is a glider, or turns into one, and flies on for ever' : s.fate === 'long' ? `needs about ${count(s.settles)} generations before nothing new happens` : s.settles === 0 ? (s.fate === 'still' ? 'never changes' : 'repeats from the beginning') : `${s.fate === 'still' ? 'freezes' : 'starts to repeat'} after ${s.settles} ${s.settles === 1 ? 'generation' : 'generations'}`}
          . The tiles are in order of how long that takes, and their shapes give little hint of it.
        </DemoCallout>
        <DemoNote>All {all.length} different ways to fill a 3 × 3 square, counting turned, mirrored and shifted copies once and leaving out the empty one, each run by this page on an unlimited plane. Times above 60 are right to within 12 generations.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
