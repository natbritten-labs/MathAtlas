'use client';

import React, { useMemo, useRef, useState } from 'react';
import { meet, pair, type Meeting } from '@/lib/cellular-automata/circuits';
import { Tiles } from '@/lib/cellular-automata/tiles';
import { CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, INK, Legend, OptionGroup, PlayButtons, Swatch, count, rgb, useStepper, useStill, useTick } from '../shared/Kit';
import { LifeView } from '../shared/LifeView';

const KINDS: Record<Meeting['kind'], { colour: string; name: string }> = {
  miss: { colour: '#1e293b', name: 'they miss' },
  gone: { colour: '#e2e8f0', name: 'nothing left' },
  still: { colour: INK.live, name: 'debris that settles soon' },
  gliders: { colour: INK.fourth, name: 'only gliders fly off' },
  debris: { colour: INK.warn, name: 'more than 200 generations' },
};
const ORDER = Object.keys(KINDS) as Meeting['kind'][];
const COLOURS = ORDER.map((k) => rgb(KINDS[k].colour));
const LANES = 19;
const TIMES = 45;

export function CollisionMap() {
  const [way, setWay] = useState<'side' | 'head'>('side');
  const headOn = way === 'head';
  const map = useMemo(() => {
    const out: Meeting[] = [];
    for (let a = 0; a < LANES; a++) for (let t = 0; t < TIMES; t++) out.push(meet(headOn, a - (LANES >> 1), t - (TIMES >> 1)));
    return out;
  }, [headOn]);
  const cells = useMemo(() => Uint8Array.from(map, (m) => ORDER.indexOf(m.kind)), [map]);
  const [pick, setPick] = useState(() => 8 * TIMES + 22);
  const [aside, late] = [Math.floor(pick / TIMES) - (LANES >> 1), (pick % TIMES) - (TIMES >> 1)];
  const life = useRef<{ id: string; l: Tiles } | null>(null);
  const id = `${way}${pick}`;
  if (life.current?.id !== id) life.current = { id, l: new Tiles(pair(headOn, aside, late)) };
  const l = life.current.l;
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState({ x: 2, y: 0, zoom: 7 });
  const m = map[pick];
  const end = 170 + (m.settles ?? 200);
  const over = l.generation >= end;
  useStepper(26, running && !over, box, () => l.step(1), redraw, 3);
  const again = () => {
    life.current = null;
    setRunning(true);
    redraw();
  };
  const kinds = ORDER.map((k) => map.filter((x) => x.kind === k).length);
  return (
    <DemoFrame>
      <LifeView read={() => l} camera={camera} onCamera={setCamera} redraw={[tick, id].join()} boxRef={box} height={300} label="The chosen meeting of two gliders" />
      <DemoControls>
        <PlayButtons running={running && !over} onToggle={() => (over ? again() : setRunning(!running))} onReset={again} resetLabel="Start again" />
        <OptionGroup aria-label="How they meet" value={way} onValueChange={(w) => { setWay(w); setRunning(true); }} options={[{ value: 'side', label: 'At right angles' }, { value: 'head', label: 'Head on' }]} />
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Every way to meet. Down: the second glider moves over by one lane. Across: it comes one generation later. Tap a square to run it.</p>
          <CellBoard
            width={TIMES}
            height={LANES}
            read={() => cells}
            colours={COLOURS}
            redraw={id}
            label="Map of all meetings. The arrow keys move over it and Enter runs one."
            onPaint={(x, y) => { setPick(y * TIMES + x); setRunning(true); }}
            overlay={(ctx, cell) => {
              ctx.strokeStyle = '#fff';
              ctx.lineWidth = 3;
              ctx.strokeRect((pick % TIMES) * cell, Math.floor(pick / TIMES) * cell, cell, cell);
              ctx.strokeStyle = '#0a0a1a';
              ctx.lineWidth = 1;
              ctx.strokeRect((pick % TIMES) * cell + 2, Math.floor(pick / TIMES) * cell + 2, cell - 4, cell - 4);
            }}
          />
        </div>
        <Legend>{ORDER.map((k, i) => <Swatch key={k} colour={KINDS[k].colour}>{KINDS[k].name} ({kinds[i]})</Swatch>)}</Legend>
        <DemoCallout>
          {m.kind === 'miss'
            ? 'These two pass without touching.'
            : m.kind === 'gone'
              ? 'Both gliders vanish without a trace. Meetings like this are what makes logic with gliders possible.'
              : m.kind === 'gliders'
                ? `Out ${m.gliders === 1 ? 'comes one glider' : `come ${m.gliders} gliders`} and nothing else.`
                : m.population === 4 && !m.gliders
                  ? 'All that is left is a block, four cells that never change.'
                  : `This leaves ${count(m.population)} live cells${m.gliders ? `, among them ${m.gliders === 1 ? 'a glider' : `${m.gliders} gliders`} on the way out` : ''}${m.settles === null ? ', and it had not settled when this page stopped following it' : `, about ${count(m.settles)} generations after the meeting`}.`}{' '}
          A shift of one lane or one generation usually changes everything.
        </DemoCallout>
        <DemoNote>Life enthusiasts count 71 essentially different collisions of two gliders. Many squares here show the same one, because moving both gliders along together changes nothing.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
