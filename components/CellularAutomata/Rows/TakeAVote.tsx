'use client';

import React, { useMemo, useRef, useState } from 'react';
import { stepMajority, stepVote, type Row } from '@/lib/cellular-automata/elementary';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, GROUND, INK, LabeledSlider, OptionGroup, Stats, count, rgb, share, several, useSimLoop, useTick } from '../shared/Kit';

const N = 149;
const STEPS = 2 * N + 20;
/** Rows drawn; nearly every vote is over by then. */
const SHOWN = 160;
const COLOURS = [GROUND, rgb(INK.live)];
const RULES = { whisper: { name: 'The 1978 rule', step: stepVote }, local: { name: 'Majority of seven', step: stepMajority } };
type Id = keyof typeof RULES;
/** A row with an exact number of live cells in random places. */
const rowWith = (ones: number, seed: number): Row => {
  const random = mulberry(seed);
  const row = Uint8Array.from({ length: N }, (_, i) => (i < ones ? 1 : 0));
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [row[i], row[j]] = [row[j], row[i]];
  }
  return row;
};
const tally = (r: Row) => r.reduce((a, b) => a + b, 0);

export function TakeAVote() {
  const [ones, setOnes] = useState(71);
  const [seed, setSeed] = useState(2);
  const [rule, setRule] = useState<Id>('whisper');
  const rows = useMemo(() => {
    const out = [rowWith(ones, seed)];
    while (out.length < STEPS) out.push(RULES[rule].step(out[out.length - 1]));
    return out;
  }, [ones, seed, rule]);
  const [counting, setCounting] = useState(false);
  const score = useRef({ tag: '', done: 0, right: 0 });
  const tag = [ones, rule].join();
  if (score.current.tag !== tag) score.current = { tag, done: 0, right: 0 };
  const [, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop(
    () => {
      const until = performance.now() + 8;
      const s = score.current;
      while (performance.now() < until && s.done < 1000) {
        let row = rowWith(ones, 1000 + s.done);
        for (let t = 0; t < STEPS; t++) row = RULES[rule].step(row);
        const end = tally(row);
        if (end === (ones > N / 2 ? N : 0)) s.right++;
        s.done++;
      }
      if (s.done >= 1000) setCounting(false);
      redraw();
    },
    counting,
    box,
  );
  const end = tally(rows[STEPS - 1]);
  const truth = ones > N / 2 ? 1 : 0;
  const s = score.current;
  const cells = useMemo(() => {
    const out = new Uint8Array(N * SHOWN);
    rows.slice(0, SHOWN).forEach((r, j) => out.set(r, j * N));
    return out;
  }, [rows]);
  const agreed = rows.findIndex((r) => [0, N].includes(tally(r)));
  return (
    <DemoFrame>
      <div className="mx-auto w-full max-w-[560px]">
        <CellBoard width={N} height={SHOWN} read={() => cells} colours={COLOURS} redraw={rows} label="A row of cells voting, one step under another" boxRef={box} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Rule" value={rule} onValueChange={setRule} options={(Object.keys(RULES) as Id[]).map((k) => ({ value: k, label: RULES[k].name }))} />
        <LabeledSlider label={`Amber cells among the ${N}`} min={0} max={N} value={ones} displayValue={`${ones} (${share(ones / N)})`} onValueChange={setOnes} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed(seed + 1)}>Shuffle the row</ActionButton>
          <ActionButton onClick={() => { if (s.done >= 1000) score.current = { tag, done: 0, right: 0 }; setCounting(!counting); }}>{counting ? 'Stop' : 'Test 1,000 shuffles'}</ActionButton>
        </div>
        <Stats>
          <DemoStat value={truth ? 'amber' : 'dark'} label="true majority" />
          <DemoStat value={end === N ? 'amber' : end === 0 ? 'dark' : 'no agreement'} label="what the cells decide" />
          <DemoStat value={s.done ? share(s.right / s.done) : '–'} label="right so far" />
          <DemoStat value={count(s.done)} label="shuffles tested" />
        </Stats>
        <DemoCallout>
          {agreed === 0 ? 'Everybody agrees from the start.' : end === 0 || end === N
            ? `After ${several(agreed, 'step')} all ${N} cells agree on ${end ? 'amber' : 'dark'}. ${(end === N) === (truth === 1) ? 'That is the true majority.' : 'But the majority was the other colour: this shuffle fooled them.'}`
            : `The cells never agree. ${rule === 'local' ? 'Each sees seven cells, and wherever one colour has a small local majority it digs in.' : 'The row is still divided at the bottom.'}`}
          {Math.abs(ones - N / 2) < 6 && ' The two colours are almost level, which is the hardest case.'}
        </DemoCallout>
        <DemoNote>The ends of the row are joined. The picture shows the first {SHOWN} of {STEPS - 1} steps. In the 1978 rule of Péter Gács, Georgy Kurdyumov and Leonid Levin a dark cell asks two cells on one side, an amber cell two cells on the other side, and it takes the majority of the three.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
