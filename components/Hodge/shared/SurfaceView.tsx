'use client';

/**
 * A closed surface in 3D (a `Mesh` from `lib/hodge/mesh`), orbitable, with optional colours per face,
 * a 1-form drawn as arrows (one per face, from `faceVectors`), loops drawn as tubes, and a click
 * handler that reports the vertex nearest to the point clicked. Props can change at any time; the
 * scene is rebuilt piece by piece when they do (pass new arrays rather than mutating old ones).
 *
 *   <SurfaceView mesh={mesh} vectors={faceVectors(mesh, w)} vectorColour={INK.harmonic}
 *     loops={[{ loop, colour: INK.loopA }]} ariaLabel="…" />
 */
import React, { useRef } from 'react';
import * as THREE from 'three';
import { useThreeScene, clearGroup } from '@/components/Calculus/shared/three';
import type { Mesh } from '@/lib/hodge/mesh';
import type { Loop } from '@/lib/hodge/dec';
import { SURFACE } from './canvas';

export interface SurfaceLoop {
  /** a loop along edges, drawn through its vertices (lifted off the surface a little) … */
  loop?: Loop;
  /** … or a smooth closed curve given by points in space, drawn as it is */
  points?: [number, number, number][];
  colour: string;
  /** tube radius as a fraction of the surface's size (default 0.008) */
  width?: number;
}

export interface SurfaceViewProps {
  mesh: Mesh;
  /** CSS height in pixels (default 380) */
  height?: number;
  /** r, g, b in [0, 1] for each face; the plain surface colour if omitted */
  faceColours?: Float32Array | null;
  /** a tangent vector per face (three numbers each), drawn as arrows */
  vectors?: Float64Array | null;
  vectorColour?: string;
  /** arrow length per unit of vector; chosen so the longest arrow is about one triangle-width if omitted (arrows are capped at a few triangle-widths) */
  vectorScale?: number;
  /** at most this many arrows, spread over the surface (default 700) */
  maxArrows?: number;
  loops?: SurfaceLoop[];
  /** points to mark, as vertex indices */
  markers?: { vertex: number; colour: string }[];
  autoRotate?: boolean;
  /** see the triangles */
  wireframe?: boolean;
  /** called with the vertex nearest a click or tap on the surface (not after a drag to orbit) */
  onPickVertex?: (vertex: number) => void;
  ariaLabel: string;
}

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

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

function meshSize(mesh: Mesh) {
  const p = mesh.positions;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3)
    for (let c = 0; c < 3; c++) {
      lo[c] = Math.min(lo[c], p[i + c]);
      hi[c] = Math.max(hi[c], p[i + c]);
    }
  const centre = new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
  const half = [0, 1, 2].map((c) => (hi[c] - lo[c]) / 2) as [number, number, number];
  const radius = Math.hypot(half[0], half[1], half[2]);
  let edge = 0;
  for (let e = 0; e < mesh.edgeCount; e++) {
    const a = mesh.edges[2 * e], b = mesh.edges[2 * e + 1];
    edge += Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]);
  }
  return { centre, radius, half, edge: edge / Math.max(1, mesh.edgeCount) };
}

export function SurfaceView({
  mesh,
  height = 380,
  faceColours = null,
  vectors = null,
  vectorColour = '#34d399',
  vectorScale,
  maxArrows = 700,
  loops = [],
  markers = [],
  autoRotate = false,
  wireframe = false,
  onPickVertex,
  ariaLabel,
}: SurfaceViewProps) {
  const props = useRef({ mesh, faceColours, vectors, vectorColour, vectorScale, maxArrows, loops, markers, autoRotate, wireframe });
  props.current = { mesh, faceColours, vectors, vectorColour, vectorScale, maxArrows, loops, markers, autoRotate, wireframe };
  const pick = useRef(onPickVertex);
  pick.current = onPickVertex;

  const containerRef = useThreeScene(
    { height, cameraPosition: [0, -6, 4], target: [0, 0, 0], minDistance: 1, maxDistance: 40, fov: 40 },
    ({ scene, camera, controls, renderer }) => {
      const surfaceGroup = new THREE.Group();
      const arrowGroup = new THREE.Group();
      const loopGroup = new THREE.Group();
      const markerGroup = new THREE.Group();
      scene.add(surfaceGroup, arrowGroup, loopGroup, markerGroup);
      let surfaceMesh: THREE.Mesh | null = null;
      let seen: Record<string, unknown> = {};
      let normals: Float32Array = new Float32Array(0);
      let size = { centre: new THREE.Vector3(), radius: 1, half: [1, 1, 1] as [number, number, number], edge: 0.1 };

      const buildSurface = () => {
        const m = props.current.mesh;
        clearGroup(surfaceGroup);
        normals = vertexNormals(m);
        size = meshSize(m);
        const pos = new Float32Array(9 * m.faceCount);
        const nor = new Float32Array(9 * m.faceCount);
        const col = new Float32Array(9 * m.faceCount);
        const base = new THREE.Color(SURFACE);
        for (let f = 0; f < m.faceCount; f++)
          for (let k = 0; k < 3; k++) {
            const v = m.faces[3 * f + k];
            for (let c = 0; c < 3; c++) {
              pos[9 * f + 3 * k + c] = m.positions[3 * v + c];
              nor[9 * f + 3 * k + c] = normals[3 * v + c];
            }
            const fc = props.current.faceColours;
            col[9 * f + 3 * k] = fc ? fc[3 * f] : base.r;
            col[9 * f + 3 * k + 1] = fc ? fc[3 * f + 1] : base.g;
            col[9 * f + 3 * k + 2] = fc ? fc[3 * f + 2] : base.b;
          }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
        surfaceMesh = new THREE.Mesh(
          geometry,
          new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 30, specular: 0x222233, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
        );
        surfaceGroup.add(surfaceMesh);
        if (props.current.wireframe) {
          surfaceGroup.add(new THREE.LineSegments(new THREE.WireframeGeometry(geometry), new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.18 })));
        }
      };

      // Frame the surface: seen from in front and above, wide enough for its x-extent and tall enough
      // for its depth and height, with a margin.
      const fit = () => {
        const t = Math.tan((camera.fov * Math.PI) / 360);
        const [hx, hy, hz] = size.half;
        const dir = new THREE.Vector3(0.05, -0.82, 0.57).normalize();
        const tall = Math.max(hz * 0.85 + hy * 0.55, hy * 0.6);
        const d = 1.18 * Math.max(hx / (t * camera.aspect), tall / t) + hy;
        controls.target.copy(size.centre);
        camera.position.copy(size.centre).addScaledVector(dir, d);
        controls.minDistance = size.radius * 0.6;
        controls.maxDistance = size.radius * 8;
        controls.update();
      };

      const buildArrows = () => {
        clearGroup(arrowGroup);
        const { mesh: m, vectors: vec, vectorColour: colour, maxArrows: cap } = props.current;
        if (!vec) return;
        const stride = Math.max(1, Math.ceil(m.faceCount / cap));
        let longest = 0;
        for (let f = 0; f < m.faceCount; f += stride) longest = Math.max(longest, Math.hypot(vec[3 * f], vec[3 * f + 1], vec[3 * f + 2]));
        const scale = props.current.vectorScale ?? (longest > 0 ? (2.2 * size.edge * Math.sqrt(stride)) / longest : 0);
        const pts: number[] = [];
        const maxLength = 3 * size.edge * Math.sqrt(stride);
        for (let f = 0; f < m.faceCount; f += stride) {
          const v = [vec[3 * f], vec[3 * f + 1], vec[3 * f + 2]].map((x) => x * scale);
          let len = Math.hypot(v[0], v[1], v[2]);
          if (!(len > 1e-9) || !Number.isFinite(len)) continue;
          // Cap very long arrows (a fixed scale on a wild flow) so they stay on the surface; direction is kept.
          if (len > maxLength) {
            for (let c = 0; c < 3; c++) v[c] *= maxLength / len;
            len = maxLength;
          }
          const c = [0, 0, 0];
          const n = [0, 0, 0];
          for (let k = 0; k < 3; k++) {
            const vi = m.faces[3 * f + k];
            for (let j = 0; j < 3; j++) {
              c[j] += m.positions[3 * vi + j] / 3;
              n[j] += normals[3 * vi + j] / 3;
            }
          }
          const lift = 0.004 * size.radius;
          const tail = [c[0] - v[0] / 2 + n[0] * lift, c[1] - v[1] / 2 + n[1] * lift, c[2] - v[2] / 2 + n[2] * lift];
          const tip = [tail[0] + v[0], tail[1] + v[1], tail[2] + v[2]];
          pts.push(...tail, ...tip);
          // A chevron head in the tangent plane: back along v, out along n × v.
          tmpA.set(v[0], v[1], v[2]).normalize();
          tmpB.set(n[0], n[1], n[2]).cross(tmpA).normalize();
          const h = Math.min(0.35 * len, 1.2 * size.edge);
          for (const s of [1, -1]) pts.push(...tip, tip[0] - h * tmpA.x + s * 0.5 * h * tmpB.x, tip[1] - h * tmpA.y + s * 0.5 * h * tmpB.y, tip[2] - h * tmpA.z + s * 0.5 * h * tmpB.z);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        arrowGroup.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: colour })));
      };

      const buildLoops = () => {
        clearGroup(loopGroup);
        const m = props.current.mesh;
        for (const { loop, points, colour, width } of props.current.loops) {
          const lift = 0.01 * size.radius;
          const pts = points
            ? points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
            : (loop?.vertices ?? []).map((v) => new THREE.Vector3(
                m.positions[3 * v] + normals[3 * v] * lift,
                m.positions[3 * v + 1] + normals[3 * v + 1] * lift,
                m.positions[3 * v + 2] + normals[3 * v + 2] * lift,
              ));
          if (pts.length < 3) continue;
          const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
          const tube = new THREE.TubeGeometry(curve, Math.max(24, pts.length * 4), (width ?? 0.008) * size.radius * 2, 8, true);
          loopGroup.add(new THREE.Mesh(tube, new THREE.MeshPhongMaterial({ color: colour, shininess: 60, emissive: new THREE.Color(colour), emissiveIntensity: 0.25 })));
        }
      };

      const buildMarkers = () => {
        clearGroup(markerGroup);
        const m = props.current.mesh;
        for (const { vertex, colour } of props.current.markers) {
          if (!(vertex >= 0 && vertex < m.vertexCount)) continue;
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.035 * size.radius, 16, 12), new THREE.MeshPhongMaterial({ color: colour, emissive: new THREE.Color(colour), emissiveIntensity: 0.35 }));
          ball.position.set(m.positions[3 * vertex], m.positions[3 * vertex + 1], m.positions[3 * vertex + 2]);
          markerGroup.add(ball);
        }
      };

      // Clicks (not drags) on the surface pick the nearest vertex of the face hit.
      const raycaster = new THREE.Raycaster();
      let down: { x: number; y: number } | null = null;
      const el = renderer.domElement;
      const onDown = (e: PointerEvent) => {
        down = { x: e.clientX, y: e.clientY };
      };
      const onUp = (e: PointerEvent) => {
        if (!down || !pick.current || !surfaceMesh) return;
        const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
        down = null;
        if (moved > 6) return;
        const r = el.getBoundingClientRect();
        raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
        const hit = raycaster.intersectObject(surfaceMesh)[0];
        if (!hit || hit.faceIndex == null) return;
        const m = props.current.mesh;
        const f = Math.floor(hit.faceIndex);
        let best = m.faces[3 * f];
        let bestD = Infinity;
        for (let k = 0; k < 3; k++) {
          const v = m.faces[3 * f + k];
          const d = hit.point.distanceToSquared(new THREE.Vector3(m.positions[3 * v], m.positions[3 * v + 1], m.positions[3 * v + 2]));
          if (d < bestD) {
            bestD = d;
            best = v;
          }
        }
        pick.current(best);
      };
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointerup', onUp);
      el.setAttribute('aria-label', ariaLabel);
      el.setAttribute('role', 'img');

      let fittedAspect = 0;
      return () => {
        const p = props.current;
        const meshChanged = seen.mesh !== p.mesh;
        if (meshChanged || seen.faceColours !== p.faceColours || seen.wireframe !== p.wireframe) buildSurface();
        if (meshChanged || Math.abs(camera.aspect - fittedAspect) > 0.05) {
          fit();
          fittedAspect = camera.aspect;
        }
        if (meshChanged || seen.vectors !== p.vectors || seen.vectorColour !== p.vectorColour || seen.vectorScale !== p.vectorScale || seen.maxArrows !== p.maxArrows) buildArrows();
        if (meshChanged || seen.loops !== p.loops) buildLoops();
        if (meshChanged || seen.markers !== p.markers) buildMarkers();
        controls.autoRotate = p.autoRotate;
        seen = { ...p };
      };
    },
  );

  return <div ref={containerRef} className="w-full overflow-hidden rounded-lg" style={{ height }} />;
}

/** Colours for a value per face on a diverging scale: negative rose, zero slate, positive emerald. */
export function divergingFaceColours(values: ArrayLike<number>, limit?: number): Float32Array {
  let max = limit ?? 0;
  if (limit === undefined) for (let i = 0; i < values.length; i++) max = Math.max(max, Math.abs(values[i]));
  const out = new Float32Array(3 * values.length);
  const neg = new THREE.Color('#fb7185');
  const mid = new THREE.Color(SURFACE);
  const pos = new THREE.Color('#34d399');
  const c = new THREE.Color();
  for (let i = 0; i < values.length; i++) {
    const t = max > 0 ? Math.max(-1, Math.min(1, values[i] / max)) : 0;
    c.copy(mid).lerp(t < 0 ? neg : pos, Math.abs(t));
    out[3 * i] = c.r;
    out[3 * i + 1] = c.g;
    out[3 * i + 2] = c.b;
  }
  return out;
}
