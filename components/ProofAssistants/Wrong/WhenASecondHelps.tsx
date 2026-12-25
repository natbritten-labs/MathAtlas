'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { allFooled } from '@/lib/proof-assistants/duel';
import { seeded } from '@/lib/proof-assistants/sabotage';
import { Axes, Board, Caption, Key, PixelSvg, linear, niceTicks, pathThrough, percent, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const FILES = 1000;
const MOST = 6;
/** For each wrong file, 0: caught, 1: every checker fooled separately, 2: a mistake they all share. */
function simulate(n: number, own: number, common: number, seed: number): number[] {
  const rng = seeded(seed);
  return Array.from({ length: FILES }, () => {
    const shared = rng() < common;
    let fooled = true;
    for (let i = 0; i < MOST; i++) if (!(rng() < own) && i < n) fooled = false;
    return shared ? 2 : fooled ? 1 : 0;
  });
}
const COLOURS = ['rgba(52, 211, 153, 0.35)', INK.bad, INK.axiom];

export function WhenASecondHelps() {
  const [n, setN] = useState(2);
  const [own, setOwn] = useState(20);
  const [common, setCommon] = useState(4);
  const [seed, setSeed] = useState(1);
  const files = useMemo(() => simulate(n, own / 100, common / 100, seed), [n, own, common, seed]);
  const got = [0, 1, 2].map((k) => files.filter((f) => f === k).length);
  const rate = (k: number) => allFooled(k, own / 100, common / 100);
  return (
    <DemoFrame>
      <Board>
        <Caption>{FILES} wrong files, each shown to {plural(n, 'checker')}</Caption>
        <PixelSvg height={(w) => (w > 480 ? 130 : 210)} label={`${got[0]} caught, ${got[1]} got past by separate mistakes, ${got[2]} by a shared one`}>
          {(w, h) => {
            const columns = w > 480 ? 50 : 32;
            const step = Math.min(w / columns, h / Math.ceil(FILES / columns));
            return COLOURS.map((c, k) => <path key={k} fill={c} d={files.map((f, i) => (f === k ? `M${(i % columns) * (w / columns) + 0.5},${Math.floor(i / columns) * step + 0.5}h${w / columns - 1.5}v${step - 1.5}h${1.5 - w / columns}z` : '')).join('')} />);
          }}
        </PixelSvg>
        <Key items={[[COLOURS[0], `caught by somebody: ${got[0]}`], [COLOURS[1], `every checker fooled, each by its own mistake: ${got[1]}`], [COLOURS[2], `a mistake they all share: ${got[2]}`]]} />
        <PixelSvg height={210} label={`Chance that a wrong file passes: ${Array.from({ length: MOST }, (_, i) => percent(rate(i + 1))).join(', ')}`}>
          {(w, h) => {
            const box = { left: 46, right: w - 14, top: 28, bottom: h - 34 };
            const top = Math.max(0.02, rate(1) * 1.1);
            const x = linear(0.7, MOST + 0.3, box.left, box.right);
            const y = linear(0, top, box.bottom, box.top);
            const points = Array.from({ length: MOST }, (_, i) => [x(i + 1), y(rate(i + 1))] as const);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={[1, 2, 3, 4, 5, 6]} yTicks={niceTicks(0, top, 4)} xLabel="checkers, all of which must agree" yLabel="chance that a wrong file gets through" formatY={(v) => `${+(100 * v).toFixed(2)}%`} />
                <line x1={box.left} x2={box.right} y1={y(common / 100)} y2={y(common / 100)} stroke={INK.axiom} strokeWidth={1.5} strokeDasharray="6 4" />
                <text x={box.right} y={y(common / 100) - 6} textAnchor="end" fontSize={11} fill={INK.axiom}>the shared mistakes</text>
                <path d={pathThrough(points)} fill="none" stroke={INK.known} strokeWidth={2} />
                {points.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={i + 1 === n ? 6 : 3.5} fill={i + 1 === n ? INK.picked : INK.known} />)}
              </>
            );
          }}
        </PixelSvg>
      </Board>
      <DemoControls>
        <LabeledSlider label="Checkers" value={n} min={1} max={MOST} onValueChange={setN} />
        <LabeledSlider label="Chance that one checker is fooled by a mistake of its own" value={own} min={0} max={50} displayValue={`${own}%`} onValueChange={setOwn} />
        <LabeledSlider label="Chance of a mistake shared by all" value={common} min={0} max={20} displayValue={`${common}%`} onValueChange={setCommon} />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Another thousand</ActionButton>
        <DemoCallout tone={common && rate(n) < 1.3 * (common / 100) ? 'amber' : undefined}>
          {!own && !common ? 'Checkers without mistakes. Then one is enough.'
            : !common ? `With nothing shared, each extra checker multiplies the chance by ${percent(own / 100)}. For ${plural(n, 'checker')} it is ${percent(rate(n))}.`
              : rate(n) - common / 100 < 0.0005 ? `What is left is the ${common}% they share. Another checker of the same kind would change nothing. A different rule book, or a proof about the rules, could.`
                : `A wrong file gets past ${n === 1 ? 'the only checker' : n === 2 ? 'both' : `all ${n}`} with chance ${percent(rate(n))}. More checkers bring that down to ${common}%, and never below it. After that, only a different rule book, or a proof about the rules, helps.`}
        </DemoCallout>
        <DemoNote>The percentages are made up and far too large, so that you can see them. Nobody knows the real ones. A person who looks for a mistake in each checker, as in July 2026, does not respect them either.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
