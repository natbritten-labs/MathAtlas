'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, LabeledSlider, OptionGroup, PlayButtons, count, rgb, useStepper } from '../shared/Kit';

const P = 16;
const N = 113;
const LAST = 48;
const COLOURS = [GROUND, rgb(INK.live)];
const FOUR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const EIGHT = [...FOUR, [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** A small boat of our own. */
const BOAT = ['................', '.......#........', '.......##.......', '.......###......', '.......####.....', '.......#####....', '.......######...', '.......#........', '.......#........', '.##############.', '..############..', '...##########...', '................', '.##..##..##..##.', '................', '................'];
const start = () => Uint8Array.from(BOAT.join(''), (c) => (c === '#' ? 1 : 0));

export function CopyAnyPicture() {
  const [picture, setPicture] = useState(start);
  const [near, setNear] = useState<4 | 8>(4);
  const [step, setStep] = useState(16);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const history = useMemo(() => {
    let now = new Uint8Array(N * N);
    const at = (N - P) >> 1;
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) now[(at + y) * N + at + x] = picture[y * P + x];
    const out = [now];
    const jumps = (near === 4 ? FOUR : EIGHT).map(([x, y]) => y * N + x);
    for (let t = 1; t <= LAST; t++) {
      const next = new Uint8Array(N * N);
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
        let v = 0;
        for (const j of jumps) v ^= now[y * N + x + j];
        next[y * N + x] = v;
      }
      out.push((now = next));
    }
    return out;
  }, [picture, near]);
  const live = useRef(step);
  live.current = step;
  useStepper(12, running && step < LAST, box, () => { live.current = Math.min(LAST, live.current + 1); }, () => setStep(live.current), 3);
  const now = history[step];
  const cells = now.reduce((a, b) => a + b, 0);
  const own = picture.reduce((a, b) => a + b, 0);
  const copies = own ? cells / own : 0;
  const ones = [...step.toString(2)].filter((b) => b === '1').length;
  return (
    <DemoFrame>
      <div className="mx-auto w-full max-w-[600px]">
        <CellBoard width={N} height={N} read={() => now} colours={COLOURS} redraw={now} label={`The picture after ${step} steps`} boxRef={box} />
      </div>
      <DemoControls>
        <LabeledSlider label="Step" min={0} max={LAST} value={step} onValueChange={(v) => { setStep(v); setRunning(false); }} />
        <PlayButtons running={running && step < LAST} onToggle={() => { if (step >= LAST) setStep(0); setRunning(step >= LAST || !running); }}>
          {[16, 32, 48].map((s) => <ActionButton key={s} onClick={() => { setStep(s); setRunning(false); }}>{`Step ${s}`}</ActionButton>)}
        </PlayButtons>
        <OptionGroup aria-label="Neighbours" value={near} onValueChange={setNear} options={[{ value: 4, label: 'Four neighbours' }, { value: 8, label: 'Eight neighbours' }]} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-40">
            <p className="mb-1 text-xs text-muted-foreground">The picture. Draw on it.</p>
            <CellBoard width={P} height={P} read={() => picture} colours={COLOURS} redraw={picture} label="The picture to copy, sixteen by sixteen cells" onPaint={(x, y, first) => setPicture((p) => { const c = p.slice(); c[y * P + x] = first ? 1 - c[y * P + x] : 1; return c; })} />
          </div>
          <ActionButton onClick={() => setPicture(new Uint8Array(P * P))}>Clear</ActionButton>
          <ActionButton onClick={() => setPicture(start())}>The boat</ActionButton>
        </div>
        <DemoCallout>
          {!own
            ? 'The picture is empty. Draw something, however odd, and it will be copied.'
            : step === 0
              ? 'Go to step 16. Before that the picture seems to dissolve.'
              : step % 16 === 0
                ? `At step ${step} there are exactly ${count(Math.round(copies))} copies of your ${own} cells. Nothing in the rule knows what your picture is.`
                : `Step ${step}: ${count(cells)} cells, which look like a jumble. ${ones === 1 ? 'There are copies already, but they overlap, because the picture is too big for so short a time.' : 'Go on to the next multiple of 16.'}`}
        </DemoCallout>
        <DemoNote>The rule: a cell is on if an odd number of its neighbours were on. Edward Fredkin thought of it around 1960. The board stops at step {LAST}, before anything reaches the edge.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
