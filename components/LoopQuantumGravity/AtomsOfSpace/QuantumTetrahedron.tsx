'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  closureDefect,
  dihedralAngle,
  norm,
  tetrahedronAreaVectors,
  tetrahedronVertices,
  tetrahedronVolumeFromAreas,
  type Vec3,
} from '@/lib/loop-quantum-gravity/geometry';
import {
  casimirLength,
  nodeVolume,
  punctureArea,
  volumeInCubicCentimetres,
} from '@/lib/loop-quantum-gravity/spectra';
import {
  formatSpin,
  intertwinerDimension,
  recouplingBasis,
} from '@/lib/loop-quantum-gravity/spin-network';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const HEIGHT = 440;
const FIT_RADIUS = 2.3;

/** Face i of the drawn solid, in the vertex ordering that `faceAreaVectors` uses. */
const FACE_INDICES: [number, number, number][] = [
  [1, 3, 2],
  [0, 2, 3],
  [0, 3, 1],
  [0, 1, 2],
];

const FACE_COLORS = [0x34d399, 0x22d3ee, 0xa78bfa, 0xfbbf24];
const FACE_CSS = ['#34d399', '#22d3ee', '#a78bfa', '#fbbf24'];

const SPIN_LADDER = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];

const PAIRS: [number, number][] = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];

interface Solid {
  vectors: Vec3[];
  vertices: Vec3[];
  volume: number;
  defect: number;
}

interface SceneState {
  solid: Solid | null;
}

function formatExponential(x: number): string {
  return x === 0 ? '0' : x.toExponential(2);
}

/**
 * The quantum tetrahedron.
 *
 * Minkowski proved in 1897 that N vectors with prescribed lengths summing to
 * zero belong to exactly one convex polyhedron, whose faces have those vectors
 * as outward area vectors. The closure condition sum(A_i) = 0 is the Gauss
 * constraint at a spin network node, so a gauge-invariant four-valent node is a
 * tetrahedron: the four link spins fix the four face areas as sqrt(j(j+1)), and
 * what is left is a two-dimensional shape space. Barbieri quantised that space
 * in 1998 and found the intertwiner space of the node. Its recoupling basis
 * label k is the area of the internal face separating the (1,2) pair from the
 * (3,4) pair, and the angle phi conjugate to it is a dihedral angle. Step
 * through k here and you are stepping through an orthonormal basis of the
 * node's Hilbert space; slide phi and you are moving along the classical shape
 * space that basis quantises.
 */
export function QuantumTetrahedron({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneStateRef = useRef<SceneState>({ solid: null });

  const [spins, setSpins] = useState<number[]>([1, 1, 1, 1]);
  const [kIndex, setKIndex] = useState(1);
  const [phi, setPhi] = useState(Math.PI / 2);
  const [sweeping, setSweeping] = useState(false);

  const basis = useMemo(
    () => recouplingBasis(spins[0], spins[1], spins[2], spins[3]),
    [spins]
  );
  const dimension = useMemo(() => intertwinerDimension(spins), [spins]);

  const safeIndex = basis.length === 0 ? -1 : Math.min(kIndex, basis.length - 1);
  const kSpin = safeIndex < 0 ? null : basis[safeIndex];

  const areas = useMemo(() => spins.map(casimirLength), [spins]);

  const solid = useMemo<Solid | null>(() => {
    if (kSpin === null) return null;
    const vectors = tetrahedronAreaVectors(
      areas[0],
      areas[1],
      areas[2],
      areas[3],
      casimirLength(kSpin),
      phi
    );
    if (!vectors) return null;
    const vertices = tetrahedronVertices(vectors);
    if (!vertices) return null;
    return {
      vectors,
      vertices,
      volume: tetrahedronVolumeFromAreas(vectors),
      defect: closureDefect(vectors),
    };
  }, [areas, kSpin, phi]);

  useEffect(() => {
    sceneStateRef.current.solid = solid;
  }, [solid]);

  useEffect(() => {
    if (!sweeping) return;
    const id = window.setInterval(() => {
      setPhi((p) => (p + 0.035) % (2 * Math.PI));
    }, 40);
    return () => window.clearInterval(id);
  }, [sweeping]);

  const setSpin = (index: number, value: number) => {
    const next = [...spins];
    next[index] = value;
    const nextBasis = recouplingBasis(next[0], next[1], next[2], next[3]);
    setSpins(next);
    setKIndex(nextBasis.length === 0 ? 0 : Math.floor(nextBasis.length / 2));
  };

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(42, width / HEIGHT, 0.1, 200);
    camera.position.set(4.6, 3.4, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 18;

    scene.add(new THREE.AmbientLight(0xffffff, 0.62));
    const key = new THREE.DirectionalLight(0xffffff, 0.75);
    key.position.set(3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x34d399, 0.45);
    fill.position.set(-4, -2, -3);
    scene.add(fill);

    const faceGeometry = new THREE.BufferGeometry();
    faceGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(36), 3)
    );
    faceGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(36), 3));
    const colorAttr = faceGeometry.attributes.color as THREE.BufferAttribute;
    for (let f = 0; f < 4; f++) {
      const c = new THREE.Color(FACE_COLORS[f]);
      for (let v = 0; v < 3; v++) colorAttr.setXYZ(f * 3 + v, c.r, c.g, c.b);
    }
    colorAttr.needsUpdate = true;

    const faceMesh = new THREE.Mesh(
      faceGeometry,
      new THREE.MeshPhongMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        shininess: 40,
        flatShading: true,
      })
    );
    scene.add(faceMesh);

    const edgeGeometry = new THREE.BufferGeometry();
    edgeGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(36), 3)
    );
    const edges = new THREE.LineSegments(
      edgeGeometry,
      new THREE.LineBasicMaterial({ color: 0xd1fae5, transparent: true, opacity: 0.85 })
    );
    scene.add(edges);

    const arrows = FACE_COLORS.map((colour) => {
      const arrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(),
        1,
        colour,
        0.24,
        0.13
      );
      scene.add(arrow);
      return arrow;
    });

    const state = { animationId: 0 };

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
      renderer.setSize(w, HEIGHT);
    };
    window.addEventListener('resize', handleResize);

    const positionAttr = faceGeometry.attributes.position as THREE.BufferAttribute;
    const edgeAttr = edgeGeometry.attributes.position as THREE.BufferAttribute;

    const animate = () => {
      state.animationId = requestAnimationFrame(animate);
      const current = sceneStateRef.current.solid;

      if (!current) {
        faceMesh.visible = false;
        edges.visible = false;
        arrows.forEach((a) => (a.visible = false));
      } else {
        faceMesh.visible = true;
        edges.visible = true;
        arrows.forEach((a) => (a.visible = true));

        const spread = Math.max(...current.vertices.map(norm), 1e-6);
        const s = FIT_RADIUS / spread;
        const points = current.vertices.map(
          (v) => new THREE.Vector3(v.x * s, v.y * s, v.z * s)
        );

        FACE_INDICES.forEach((triangle, f) => {
          triangle.forEach((vertexIndex, corner) => {
            const p = points[vertexIndex];
            positionAttr.setXYZ(f * 3 + corner, p.x, p.y, p.z);
          });
        });
        positionAttr.needsUpdate = true;
        faceGeometry.computeVertexNormals();
        faceGeometry.computeBoundingSphere();

        const edgePairs: [number, number][] = [
          [0, 1],
          [0, 2],
          [0, 3],
          [1, 2],
          [1, 3],
          [2, 3],
        ];
        edgePairs.forEach(([a, b], i) => {
          edgeAttr.setXYZ(i * 2, points[a].x, points[a].y, points[a].z);
          edgeAttr.setXYZ(i * 2 + 1, points[b].x, points[b].y, points[b].z);
        });
        edgeAttr.needsUpdate = true;
        edgeGeometry.computeBoundingSphere();

        const longest = Math.max(...current.vectors.map(norm), 1e-6);
        current.vectors.forEach((areaVector, f) => {
          const triangle = FACE_INDICES[f];
          const centroid = new THREE.Vector3()
            .add(points[triangle[0]])
            .add(points[triangle[1]])
            .add(points[triangle[2]])
            .multiplyScalar(1 / 3);
          const direction = new THREE.Vector3(
            areaVector.x,
            areaVector.y,
            areaVector.z
          ).normalize();
          arrows[f].position.copy(centroid);
          arrows[f].setDirection(direction);
          arrows[f].setLength((norm(areaVector) / longest) * 1.5, 0.28, 0.15);
        });
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(state.animationId);
      arrows.forEach((arrow) => {
        arrow.line.geometry.dispose();
        (arrow.line.material as THREE.Material).dispose();
        arrow.cone.geometry.dispose();
        (arrow.cone.material as THREE.Material).dispose();
        scene.remove(arrow);
      });
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  const dihedrals = solid
    ? PAIRS.map(([a, b]) => ({
        pair: `${a + 1}${b + 1}`,
        degrees: (dihedralAngle(solid.vectors[a], solid.vectors[b]) * 180) / Math.PI,
      }))
    : [];

  const planckVolume = solid ? nodeVolume(solid.volume) : 0;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
        {spins.map((j, i) => (
          <div key={i} className="bg-gray-800/60 rounded-md px-2.5 py-2">
            <div
              className="text-[10px] uppercase tracking-wide mb-1"
              style={{ color: FACE_CSS[i] }}
            >
              face {i + 1}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setSpin(i, Math.max(0.5, j - 0.5))}
                className="w-6 h-6 rounded border border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700 text-xs leading-none transition-colors"
                aria-label={`decrease spin ${i + 1}`}
              >
                &minus;
              </button>
              <span className="font-mono text-sm text-gray-200 flex-1 text-center">
                j = {formatSpin(j)}
              </span>
              <button
                onClick={() =>
                  setSpin(i, Math.min(SPIN_LADDER[SPIN_LADDER.length - 1], j + 0.5))
                }
                className="w-6 h-6 rounded border border-gray-700 bg-gray-800 text-gray-300 hover:bg-gray-700 text-xs leading-none transition-colors"
                aria-label={`increase spin ${i + 1}`}
              >
                +
              </button>
            </div>
            <div className="mt-1 font-mono text-[10px] text-gray-500">
              A = {punctureArea(j).toFixed(2)} ℓ<sub>P</sub>²
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-xs text-gray-400">basis element</span>
        <ActionButton
          onClick={() => setKIndex((i) => Math.max(0, Math.min(i, basis.length - 1) - 1))}
          disabled={basis.length === 0 || safeIndex <= 0}
        >
          previous k
        </ActionButton>
        <span className="font-mono text-xs text-emerald-300 min-w-[9rem] text-center">
          {kSpin === null
            ? 'no admissible k'
            : `k = ${formatSpin(kSpin)}  (${safeIndex + 1} of ${basis.length})`}
        </span>
        <ActionButton
          onClick={() => setKIndex((i) => Math.min(basis.length - 1, i + 1))}
          disabled={basis.length === 0 || safeIndex >= basis.length - 1}
        >
          next k
        </ActionButton>
        <span className="text-xs text-gray-500">
          dim(intertwiner space) ={' '}
          <span className="font-mono text-emerald-300">{dimension}</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-3">
        <label className="text-xs text-gray-400 shrink-0" htmlFor="tetra-phi">
          shape angle φ
        </label>
        <RangeInput
          id="tetra-phi"
          min={0}
          max={Math.PI * 2}
          step={0.01}
          value={phi}
          onChange={(e) => setPhi(Number(e.target.value))}
          className="flex-1 min-w-[10rem]"
        />
        <span className="font-mono text-xs text-gray-400 w-16 text-right">
          {((phi * 180) / Math.PI).toFixed(0)}°
        </span>
        <ActionButton onClick={() => setSweeping((s) => !s)}>
          {sweeping ? 'stop sweep' : 'sweep φ'}
        </ActionButton>
      </div>

      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      {solid === null ? (
        <div className="mt-4 rounded-lg border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-300">
          {basis.length === 0
            ? 'These four spins admit no invariant tensor at all: the intertwiner space is empty, so no state and no grain of space exists here.'
            : kSpin === 0
              ? 'This basis element is geometrically degenerate. The internal face has zero area, so the four area vectors line up in two antiparallel pairs and the solid collapses. It is still a perfectly good vector in the intertwiner space, which is one of the places the geometric picture and the quantum state stop being the same thing.'
              : 'At this angle the four area vectors are coplanar, the tetrahedron is flat and its volume vanishes. Nudge φ away from 0° or 180° and the grain of space comes back.'}
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
                closure defect
              </div>
              <div className="font-mono text-emerald-300">
                {formatExponential(solid.defect)}
              </div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
                volume (area units)
              </div>
              <div className="font-mono text-emerald-300">{solid.volume.toFixed(4)}</div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
                volume in Planck units
              </div>
              <div className="font-mono text-emerald-300">
                {planckVolume.toFixed(3)} ℓ<sub>P</sub>³
              </div>
            </div>
            <div className="bg-gray-800/60 rounded-md px-3 py-2">
              <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
                in cubic centimetres
              </div>
              <div className="font-mono text-emerald-300">
                {formatExponential(volumeInCubicCentimetres(planckVolume))}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-lg border border-gray-800 bg-gray-950/60 p-3">
            <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-2">
              dihedral angles between faces
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {dihedrals.map((d) => (
                <div key={d.pair} className="text-center">
                  <div className="font-mono text-[10px] text-gray-500">{d.pair}</div>
                  <div className="font-mono text-xs text-gray-300">
                    {d.degrees.toFixed(1)}°
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The closure defect stays at machine zero however you move the shape: closure is built
        into the construction, which is the point. Stepping k walks through an orthonormal
        basis of the intertwiner space, and the number of steps is exactly its dimension, so
        the recoupling label you met as an algebraic bookkeeping device is the area of a real
        internal face. Sweeping φ moves along the other coordinate of the classical shape
        space, keeping all four face areas fixed while the volume and the dihedral angles
        change. Drag to orbit.
      </p>
    </div>
  );
}
