'use client';

import React, { useMemo, useState } from 'react';
import { seeded } from '@/lib/measure-theory/random';
import { chosenArcs, coveredBy } from '@/lib/measure-theory/vitali';
import { Board, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, clamp, fmt, label, line, several } from '../shared/kit';

const CLASSES = 24;
const pick = (N: number, seed: number) => {
  const rand = seeded(seed);
  return Array.from({ length: CLASSES }, () => Math.floor(rand() * N));
};
const hue = (k: number, N: number, l = 62) => (k === 0 ? INK.set : `hsl(${(190 + (150 * k) / N) % 360} 75% ${l}%)`);

export function VitaliSetDemo() {
  const [N, setN] = useState(6);
  const [seed, setSeed] = useState(3);
  const [choice, setChoice] = useState(() => pick(6, 3));
  const [copies, setCopies] = useState(3);
  const friends = (n: number) => (setN(n), setChoice(pick(n, seed)), setCopies((c) => Math.min(c, n)));
  const arcs = useMemo(() => Array.from({ length: N }, (_, k) => chosenArcs(choice, N, k)), [choice, N]);
  const choose = (x: number) => {
    if (x < 0 || x >= 1) return;
    const cell = Math.min(N * CLASSES - 1, Math.floor(x * N * CLASSES));
    setChoice((old) => old.map((j, c) => (c === cell % CLASSES ? Math.floor(cell / CLASSES) : j)));
  };
  const ring = ({ ctx, x, y }: Pen) => {
    const [cx, cy] = [x(0), y(0)];
    const unit = Math.abs(x(1) - cx);
    const arc = (from: number, to: number, r: number, w: number, colour: string) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r * unit, (from - 0.25) * 2 * Math.PI, (to - 0.25) * 2 * Math.PI);
      ctx.lineWidth = w * unit;
      ctx.strokeStyle = colour;
      ctx.stroke();
    };
    arc(0, 1, 0.93, 0.1, 'rgba(148,163,184,0.12)');
    for (let k = 0; k < copies; k++) for (const [a, b] of arcs[k]) arc(a, b, 0.93, 0.1, hue(k, N));
    arc(0, 1, 0.68, 0.16, 'rgba(148,163,184,0.10)');
    for (const [a, b] of arcs[0]) arc(a, b, 0.68, 0.16, INK.set);
    ctx.setLineDash([3, 4]);
    for (let k = 0; k < N; k++) {
      const t = (k / N - 0.25) * 2 * Math.PI;
      line(ctx, cx + 0.56 * unit * Math.cos(t), cy + 0.56 * unit * Math.sin(t), cx + 0.99 * unit * Math.cos(t), cy + 0.99 * unit * Math.sin(t), INK.axis, 1);
    }
    ctx.setLineDash([]);
    label(ctx, 'one point chosen', cx, cy - 18, INK.set, 'center');
    label(ctx, 'from every class', cx, cy, INK.set, 'center');
    label(ctx, `length 1/${N}`, cx, cy + 20, INK.text, 'center');
  };
  const strip = (pen: Pen) => {
    const { ctx, x, y } = pen;
    box(pen, 0, 0, 1, 1, 'rgba(148,163,184,0.10)');
    for (const [a, b] of arcs[0]) box(pen, a, 0, b, 1, INK.set);
    for (let k = 0; k <= N; k++) line(ctx, x(k / N), y(1.12), x(k / N), y(-0.12), INK.axis, 1);
  };
  const seen = copies === N && Array.from({ length: 200 }, (_, i) => coveredBy(choice, N, (i + 0.5) / 200).length).every((n) => n === 1);
  return (
    <DemoFrame>
      <Board view={[-1.04, 1.04, -1.04, 1.04]} height={360} even draw={ring} label={`The chosen set on the inner ring; ${several(copies, 'turned copy', 'turned copies')} of it on the outer ring`} />
      <Board view={[0, 1, -0.2, 1.2]} height={70} margin={{ left: 14, right: 14, top: 2, bottom: 8 }} draw={strip} label="The circle cut open. Tap a sliver to choose it for its class" onTap={(x) => choose(x)} cursorStep={1 / (N * CLASSES)} />
      <DemoControls>
        <LabeledSlider label="Friends in each class" value={N} min={2} max={16} onValueChange={friends} />
        <LabeledSlider label="Turned copies laid on the outer ring" displayValue={`${copies} of ${N}`} value={copies} min={1} max={N} onValueChange={setCopies} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setSeed(seed + 1), setChoice(pick(N, seed + 1)))}>Choose at random</ActionButton>
          <ActionButton onClick={() => setChoice(Array(CLASSES).fill(0))}>Choose the first of each</ActionButton>
          <ActionButton onClick={() => setCopies(clamp(N, 1, N))}>Lay all the copies</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(1 / N, 4)} label="length of the chosen set" />
          <DemoStat value={fmt(copies / N, 4)} label={`length of ${several(copies, 'copy', 'copies')} together`} />
          <DemoStat value={seen ? 'once each' : `${fmt((100 * copies) / N, 0)}%`} label={seen ? 'how often points are covered' : 'of the circle covered'} />
        </div>
        <DemoCallout>
          {copies === N
            ? `${N} copies of one set tile the circle, whatever was chosen, so each has length 1/${N}. Vitali’s classes have endlessly many friends, one for every fraction of a turn. The copies can still be listed and still tile the circle. One number, added endlessly often, would then have to give 1. The number 0 gives 0, and any other gives infinity.`
            : `Points are friends when they differ by a multiple of 1/${N} of a turn. Each class has one member in every sector, and you may choose any of them: tap the strip to change a choice. Lay down all ${N} copies to see what never changes.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
