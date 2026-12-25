'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { ball, inverse, orbit, pieceSize, treePoint, turn, type Letter } from '@/lib/measure-theory/freegroup';
import { Board, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, OptionGroup, count, disc, label, useSimLoop, useStill } from '../shared/kit';
import { LETTER, LETTER_INK, START, globe, place } from './scene';

const DIM = '#334155';

export function OnePieceBecomesThree() {
  const [depth, setDepth] = useState(5);
  const [show, setShow] = useState<'all' | 'a' | 'b'>('all');
  const [percent, setPercent] = useState(0);
  const [moving, setMoving] = useState(false);
  const still = useStill();
  const holder = useRef<HTMLDivElement>(null);
  const goal = useRef(100);
  useSimLoop((dt) => {
    const next = goal.current > percent ? Math.min(goal.current, percent + 45 * dt) : Math.max(goal.current, percent - 45 * dt);
    setPercent(next);
    if (next === goal.current) setMoving(false);
  }, moving, holder);
  const words = useMemo(() => ball(depth), [depth]);
  const points = useMemo(() => orbit(words, START), [words]);
  const mover: Letter = show === 'b' ? 2 : 0;
  const colourOf = (i: number) => {
    const l = words.words[i][0];
    if (l === undefined) return show === 'all' ? INK.exact : DIM;
    return show === 'all' || l === mover || l === inverse(mover) ? LETTER_INK[l] : DIM;
  };
  const moves = (i: number) => show !== 'all' && words.words[i][0] === mover;
  const latest = useRef({ percent, moves });
  latest.current = { percent, moves };
  const go = (to: number) => {
    goal.current = to;
    if (still) setPercent(to);
    else setMoving(true);
  };
  const size = (i: number) => 0.055 * 0.8 ** words.words[i].length + 0.008;

  const build = useCallback(() => {
    const root = globe();
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), points.length);
    mesh.name = 'orbit';
    mesh.frustumCulled = false;
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    points.forEach((p, i) => {
      const s = size(i);
      m.makeScale(s, s, s).setPosition(place(p));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.set(colourOf(i)));
    });
    root.add(mesh);
    return root;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, show]);
  const drawn = useRef<{ mesh: THREE.Object3D | null; percent: number }>({ mesh: null, percent: 0 });
  const onFrame = (root: THREE.Object3D) => {
    const mesh = root.getObjectByName('orbit') as THREE.InstancedMesh | undefined;
    const now = latest.current;
    if (!mesh || (drawn.current.mesh === mesh && drawn.current.percent === now.percent)) return;
    drawn.current = { mesh, percent: now.percent };
    const m = new THREE.Matrix4();
    points.forEach((p, i) => {
      if (!now.moves(i)) return;
      const s = size(i);
      m.makeScale(s, s, s).setPosition(place(turn(inverse(mover), p, now.percent / 100)));
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  const spots = useMemo(() => words.words.map((w) => treePoint(w)), [words]);
  const up = useMemo(() => {
    const index = new Map(words.words.map((w, i) => [w.join(''), i]));
    return words.words.map((w) => index.get(w.slice(0, -1).join(''))!);
  }, [words]);
  const tree = ({ ctx, x, y }: Pen) => {
    const f = percent / 100;
    const e = f * f * (3 - 2 * f);
    const at = (i: number): [number, number] => {
      if (!moves(i)) return spots[i];
      const to = spots[words.rest[i]];
      return [spots[i][0] + e * (to[0] - spots[i][0]), spots[i][1] + e * (to[1] - spots[i][1])];
    };
    // Resting links first, then the ones that move, then the points.
    for (const pass of [false, true]) for (let i = 1; i < spots.length; i++) {
      if (moves(i) !== pass) continue;
      // In the flat picture a word hangs from the word without its last letter.
      const [a, b] = [at(i), at(up[i])];
      if (moves(i) && !moves(up[i]) && f > 0.02) continue;
      ctx.globalAlpha = Math.max(0.3, 1 - words.words[i].length * 0.1);
      ctx.strokeStyle = colourOf(i);
      ctx.lineWidth = Math.max(0.7, 3.2 - 0.5 * words.words[i].length);
      ctx.beginPath();
      ctx.moveTo(x(a[0]), y(a[1]));
      ctx.lineTo(x(b[0]), y(b[1]));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const pass of [false, true]) for (let i = 0; i < spots.length; i++) if (moves(i) === pass) disc(ctx, x(at(i)[0]), y(at(i)[1]), Math.max(1, 5.5 - words.words[i].length), colourOf(i));
    for (const l of [0, 1, 2, 3] as const) {
      const [px, py] = treePoint([l]);
      if (percent < 1 || l === inverse(mover)) label(ctx, `${LETTER[l]} …`, x(px * 1.02 + (l > 1 ? 0.14 : 0)), y(py * 1.02 + (l > 1 ? 0 : 0.14)), LETTER_INK[l], 'center', 'italic 15px ui-serif, Georgia, serif');
    }
  };
  const n = pieceSize(depth);
  return (
    <DemoFrame>
      <div ref={holder} className="grid grid-cols-1 sm:grid-cols-2">
        <SpaceScene build={build} contentKey={`${depth}${show}`} onFrame={onFrame} height={380} distance={5.6} label="The orbit of one point on the ball, coloured by the last turn made" />
        <Board view={[-2.05, 2.05, -2.05, 2.05]} height={380} even draw={tree} label="The same points as a tree of words, coloured by first letter" />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Pieces" value={show} onValueChange={(v) => (setMoving(false), setShow(v), setPercent(0))} options={[{ value: 'all', label: 'All four pieces' }, { value: 'a', label: 'First copy' }, { value: 'b', label: 'Second copy' }]} />
        {show !== 'all' && (
          <>
            <LabeledSlider label={<>Turn the piece <em>{LETTER[mover]}</em> back by one <em>{LETTER[mover]}</em></>} aria-label="Turn the piece back" displayValue={`${Math.round(percent)}%`} value={Math.round(percent)} min={0} max={100} onValueChange={(v) => (setMoving(false), setPercent(v))} />
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => go(percent > 50 ? 0 : 100)}>{percent > 50 ? 'Turn it back' : 'Turn the piece'}</ActionButton>
            </div>
          </>
        )}
        <LabeledSlider label="Longest word drawn" value={depth} min={1} max={6} onValueChange={(d) => (setMoving(false), setDepth(d))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(points.length)} label="points of the orbit drawn" />
          <DemoStat value={count(n)} label="of them in each of the four pieces" />
        </div>
        <DemoCallout>
          {show === 'all'
            ? `Every point reached from the start has one word that leads to it. Sort the points by the first letter of the word, which is the last turn made. That gives four pieces with ${count(n)} points each, and the start itself.`
            : percent < 1
              ? `Keep only two of the four pieces: words that begin with ${LETTER[mover]}, and words that begin with ${LETTER[inverse(mover)]}. Now turn the first of them as one solid thing.`
              : percent > 99
                ? `The turn struck off the first letter. What is left may begin with anything except ${LETTER[inverse(mover)]}, so the turned piece now lies on the places of three pieces and the start. With the ${mover ? 'amber' : 'violet'} piece the whole orbit is there again, made from two pieces out of four. The other two make a second one.`
                : 'The piece turns as a solid thing. No distances inside it change on the ball. The tree is only a chart of the words, so there it has to stretch.'}{' '}
          Only words of up to {depth} {depth === 1 ? 'letter' : 'letters'} are drawn, so the turned piece reaches one letter less far. The full orbit has no end, and there nothing is missing.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
