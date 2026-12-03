'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  IDENTITY,
  loopHolonomyOnSphere,
  pathOrderedProduct,
  rotationAngle,
  sphericalPolygonArea,
  transportOnSphere,
} from '@/lib/loop-quantum-gravity/holonomy';
import {
  Vec3,
  vec,
  add,
  sub,
  cross,
  dot,
  norm,
  normalize,
  scale,
} from '@/lib/loop-quantum-gravity/geometry';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const HEIGHT = 460;
const RADIUS = 2;
/** Samples around the whole loop. The transport is composed one sample at a time. */
const SAMPLES = 288;

type Surface = 'sphere' | 'plane';

/** An orthonormal pair spanning the plane perpendicular to `axis`. */
function frame(axis: Vec3): [Vec3, Vec3] {
  const c = normalize(axis);
  const helper = Math.abs(c.z) < 0.9 ? vec(0, 0, 1) : vec(1, 0, 0);
  const u = normalize(cross(helper, c));
  return [u, cross(c, u)];
}

/** Vertices of a regular spherical polygon: `n` corners at angular radius `rho` about `centre`. */
function sphericalRing(centre: Vec3, rho: number, n: number): Vec3[] {
  const c = normalize(centre);
  const [u, w] = frame(c);
  const out: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const theta = (2 * Math.PI * k) / n;
    const radial = add(scale(u, Math.cos(theta)), scale(w, Math.sin(theta)));
    out.push(normalize(add(scale(c, Math.cos(rho)), scale(radial, Math.sin(rho)))));
  }
  return out;
}

/** Shoelace area of the flat polygon with the same corner layout, for the comparison mode. */
function flatPolygonArea(n: number, radius: number): number {
  let total = 0;
  for (let k = 0; k < n; k++) {
    const a = (2 * Math.PI * k) / n;
    const b = (2 * Math.PI * (k + 1)) / n;
    total += radius * radius * (Math.cos(a) * Math.sin(b) - Math.cos(b) * Math.sin(a));
  }
  return Math.abs(total) / 2;
}

interface Sample {
  /** Scene-space position of the carrier. */
  pos: THREE.Vector3;
  /** Scene-space direction of the transported vector, unit length. */
  dir: THREE.Vector3;
}

/** Project `v` into the tangent plane at `p` and renormalise, so numerical drift cannot accumulate. */
function retangent(v: Vec3, p: Vec3): Vec3 {
  const projected = sub(v, scale(p, dot(v, p)));
  return norm(projected) < 1e-9 ? v : normalize(projected);
}

/**
 * Parallel transport around a closed loop, and the number that survives it.
 *
 * A connection is a rule for carrying a vector along a curve. On a flat sheet
 * the rule is trivial: carry a vector round any closed path and it comes back
 * exactly as it left. On a curved surface it does not. On the unit sphere the
 * angle it comes back rotated by is exactly the area the loop encloses, which is
 * Girard's theorem wearing its differential-geometric hat, and the ratio of the
 * two is the Gaussian curvature.
 *
 * That equality is the whole reason loop quantum gravity can throw the curvature
 * tensor away and keep only loops. Shrink the loop and both the area and the
 * rotation go to zero, but their ratio does not: what survives the limit is the
 * curvature, so nothing has been lost. Holonomy is the integrated form of
 * curvature, and unlike the curvature tensor it is a finite group element rather
 * than an unbounded field at a point.
 */
export function ParallelTransportSphere({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const samplesRef = useRef<Sample[]>([]);
  const surfaceRef = useRef<Surface>('sphere');
  const runningRef = useRef(true);
  const progressRef = useRef(0);

  const [surface, setSurface] = useState<Surface>('sphere');
  const [corners, setCorners] = useState(4);
  const [rho, setRho] = useState(0.9);
  const [latitude, setLatitude] = useState(0.35);
  const [running, setRunning] = useState(true);
  const [progress, setProgress] = useState(0);

  /** The loop, its enclosed area, and the holonomy it accumulates. */
  const loop = useMemo(() => {
    const centre = vec(Math.cos(latitude), Math.sin(latitude), 0.0);
    const vertices = sphericalRing(centre, rho, corners);

    if (surface === 'plane') {
      // Transport along a straight segment of a flat plane is the identity map,
      // so the path-ordered product is a product of identities.
      const holonomy = pathOrderedProduct(vertices.map(() => IDENTITY));
      return {
        vertices,
        area: flatPolygonArea(corners, rho),
        holonomyAngle: rotationAngle(holonomy),
      };
    }

    return {
      vertices,
      // Girard's theorem: the excess of the interior angle sum over the flat one.
      area: sphericalPolygonArea(vertices),
      holonomyAngle: rotationAngle(loopHolonomyOnSphere(vertices)),
    };
  }, [surface, corners, rho, latitude]);

  /** Walk the loop one small step at a time, composing the transport as we go. */
  const samples = useMemo<Sample[]>(() => {
    const { vertices } = loop;
    const n = vertices.length;
    const perEdge = Math.max(4, Math.round(SAMPLES / n));
    const out: Sample[] = [];

    if (surface === 'plane') {
      // The plane sits at y = 0 in scene space; the loop is the same corner
      // layout, and the carried vector never changes direction.
      const dir = new THREE.Vector3(1, 0, 0);
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n;
        const b = (2 * Math.PI * (i + 1)) / n;
        for (let s = 0; s < perEdge; s++) {
          const t = s / perEdge;
          // Straight chords between the corners, exactly as on the sphere.
          const ax = Math.cos(a) * rho;
          const az = Math.sin(a) * rho;
          const bx = Math.cos(b) * rho;
          const bz = Math.sin(b) * rho;
          const x = ax + (bx - ax) * t;
          const z = az + (bz - az) * t;
          out.push({
            pos: new THREE.Vector3(x * RADIUS, 0.01, z * RADIUS),
            dir: dir.clone(),
          });
        }
      }
      out.push({ ...out[0], pos: out[0].pos.clone(), dir: out[0].dir.clone() });
      return out;
    }

    // Start with a tangent vector at the first corner pointing along the first edge.
    let here = vertices[0];
    let carried = retangent(sub(vertices[1], vertices[0]), here);

    for (let i = 0; i < n; i++) {
      const a = vertices[i];
      const b = vertices[(i + 1) % n];
      for (let s = 0; s < perEdge; s++) {
        out.push({
          pos: new THREE.Vector3(here.x, here.y, here.z).multiplyScalar(RADIUS),
          dir: new THREE.Vector3(carried.x, carried.y, carried.z).normalize(),
        });
        const t0 = s / perEdge;
        const t1 = (s + 1) / perEdge;
        const p = normalize(add(scale(a, 1 - t0), scale(b, t0)));
        const q = normalize(add(scale(a, 1 - t1), scale(b, t1)));
        carried = retangent(transportOnSphere(carried, p, q), q);
        here = q;
      }
    }
    out.push({
      pos: new THREE.Vector3(here.x, here.y, here.z).multiplyScalar(RADIUS),
      dir: new THREE.Vector3(carried.x, carried.y, carried.z).normalize(),
    });
    return out;
  }, [loop, surface, rho]);

  /** The angle between the vector we set off with and the one that came back. */
  const measuredTurn = useMemo(() => {
    if (samples.length < 2) return 0;
    const first = samples[0].dir;
    const last = samples[samples.length - 1].dir;
    return Math.acos(Math.min(1, Math.max(-1, first.dot(last))));
  }, [samples]);

  useEffect(() => {
    samplesRef.current = samples;
  }, [samples]);

  useEffect(() => {
    surfaceRef.current = surface;
  }, [surface]);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(42, width / HEIGHT, 0.1, 100);
    camera.position.set(4.4, 2.6, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 3.4;
    controls.maxDistance = 14;

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 0.75);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x34d399, 0.45);
    fill.position.set(-4, -1, -3);
    scene.add(fill);

    const disposables: (THREE.BufferGeometry | THREE.Material)[] = [];
    const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
      disposables.push(x);
      return x;
    };

    // The curved surface.
    const sphereGeometry = track(new THREE.SphereGeometry(RADIUS * 0.995, 64, 48));
    const sphere = new THREE.Mesh(
      sphereGeometry,
      track(
        new THREE.MeshPhongMaterial({
          color: 0x0f766e,
          emissive: 0x042f2e,
          shininess: 24,
          transparent: true,
          opacity: 0.86,
        })
      )
    );
    scene.add(sphere);

    const grid = new THREE.LineSegments(
      track(new THREE.WireframeGeometry(new THREE.SphereGeometry(RADIUS, 24, 16))),
      track(new THREE.LineBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.14 }))
    );
    scene.add(grid);

    // The flat comparison surface.
    const plane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(RADIUS * 3.2, RADIUS * 3.2)),
      track(
        new THREE.MeshPhongMaterial({
          color: 0x134e4a,
          emissive: 0x022c22,
          shininess: 10,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8,
        })
      )
    );
    plane.rotation.x = -Math.PI / 2;
    const planeGrid = new THREE.LineSegments(
      track(
        new THREE.WireframeGeometry(new THREE.PlaneGeometry(RADIUS * 3.2, RADIUS * 3.2, 16, 16))
      ),
      track(new THREE.LineBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.16 }))
    );
    planeGrid.rotation.x = -Math.PI / 2;
    scene.add(plane);
    scene.add(planeGrid);

    // The loop itself, redrawn every frame from the current samples.
    const loopGeometry = track(new THREE.BufferGeometry());
    loopGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array((SAMPLES + 8) * 3), 3)
    );
    const loopLine = new THREE.Line(
      loopGeometry,
      track(new THREE.LineBasicMaterial({ color: 0xfbbf24, linewidth: 2 }))
    );
    scene.add(loopLine);

    /** A vector drawn as a shaft plus a head, so disposal stays explicit. */
    const makeArrow = (colour: number) => {
      const shaftGeometry = track(new THREE.CylinderGeometry(0.022, 0.022, 1, 10));
      shaftGeometry.translate(0, 0.5, 0);
      const headGeometry = track(new THREE.ConeGeometry(0.07, 0.2, 14));
      headGeometry.translate(0, 0.9, 0);
      const material = track(new THREE.MeshBasicMaterial({ color: colour }));
      const group = new THREE.Group();
      group.add(new THREE.Mesh(shaftGeometry, material));
      group.add(new THREE.Mesh(headGeometry, material));
      group.scale.setScalar(0.62);
      scene.add(group);
      return group;
    };

    const carriedArrow = makeArrow(0x34d399);
    const ghostArrow = makeArrow(0x94a3b8);
    const returnedArrow = makeArrow(0xfb7185);

    const marker = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.055, 16, 16)),
      track(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }))
    );
    scene.add(marker);

    const up = new THREE.Vector3(0, 1, 0);
    const placeArrow = (group: THREE.Group, pos: THREE.Vector3, dir: THREE.Vector3) => {
      group.position.copy(pos);
      group.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    };

    const state = { animationId: 0 };
    let lastReport = 0;

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
      renderer.setSize(w, HEIGHT);
    };
    window.addEventListener('resize', handleResize);

    const animate = () => {
      state.animationId = requestAnimationFrame(animate);
      const path = samplesRef.current;
      if (path.length > 2) {
        const flat = surfaceRef.current === 'plane';
        sphere.visible = !flat;
        grid.visible = !flat;
        plane.visible = flat;
        planeGrid.visible = flat;

        const attribute = loopGeometry.attributes.position as THREE.BufferAttribute;
        const array = attribute.array as Float32Array;
        for (let i = 0; i < array.length / 3; i++) {
          const s = path[Math.min(i, path.length - 1)];
          array[i * 3] = s.pos.x;
          array[i * 3 + 1] = s.pos.y;
          array[i * 3 + 2] = s.pos.z;
        }
        attribute.needsUpdate = true;
        loopGeometry.setDrawRange(0, Math.min(path.length, array.length / 3));
        loopGeometry.computeBoundingSphere();

        if (runningRef.current) {
          progressRef.current = (progressRef.current + 0.0032) % 1;
          if (progressRef.current - lastReport > 0.01 || progressRef.current < lastReport) {
            lastReport = progressRef.current;
            setProgress(progressRef.current);
          }
        }

        const index = Math.min(
          path.length - 1,
          Math.floor(progressRef.current * (path.length - 1))
        );
        const current = path[index];
        placeArrow(carriedArrow, current.pos, current.dir);
        marker.position.copy(current.pos);

        placeArrow(ghostArrow, path[0].pos, path[0].dir);
        placeArrow(returnedArrow, path[0].pos, path[path.length - 1].dir);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(state.animationId);
      disposables.forEach((d) => d.dispose());
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  const curvature = loop.area > 1e-9 ? loop.holonomyAngle / loop.area : surface === 'sphere' ? 1 : 0;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {(['sphere', 'plane'] as Surface[]).map((s) => (
          <ToggleButton pressed={surface === s} onPressedChange={() => setSurface(s)} key={s}>
            {s === 'sphere' ? 'unit sphere' : 'flat plane'}
          </ToggleButton>
        ))}
        <span className="text-[10px] uppercase tracking-wide text-gray-500 ml-2">corners</span>
        {[3, 4, 6, 12].map((n) => (
          <ToggleButton pressed={corners === n} onPressedChange={() => setCorners(n)} key={n}>
            {n}
          </ToggleButton>
        ))}
        <ActionButton onClick={() => setRunning((r) => !r)} className="ml-auto">
          {running ? 'pause' : 'carry it round'}
        </ActionButton>
      </div>

      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs text-gray-400">
          <div className="flex justify-between mb-1">
            <span>loop size (angular radius)</span>
            <span className="font-mono text-emerald-300">{rho.toFixed(3)} rad</span>
          </div>
          <RangeInput
            min={0.03}
            max={1.45}
            step={0.005}
            value={rho}
            onChange={(e) => setRho(Number(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-xs text-gray-400">
          <div className="flex justify-between mb-1">
            <span>where the loop sits</span>
            <span className="font-mono text-emerald-300">{latitude.toFixed(2)} rad</span>
          </div>
          <RangeInput
            min={-1.2}
            max={1.2}
            step={0.01}
            value={latitude}
            onChange={(e) => setLatitude(Number(e.target.value))}
            className="w-full"
          />
        </label>
      </div>

      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            enclosed area
          </div>
          <div className="font-mono text-amber-300">{loop.area.toFixed(5)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            holonomy angle
          </div>
          <div className="font-mono text-emerald-300">{loop.holonomyAngle.toFixed(5)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            measured turn
          </div>
          <div className="font-mono text-rose-300">{measuredTurn.toFixed(5)}</div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            angle / area
          </div>
          <div className="font-mono text-gray-200">{curvature.toFixed(4)}</div>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-3 text-[11px] font-mono text-gray-500">
        <span className="text-gray-400">round the loop:</span>
        <span className="text-emerald-300">{(progress * 100).toFixed(0)}%</span>
        <span className="text-gray-600">grey = set off with, pink = came back with</span>
        <span className="ml-auto text-gray-600">drag to orbit</span>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        {surface === 'sphere'
          ? 'The enclosed area and the holonomy angle are the same number, to every digit shown, for any loop you can build here. That is Girard’s theorem: on the unit sphere the rotation a vector picks up going round a loop equals the area the loop encloses. Shrink the loop and both go to zero together, but their ratio stays pinned at the Gaussian curvature, 1. That ratio is what survives the limit, which is why a theory that keeps only loops has not thrown the curvature away.'
          : 'On the flat plane the transport is the identity on every segment, so the product of the segments is the identity, and the vector comes back exactly as it left no matter how large the loop or how many corners it has. Zero curvature, zero holonomy. All the geometry lives in the discrepancy.'}
      </p>
    </div>
  );
}
