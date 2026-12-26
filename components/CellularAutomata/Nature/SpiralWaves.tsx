'use client';

import React, { useMemo, useRef, useState } from 'react';
import { brokenWave, litCells, newSheet, stepSheet } from '@/lib/cellular-automata/media';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, LabeledSlider, Legend, OptionGroup, PlayButtons, Swatch, rgb, useStepper, useStill, useTick, useWide } from '../shared/Kit';

const [LIT, REST, WALL, LATE] = [rgb(INK.live), rgb('#0284c7'), rgb(INK.wall), GROUND];
type Tool = 'poke' | 'wall' | 'clear';

export function SpiralWaves() {
  const wide = useWide();
  const [w, h] = wide ? [190, 110] : [110, 110];
  const [tired, setTired] = useState(7);
  const [need, setNeed] = useState(2);
  const [tool, setTool] = useState<Tool>('poke');
  const [again, setAgain] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = `${w} ${again}`;
  const make = () => {
    const s = newSheet(w, h, { lit: 3, tired: 7, need: 2, reach: 2.3 });
    brokenWave(s);
    // The picture opens when the loose end has had time to curl.
    for (let k = 0; k < 60; k++) stepSheet(s);
    return { tag, s };
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const s = held.current.s;
  s.need = need;
  useStepper(20, running, box, () => stepSheet(s), redraw, 3);
  const lit = litCells(s);
  const set = (t: number) => {
    // A cell past the new end of its recovery is rested.
    for (let i = 0; i < s.cells.length; i++) if (s.cells[i] !== 255 && s.cells[i] > s.lit + t) s.cells[i] = 0;
    s.tired = t;
    setTired(t);
  };
  if (s.tired !== tired) s.tired = tired;
  return (
    <DemoFrame>
      <CellBoard
        width={w}
        height={h}
        read={() => s.cells}
        colours={(v, data, at) => {
          const f = v > s.lit ? 1 - (v - s.lit) / (s.tired + 1) : 0;
          for (let k = 0; k < 3; k++) data[at + k] = v === 255 ? WALL[k] : v === 0 ? LATE[k] : v <= s.lit ? LIT[k] : LATE[k] + (REST[k] - LATE[k]) * f;
        }}
        redraw={[tick, tag].join()}
        label="Waves on an excitable sheet. Draw to start waves or build walls."
        boxRef={box}
        onPaint={(x, y, start) => {
          const r = tool === 'poke' ? 2 : 1;
          if (tool === 'poke' && !start) return;
          for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
            const [a, b] = [x + i, y + j];
            if (a < 0 || b < 0 || a >= w || b >= h) continue;
            const at = b * w + a;
            if (tool === 'poke') { if (s.cells[at] !== 255) s.cells[at] = 1; }
            else s.cells[at] = tool === 'wall' ? 255 : 0;
          }
          redraw();
        }}
      />
      <DemoControls>
        <Legend>
          <Swatch colour={INK.live}>excited</Swatch>
          <Swatch colour="#0284c7">recovering</Swatch>
          <Swatch colour="#101026">rested, ready to fire</Swatch>
          <Swatch colour={INK.wall}>wall</Swatch>
        </Legend>
        <OptionGroup aria-label="Drawing does this" value={tool} onValueChange={setTool} options={[{ value: 'poke', label: 'Tap to excite' }, { value: 'wall', label: 'Draw a wall' }, { value: 'clear', label: 'Calm cells' }]} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setAgain(again + 1)} resetLabel="Broken wave">
          <ActionButton onClick={() => { for (let i = 0; i < s.cells.length; i++) if (s.cells[i] !== 255) s.cells[i] = 0; redraw(); }}>Calm all</ActionButton>
          <ActionButton onClick={() => {
            const r = mulberry(again + tick + 5);
            for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) {
              const v = Math.floor(r() * (s.lit + s.tired + 1));
              for (let j = y; j < Math.min(h, y + 6); j++) for (let i = x; i < Math.min(w, x + 6); i++) if (s.cells[j * w + i] !== 255) s.cells[j * w + i] = v;
            }
            redraw();
          }}>Shake it up</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Steps needed to recover" min={2} max={20} value={tired} onValueChange={set} />
        <LabeledSlider label="Excited neighbours needed to fire" min={1} max={8} value={need} onValueChange={setNeed} />
        <DemoCallout>
          {lit === 0
            ? 'All is quiet, and it stays that way until something excites a cell.'
            : need >= 6
              ? 'The cells are hard to excite, so wave ends shrink back and many waves die out.'
              : `Two waves that meet destroy each other, since behind each of them the cells are still recovering. A wave with a loose end winds into a spiral, and the spiral keeps sending out waves on its own. ${tired >= 14 ? 'With so long a recovery the arms are far apart.' : ''}`}
        </DemoCallout>
        <DemoNote>A cell rests until enough cells within a distance of about two are excited. Then it is excited for {s.lit} steps and recovers for {tired}. Beyond the edge nothing is ever excited.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
