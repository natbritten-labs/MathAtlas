'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupName, homology, wordComplex } from '@/lib/algebraic-topology/algebra';
import { Callout, INK, Key, LabeledSlider, Legend, Scene3, useGlide, type Shape3 } from '../shared/kit';
import { tube, type Face3 } from '../shared/draw';

const TIMES = ['not at all', 'once', 'twice', 'three times', 'four times', 'five times'];
const [ROWS, COLS] = [14, 90];
/** A disc whose rim is wound n times round a circle. It fits into four dimensions without meeting itself; the slider looks at it from there. */
export function AttachDiscDemo() {
  const [n, setN] = useState(2);
  const [look, setLook] = useState(0.35);
  const glue = useGlide(1, 2.2);
  const loop = useGlide(1, 2.6);
  const place = useMemo(() => (r: number, t: number): number[] => {
    const g = glue.now;
    // Two complex coordinates: the rim runs along the circle in the first, the second keeps the disc from meeting itself.
    const rim = n === 0 ? [1, 0] : [Math.cos(n * t), Math.sin(n * t)];
    const [x, y] = n === 0 ? [r * r, 0] : [r * rim[0], r * rim[1]];
    const hump = 1 - r * r;
    const [u, v] = [hump * r * 1.9 * Math.cos(t), hump * r * 1.9 * Math.sin(t)];
    const a = look * Math.PI;
    const glued = [x + 0.35 * (v * Math.cos(a) - u * Math.sin(a)) * (n === 1 ? 0 : 1), 0.95 * hump * 0.5 + (u * Math.cos(a) + v * Math.sin(a)) * (n === 1 ? 0 : 1), y];
    const free = [0.8 * r * Math.cos(t), 1.15, 0.8 * r * Math.sin(t)];
    return glued.map((c, i) => free[i] + (c - free[i]) * g);
  }, [n, look, glue.now]);
  const shape = useMemo((): Shape3 => {
    const at = (i: number, j: number) => place(i / ROWS, (2 * Math.PI * j) / COLS);
    const grid = Array.from({ length: ROWS + 1 }, (_, i) => Array.from({ length: COLS }, (_, j) => at(i, j)));
    const faces: Face3[] = [];
    for (let i = 0; i < ROWS; i++) for (let j = 0; j < COLS; j++) {
      const m = (j + 1) % COLS;
      faces.push({ loop: i ? [grid[i][j], grid[i][m], grid[i + 1][m], grid[i + 1][j]] : [grid[1][j], grid[1][m], grid[0][0]], colour: (Math.floor((j * 10) / COLS) + (i > 9 ? 1 : 0)) % 2 ? INK.space : '#fda4af', alpha: 0.55 });
    }
    const circle = Array.from({ length: 72 }, (_, k) => [Math.cos((Math.PI * k) / 36), 0, Math.sin((Math.PI * k) / 36)]);
    const r = loop.now;
    return { faces, rods: [...tube(circle, INK.law, 0.018, true), ...tube(Array.from({ length: 120 }, (_, k) => place(r, (Math.PI * k) / 60)), INK.loop, 0.026, true)] };
  }, [place, loop.now]);
  const h = homology(wordComplex(1, [Array.from({ length: n }, () => 1)]));
  const gone = loop.now < 0.02;
  return (
    <DemoFrame>
      <Scene3 shape={shape} reach={1.5} label={`A disc glued on with its rim wound ${TIMES[n]}`} height={(w) => Math.min(460, Math.max(310, w * 0.6))} />
      <DemoControls>
        <OptionGroup aria-label="How often the rim is wound" value={n} onValueChange={(v) => { setN(v); loop.set(1); glue.set(1); }} options={[0, 1, 2, 3, 4, 5].map((v) => ({ value: v, label: v === 0 ? 'Squeezed to a point' : `Wound ${TIMES[v]}` }))} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={glue.moving} onClick={() => { glue.set(0); glue.go(1); }}>Glue it on again</ActionButton>
          <ActionButton disabled={loop.moving} onClick={() => (loop.now < 0.5 ? loop.go(1) : loop.go(0))}>{loop.now < 0.5 ? 'Bring the loop back' : 'Pull the loop over the disc'}</ActionButton>
        </div>
        <LabeledSlider label="Turn it in the fourth dimension" value={look} min={0} max={2} step={0.01} onValueChange={setLook} displayValue={`${Math.round(look * 180)}°`} />
        <Legend>
          <Key colour={INK.law}>the circle</Key>
          <Key colour={INK.space}>the disc</Key>
          <Key colour={INK.loop}>a loop that starts as the rim</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={groupName(h[1])} label="loops of the finished space, H₁" tone="amber" />
          <DemoStat value={groupName(h[2])} label="hollows, H₂" />
        </div>
        <Callout>
          {n === 0 ? 'The rim is squeezed to one point, so the disc closes up into a sphere that touches the circle. The circle is as free as before.'
            : n === 1 ? 'The disc simply fills the circle. Nothing is left to go round.'
              : `${gone ? 'The loop has slipped over the disc and is gone.' : 'The yellow loop runs along the rim.'} Going round the circle ${TIMES[n]} is the same as going along the rim, and the rim can be pulled together over the disc. Going round only once is not, so the loops count like the hours of a clock with ${n} of them.${n === 2 ? ' This space is the projective plane.' : ''}`}
        </Callout>
        <DemoNote>In ordinary space the disc has to pass through itself when the rim is wound twice or more. The parts that seem to cross are apart in a fourth direction.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
