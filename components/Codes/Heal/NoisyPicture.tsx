'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { COST, PICTURES, PICTURE_SIZE, sendPicture, type Protection } from '@/lib/codes/picture';
import { Board, Caption, Key, Panels, percent, plural } from '../shared/Kit';
import { PaintGrid } from '../shared/PaintGrid';
import { INK } from '../shared/palette';

const NAMES: Record<Protection, string> = { none: 'No protection', three: 'Say it 3 times', five: 'Say it 5 times', hamming: 'Hamming’s code' };

/** A drawing sent through a line that flips bits, and what the receiver makes of it. */
export function NoisyPicture() {
  const [picture, setPicture] = useState<number[]>([...PICTURES.heart]);
  const [flip, setFlip] = useState(8);
  const [how, setHow] = useState<Protection>('three');
  const [seed, setSeed] = useState(3);
  const [drawing, setDrawing] = useState(false);
  const brush = useRef(1);
  const p = flip / 100;
  const plain = useMemo(() => sendPicture(picture, p, 'none', seed), [picture, p, seed]);
  const got = useMemo(() => sendPicture(picture, p, how, seed), [picture, p, how, seed]);
  const wrong = got.picture.filter((b, i) => b !== picture[i]).length;
  const bare = plain.picture.filter((b, i) => b !== picture[i]).length;

  const paint = (cells: number[], first: boolean) => {
    if (first) brush.current = picture[cells[0]] ? 0 : 1;
    setPicture((old) => {
      const next = [...old];
      for (const c of cells) next[c] = brush.current;
      return next;
    });
  };
  const callout =
    how === 'none'
      ? got.flips === 0 ? 'The line flipped nothing this time, so the picture is intact.' : `The line flipped ${plural(got.flips, 'bit')}, and every flip is a wrong square. The receiver has no way to tell a good square from a bad one.`
      : wrong === 0
        ? `The line flipped ${plural(got.flips, 'bit')} and the picture still arrived perfect. The price was sending ${got.sent} bits for a picture of ${picture.length}.`
        : `${plural(wrong, 'square')} came out wrong, against ${bare} with no protection. ${how === 'hamming' ? 'Two or more flips landed in the same group of seven, and the decoder was misled.' : `In ${wrong === 1 ? 'that square' : 'those squares'} most of the copies were flipped, so the vote went the wrong way.`}`;

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div className="space-y-1">
            <Caption>First picture: what you send. Draw on it.</Caption>
            <PaintGrid cols={PICTURE_SIZE} rows={PICTURE_SIZE} max={300} drawing={drawing} onPaint={paint} colour={(i) => (picture[i] ? INK.data : 'rgba(148,163,184,0.10)')} label="The picture to send, 20 by 20 squares." />
          </div>
          <div className="space-y-1">
            <Caption>Second picture: what the receiver decodes</Caption>
            <PaintGrid cols={PICTURE_SIZE} rows={PICTURE_SIZE} max={300} colour={(i) => (got.picture[i] !== picture[i] ? INK.hit : got.picture[i] ? INK.data : 'rgba(148,163,184,0.10)')} label={`The decoded picture, with ${wrong} of ${picture.length} squares wrong.`} />
          </div>
        </Panels>
        <Key items={[[INK.data, 'dark square'], [INK.hit, 'wrong after decoding']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Protection" value={how} onValueChange={setHow} options={(Object.keys(NAMES) as Protection[]).map((v) => ({ value: v, label: NAMES[v] }))} />
        <LabeledSlider label="Chance that the line flips a bit" value={flip} displayValue={`${flip}%`} min={0} max={50} onValueChange={setFlip} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSeed((s) => s + 1)}>Send it again</ActionButton>
          {(Object.keys(PICTURES) as (keyof typeof PICTURES)[]).map((k) => (
            <ActionButton key={k} onClick={() => setPicture([...PICTURES[k]])}>{{ heart: 'Heart', rocket: 'Rocket', message: 'HI' }[k]}</ActionButton>
          ))}
          <ActionButton onClick={() => setPicture(new Array<number>(PICTURE_SIZE ** 2).fill(0))}>Clear</ActionButton>
          <ToggleButton pressed={drawing} onPressedChange={setDrawing} className="pointer-fine:hidden">Draw with a finger</ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${COST[how]}×`} label="bits sent for each bit of picture" />
          <DemoStat value={got.flips} label="bits flipped on the way" tone="rose" />
          <DemoStat value={wrong} label="squares wrong in the end" alarming={wrong > 0} tone="emerald" />
          <DemoStat value={percent(wrong / picture.length)} label="of the picture wrong" alarming={wrong > 0} tone="emerald" />
        </div>
        <DemoCallout tone={wrong ? 'amber' : 'emerald'}>{callout}</DemoCallout>
        <DemoNote>Every bit is flipped or not by its own simulated coin toss. At 50% the output has nothing to do with the input, and no code can help.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
