'use client';

/**
 * A closed surface with up to two flows drawn as arrows in different colours, at the same sample faces
 * and on the same scale, each arrow starting at the centre of its face, so a flow and its quarter-turn
 * show as small right angles. Loops are drawn as tubes. (The shared `SurfaceView` draws one flow only.)
 */
import React, { useRef } from 'react';
import * as THREE from 'three';
import { useThreeScene, clearGroup } from '@/components/Calculus/shared/three';
import type { Mesh } from '@/lib/hodge/mesh';
import { SURFACE } from '../shared/canvas';

export interface PairField {
  vectors: Float64Array;
  colour: string;
}

interface PairViewProps {
  mesh: Mesh;
  fields: PairField[];
  loops?: { points: [number, number, number][]; colour: string }[];
  /** at most this many arrows per flow (default 450) */
  maxArrows?: number;
  height?: number;
  ariaLabel: string;
}

function normalsOf(mesh: Mesh): Float32Array {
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

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

export function PairView({ mesh, fields, loops = [], maxArrows = 450, height = 380, ariaLabel }: PairViewProps) {
  const props = useRef({ mesh, fields, loops, maxArrows });
  props.current = { mesh, fields, loops, maxArrows };

  const containerRef = useThreeScene({ height, cameraPosition: [0, -6, 4], target: [0, 0, 0], minDistance: 1, maxDistance: 40, fov: 40 }, ({ scene, camera, controls, renderer }) => {
    const surfaceGroup = new THREE.Group();
    const arrowGroup = new THREE.Group();
    const loopGroup = new THREE.Group();
    scene.add(surfaceGroup, arrowGroup, loopGroup);
    let normals: Float32Array = new Float32Array(0);
    let radius = 1;
    let edge = 0.1;
    let seen: Record<string, unknown> = {};

    const buildSurface = () => {
      const m = props.current.mesh;
      clearGroup(surfaceGroup);
      normals = normalsOf(m);
      const p = m.positions;
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < p.length; i += 3)
        for (let c = 0; c < 3; c++) {
          lo[c] = Math.min(lo[c], p[i + c]);
          hi[c] = Math.max(hi[c], p[i + c]);
        }
      const centre = new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
      const half = [0, 1, 2].map((c) => (hi[c] - lo[c]) / 2);
      radius = Math.hypot(half[0], half[1], half[2]);
      let total = 0;
      for (let e = 0; e < m.edgeCount; e++) {
        const a = m.edges[2 * e], b = m.edges[2 * e + 1];
        total += Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]);
      }
      edge = total / Math.max(1, m.edgeCount);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(m.faces), 1));
      surfaceGroup.add(
        new THREE.Mesh(
          geometry,
          new THREE.MeshPhongMaterial({ color: SURFACE, side: THREE.DoubleSide, shininess: 30, specular: 0x222233, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
        ),
      );
      // Frame it from in front and above.
      const t = Math.tan((camera.fov * Math.PI) / 360);
      const dir = new THREE.Vector3(0.05, -0.82, 0.57).normalize();
      const tall = Math.max(half[2] * 0.85 + half[1] * 0.55, half[1] * 0.6);
      const d = 1.18 * Math.max(half[0] / (t * camera.aspect), tall / t) + half[1];
      controls.target.copy(centre);
      camera.position.copy(centre).addScaledVector(dir, d);
      controls.minDistance = radius * 0.6;
      controls.maxDistance = radius * 8;
      controls.update();
    };

    const buildArrows = () => {
      clearGroup(arrowGroup);
      const { mesh: m, fields: list, maxArrows: cap } = props.current;
      if (list.length === 0) return;
      const stride = Math.max(1, Math.ceil(m.faceCount / cap));
      let longest = 0;
      for (const { vectors } of list)
        for (let f = 0; f < m.faceCount; f += stride) longest = Math.max(longest, Math.hypot(vectors[3 * f], vectors[3 * f + 1], vectors[3 * f + 2]));
      if (!(longest > 0) || !Number.isFinite(longest)) return;
      const scale = (1.6 * edge * Math.sqrt(stride)) / longest;
      for (const { vectors, colour } of list) {
        const pts: number[] = [];
        for (let f = 0; f < m.faceCount; f += stride) {
          const v = [vectors[3 * f], vectors[3 * f + 1], vectors[3 * f + 2]].map((x) => x * scale);
          const len = Math.hypot(v[0], v[1], v[2]);
          if (!(len > 1e-9) || !Number.isFinite(len)) continue;
          const c = [0, 0, 0];
          const n = [0, 0, 0];
          for (let k = 0; k < 3; k++) {
            const vi = m.faces[3 * f + k];
            for (let j = 0; j < 3; j++) {
              c[j] += m.positions[3 * vi + j] / 3;
              n[j] += normals[3 * vi + j] / 3;
            }
          }
          const lift = 0.004 * radius;
          const tail = [c[0] + n[0] * lift, c[1] + n[1] * lift, c[2] + n[2] * lift];
          const tip = [tail[0] + v[0], tail[1] + v[1], tail[2] + v[2]];
          pts.push(...tail, ...tip);
          tmpA.set(v[0], v[1], v[2]).normalize();
          tmpB.set(n[0], n[1], n[2]).cross(tmpA).normalize();
          const h = Math.min(0.35 * len, 1.2 * edge);
          for (const s of [1, -1]) pts.push(...tip, tip[0] - h * tmpA.x + s * 0.5 * h * tmpB.x, tip[1] - h * tmpA.y + s * 0.5 * h * tmpB.y, tip[2] - h * tmpA.z + s * 0.5 * h * tmpB.z);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        arrowGroup.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: colour })));
      }
    };

    const buildLoops = () => {
      clearGroup(loopGroup);
      for (const { points, colour } of props.current.loops) {
        if (points.length < 3) continue;
        const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true, 'centripetal');
        const tube = new THREE.TubeGeometry(curve, Math.max(24, points.length * 4), 0.006 * radius * 2, 8, true);
        loopGroup.add(new THREE.Mesh(tube, new THREE.MeshPhongMaterial({ color: colour, shininess: 60, emissive: new THREE.Color(colour), emissiveIntensity: 0.25 })));
      }
    };

    renderer.domElement.setAttribute('aria-label', ariaLabel);
    renderer.domElement.setAttribute('role', 'img');

    return () => {
      const p = props.current;
      const meshChanged = seen.mesh !== p.mesh;
      if (meshChanged) buildSurface();
      if (meshChanged || seen.fields !== p.fields || seen.maxArrows !== p.maxArrows) buildArrows();
      if (meshChanged || seen.loops !== p.loops) buildLoops();
      seen = { ...p };
    };
  });

  return <div ref={containerRef} className="w-full overflow-hidden rounded-lg" style={{ height }} />;
}
