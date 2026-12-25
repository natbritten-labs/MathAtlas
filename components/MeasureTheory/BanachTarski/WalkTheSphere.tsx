'use client';

import React, { useCallback, useMemo, useState } from 'react';
import * as THREE from 'three';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { seeded } from '@/lib/measure-theory/random';
import { LETTERS, ball, inverse, matrixOf, modFive, reduce, treePoint, turn, type Letter, type Vec } from '@/lib/measure-theory/freegroup';
import { Board, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, Key, Legend, disc, line, several } from '../shared/kit';
import { LETTER, LETTER_INK, START, globe, place } from './scene';

const LONGEST = 12;
const TWIGS = ball(5).words.slice(1).map((w) => ({ at: treePoint(w), up: treePoint(w.slice(0, -1)) }));

export function WalkTheSphere() {
  /** In the order the turns were made; the word is written the other way round. */
  const [steps, setSteps] = useState<Letter[]>([0, 2, 0]);
  const [seed, setSeed] = useState(1);
  const [undone, setUndone] = useState(false);
  const word = useMemo(() => [...steps].reverse(), [steps]);
  const matrix = useMemo(() => matrixOf(word), [word]);
  const rest = modFive(matrix);
  const path = useMemo(() => steps.reduce<Vec[]>((p, l) => [...p, turn(l, p[p.length - 1])], [START]), [steps]);
  const end = path[path.length - 1];
  const gap = Math.hypot(...end.map((v, i) => v - START[i]));
  const add = (l: Letter) => {
    const next = reduce([...steps, l]);
    setUndone(next.length < steps.length);
    if (next.length <= LONGEST) setSteps(next);
  };
  const wander = () => {
    const rand = seeded(seed);
    const out: Letter[] = [];
    while (out.length < 8) {
      const l = LETTERS[Math.floor(4 * rand())];
      if (!out.length || out[out.length - 1] !== inverse(l)) out.push(l);
    }
    setSeed(seed + 1);
    setUndone(false);
    setSteps(out);
  };
  const build = useCallback(() => {
    const root = globe();
    steps.forEach((l, i) => {
      const arc = Array.from({ length: 25 }, (_, k) => place(turn(l, path[i], k / 24), 1.012));
      root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 24, 0.018, 6), new THREE.MeshBasicMaterial({ color: LETTER_INK[l] })));
    });
    path.forEach((p, i) => {
      const last = i === path.length - 1;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(i === 0 || last ? 0.07 : 0.04, 18, 14), new THREE.MeshBasicMaterial({ color: i === 0 ? INK.exact : last ? INK.inner : '#94a3b8' }));
      dot.position.copy(place(p, 1.012));
      root.add(dot);
    });
    return root;
  }, [steps, path]);
  const tree = ({ ctx, x, y }: Pen) => {
    for (const { at, up } of TWIGS) line(ctx, x(up[0]), y(up[1]), x(at[0]), y(at[1]), 'rgba(148,163,184,0.22)', 1);
    const spots = steps.map((_, i) => treePoint(steps.slice(0, i + 1)));
    spots.forEach((p, i) => {
      const from = i ? spots[i - 1] : [0, 0];
      line(ctx, x(from[0]), y(from[1]), x(p[0]), y(p[1]), LETTER_INK[steps[i]], Math.max(1.5, 4 - 0.4 * i));
    });
    disc(ctx, x(0), y(0), 5.5, INK.exact);
    if (spots.length) disc(ctx, x(spots[spots.length - 1][0]), y(spots[spots.length - 1][1]), 5.5, INK.inner);
  };
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 sm:grid-cols-2">
        <SpaceScene build={build} contentKey={steps.join('')} height={380} distance={6} label="A point on a ball, moved by a chain of turns about two axes" />
        <Board view={[-2.05, 2.05, -2.05, 2.05]} height={380} even draw={tree} label="The same walk on a map of all words, which is a tree without loops" />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>start</Key>
          <Key colour={INK.inner}>now</Key>
          {LETTERS.filter((l) => l % 2 === 0).map((l) => <Key key={l} colour={LETTER_INK[l]}>turn {LETTER[l]}, {l ? 'about the level axis' : 'about the upright axis'}</Key>)}
        </Legend>
        <div className="flex flex-wrap gap-2">
          {LETTERS.map((l) => (
            <ActionButton key={l} primary onClick={() => add(l)} disabled={steps.length >= LONGEST && steps[steps.length - 1] !== inverse(l)} aria-label={`turn ${LETTER[l]}`}>
              <span className="font-serif text-base italic">{LETTER[l]}</span>
            </ActionButton>
          ))}
          <ActionButton onClick={wander}>Eight at random</ActionButton>
          <ActionButton onClick={() => (setSteps([]), setUndone(false))}>Back to the start</ActionButton>
        </div>
        <p className="min-h-7 break-all font-serif text-lg italic text-foreground" aria-label="the word">{word.length ? word.map((l) => LETTER[l]).join(' ') : 'no turns yet'}</p>
        <div className="overflow-x-auto">
          <table className="font-mono text-xs tabular-nums text-muted-foreground" aria-label={`the turn as a matrix, times 5 to the power ${word.length}, and its remainders on division by 5`}>
            <tbody>
              {[0, 1, 2].map((r) => (
                <tr key={r}>
                  {[0, 1, 2].map((c) => <td key={c} className="px-2 py-1 text-right">{matrix[3 * r + c].toLocaleString('en-US').replace('-', '−')}</td>)}
                  <td className="px-4 text-foreground">{r === 1 ? 'leaves' : ''}</td>
                  {[0, 1, 2].map((c) => <td key={c} className={`px-2 text-right ${rest[3 * r + c] ? 'font-bold text-module' : ''}`}>{rest[3 * r + c]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={word.length} label="letters in the word" />
          <DemoStat value={gap < 1e-9 ? '0' : gap.toFixed(4)} label="distance from the start, for a ball of radius 1" />
        </div>
        <DemoCallout>
          {undone ? 'That turn undid the one before, so the two letters cancel. ' : ''}
          {word.length === 0
            ? 'The flat picture is a map of all words, and it has no loops. Each letter turns the ball by the angle whose cosine is 3/5, about 53 degrees. Can any chain of turns bring the ball home, other than by undoing itself?'
            : `The first table is the whole turn times 5^{${word.length}}, all in whole numbers. The second gives the remainders on division by 5, and ${several(rest.filter(Boolean).length, 'is', 'are')} not 0. If the ball were home, every one would be 0. So these ${several(word.length, 'letter')} do not bring it home.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
