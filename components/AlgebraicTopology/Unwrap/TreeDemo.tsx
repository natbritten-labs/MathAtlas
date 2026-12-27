'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { reduceWord } from '@/lib/algebraic-topology/covers';
import { arrow, Callout, disc, INK, Key, label, Legend, LETTER, line, polyline, SMALL, Stage, useGlide, wordText } from '../shared/kit';

const DIRECTION: Record<number, [number, number]> = { 1: [1, 0], [-1]: [-1, 0], 2: [0, 1], [-2]: [0, -1] };
const LETTERS = [1, -1, 2, -2];
const DEPTH = 7;
/** All words without cancellation up to a length. The same list serves every place of the tree. */
const WORDS: number[][] = [[]];
for (let i = 0; i < WORDS.length && WORDS[i].length < DEPTH; i++) for (const x of LETTERS) if (WORDS[i][WORDS[i].length - 1] !== -x) WORDS.push([...WORDS[i], x]);
/** Where a word leads when every step is half as long as the last. */
const place = (w: readonly number[]): [number, number] => w.reduce(([x, y], l, i) => [x + DIRECTION[l][0] * 0.5 ** i, y + DIRECTION[l][1] * 0.5 ** i], [0, 0]);
const inverse = (w: readonly number[]) => w.slice().reverse().map((x) => -x);
/** The universal covering of a figure eight: a tree without end, looked at from wherever you stand. */
export function TreeDemo() {
  const [word, setWord] = useState<number[]>([1, 2]);
  const [step, setStep] = useState(0);
  const glide = useGlide(1, 0.7);
  const queue = useRef<number[]>([]);
  const walk = (x: number) => {
    setStep(x);
    setWord((w) => reduceWord([...w, x]).slice(-400));
    glide.set(0);
    glide.go(1);
  };
  // `word` is already the place after the step; the picture slides from the place before.
  const t = glide.now;
  useEffect(() => {
    if (!glide.moving && queue.current.length) walk(queue.current.shift()!);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when a step has ended
  }, [glide.moving]);
  const spots = useMemo(() => WORDS.map((w) => {
    const now = place(w);
    const before = step ? place(reduceWord([step, ...w])) : now;
    return [before[0] + t * (now[0] - before[0]), before[1] + t * (now[1] - before[1])] as [number, number];
  }), [step, t]);
  const index = useMemo(() => new Map(WORDS.map((w, i) => [w.join(), i])), []);
  const back = inverse(word);
  const send = (letters: number[]) => {
    if (glide.moving || queue.current.length || !letters.length) return;
    queue.current = letters.slice(1);
    walk(letters[0]);
  };
  const scale = (w: number, h: number) => Math.min(w, h) / 4.05;
  return (
    <DemoFrame>
      <Stage
        label={`A branching tree. You stand at ${wordText(word)}. Arrow keys walk.`}
        height={(w) => Math.min(520, Math.max(330, w * 0.62))}
        draw={(ctx, w, h) => {
          const k = scale(w, h);
          const at = (p: readonly number[]): [number, number] => [w / 2 + k * p[0], h / 2 - k * p[1]];
          for (let i = WORDS.length - 1; i > 0; i--) {
            const v = WORDS[i];
            const from = index.get(v.slice(0, -1).join())!;
            const x = v[v.length - 1];
            ctx.globalAlpha = v.length > 5 ? 0.6 : 1;
            line(ctx, ...at(spots[from]), ...at(spots[i]), LETTER[Math.abs(x) - 1], Math.max(0.6, 5.5 - v.length));
          }
          ctx.globalAlpha = 1;
          // The way home, as far as it can be seen.
          const way = Array.from({ length: Math.min(back.length, DEPTH) + 1 }, (_, i) => at(spots[index.get(back.slice(0, i).join())!]));
          if (way.length > 1) polyline(ctx, way, INK.loop, 2.5, [7, 5]);
          WORDS.forEach((v, i) => {
            if (v.length <= 4) disc(ctx, ...at(spots[i]), Math.max(1.5, 7 - 1.5 * v.length), '#cbd5e1');
          });
          if (back.length <= DEPTH) {
            const p = way[way.length - 1];
            disc(ctx, ...p, Math.max(4, 9 - back.length), INK.law);
            if (back.length) label(ctx, 'home', p[0], p[1] - 14, INK.law, 'center', SMALL);
          }
          disc(ctx, ...at([0, 0]), 9, INK.loop);
          // The figure eight below, in a corner.
          const [X, Y, r] = [58, h - 38, 22];
          ctx.fillStyle = 'rgba(10, 10, 26, 0.85)';
          ctx.fillRect(0, h - 78, 118, 78);
          [-1, 1].forEach((s, l) => {
            ctx.strokeStyle = LETTER[l];
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(X + s * r, Y, r, 0, 2 * Math.PI);
            ctx.stroke();
            arrow(ctx, X + s * r - 4 * s, Y - r, X + s * r + 5 * s, Y - r, LETTER[l], 3, 9);
            label(ctx, 'ab'[l], X + s * r, Y, LETTER[l], 'center');
          });
          const l = Math.abs(step) - 1;
          const s = l ? 1 : -1;
          const u = 2 * Math.PI * (step > 0 ? t : 1 - t);
          disc(ctx, step && t < 1 ? X + s * r * (1 - Math.cos(u)) : X, step && t < 1 ? Y - r * Math.sin(u) : Y, 5.5, INK.loop);
        }}
        pointer={{
          start: (x, y, w, h) => {
            const k = scale(w, h);
            let [best, far] = [-1, 24];
            WORDS.forEach((v, i) => {
              const d = Math.hypot(w / 2 + k * spots[i][0] - x, h / 2 - k * spots[i][1] - y) + v.length * 2;
              if (v.length && v.length <= 5 && d < far) [best, far] = [i, d];
            });
            if (best > 0) send(WORDS[best]);
            return null;
          },
          move: () => {},
        }}
        onKeyDown={(e) => {
          const x = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 2, ArrowDown: -2 }[e.key];
          if (!x) return;
          e.preventDefault();
          send([x]);
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {LETTERS.map((x) => <ActionButton key={x} disabled={glide.moving} onClick={() => send([x])}>{wordText([x])}</ActionButton>)}
          <ActionButton primary disabled={glide.moving} onClick={() => send([1, 2, -1, -2])}>Walk a b a⁻¹ b⁻¹</ActionButton>
          <ActionButton disabled={glide.moving || !word.length} onClick={() => send(back.length > 12 ? [] : back)}>Go home</ActionButton>
          {back.length > 12 && <ActionButton onClick={() => { setStep(0); setWord([]); }}>Jump home</ActionButton>}
        </div>
        <Legend><Key colour={LETTER[0]}>a, to the right</Key><Key colour={LETTER[1]}>b, upwards</Key><Key colour={INK.loop} dashed>the only way home</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={word.length > 7 ? `… ${wordText(word.slice(-5))}` : wordText(word)} label="your place, which is the word that leads here" tone="amber" />
          <DemoStat value={word.length} label={`steps from home. There are ${word.length === 0 ? '1 place' : word.length > 12 ? `4 × 3^${word.length - 1} places` : `${(4 * 3 ** (word.length - 1)).toLocaleString('en-US')} places`} at this distance`} />
        </div>
        <Callout>Every place looks like every other: four roads, right and left along a, up and down along b. The tree has no loops, so a walk closes only if it goes back the way it came. That is why a b a⁻¹ b⁻¹ is not nothing in a figure eight.</Callout>
        <DemoNote>Tap a place to walk there. The tree is drawn from where you stand, with each road half as long as the one before. The lengths have no meaning. In the figure eight below, the dot runs round a loop for each road you take.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
