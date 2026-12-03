'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import { arcPoints, oneTwentyCell } from '@/lib/poincare/dodecahedral';
import { stereographic, type Quat } from '@/lib/poincare/s3';
import { INK } from '../shared/canvas';

/**
 * The 120-cell in stereographic projection from −1: the cell around 1 at the centre, then shells of cells
 * further out in S³ (and further out in the picture). Edges are great-circle arcs in S³, projected. A
 * dot marks each cell's centre (the cell around −1 has its centre at infinity); tap one to pick it.
 */

interface OneTwentySceneProps {
  /** Show cells in shells 0..shells. */
  shells: number;
  selected: number | null;
  onPick: (cell: number) => void;
  height: number;
}

/** Scale of the picture: S³ is projected to ℝ³ and multiplied by this. */
const SCALE = 3;
const ARC_STEPS = 8;

export const shellColour = (s: number) => (s === 0 ? INK.accent : `hsl(${Math.round(200 + (s - 1) * 14)}, 80%, ${66 - s * 2}%)`);

const project = (q: Quat): THREE.Vector3 | null => {
  const p = stereographic(q, 1e-6);
  return p ? new THREE.Vector3(p[0] * SCALE, p[1] * SCALE, p[2] * SCALE) : null;
};

/** How far out the picture reaches with shells 0..s shown, for placing the camera. */
function reach(s: number): number {
  const c = oneTwentyCell();
  let r = 0;
  c.edges.forEach(([i, j], e) => {
    if (c.edgeShell[e] > s) return;
    for (const q of [c.vertices[i], c.vertices[j]]) {
      const p = project(q);
      if (p) r = Math.max(r, p.length());
    }
  });
  return r;
}

export function OneTwentyScene(props: OneTwentySceneProps) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const shellsDirty = useRef(true);
  const selDirty = useRef(true);
  const zoomTo = useRef<number | null>(null);

  useEffect(() => {
    shellsDirty.current = true;
    zoomTo.current = Math.max(3, reach(props.shells) * 2.6);
  }, [props.shells]);
  useEffect(() => {
    selDirty.current = true;
  }, [props.selected]);

  const ref = useThreeScene({ height: props.height, cameraPosition: [2.2, -2.6, 1.6], minDistance: 1.2, maxDistance: 70 }, ({ scene, camera, renderer }) => {
    const c = oneTwentyCell();
    // One set of line segments per shell (an edge belongs to the innermost shell that contains it).
    const shellLines: THREE.LineSegments[] = [];
    for (let s = 0; s < c.shellSizes.length; s++) {
      const pos: number[] = [];
      c.edges.forEach(([i, j], e) => {
        if (c.edgeShell[e] !== s) return;
        const pts = arcPoints(c.vertices[i], c.vertices[j], ARC_STEPS).map(project);
        for (let k = 0; k < ARC_STEPS; k++) {
          const a = pts[k];
          const b = pts[k + 1];
          if (a && b) pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      });
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const lines = new THREE.LineSegments(geom, new THREE.LineBasicMaterial({ color: shellColour(s), transparent: true, opacity: s === 0 ? 1 : 0.7 }));
      shellLines.push(lines);
      scene.add(lines);
    }
    // Cell centres, sized by the stretching of the projection there.
    const dots: THREE.Mesh[] = [];
    c.cells.forEach((cell, idx) => {
      const p = project(cell.centre);
      if (!p) return;
      const size = (0.045 * SCALE) / (1 + cell.centre[0]);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(Math.min(size, 0.9), 14, 10), new THREE.MeshBasicMaterial({ color: shellColour(cell.shell) }));
      dot.position.copy(p);
      dot.userData.cell = idx;
      dots.push(dot);
      scene.add(dot);
    });
    const highlight = new THREE.Group();
    scene.add(highlight);

    const buildHighlight = () => {
      clearGroup(highlight);
      const sel = propsRef.current.selected;
      if (sel === null) return;
      const colour = '#f8fafc';
      const pos: number[] = [];
      for (const e of c.cellEdges[sel]) {
        const [i, j] = c.edges[e];
        const pts = arcPoints(c.vertices[i], c.vertices[j], ARC_STEPS).map(project);
        for (let k = 0; k < ARC_STEPS; k++) {
          const a = pts[k];
          const b = pts[k + 1];
          if (a && b) pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      highlight.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: colour })));
      // Faces: a fan from each face's centre to points along its edges, all on S³, then projected.
      const tris: number[] = [];
      for (const face of c.cellFaces[sel]) {
        const qs = face.map((v) => c.vertices[v]);
        const sum = [0, 0, 0, 0];
        for (const q of qs) for (let k = 0; k < 4; k++) sum[k] += q[k];
        const n = Math.hypot(...sum);
        const centre = project(sum.map((x) => x / n) as unknown as Quat);
        if (!centre) continue;
        for (let k = 0; k < 5; k++) {
          const arc = arcPoints(qs[k], qs[(k + 1) % 5], 4).map(project);
          for (let m = 0; m < 4; m++) {
            const a = arc[m];
            const b = arc[m + 1];
            if (a && b) tris.push(centre.x, centre.y, centre.z, a.x, a.y, a.z, b.x, b.y, b.z);
          }
        }
      }
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
      highlight.add(new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: INK.accent, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })));
    };

    // Tap (not drag) a dot to pick its cell.
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let down: [number, number] | null = null;
    const el = renderer.domElement;
    el.addEventListener('pointerdown', (e) => {
      down = [e.clientX, e.clientY];
    });
    el.addEventListener('pointerup', (e) => {
      const start = down;
      down = null;
      if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return;
      const rect = el.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(dots.filter((d) => d.visible), false)[0];
      if (hit) propsRef.current.onPick(hit.object.userData.cell as number);
    });

    return (_time, dt) => {
      const p = propsRef.current;
      if (shellsDirty.current) {
        shellsDirty.current = false;
        shellLines.forEach((l, s) => (l.visible = s <= p.shells));
        for (const d of dots) d.visible = c.cells[d.userData.cell as number].shell <= p.shells;
      }
      if (selDirty.current) {
        selDirty.current = false;
        buildHighlight();
      }
      // Ease the camera in or out to fit the shells shown.
      if (zoomTo.current !== null) {
        const r = camera.position.length();
        const next = r + (zoomTo.current - r) * Math.min(1, dt * 3);
        camera.position.multiplyScalar(next / r);
        if (Math.abs(next - zoomTo.current) < 0.02 * zoomTo.current) zoomTo.current = null;
      }
    };
  });

  return <div ref={ref} className="w-full touch-none" style={{ height: props.height }} />;
}
