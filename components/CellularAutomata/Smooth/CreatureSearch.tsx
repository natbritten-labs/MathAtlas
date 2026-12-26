'use client';

import React, { useMemo, useRef, useState } from 'react';
import { blob, CREATURE, CREATURE_RULE, cutOut, fateOf, newSmooth, stamp, stepSmooth, type Fate } from '@/lib/cellular-automata/lenia';
import { CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, PlayButtons, Stats, count, share, several, useSimLoop, useTick, useWide } from '../shared/Kit';
import { paintSmooth } from './colours';

const SAY: Record<Fate, string> = { dies: 'fades away', spreads: 'spreads without end', stays: 'stays where it is', swims: 'swims' };
const MOST = 1500;
interface Found {
  trial: number;
  speed: number;
  patch: Float32Array;
}

export function CreatureSearch() {
  const wide = useWide();
  const [w, h] = wide ? [200, 96] : [110, 96];
  const [size, setSize] = useState(35);
  const [running, setRunning] = useState(true);
  const [again, setAgain] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [size, again].join();
  const make = () => ({ tag, tried: 0, fates: { dies: 0, spreads: 0, stays: 0, swims: 0 }, found: [] as Found[], last: new Float32Array(0) as Float32Array, lastFate: 'dies' as Fate });
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  const stage = useRef<{ of: string; world: ReturnType<typeof newSmooth> } | null>(null);
  const over = r.tried >= MOST || r.found.length >= 12;
  useSimLoop(
    () => {
      if (running && !over) {
        const until = performance.now() + 9;
        while (performance.now() < until && r.tried < MOST && r.found.length < 12) {
          const patch = blob(size, 1 + r.tried + again * 10000);
          const f = fateOf(patch, size, CREATURE_RULE);
          r.tried++;
          r.fates[f.fate]++;
          r.last = patch;
          r.lastFate = f.fate;
          if (f.fate === 'swims') r.found.push({ trial: r.tried, speed: f.speed, patch: cutOut(f.world) });
        }
      }
      if (stage.current && stage.current.of === shownKey) for (let k = 0; k < 2; k++) stepSmooth(stage.current.world, CREATURE_RULE);
      redraw();
    },
    (running && !over) || r.found.length > 0,
    box,
  );
  const shown = r.found[pick ?? r.found.length - 1];
  const shownKey = shown ? `${tag}/${shown.trial}/${w}` : '';
  if (shown && stage.current?.of !== shownKey) {
    const world = newSmooth(w, h);
    stamp(world, shown.patch, CREATURE, w / 2, h / 2);
    stage.current = { of: shownKey, world };
  }
  const blank = useMemo(() => newSmooth(w, h), [w, h]);
  return (
    <DemoFrame>
      <CellBoard width={w} height={h} read={() => (shown && stage.current ? stage.current.world.cells : blank.cells)} colours={paintSmooth} smooth redraw={[tick, shownKey].join()} label={shown ? `The swimmer from blob ${shown.trial}` : 'Nothing found yet'} boxRef={box} />
      <DemoControls>
        <p className="text-xs text-muted-foreground">{shown ? `Above: what blob ${count(shown.trial)} turned into. Choose another below.` : 'The first swimmer will appear above.'}</p>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          <div>
            <CellBoard width={size} height={size} read={() => (r.last.length === size * size ? r.last : new Float32Array(size * size))} colours={paintSmooth} smooth redraw={tick} label="The blob being tried" />
            <p className="mt-1 text-xs text-muted-foreground">now</p>
          </div>
          {r.found.map((f, i) => (
            <button key={f.trial} type="button" aria-label={`Show the swimmer from blob ${f.trial}`} aria-pressed={f === shown} onClick={() => setPick(i)} className={`rounded border text-left ${f === shown ? 'border-amber-400' : 'border-transparent'}`}>
              <CellBoard width={CREATURE} height={CREATURE} read={() => f.patch} colours={paintSmooth} smooth redraw={f.trial} label={`Swimmer ${i + 1}`} />
              <span className="mt-1 block text-xs text-muted-foreground">{count(f.trial)}</span>
            </button>
          ))}
        </div>
        <PlayButtons running={running && !over} onToggle={() => { if (over) { setAgain(again + 1); setPick(null); setRunning(true); } else setRunning(!running); }} onReset={() => { setAgain(again + 1); setPick(null); setRunning(true); }} resetLabel="New blobs" />
        <LabeledSlider label="Size of the blobs, in cells" min={16} max={44} value={size} onValueChange={(v) => { setSize(v); setPick(null); setRunning(true); }} />
        <Stats>
          <DemoStat value={count(r.tried)} label="blobs tried" />
          <DemoStat value={count(r.fates.dies)} label="faded away" />
          <DemoStat value={count(r.fates.spreads)} label="spread without end" />
          <DemoStat value={count(r.fates.swims)} label="swim" />
        </Stats>
        <DemoCallout>
          {r.found.length
            ? `${several(r.found.length, 'swimmer')} in ${several(r.tried, 'blob')}, or ${share(r.found.length / r.tried, 1)}. Compare them: they started from different smears, and they all end up as the same shape, turned one way or another.`
            : r.tried < 100
              ? 'Nearly every random blob fades within a few dozen steps.'
              : `None in ${count(r.tried)} tries so far. ${size < 26 ? 'Blobs as small as this hardly ever hold enough matter.' : 'Swimmers are rare. Let it run on.'}`}
        </DemoCallout>
        <DemoNote>Each blob gets a wrapped world of 96 × 96 cells and 300 steps. The latest one {SAY[r.lastFate]}. The search stops at {count(MOST)} blobs or twelve swimmers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
