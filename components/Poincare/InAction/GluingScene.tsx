'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { textSprite, tubeFromPoints, useThreeScene } from '@/components/Calculus/shared/three';
import { FACE_MAPS, analyseGluing } from '@/lib/poincare/ideal';
import { GLUE, INK } from '../shared/canvas';
import { EDGE_CLASS_COLOURS, PAIR_LETTERS, TET_COLOURS } from './kit';

/**
 * One three.js scene with two views: the figure-eight knot as a tube, and the two tetrahedra whose
 * gluing is its complement. Faces are coloured by the face pairing (A–D), edges by which of the two
 * edges of the glued complex they become, and corners are numbered 0–3. A selected pairing is drawn
 * solid and the others faint. State comes in through refs.
 */

export type SceneView = 'knot' | 'tetrahedra';

interface GluingSceneProps {
  view: SceneView;
  /** The face pairing (0–3, for A–D) to highlight, or null for all. */
  pair: number | null;
  height: number;
}

const CORNERS: [number, number, number][] = [
  [1, 1, 1],
  [1, -1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
];
const SIZE = 0.95;
const OFFSET = 1.75;

const v3 = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

function rod(a: THREE.Vector3, b: THREE.Vector3, colour: THREE.ColorRepresentation, radius: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 10, 1), new THREE.MeshPhongMaterial({ color: colour, shininess: 40 }));
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return mesh;
}

/** The figure-eight knot: ((2 + cos 2t) cos 3t, (2 + cos 2t) sin 3t, sin 4t), scaled. */
function knotPoints(): [number, number, number][] {
  const pts: [number, number, number][] = [];
  const n = 240;
  for (let k = 0; k < n; k++) {
    const t = (2 * Math.PI * k) / n;
    const r = 2 + Math.cos(2 * t);
    pts.push([0.62 * r * Math.cos(3 * t), 0.62 * r * Math.sin(3 * t), 0.62 * Math.sin(4 * t)]);
  }
  pts.push(pts[0]);
  return pts;
}

/** For each tetrahedron and face, the pairing it belongs to. */
function pairOfFace(tet: 0 | 1, face: number): number {
  if (tet === 0) return face;
  return FACE_MAPS.findIndex((m, i) => m[i] === face);
}

export function GluingScene({ view, pair, height }: GluingSceneProps) {
  const viewRef = useRef(view);
  const pairRef = useRef(pair);
  const dirty = useRef(true);
  useEffect(() => {
    viewRef.current = view;
    pairRef.current = pair;
    dirty.current = true;
  }, [view, pair]);

  const containerRef = useThreeScene({ height, cameraPosition: [0.5, -7.2, 3.4], minDistance: 3, maxDistance: 16 }, ({ scene }) => {
    const knot = new THREE.Group();
    const tube = tubeFromPoints(knotPoints(), INK.loop, 0.16);
    knot.add(tube);
    scene.add(knot);

    const tets = new THREE.Group();
    scene.add(tets);
    const analysis = analyseGluing();
    const classOf = (tet: 0 | 1, a: number, b: number) =>
      analysis.edgeClasses.findIndex((cls) => cls.some((e) => e.tet === tet && e.a === Math.min(a, b) && e.b === Math.max(a, b)));

    const faceMaterials: { material: THREE.MeshPhongMaterial; pair: number; label: THREE.Sprite }[] = [];
    ([0, 1] as const).forEach((tet) => {
      const centre = new THREE.Vector3(tet === 0 ? -OFFSET : OFFSET, 0, 0);
      const corner = (k: number) => v3(CORNERS[k]).multiplyScalar(SIZE).add(centre);
      for (let face = 0; face < 4; face++) {
        const others = [0, 1, 2, 3].filter((k) => k !== face).map(corner);
        const geometry = new THREE.BufferGeometry().setFromPoints(others);
        geometry.setIndex([0, 1, 2]);
        geometry.computeVertexNormals();
        const p = pairOfFace(tet, face);
        const material = new THREE.MeshPhongMaterial({ color: GLUE[p], transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
        tets.add(new THREE.Mesh(geometry, material));
        const mid = others.reduce((acc, q) => acc.add(q), new THREE.Vector3()).multiplyScalar(1 / 3);
        const out = mid.clone().sub(centre).multiplyScalar(0.25);
        const label = textSprite(PAIR_LETTERS[p], { color: GLUE[p], size: 0.36, font: 'bold 64px sans-serif' });
        label.position.copy(mid).add(out);
        tets.add(label);
        faceMaterials.push({ material, pair: p, label });
      }
      for (let a = 0; a < 4; a++) {
        for (let b = a + 1; b < 4; b++) {
          tets.add(rod(corner(a), corner(b), EDGE_CLASS_COLOURS[classOf(tet, a, b)], 0.035));
        }
        const tag = textSprite(String(a), { color: '#f8fafc', size: 0.3, font: 'bold 60px sans-serif' });
        tag.position.copy(corner(a)).add(corner(a).sub(centre).multiplyScalar(0.22));
        tets.add(tag);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshPhongMaterial({ color: TET_COLOURS[tet] }));
        dot.position.copy(corner(a));
        tets.add(dot);
      }
      const name = textSprite(tet === 0 ? 'shape z' : 'shape w', { color: TET_COLOURS[tet], size: 0.32, font: 'italic 60px Georgia, serif' });
      name.position.set(centre.x, 0, -1.65);
      tets.add(name);
    });

    return (time) => {
      const showKnot = viewRef.current === 'knot';
      knot.visible = showKnot;
      tets.visible = !showKnot;
      knot.rotation.z = time * 0.25;
      if (dirty.current) {
        dirty.current = false;
        const sel = pairRef.current;
        for (const f of faceMaterials) {
          const on = sel === null || f.pair === sel;
          f.material.opacity = sel === null ? 0.45 : on ? 0.85 : 0.08;
          (f.label.material as THREE.SpriteMaterial).opacity = on ? 1 : 0.2;
        }
      }
    };
  });

  return <div ref={containerRef} className="w-full overflow-hidden" style={{ height }} />;
}
