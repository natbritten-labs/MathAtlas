'use client';

/**
 * A surface with the tree–cotree split drawn on it: the spanning tree of vertices (edges in sky), the
 * spanning tree of faces (dual edges from face centre to face centre, in rose), and the 2g edges left
 * over (thick, emerald), each closing one loop. `revealed` counts how many of these have been drawn,
 * in that order, so the trees can be watched growing.
 */
import React, { useRef } from 'react';
import * as THREE from 'three';
import { clearGroup, useThreeScene } from '@/components/Calculus/shared/three';
import type { Mesh } from '@/lib/hodge/mesh';
import type { Loop } from '@/lib/hodge/dec';
import type { TreeCotree } from '@/lib/hodge/loop-classes';
import { INK, SURFACE } from '../shared/canvas';

export const LOOP_COLOURS = ['#fbbf24', '#a78bfa', '#f472b6', '#60a5fa', '#a3e635', '#fb923c', '#e879f9', '#f8fafc'];

interface Props {
  mesh: Mesh;
  split: TreeCotree;
  loops: Loop[];
  revealed: number;
  wireframe: boolean;
  height?: number;
  ariaLabel: string;
}

function vertexNormals(mesh: Mesh): Float32Array {
  const n = new Float32Array(3 * mesh.vertexCount);
  const p = mesh.positions;
  for (let f = 0; f < mesh.faceCount; f++) {
    const [a, b, c] = [mesh.faces[3 * f], mesh.faces[3 * f + 1], mesh.faces[3 * f + 2]];
    const ux = p[3 * b] - p[3 * a], uy = p[3 * b + 1] - p[3 * a + 1], uz = p[3 * b + 2] - p[3 * a + 2];
    const vx = p[3 * c] - p[3 * a], vy = p[3 * c + 1] - p[3 * a + 1], vz = p[3 * c + 2] - p[3 * a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) {
      n[3 * v] += nx;
      n[3 * v + 1] += ny;
      n[3 * v + 2] += nz;
    }
  }
  for (let v = 0; v < mesh.vertexCount; v++) {
    const l = Math.hypot(n[3 * v], n[3 * v + 1], n[3 * v + 2]) || 1;
    n[3 * v] /= l;
    n[3 * v + 1] /= l;
    n[3 * v + 2] /= l;
  }
  return n;
}

export function TreeCotreeView({ mesh, split, loops, revealed, wireframe, height = 380, ariaLabel }: Props) {
  const props = useRef({ mesh, split, loops, revealed, wireframe });
  props.current = { mesh, split, loops, revealed, wireframe };

  const containerRef = useThreeScene(
    { height, cameraPosition: [0, -6, 4], target: [0, 0, 0], minDistance: 1, maxDistance: 40, fov: 40 },
    ({ scene, camera, controls }) => {
      const surfaceGroup = new THREE.Group();
      const lineGroup = new THREE.Group();
      const leftoverGroup = new THREE.Group();
      const loopGroup = new THREE.Group();
      scene.add(surfaceGroup, lineGroup, leftoverGroup, loopGroup);
      let wire: THREE.LineSegments | null = null;
      let treeLines: THREE.LineSegments | null = null;
      let dualLines: THREE.LineSegments | null = null;
      let seenMesh: Mesh | null = null;
      let seenSplit: TreeCotree | null = null;
      let seenLoops: Loop[] | null = null;
      let seenRevealed = -1;
      let fittedAspect = 0;
      let centre = new THREE.Vector3();
      let half: [number, number, number] = [1, 1, 1];
      let radius = 1;

      const lifted = (m: Mesh, normals: Float32Array, v: number, lift: number): [number, number, number] => [
        m.positions[3 * v] + normals[3 * v] * lift,
        m.positions[3 * v + 1] + normals[3 * v + 1] * lift,
        m.positions[3 * v + 2] + normals[3 * v + 2] * lift,
      ];

      const build = () => {
        const { mesh: m, split: s, loops: ls } = props.current;
        clearGroup(surfaceGroup);
        clearGroup(lineGroup);
        clearGroup(leftoverGroup);
        clearGroup(loopGroup);
        const normals = vertexNormals(m);
        const p = m.positions;
        const lo = [Infinity, Infinity, Infinity];
        const hi = [-Infinity, -Infinity, -Infinity];
        for (let i = 0; i < p.length; i += 3)
          for (let c = 0; c < 3; c++) {
            lo[c] = Math.min(lo[c], p[i + c]);
            hi[c] = Math.max(hi[c], p[i + c]);
          }
        centre = new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
        half = [0, 1, 2].map((c) => (hi[c] - lo[c]) / 2) as [number, number, number];
        radius = Math.hypot(...half);
        const lift = 0.006 * radius;

        // The surface, flat-coloured, pushed back a little so lines on it are not hidden.
        const pos = new Float32Array(9 * m.faceCount);
        const nor = new Float32Array(9 * m.faceCount);
        for (let f = 0; f < m.faceCount; f++)
          for (let k = 0; k < 3; k++) {
            const v = m.faces[3 * f + k];
            for (let c = 0; c < 3; c++) {
              pos[9 * f + 3 * k + c] = p[3 * v + c];
              nor[9 * f + 3 * k + c] = normals[3 * v + c];
            }
          }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        surfaceGroup.add(
          new THREE.Mesh(
            geometry,
            new THREE.MeshPhongMaterial({ color: SURFACE, side: THREE.DoubleSide, shininess: 20, specular: 0x222233, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
          ),
        );
        wire = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.16 }));
        surfaceGroup.add(wire);

        // The vertex tree, in the order the search found it.
        const tp: number[] = [];
        for (const e of s.tree) tp.push(...lifted(m, normals, m.edges[2 * e], lift), ...lifted(m, normals, m.edges[2 * e + 1], lift));
        const tg = new THREE.BufferGeometry();
        tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
        treeLines = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: INK.exact }));
        lineGroup.add(treeLines);

        // The face tree: centre of one face → middle of the shared edge → centre of the other.
        const centreOf = (f: number): [number, number, number] => {
          const out: [number, number, number] = [0, 0, 0];
          for (let k = 0; k < 3; k++) {
            const q = lifted(m, normals, m.faces[3 * f + k], lift);
            for (let c = 0; c < 3; c++) out[c] += q[c] / 3;
          }
          return out;
        };
        const dp: number[] = [];
        s.cotree.forEach((e, i) => {
          const [f1, f2] = s.cotreeFaces[i];
          const a = lifted(m, normals, m.edges[2 * e], lift);
          const b = lifted(m, normals, m.edges[2 * e + 1], lift);
          const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
          const c1 = centreOf(f1);
          const c2 = centreOf(f2);
          dp.push(...c1, ...mid, ...mid, ...c2);
        });
        const dg = new THREE.BufferGeometry();
        dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
        dualLines = new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: INK.coexact }));
        lineGroup.add(dualLines);

        // The leftover edges, thick, and the loop each one closes.
        s.leftover.forEach((e, i) => {
          const a = new THREE.Vector3(...lifted(m, normals, m.edges[2 * e], 2 * lift));
          const b = new THREE.Vector3(...lifted(m, normals, m.edges[2 * e + 1], 2 * lift));
          const tube = new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 2, 0.022 * radius, 8, false);
          const mat = new THREE.MeshPhongMaterial({ color: INK.harmonic, emissive: new THREE.Color(INK.harmonic), emissiveIntensity: 0.4 });
          const piece = new THREE.Mesh(tube, mat);
          piece.userData.index = i;
          leftoverGroup.add(piece);
          for (const end of [a, b]) {
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03 * radius, 12, 8), mat);
            ball.position.copy(end);
            ball.userData.index = i;
            leftoverGroup.add(ball);
          }
        });
        ls.forEach((loop, i) => {
          const pts = loop.vertices.map((v) => new THREE.Vector3(...lifted(m, normals, v, 1.5 * lift)));
          if (pts.length < 3) return;
          const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
          const colour = LOOP_COLOURS[i % LOOP_COLOURS.length];
          const tube = new THREE.TubeGeometry(curve, Math.max(24, pts.length * 4), 0.009 * radius, 8, true);
          const mesh3 = new THREE.Mesh(tube, new THREE.MeshPhongMaterial({ color: colour, emissive: new THREE.Color(colour), emissiveIntensity: 0.25 }));
          mesh3.userData.index = i;
          loopGroup.add(mesh3);
        });
      };

      const fit = () => {
        const t = Math.tan((camera.fov * Math.PI) / 360);
        const [hx, hy, hz] = half;
        const dir = new THREE.Vector3(0.05, -0.82, 0.57).normalize();
        const tall = Math.max(hz * 0.85 + hy * 0.55, hy * 0.6);
        const d = 1.18 * Math.max(hx / (t * camera.aspect), tall / t) + hy;
        controls.target.copy(centre);
        camera.position.copy(centre).addScaledVector(dir, d);
        controls.minDistance = radius * 0.6;
        controls.maxDistance = radius * 8;
        controls.update();
      };

      return () => {
        const cur = props.current;
        const changed = cur.mesh !== seenMesh || cur.split !== seenSplit || cur.loops !== seenLoops;
        if (changed) {
          build();
          seenMesh = cur.mesh;
          seenSplit = cur.split;
          seenLoops = cur.loops;
          seenRevealed = -1;
        }
        if (changed || Math.abs(camera.aspect - fittedAspect) > 0.05) {
          fit();
          fittedAspect = camera.aspect;
        }
        if (wire) wire.visible = cur.wireframe;
        const r = Math.floor(cur.revealed);
        if (r !== seenRevealed) {
          seenRevealed = r;
          const T = cur.split.tree.length;
          const C = cur.split.cotree.length;
          const treeShown = Math.max(0, Math.min(T, r));
          const dualShown = Math.max(0, Math.min(C, r - T));
          const leftShown = Math.max(0, r - T - C);
          treeLines?.geometry.setDrawRange(0, 2 * treeShown);
          dualLines?.geometry.setDrawRange(0, 4 * dualShown);
          for (const child of leftoverGroup.children) child.visible = (child.userData.index as number) < leftShown;
          for (const child of loopGroup.children) child.visible = (child.userData.index as number) < leftShown;
        }
      };
    },
  );

  return <div ref={containerRef} role="img" aria-label={ariaLabel} className="w-full overflow-hidden rounded-lg" style={{ height }} />;
}
