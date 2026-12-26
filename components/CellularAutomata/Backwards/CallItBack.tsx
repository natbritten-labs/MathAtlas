'use client';

import React, { useMemo, useRef, useState } from 'react';
import { BLOCK_RULES, inverse, newBlockGrid, stepBlocks, unstepBlocks, type BlockRuleId } from '@/lib/cellular-automata/blocks';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, GROUND, INK, LabeledSlider, Legend, OptionGroup, PlayButtons, Stats, Swatch, count, rgb, several, useStepper, useStill, useTick, useWide } from '../shared/Kit';

const COLOURS = [GROUND, rgb(INK.live), rgb(INK.warn), [90, 40, 60] as const];
const RULES: { value: BlockRuleId; label: string }[] = [{ value: 'gas', label: 'Gas' }, { value: 'billiard', label: 'Billiard balls' }, { value: 'critters', label: 'Critters' }];
const BACK = { gas: inverse(BLOCK_RULES.gas), billiard: inverse(BLOCK_RULES.billiard), critters: inverse(BLOCK_RULES.critters), tron: inverse(BLOCK_RULES.tron) };

export function CallItBack() {
  const wide = useWide();
  const [w, h] = wide ? [160, 90] : [100, 100];
  const [rule, setRule] = useState<BlockRuleId>('gas');
  const [again, setAgain] = useState(0);
  const [back, setBack] = useState(false);
  const [hurt, setHurt] = useState(false);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(40);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [rule, again, w].join();
  const make = () => {
    const g = newBlockGrid(w, h);
    const random = mulberry(9);
    // A ring filled with particles, so that the return is easy to recognise.
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const r = Math.hypot(x - w / 2, y - h / 2);
      if (r < h * 0.3 && r > h * 0.17 && random() < (rule === 'critters' ? 0.4 : 0.75)) g.cells[y * w + x] = 1;
    }
    return { tag, g, start: g.cells.slice(), shadow: null as null | ReturnType<typeof newBlockGrid>, tapped: 0 };
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  const step = () => {
    if (back) {
      if (r.g.step <= 0) return;
      unstepBlocks(r.g, BACK[rule]);
      if (r.shadow) unstepBlocks(r.shadow, BACK[rule]);
    } else {
      stepBlocks(r.g, BLOCK_RULES[rule]);
      if (r.shadow) stepBlocks(r.shadow, BLOCK_RULES[rule]);
    }
  };
  const home = back && r.g.step === 0;
  useStepper(speed, running && !home, box, step, redraw, 20);
  const off = r.shadow ? r.g.cells.reduce((n, v, i) => n + (v !== r.shadow!.cells[i] ? 1 : 0), 0) : 0;
  const live = r.g.cells.reduce((a, b) => a + b, 0);
  const touch = (x: number, y: number) => {
    if (!r.shadow) r.shadow = { ...r.g, cells: r.g.cells.slice() };
    r.g.cells[y * w + x] ^= 1;
    r.tapped++;
    setHurt(true);
    redraw();
  };
  const reset = () => {
    setAgain(again + 1);
    setBack(false);
    setHurt(false);
    setRunning(!still);
  };
  return (
    <DemoFrame>
      <CellBoard width={w} height={h} read={() => (r.shadow ? r.g.cells.map((v, i) => (v !== r.shadow!.cells[i] ? (v ? 2 : 3) : v)) : r.g.cells)} colours={COLOURS} redraw={[tick, tag].join()} label="Particles that move and collide. Tap to change one cell." boxRef={box} onPaint={(x, y, start) => { if (start) touch(x, y); }} />
      <DemoControls>
        <Legend>
          <Swatch colour={INK.live}>particle</Swatch>
          <Swatch colour={INK.warn}>differs because of your change</Swatch>
        </Legend>
        <PlayButtons running={running && !home} onToggle={() => { if (home) setBack(false); setRunning(home || !running); }} onReset={reset} resetLabel="Start again">
          <ActionButton primary onClick={() => { setBack(!back); setRunning(true); }}>{back ? 'Run forwards' : 'Turn time round'}</ActionButton>
          <ActionButton onClick={() => { const i = r.g.cells.findIndex((v, k) => v > 0 && k > (w * h) / 2); touch(i % w, Math.floor(i / w)); }} disabled={!live}>Change one cell</ActionButton>
        </PlayButtons>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={(v) => { setRule(v); setBack(false); setHurt(false); setRunning(!still); }} options={RULES} />
        <LabeledSlider label="Steps a second" min={2} max={300} value={speed} onValueChange={setSpeed} />
        <Stats>
          <DemoStat value={count(r.g.step)} label="steps from the start" />
          <DemoStat value={count(live)} label={live === 1 ? 'cell on' : 'cells on'} />
          <DemoStat value={count(off)} label="cells differ because of the change" />
        </Stats>
        <DemoCallout>
          {home
            ? hurt && off
              ? `Back at the start, but not at the same start: ${several(off, 'cell')} ${off === 1 ? 'is' : 'are'} different. You changed ${several(r.tapped, 'cell')}, and the change grew on the way back.`
              : 'The ring is back, cell by cell. Nothing about it was stored. The present alone was enough to work out the past.'
            : back
              ? 'Every step is being undone.'
              : hurt
                ? 'Your change is spreading, shown in red. Now turn time round.'
                : r.g.step < 60
                  ? 'The ring begins to dissolve.'
                  : 'It looks like disorder now. Turn time round, or change a single cell first.'}
        </DemoCallout>
        <DemoNote>The grid is cut into blocks of 2 × 2 cells, and the cuts shift by one cell at every step. A rule turns each of the 16 possible blocks into a different one, so it can be read backwards. Opposite edges are joined.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
