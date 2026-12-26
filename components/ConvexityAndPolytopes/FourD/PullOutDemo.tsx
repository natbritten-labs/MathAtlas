'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { box as cube, cubeFaces } from '@/lib/polytopes/four';
import { Callout, HUES, Key, LabeledSlider, Legend, PlayButtons, useGlide, useRunning, useSimLoop } from '../shared/kit';
import { Scene3, type Shape3 } from '../shared/Scene3';

const NAMES = ['a point', 'a stick', 'a square', 'a cube', 'a tesseract, or 4-cube', 'a 5-cube'];
const PULL = ['across', 'up', 'towards you', 'fourth', 'fifth'];
/** From a point to a five-dimensional cube, one pull at a time. */
export function PullOutDemo() {
  const frame = useRef<HTMLDivElement>(null);
  const size = useGlide(4, 1.2);
  const [turn, setTurn] = useState(0.5);
  const [running, setRunning] = useRunning();
  useSimLoop((dt) => setTurn((a) => (a + 0.35 * dt) % (2 * Math.PI)), running && size.now > 3, frame);
  const whole = Math.round(size.now);
  const shape = useMemo<Shape3>(() => {
    const lengths = Array.from({ length: Math.max(1, Math.ceil(size.now - 1e-9)) }, (_, i) => Math.max(0, Math.min(1, size.now - i)));
    const { points, edges, squares } = cube(lengths);
    const at = points.map((p) => {
      const [x = 0, y = 0, z = 0, w0 = 0, v = 0] = p;
      const x1 = x * Math.cos(turn) - w0 * Math.sin(turn);
      const w1 = x * Math.sin(turn) + w0 * Math.cos(turn);
      // Turning mixes the first and the fourth direction; before the fourth is pulled out it is an ordinary cube.
      const f = Math.max(0, Math.min(1, size.now - 3));
      const [xx, w] = [x + (x1 - x) * f, w1 * f];
      const k = 1.5 / (1.75 - w);
      return [xx * k * 1.15 + v * 1.05, y * k * 1.15 + v * 0.45, z * k * 1.15 - v * 0.35];
    });
    return {
      faces: squares.length <= 24 ? squares.map((s) => ({ loop: s.map((i) => at[i]), colour: HUES[1], alpha: 0.07 })) : [],
      rods: edges.map(({ ends: [a, b], axis }) => ({ from: at[a], to: at[b], colour: HUES[axis], r: 0.016 })),
      balls: at.map((p) => ({ at: p, colour: '#f8fafc', r: 0.032 })),
    };
  }, [size.now, turn]);
  const n = whole;
  const f = [0, 1, 2, 3, 4].map((k) => (k <= n ? cubeFaces(n, k) : 0));
  return (
    <DemoFrame>
      <div ref={frame}>
        <Scene3 label={`Shadow of ${NAMES[n]}`} height={(w) => Math.min(460, Math.max(300, w * 0.6))} reach={1.35} shape={shape} />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Dimension" value={n} onValueChange={size.go} options={[0, 1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }))} />
        <LabeledSlider label="Directions pulled out" value={size.now} min={0} max={5} step={0.01} displayValue={size.now.toFixed(2)} onValueChange={size.set} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        <Legend>{PULL.slice(0, Math.max(1, Math.ceil(size.now - 1e-9))).map((p, i) => <Key key={p} colour={HUES[i]}>{p}</Key>)}</Legend>
        <div className="grid grid-cols-5 gap-2">
          {['corners', 'edges', 'squares', 'cubes', '4-cubes'].map((name, k) => <DemoStat key={name} value={f[k]} label={name} />)}
        </div>
        <Callout>
          {n === 0
            ? 'Nothing has been pulled out yet: a point, with one corner and nothing else.'
            : `${NAMES[n][0].toUpperCase()}${NAMES[n].slice(1)}. Every pull doubles the corners, and each corner of the last shape draws a new edge. So the edges are twice ${cubeFaces(n - 1, 1) * (n > 1 ? 1 : 0)} plus ${2 ** (n - 1)}, which is ${f[1]}.${n >= 4 ? ' Every edge has the same length and every angle is a right angle. Only the shadow bends them.' : ''}`}
        </Callout>
        <DemoNote>From the fourth direction on, this is a shadow: what is farther away in the fourth direction is drawn smaller, and the fifth direction is drawn slantwise. The motion turns the first direction into the fourth.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
