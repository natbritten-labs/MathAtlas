'use client';

import React, { useMemo, useRef, useState } from 'react';
import { BOARD, difference, plantSeed, stepTissue, wound } from '@/lib/cellular-automata/nca';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, OptionGroup, PlayButtons, Stats, count, share, useStepper, useStill, useTick } from '../shared/Kit';
import { drawingOf, likeness, liveCells, paintTissue, seedling, weightsOf } from './tissue';

type Shape = 'heal' | 'tree';

export function GrowAndHeal() {
  const [shape, setShape] = useState<Shape>('tree');
  const [tool, setTool] = useState<'tear' | 'plant'>('tear');
  const [again, setAgain] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(20);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [shape, again].join();
  const make = () => {
    const t = { tag, t: seedling(), random: mulberry(again + 3), wounds: 0, since: 0 };
    // With reduced motion the picture is shown grown.
    if (still) for (let k = 0; k < 200; k++) stepTissue(t.t, weightsOf(shape), t.random);
    return t;
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  useStepper(speed, running, box, () => stepTissue(r.t, weightsOf(shape), r.random), redraw, 6);
  const picture = drawingOf(shape);
  const like = likeness(difference(r.t, picture), picture);
  const live = liveCells(r.t);
  const tear = (x: number, y: number, size: number) => {
    wound(r.t, x, y, size);
    r.since = r.t.step;
    redraw();
  };
  return (
    <DemoFrame>
      <div className="mx-auto w-full max-w-[520px]">
        <CellBoard width={BOARD} height={BOARD} read={() => r.t.cells} colours={paintTissue(r.t)} redraw={[tick, tag].join()} label={`A ${shape === 'tree' ? 'tree' : 'butterfly'} grown from one cell. Draw to tear it.`} boxRef={box} overlay={(ctx, s) => {
          // The first cell is dark on dark, so it gets a ring until it has divided a few times.
          if (r.t.step >= 14 || live === 0) return;
          ctx.strokeStyle = INK.live;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc((BOARD / 2 + 0.5) * s, (BOARD / 2 + 0.5) * s, s * (2 + r.t.step / 4), 0, 7);
          ctx.stroke();
        }} onPaint={(x, y, start) => {
          if (tool === 'plant') {
            if (start) plantSeed(r.t, x, y);
            redraw();
            return;
          }
          if (start) r.wounds++;
          tear(x, y, 3.2);
        }} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Picture" value={shape} onValueChange={setShape} options={[{ value: 'tree', label: 'Tree' }, { value: 'heal', label: 'Butterfly' }]} />
        <OptionGroup aria-label="Tapping the picture does this" value={tool} onValueChange={setTool} options={[{ value: 'tear', label: 'Tear cells out' }, { value: 'plant', label: 'Plant another cell' }]} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setAgain(again + 1)} resetLabel="Grow from one cell">
          <ActionButton onClick={() => { r.wounds++; tear(14, 17, 8); }}>Bite out a large piece</ActionButton>
          <ActionButton onClick={() => { r.t.cells.fill(0); r.wounds++; redraw(); }}>Kill every cell</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Steps a second" min={2} max={80} value={speed} onValueChange={setSpeed} />
        <Stats>
          <DemoStat value={count(r.t.step)} label="steps" />
          <DemoStat value={count(live)} label="living cells" />
          <DemoStat value={share(like)} label="of the way to the drawing" />
          <DemoStat value={count(r.wounds)} label="times you hurt it" />
        </Stats>
        <DemoCallout>
          {live === 0
            ? 'Every cell is dead. No cell is left to remember the picture, so nothing grows back. Plant a cell, or start again.'
            : r.wounds && r.t.step - r.since < 60
              ? 'The cells at the wound find that something is missing and grow into the gap.'
              : r.wounds && like > 0.85
                ? 'It has healed. No cell has seen the picture, and none knows where it is. Each knows only what its neighbours tell it.'
                : r.wounds
                  ? 'It is still mending, or it has settled into a shape that is not quite the drawing. Large wounds can leave a mark.'
                  : r.t.step < 90
                    ? 'One cell divides into a shape. All cells follow the same rule, and none is in charge.'
                    : 'The picture is grown and holds still. Tear a hole in it.'}
        </DemoCallout>
        <DemoNote>A board of 48 × 48 cells, dead beyond the edge. At every step each cell takes its turn with a chance of one half, so there is no common clock. The rule has 4,160 numbers, set by training on our own drawing.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
