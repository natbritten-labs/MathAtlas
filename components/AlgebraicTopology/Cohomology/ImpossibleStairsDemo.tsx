'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { closes, cubesOf, paintLoop, PRESETS, triangleOf, type Step } from '@/lib/algebraic-topology/impossible';
import { Callout, INK, Key, Legend, Pair, Panel, plural, Scene3, signed, Stage, type Shape3 } from '../shared/kit';
import type { Face3 } from '../shared/draw';

const SHADE = ['#be3455', '#7f1d3a', '#fda4af'];
const DIRECTIONS: { step: Step; name: string }[] = [{ step: 0, name: 'Down right' }, { step: 1, name: 'Down left' }, { step: 2, name: 'Up' }, { step: 3, name: 'Up left' }, { step: 4, name: 'Up right' }, { step: 5, name: 'Down' }];
const flat = ([a, b]: readonly number[]): [number, number] => [(a - b) * 0.8660254, (a + b) * 0.5];
const SIDE: number[][][] = [
  [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
  [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]],
];
/** Lay cubes in a drawing. If the drawing closes and the cubes do not, the depth gained on the way is a cohomology class. */
export function ImpossibleStairsDemo() {
  const [steps, setSteps] = useState<Step[]>(PRESETS[0].steps);
  const [preset, setPreset] = useState('triangle');
  const { picture, gain } = closes(steps);
  const paint = useMemo(() => [...paintLoop(steps)], [steps]);
  const shape = useMemo((): Shape3 => {
    const cubes = cubesOf(steps);
    const mid = [0, 1, 2].map((i) => (Math.min(...cubes.map((c) => c[i])) + Math.max(...cubes.map((c) => c[i])) + 1) / 2);
    const far = Math.max(2, ...cubes.map((c) => Math.hypot(...c.map((v, i) => v + 0.5 - mid[i])))) + 0.9;
    // In the drawing z points up; here y does.
    const at = (p: readonly number[]) => { const q = p.map((v, i) => (v - mid[i]) / far); return [q[0], q[2], -q[1]]; };
    const list = picture && gain === 0 ? cubes.slice(0, -1) : cubes;
    return { faces: list.flatMap((c, k) => SIDE.map((s, i): Face3 => ({ loop: s.map((v) => at(v.map((x, j) => x + c[j]))), colour: k === 0 ? INK.loop : k === list.length - 1 ? INK.hollow : SHADE[i % 3] }))) };
  }, [steps, picture, gain]);
  const add = (s: Step) => {
    if (steps.length >= 60) return;
    setPreset('');
    setSteps([...steps, s]);
  };
  const KEYS: Record<string, Step> = { ArrowUp: 2, ArrowDown: 5, ArrowRight: 0, ArrowLeft: 3 };
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The drawing">
          <Stage
            label={`${plural(steps.length, 'step')}. The drawing ${picture ? 'closes' : 'is open'}. Arrow keys add cubes.`}
            height={(w) => Math.min(400, Math.max(300, w * 0.95))}
            draw={(ctx, w, h) => {
              const all = paint.flatMap(([cell]) => triangleOf(cell).map(flat));
              const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
              const k = Math.min((w - 40) / (x1 - x0), (h - 40) / (y1 - y0), 46);
              const at = (p: readonly [number, number]): [number, number] => { const [x, y] = flat(p); return [w / 2 + k * (x - (x0 + x1) / 2), h / 2 + k * (y - (y0 + y1) / 2)]; };
              for (const [cell, { cube, side }] of paint) {
                ctx.fillStyle = cube === 0 && !picture ? INK.loop : cube === steps.length && !picture ? INK.hollow : SHADE[side];
                ctx.strokeStyle = ctx.fillStyle;
                ctx.lineWidth = 1;
                ctx.beginPath();
                triangleOf(cell).forEach((p, i) => (i ? ctx.lineTo(...at(p)) : ctx.moveTo(...at(p))));
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              }
              // Lines where two triangles belong to different cubes or sides.
              ctx.strokeStyle = '#1a0710';
              ctx.lineWidth = 1.6;
              const edges = new Map<string, { ends: [number, number][]; owner: string[] }>();
              for (const [cell, { cube, side }] of paint) {
                const t = triangleOf(cell);
                t.forEach((p, i) => {
                  const q = t[(i + 1) % 3];
                  const key = [p.join(), q.join()].sort().join('|');
                  const e = edges.get(key) ?? { ends: [p, q], owner: [] };
                  e.owner.push(`${cube},${side}`);
                  edges.set(key, e);
                });
              }
              for (const { ends, owner } of edges.values()) if (owner.length < 2 || owner[0] !== owner[1]) {
                ctx.beginPath();
                ctx.moveTo(...at(ends[0]));
                ctx.lineTo(...at(ends[1]));
                ctx.stroke();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace') setSteps(steps.slice(0, -1));
              else if (e.key in KEYS) add(KEYS[e.key]);
              else return;
              e.preventDefault();
            }}
          />
        </Panel>
        <Panel title="The same cubes in space, seen a little from the side">
          <Scene3 shape={shape} reach={1.02} label={`The cubes in space, ${picture && gain === 0 ? 'closed' : 'open'}`} height={(w) => Math.min(400, Math.max(280, w * 0.95))} start={[[0.36, 0, 0.93], [0.36, 0.92, -0.14], [-0.86, 0.39, 0.33]]} />
        </Panel>
      </Pair>
      <DemoControls>
        <OptionGroup aria-label="Ready-made figures" value={preset} onValueChange={(v) => { setPreset(v); setSteps(PRESETS.find((p) => p.id === v)!.steps); }} options={PRESETS.map((p) => ({ value: p.id, label: p.name }))} />
        <div className="flex flex-wrap gap-2">
          {DIRECTIONS.map((d) => <ActionButton key={d.step} onClick={() => add(d.step)}>{d.name}</ActionButton>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton disabled={!steps.length} onClick={() => { setPreset(''); setSteps(steps.slice(0, -1)); }}>Take the last cube away</ActionButton>
          <ActionButton onClick={() => { setPreset(''); setSteps([]); }}>Begin with one cube</ActionButton>
        </div>
        <Legend><Key colour={INK.loop}>the first cube</Key><Key colour={INK.hollow}>the last cube</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={picture ? 'closed' : 'open'} label="the drawing" />
          <DemoStat value={signed(gain, true)} label="steps towards you minus steps away, once round" tone="amber" alarming={picture && gain !== 0} />
        </div>
        <Callout>
          {!picture ? 'The way is not closed in the drawing yet. Bring the last cube on to the first.'
            : gain === 0 ? 'The drawing closes, and so do the cubes. Going round gains no depth, so every cube can be given one depth that suits all its neighbours.'
              : `Every joint of the drawing is honest: each cube is one step nearer or farther than the one before. Added up, going round brings you ${Math.abs(gain)} steps ${gain > 0 ? 'nearer' : 'farther'}, and back to where you began. No choice of depths can do that. The number ${signed(gain)} is the obstruction.`}
        </Callout>
        <DemoNote>A step down right, down left or up comes towards you, the opposite steps go away. The steps are a rule on edges, a choice of depths is a function on corners, and the rule comes from such a function exactly when it adds up to 0 round the loop. Roger Penrose described impossible figures in this way in 1992. The triangle itself was drawn by Oscar Reutersvärd in 1934 and again by Lionel and Roger Penrose in 1958.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
