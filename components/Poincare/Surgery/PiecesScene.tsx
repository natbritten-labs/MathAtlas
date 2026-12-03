'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import type { SurgeryRun } from '@/lib/poincare/neck';
import { embedProfile, profile, type RicciState } from '@/lib/poincare/ricci';
import { INK } from '../shared/canvas';
import { curvatureRgb } from '../RicciFlow/flowKit';

/**
 * Every live piece of a flow with surgery, drawn as a surface of revolution about a horizontal axis
 * (top pole on the left), coloured by scalar curvature. During a surgery the cut slice is drawn as a
 * yellow disc, the two pieces drift apart and their new caps grow over the open ends. A piece that
 * shrinks away leaves a fading "S³" label. State comes in through refs; `tick` marks it changed.
 */

const AROUND = 48;

/** A surgery being animated: progress runs from 0 to 1. */
export interface CutAnimation {
  progress: number;
  /** World x of the cut and the neck radius there. */
  x: number;
  radius: number;
  children: [number, number];
  /** How far apart the two pieces end up. */
  gap: number;
}

/** A piece that just vanished, for its label. */
export interface Vanishing {
  id: number;
  x: number;
  /** Scene seconds when it vanished (set by the scene the first time it sees it). */
  at: number | null;
}

export interface PiecesSceneProps {
  run: React.MutableRefObject<SurgeryRun | null>;
  /** World x of each piece's centre. */
  offsets: React.MutableRefObject<Map<number, number>>;
  anim: React.MutableRefObject<CutAnimation | null>;
  vanished: React.MutableRefObject<Vanishing[]>;
  tick: number;
  colourScale: number;
  /** Half the length of the starting chain, for framing the camera. */
  halfLength: number;
  height: number;
}

const smooth = (u: number) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

interface PieceMesh {
  mesh: THREE.Mesh;
  rows: number;
}

function makeMesh(rows: number): PieceMesh {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rows * (AROUND + 1) * 3), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rows * (AROUND + 1) * 3), 3));
  const index: number[] = [];
  for (let i = 0; i < rows - 1; i++)
    for (let j = 0; j < AROUND; j++) {
      const a = i * (AROUND + 1) + j;
      const b = a + AROUND + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  geometry.setIndex(index);
  const material = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 35, specular: 0x222222 });
  return { mesh: new THREE.Mesh(geometry, material), rows };
}

function disposeMesh(group: THREE.Group, m: PieceMesh) {
  group.remove(m.mesh);
  m.mesh.geometry.dispose();
  (m.mesh.material as THREE.Material).dispose();
}

/**
 * Write a piece into its mesh at world offset `x0`. `capLimit`, while a new cap is growing, clips the
 * meridian at that arclength: nodes beyond it sit on the ring there, so the end looks open.
 */
function fillMesh(m: PieceMesh, state: RicciState, x0: number, scale: number, clip: { end: 'top' | 'bottom'; at: number } | null) {
  const e = embedProfile(state);
  const p = profile(state);
  const rows = m.rows;
  const geometry = m.mesh.geometry;
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
  const col = geometry.getAttribute('color') as THREE.BufferAttribute;
  // The clip ring, by interpolation along the meridian.
  let ringR = 0;
  let ringZ = 0;
  if (clip) {
    for (let i = 0; i < rows - 1; i++)
      if (p.s[i] <= clip.at && clip.at <= p.s[i + 1]) {
        const u = (clip.at - p.s[i]) / Math.max(1e-12, p.s[i + 1] - p.s[i]);
        ringR = e.r[i] + u * (e.r[i + 1] - e.r[i]);
        ringZ = e.z[i] + u * (e.z[i + 1] - e.z[i]);
      }
  }
  for (let i = 0; i < rows; i++) {
    let r = e.r[i];
    let z = e.z[i];
    if (clip && ((clip.end === 'bottom' && p.s[i] > clip.at) || (clip.end === 'top' && p.s[i] < clip.at))) {
      r = ringR;
      z = ringZ;
    }
    const [cr, cg, cb] = curvatureRgb(p.scalar[i] * state.scale * state.scale, scale);
    for (let j = 0; j <= AROUND; j++) {
      const phi = (2 * Math.PI * j) / AROUND;
      const v = i * (AROUND + 1) + j;
      pos.setXYZ(v, x0 - z, r * Math.cos(phi), r * Math.sin(phi));
      col.setXYZ(v, cr, cg, cb);
    }
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

export function PiecesScene({ run, offsets, anim, vanished, tick, colourScale, halfLength, height }: PiecesSceneProps) {
  const live = useRef({ tick, colourScale, halfLength, seen: -1 });
  live.current.tick = tick;
  live.current.colourScale = colourScale;
  live.current.halfLength = halfLength;

  const containerRef = useThreeScene(
    { height, cameraPosition: [0, -12, 5], minDistance: 2, maxDistance: 40, fov: 40 },
    ({ scene, camera, controls }) => {
      const group = new THREE.Group();
      scene.add(group);
      const meshes = new Map<number, PieceMesh>();
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(1, 48),
        new THREE.MeshBasicMaterial({ color: INK.cut, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
      );
      disc.rotation.y = Math.PI / 2;
      disc.visible = false;
      scene.add(disc);
      const labels = new Map<number, THREE.Sprite>();
      let framed = -1;
      let lastAnim = -1;

      return (time) => {
        const L = live.current;
        // Frame the camera on the chain when it changes length.
        if (framed !== L.halfLength) {
          framed = L.halfLength;
          const d = Math.max(4, L.halfLength * 2.7);
          camera.position.set(0, -d, d * 0.42);
          controls.target.set(0, 0, 0);
          controls.update();
        }
        const a = anim.current;
        const animKey = a ? a.progress : -1;
        const r = run.current;
        if (L.seen !== L.tick || animKey !== lastAnim) {
          L.seen = L.tick;
          lastAnim = animKey;
          const alive = new Set<number>();
          if (r)
            for (const piece of r.pieces) {
              if (piece.status !== 'alive') continue;
              alive.add(piece.id);
              const rows = piece.state.psi.length;
              let m = meshes.get(piece.id);
              if (!m || m.rows !== rows) {
                if (m) disposeMesh(group, m);
                m = makeMesh(rows);
                meshes.set(piece.id, m);
                group.add(m.mesh);
              }
              let x0 = offsets.current.get(piece.id) ?? 0;
              let clip: { end: 'top' | 'bottom'; at: number } | null = null;
              if (a && piece.newCap && a.children.includes(piece.id)) {
                const apart = smooth(a.progress / 0.45);
                const sign = piece.id === a.children[0] ? 1 : -1;
                x0 += sign * (a.gap / 2) * (1 - apart);
                const grow = smooth((a.progress - 0.4) / 0.55);
                const total = profile(piece.state).length;
                const { end, at } = piece.newCap;
                clip = end === 'bottom' ? { end, at: at + grow * (total - at) } : { end, at: at * (1 - grow) };
              }
              fillMesh(m, piece.state, x0, L.colourScale, clip);
            }
          for (const [id, m] of meshes)
            if (!alive.has(id)) {
              disposeMesh(group, m);
              meshes.delete(id);
            }
          // The cut disc.
          if (a) {
            disc.visible = true;
            const size = Math.max(0.06, a.radius * 1.7) * (0.6 + 0.4 * smooth(a.progress / 0.2));
            disc.scale.set(size, size, size);
            disc.position.set(a.x, 0, 0);
            (disc.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - smooth((a.progress - 0.75) / 0.25));
          } else disc.visible = false;
        }
        // Labels for pieces that vanished: rise and fade over three seconds.
        for (const v of vanished.current) {
          if (v.at === null) v.at = time;
          let sprite = labels.get(v.id);
          if (!sprite) {
            sprite = textSprite('S³: round, vanished', { color: INK.good, size: 0.32, font: '600 54px system-ui, sans-serif' });
            labels.set(v.id, sprite);
            scene.add(sprite);
          }
          const age = time - v.at;
          sprite.position.set(v.x, 0, 0.5 + 0.25 * Math.min(age, 3));
          (sprite.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - Math.max(0, age - 1.5) / 1.5);
        }
        for (const [id, sprite] of labels)
          if (!vanished.current.some((v) => v.id === id) || (sprite.material as THREE.SpriteMaterial).opacity <= 0) {
            scene.remove(sprite);
            (sprite.material as THREE.SpriteMaterial).map?.dispose();
            sprite.material.dispose();
            labels.delete(id);
            vanished.current = vanished.current.filter((v) => v.id !== id);
          }
      };
    }
  );

  return <div ref={containerRef} className="w-full" style={{ height }} role="img" aria-label="The pieces of the 3-sphere under Ricci flow with surgery, coloured by curvature; drag to turn them" />;
}
