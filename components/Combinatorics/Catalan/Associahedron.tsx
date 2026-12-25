'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';
import { associahedron, diagonals, rotateUp, shortestWalk, spell, treeToTriangles, treeToWord, wordToTree, type Tree } from '@/lib/combinatorics/catalan';
import { DemoCallout, INK, Stage, Words, pressable, several, tint } from '../shared/kit';

const product = (t: Tree): string => {
  let leaf = 0;
  const read = (k: number): string => (k < 0 ? 'abcde'[leaf++] : `(${read(t.left[k])}${read(t.right[k])})`);
  return read(t.root).slice(1, -1);
};

const S = 0.7;
/** The corners of the solid, moved so that the middle of its box is at the centre of the scene. */
const centred = (corners: [number, number, number][]) => {
  const all = corners.map((c) => new THREE.Vector3(c[2], c[0], c[1]));
  const middle = new THREE.Box3().setFromPoints(all).getCenter(new THREE.Vector3());
  return all.map((c) => c.sub(middle).multiplyScalar(S));
};

/** The solid whose corners are the 14 ways to cut a hexagon into triangles, and whose edges are flips. */
export function Associahedron() {
  const solid = useMemo(associahedron, []);
  const corners = useMemo(() => centred(solid.corners), [solid]);
  const [at, setAt] = useState(0);
  const [kept, setKept] = useState<string | null>(null);
  const [trail, setTrail] = useState<number[]>([0]);
  const [goal, setGoal] = useState<number | null>(null);
  const place = useRef<THREE.Vector3 | null>(null);
  const tree = wordToTree(solid.words[at]);
  const mine = diagonals(tree);
  const index = useMemo(() => new Map(solid.words.map((w, i) => [spell(w), i])), [solid]);
  const visited = new Set(trail);
  const face = solid.faces.find((f) => f.ends.join() === kept && f.ring.includes(at));
  const path = goal === null ? [] : shortestWalk(14, solid.edges, at, goal);

  const go = (to: number) => {
    setAt(to);
    setTrail((t) => [...t, to]);
    if (to === goal) setGoal(null);
  };
  const flip = (node: number) => go(index.get(spell(treeToWord(rotateUp(tree, node))))!);

  const build = () => {
    const group = new THREE.Group();
    for (const f of solid.faces) {
      const pts = f.ring.map((i) => corners[i]);
      const geometry = new THREE.BufferGeometry();
      const flat: number[] = [];
      for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) flat.push(p.x, p.y, p.z);
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
      geometry.computeVertexNormals();
      const on = f.ends.join() === face?.ends.join();
      group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: on ? INK.main : pts.length === 5 ? '#334a7d' : '#3a3566', side: THREE.DoubleSide, transparent: true, opacity: on ? 0.75 : 0.42, roughness: 0.7, depthWrite: false })));
    }
    const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, colour: string) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.5 }));
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      group.add(mesh);
    };
    const onPath = new Set(path.slice(1).map((v, i) => [path[i], v].sort((a, b) => a - b).join()));
    for (const [a, b] of solid.edges) {
      const mark = onPath.has([a, b].join());
      rod(corners[a], corners[b], mark ? 0.045 : 0.02, mark ? INK.good : '#cbd5e1');
    }
    corners.forEach((c, i) => {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(i === goal ? 0.12 : 0.075, 18, 14), new THREE.MeshStandardMaterial({ color: i === goal ? INK.good : visited.has(i) ? INK.main : '#e2e8f0', roughness: 0.4 }));
      ball.position.copy(c);
      group.add(ball);
    });
    const you = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 16), new THREE.MeshStandardMaterial({ color: INK.point, emissive: INK.point, emissiveIntensity: 0.35 }));
    you.name = 'you';
    you.position.copy(place.current ?? corners[at]);
    group.add(you);
    return group;
  };
  const onFrame = (root: THREE.Object3D) => {
    const you = root.getObjectByName('you');
    if (!you) return;
    you.position.lerp(corners[at], 0.14);
    place.current = you.position.clone();
  };
  return (
    <DemoFrame>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <SpaceScene build={build} onFrame={onFrame} contentKey={`${at}|${face?.ends.join()}|${goal}|${visited.size}`} height={400} distance={7.6} label="A solid with 14 corners, 21 edges, six pentagons and three four-sided faces. A yellow ball marks the hexagon you are holding." />
        <Stage height={(w) => Math.min(w, 400)} label={`A hexagon cut into four triangles, the same as the product ${product(tree)}`}>
          {(w, h) => {
            const r = Math.min(w, h) / 2 - 44;
            const p = (i: number): [number, number] => {
              const a = Math.PI / 2 + Math.PI / 6 + (Math.PI * i) / 3;
              return [w / 2 + r * Math.cos(a), h / 2 - 6 + r * Math.sin(a)];
            };
            return (
              <>
                {treeToTriangles(tree).map((t, k) => <polygon key={k} points={t.map((c) => p(c).join()).join(' ')} fill={tint(k)} fillOpacity={0.75} stroke={INK.background} />)}
                {mine.map(({ node, ends }) => {
                  const [a, b] = [p(ends[0]), p(ends[1])];
                  const held = ends.join() === kept;
                  return (
                    <g key={node} {...pressable(`Flip the cut between corners ${ends[0]} and ${ends[1]}`, () => flip(node))}>
                      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="transparent" strokeWidth={26} />
                      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={held ? INK.main : INK.exact} strokeWidth={held ? 7 : 4} />
                    </g>
                  );
                })}
                {'abcde'.split('').map((c, i) => {
                  const [a, b] = [p(i), p(i + 1)];
                  const [x, y] = [(a[0] + b[0]) / 2 - w / 2, (a[1] + b[1]) / 2 - h / 2 + 6];
                  return <Words key={c} x={w / 2 + x * 1.16} y={h / 2 - 6 + y * 1.16} size={14} bold>{c}</Words>;
                })}
                <Words x={w / 2} y={h - 12} size={16} bold colour={INK.point}>{product(tree)}</Words>
              </>
            );
          }}
        </Stage>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {mine.map(({ ends, node }) => (
            <ActionButton key={node} onClick={() => setKept(kept === ends.join() ? null : ends.join())} aria-label={`${kept === ends.join() ? 'Let go of' : 'Hold on to'} the cut ${ends.join('–')}`}>{kept === ends.join() ? 'Let go of' : 'Hold on to'} cut {ends.join('–')}</ActionButton>
          ))}
          <ActionButton primary onClick={() => {
            // The corner furthest from here, first in the list of equals.
            const far = solid.words.map((_, i) => shortestWalk(14, solid.edges, at, i).length);
            setGoal(far.indexOf(Math.max(...far)));
          }}>Set a distant goal</ActionButton>
          <ActionButton onClick={() => { setTrail([at]); setGoal(null); }}>Clear the trail</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${visited.size} of 14`} label="corners you have visited" />
          <DemoStat value={trail.length - 1} label="flips so far" tone="amber" />
          <DemoStat value={goal === null ? '—' : path.length - 1} label="flips to the goal, at best" tone="teal" />
        </div>
        <DemoCallout>
          {goal !== null
            ? `The goal is ${product(wordToTree(solid.words[goal]))}. The teal edges show one shortest way: ${several(path.length - 1, 'flip')}. No two corners of this solid are more than four apart.`
            : face
              ? `Hold one cut and move the others: you stay on one face. This one has ${face.ring.length} corners, because ${face.ring.length === 5 ? 'the cut leaves a pentagon, and a pentagon can be cut in five ways' : 'the cut leaves two four-sided pieces, each with two ways, and 2 × 2 = 4'}.`
              : visited.size === 14
                ? 'You have been to all 14 corners, which is the fourth Catalan number.'
                : 'Tap a cut in the hexagon. It flips, two brackets in the product move, and the yellow ball runs along one edge of the solid. Every corner has three cuts and so three edges.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
