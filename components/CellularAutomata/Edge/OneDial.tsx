'use client';

import React, { useMemo, useRef, useState } from 'react';
import { dialRows, lambdaOf, measure, newDial, randomRow, tableAt } from '@/lib/cellular-automata/dial';
import { mulberry } from '@/lib/cellular-automata/random';
import { ActionButton, CellBoard, Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, GROUND, INK, Key, LabeledSlider, Legend, rgb, share, useSimLoop, useTick, useWide, type Rgb } from '../shared/Kit';

const COLOURS: Rgb[] = [GROUND, rgb(INK.live), rgb(INK.other), rgb(INK.warn)];
const POINTS = 26;
const LAMBDAS = Array.from({ length: POINTS }, (_, i) => (0.75 * i) / (POINTS - 1));

export function OneDial() {
  const [seed, setSeed] = useState(23);
  const [lambda, setLambda] = useState(0.32);
  const wide = useWide();
  const [w, h] = wide ? [260, 130] : [130, 130];
  const dial = useMemo(() => newDial(seed), [seed]);
  const table = useMemo(() => tableAt(dial, lambda), [dial, lambda]);
  const cells = useMemo(() => dialRows(table, randomRow(w, 4, mulberry(seed * 17)), h), [table, w, h, seed]);
  const now = useMemo(() => measure(table, 200, 400, 5), [table]);
  const curves = useRef<{ seed: number; variety: [number, number][]; damage: [number, number][] }>({ seed, variety: [], damage: [] });
  if (curves.current.seed !== seed) curves.current = { seed, variety: [], damage: [] };
  const c = curves.current;
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop(
    () => {
      const l = LAMBDAS[c.variety.length];
      if (l === undefined) return;
      const t = tableAt(dial, l);
      let [v, d] = [0, 0];
      for (let k = 0; k < 4; k++) {
        const m = measure(t, 160, 300, 11 + k);
        v += m.variety / 4;
        d += m.damage / 4;
      }
      c.variety.push([l, v]);
      c.damage.push([l, d]);
      redraw();
    },
    c.variety.length < POINTS,
    box,
  );
  const state = now.settles !== null && now.variety < 0.02 ? 'empty' : now.settles !== null ? 'settled' : now.damage > 0.35 ? 'wild' : 'between';
  return (
    <DemoFrame>
      <CellBoard width={w} height={h} read={() => cells} colours={COLOURS} redraw={cells} label="Rows of cells in four states, one under another" boxRef={box} />
      <Chart label="Variety and spread of a change against the dial" redraw={tick} height={210} x={[0, 0.75]} y={[0, 1.05]} xName="λ, the share of busy answers" yName="share" series={[{ points: c.variety, colour: INK.live, width: 2.5 }, { points: c.damage, colour: INK.warn, width: 2.5, dash: [7, 4] }]} mark={{ x: lambda, says: 'dial' }} />
      <DemoControls>
        <Legend>
          <Key colour={INK.live}>variety of the patterns</Key>
          <Key colour={INK.warn} dashed>cells altered by changing one</Key>
        </Legend>
        <LabeledSlider label="The dial λ" min={0} max={0.75} step={0.01} value={lambda} displayValue={lambda.toFixed(2)} onValueChange={setLambda} />
        <ActionButton onClick={() => setSeed(seed + 1)}>Another family of rules</ActionButton>
        <DemoCallout>
          {share(lambdaOf(table))} of the rule’s answers are busy.{' '}
          {state === 'empty'
            ? 'Everything dies out within a few steps.'
            : state === 'settled'
              ? `The row settles into a repeating pattern after ${now.settles} steps. A changed cell alters little or nothing.`
              : state === 'wild'
                ? `One changed cell at the start has altered ${share(now.damage)} of the row 400 steps later. The future hangs on every detail.`
                : 'It neither settles within 400 steps nor turns into plain noise. Structures form, travel and meet.'}{' '}
          Try “Another family”: the change comes at a different λ each time, and sometimes as a jump.
        </DemoCallout>
        <DemoNote>Four states and five neighbours, so a rule is a list of 1,024 answers. The dial switches them on one at a time, each to a random busy state. Ends joined. The curves are averages of four short runs.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
