'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { arrow, Callout, disc, INK, Key, label, LabeledSlider, Legend, LETTER, Pair, Panel, polyline, Scene3, Stage, useGlide, useRunning, useSimLoop, wordText, type Shape3 } from '../shared/kit';
import { tube, type Face3 } from '../shared/draw';

const KINDS: { id: string; name: string; word: number[]; said: string }[] = [
  { id: 'torus', name: 'Torus', word: [1, 2, -1, -2], said: 'ab = ba' },
  { id: 'klein', name: 'Klein bottle', word: [1, 2, 1, -2], said: 'aba = b' },
  { id: 'projective', name: 'Projective plane', word: [1, 1], said: 'a² = 1' },
  { id: 'double', name: 'Two handles', word: [1, 2, -1, -2, 3, 4, -3, -4], said: 'aba⁻¹b⁻¹ cdc⁻¹d⁻¹ = 1' },
];
const torus = (u: number, v: number): number[] => {
  const [a, b] = [2 * Math.PI * u, 2 * Math.PI * v];
  return [(0.95 + 0.42 * Math.cos(b)) * Math.cos(a), 0.42 * Math.sin(b), -(0.95 + 0.42 * Math.cos(b)) * Math.sin(a)];
};
/** A point of the square: distance s from the middle (1 on the rim) and turn t. */
const square = (s: number, t: number): [number, number] => {
  const [c, d] = [Math.cos(2 * Math.PI * t), Math.sin(2 * Math.PI * t)];
  const k = s / Math.max(Math.abs(c), Math.abs(d));
  return [0.5 + 0.5 * k * c, 0.5 + 0.5 * k * d];
};
/** Take a disc out of a surface. What is left shrinks on to the rim, and the disc's edge becomes a word. */
export function PushToTheRimDemo() {
  const [kind, setKind] = useState('torus');
  const { word, said } = KINDS.find((k) => k.id === kind)!;
  const push = useGlide(0.32, 3);
  const [running] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0.06);
  useSimLoop((dt) => setT((x) => (x + dt * 0.09) % 1), running, box);
  const hole = 0.12 + 0.86 * push.now;
  const n = word.length;
  const solid = useMemo((): Shape3 | null => {
    if (kind !== 'torus') return null;
    const [rows, cols] = [12, 64];
    const at = (i: number, j: number) => torus(...square(hole + ((1 - hole) * i) / rows, j / cols));
    const faces: Face3[] = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) faces.push({ loop: [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], colour: INK.space, alpha: 0.75 });
    const line3 = (f: (x: number) => number[]) => Array.from({ length: 49 }, (_, i) => f(i / 48));
    return { faces, rods: [...tube(line3((x) => torus(x, 0)), LETTER[0], 0.026), ...tube(line3((x) => torus(0, x)), LETTER[1], 0.026), ...tube(Array.from({ length: 96 }, (_, j) => torus(...square(hole, j / 96))), INK.loop, 0.02, true)] };
  }, [kind, hole]);
  const now = Math.floor(t * n) % n;
  const within = t * n - Math.floor(t * n);
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The surface cut open, with a disc taken out">
            <Stage
              label={`A polygon with sides ${wordText(word)} and a hole in the middle`}
              height={(w) => Math.min(400, Math.max(280, w * 0.9))}
              draw={(ctx, w, h) => {
                const R = Math.min(w, h) / 2 - 30;
                const corner = (i: number): [number, number] => {
                  const a = kind === 'projective' ? (Math.PI * i) / 24 : (2 * Math.PI * i) / n - Math.PI / 2 - Math.PI / n;
                  return [w / 2 + R * Math.cos(a), h / 2 + R * Math.sin(a)];
                };
                const rim = (x: number): [number, number] => {
                  if (kind === 'projective') return corner(48 * x);
                  const k = Math.floor(x * n);
                  const f = x * n - k;
                  const [p, q] = [corner(k), corner(k + 1)];
                  return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])];
                };
                const inner = (x: number): [number, number] => {
                  const [a, b] = rim(x);
                  return [w / 2 + hole * (a - w / 2), h / 2 + hole * (b - h / 2)];
                };
                const M = 96;
                ctx.fillStyle = 'rgba(190, 24, 93, 0.45)';
                ctx.beginPath();
                ctx.moveTo(...rim(0));
                for (let i = 1; i < M; i++) ctx.lineTo(...rim(i / M));
                ctx.closePath();
                ctx.moveTo(...inner(0));
                for (let i = M - 1; i > 0; i--) ctx.lineTo(...inner(i / M));
                ctx.closePath();
                ctx.fill('evenodd');
                word.forEach((x, i) => {
                  const colour = LETTER[Math.abs(x) - 1];
                  polyline(ctx, Array.from({ length: 25 }, (_, k) => rim((i + (k / 24) * 0.9999) / n)), colour, 4);
                  const [p, q] = x > 0 ? [0.44, 0.58] : [0.56, 0.42];
                  arrow(ctx, ...rim((i + p) / n), ...rim((i + q) / n), colour, 4, 13);
                  const [mx, my] = rim((i + 0.5) / n);
                  const d = Math.hypot(mx - w / 2, my - h / 2);
                  label(ctx, 'abcd'[Math.abs(x) - 1], mx + (16 * (mx - w / 2)) / d, my + (16 * (my - h / 2)) / d, colour, 'center');
                });
                polyline(ctx, [...Array.from({ length: M }, (_, i) => inner(i / M)), inner(0)], INK.loop, 3);
                const p = inner(t);
                const q = rim(t);
                ctx.setLineDash([3, 4]);
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.5)';
                ctx.beginPath();
                ctx.moveTo(...p);
                ctx.lineTo(...q);
                ctx.stroke();
                ctx.setLineDash([]);
                disc(ctx, ...p, 7, INK.loop);
                disc(ctx, ...q, 5, INK.law);
              }}
            />
          </Panel>
          <Panel title={solid ? 'The same torus in space' : 'What is left when everything has been pushed to the rim'}>
            {solid ? <Scene3 shape={solid} reach={1.45} label="A torus with a growing hole" height={(w) => Math.min(400, Math.max(280, w * 0.9))} /> : (
              <Stage
                label="A bunch of circles with a dot running along the word"
                height={(w) => Math.min(400, Math.max(280, w * 0.9))}
                draw={(ctx, w, h) => {
                  const m = Math.max(...word.map(Math.abs));
                  const r = Math.min(w, h) * (m === 1 ? 0.27 : 0.185);
                  const petal = (l: number, x: number): [number, number] => {
                    const face = m === 1 ? -Math.PI / 2 : (2 * Math.PI * l) / m - Math.PI / 4;
                    const a = 2 * Math.PI * x + Math.PI + face;
                    return [w / 2 + r * (Math.cos(face) + Math.cos(a)), h / 2 + (m === 1 ? r : 0) + r * (Math.sin(face) + Math.sin(a))];
                  };
                  for (let l = 0; l < m; l++) {
                    polyline(ctx, Array.from({ length: 61 }, (_, i) => petal(l, i / 60)), LETTER[l], 5);
                    arrow(ctx, ...petal(l, 0.46), ...petal(l, 0.54), LETTER[l], 5, 15);
                    label(ctx, 'abcd'[l], (petal(l, 0.5)[0] + petal(l, 0)[0]) / 2, (petal(l, 0.5)[1] + petal(l, 0)[1]) / 2, LETTER[l], 'center');
                  }
                  disc(ctx, ...petal(0, 0), 7, INK.law);
                  const x = word[now];
                  disc(ctx, ...petal(Math.abs(x) - 1, x > 0 ? within : 1 - within), 8, INK.loop);
                }}
              />
            )}
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Surface" value={kind} onValueChange={setKind} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <LabeledSlider label="Push outwards" value={push.now} min={0} max={1} step={0.01} onValueChange={push.set} displayValue={`${Math.round(100 * push.now)}%`} />
        <ActionButton primary disabled={push.moving} onClick={() => push.go(push.now > 0.5 ? 0 : 1)}>{push.now > 0.5 ? 'Let it flow back' : 'Push it all to the rim'}</ActionButton>
        <Legend><Key colour={INK.loop}>the edge of the disc that was taken out</Key><Key colour={INK.law} dot>where it lands on the rim</Key></Legend>
        <p className="font-mono text-lg">{word.map((x, i) => <span key={i} style={{ color: LETTER[Math.abs(x) - 1], opacity: i === now ? 1 : 0.4 }}>{wordText([x])} </span>)}</p>
        <Callout>Without the disc the surface is a bunch of {Math.max(...word.map(Math.abs))} circle{word.some((x) => Math.abs(x) > 1) ? 's' : ''} up to squeezing, and its loops are all words in the letters. The edge of the disc has become one of them, {wordText(word)}. Put the disc back and that word can be shrunk. Nothing else changes, so the group of the surface is all words with the single rule {said}.</Callout>
        <DemoNote>This is van Kampen’s theorem for two parts: the disc, a little larger than it was, and the rest. Their overlap is a ring, which is in one piece, as the theorem demands.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
