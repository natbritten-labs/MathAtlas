'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  add,
  closureDefect,
  cross,
  dot,
  norm,
  normalize,
  scale,
  sub,
  tetrahedronVertices,
  tetrahedronVolumeFromAreas,
  vec,
  type Vec3,
} from '@/lib/loop-quantum-gravity/geometry';
import { casimirLength, nodeVolume, punctureArea } from '@/lib/loop-quantum-gravity/spectra';
import { formatSpin } from '@/lib/loop-quantum-gravity/spin-network';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const HEIGHT = 440;
const VECTOR_ORIGIN = new THREE.Vector3(-1.9, 0, 0);
const SOLID_ORIGIN = new THREE.Vector3(2.5, 0, 0);
const CLOSED_TOLERANCE = 1e-3;

const FACE_COLORS = [0x34d399, 0x22d3ee, 0xa78bfa, 0xfbbf24];
const FACE_CSS = ['#34d399', '#22d3ee', '#a78bfa', '#fbbf24'];

const FACE_INDICES: [number, number, number][] = [
  [1, 3, 2],
  [0, 2, 3],
  [0, 3, 1],
  [0, 1, 2],
];

interface Preset {
  id: string;
  label: string;
  spins: number[];
}

const PRESETS: Preset[] = [
  { id: 'equal', label: 'j = 1, 1, 1, 1', spins: [1, 1, 1, 1] },
  { id: 'mixed', label: 'j = 1/2, 1, 3/2, 1', spins: [0.5, 1, 1.5, 1] },
  { id: 'lopsided', label: 'j = 1/2, 1/2, 2, 2', spins: [0.5, 0.5, 2, 2] },
  { id: 'impossible', label: 'j = 1/2, 1/2, 1/2, 4', spins: [0.5, 0.5, 0.5, 4] },
];

interface Angles {
  theta: number;
  phi: number;
}

const START_ANGLES: Angles[] = [
  { theta: 0.62, phi: 0.4 },
  { theta: 1.35, phi: 2.4 },
  { theta: 2.1, phi: 4.2 },
  { theta: 2.6, phi: 5.6 },
];

const GLOBAL_AXIS = normalize(vec(0.35, 1, 0.22));

/** Rodrigues rotation. `geometry.ts` has no rotation helper, so this lives here. */
function rotateAbout(v: Vec3, axis: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return add(
    add(scale(v, c), scale(cross(axis, v), s)),
    scale(axis, dot(axis, v) * (1 - c))
  );
}

function directionFrom({ theta, phi }: Angles): Vec3 {
  return vec(
    Math.sin(theta) * Math.cos(phi),
    Math.cos(theta),
    Math.sin(theta) * Math.sin(phi)
  );
}

function anglesFrom(direction: Vec3): Angles {
  const n = normalize(direction);
  return {
    theta: Math.acos(Math.min(1, Math.max(-1, n.y))),
    phi: (Math.atan2(n.z, n.x) + 2 * Math.PI) % (2 * Math.PI),
  };
}

/**
 * Gradient descent on the sphere for the nearest closing configuration: with the
 * four lengths held fixed, slide each direction downhill on |sum A_i|^2 until
 * the residual vanishes. This is a demo convenience, not physics -- the physics
 * is that a closing configuration exists at all whenever no single face area
 * exceeds the sum of the other three.
 */
function snapToClosure(angles: Angles[], lengths: number[]): Angles[] {
  const total = lengths.reduce((a, b) => a + b, 0);
  const rate = 0.9 / total;
  let directions = angles.map(directionFrom);
  for (let step = 0; step < 600; step++) {
    const residual = directions.reduce(
      (acc, n, i) => add(acc, scale(n, lengths[i])),
      vec(0, 0, 0)
    );
    if (norm(residual) < 1e-14 * total) break;
    directions = directions.map((n) => {
      const tangent = sub(residual, scale(n, dot(residual, n)));
      return normalize(sub(n, scale(tangent, rate)));
    });
  }
  return directions.map(anglesFrom);
}

interface Configuration {
  vectors: Vec3[];
  defect: number;
  residual: Vec3;
  closed: boolean;
  vertices: Vec3[] | null;
  volume: number;
}

/**
 * Closure is the Gauss constraint.
 *
 * Four vectors whose lengths are the face areas of a grain of space have to sum
 * to zero before Minkowski's theorem will hand you a polyhedron. That same
 * equation, sum(A_i) = 0, is the Gauss constraint at a spin network node: the
 * demand that the state be invariant under SU(2) rotations of the internal
 * frame. Turn the vectors freely and there is no grain, only a residual. Close
 * them and a tetrahedron exists, uniquely. Then rotate all four together and
 * nothing measurable moves at all, because the leftover global rotation is the
 * gauge freedom the constraint was imposed to kill: the node carries a shape,
 * never an orientation, since there is no surrounding space to be oriented in.
 */
export function ClosureIsGauss({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const configRef = useRef<Configuration | null>(null);

  const [presetId, setPresetId] = useState(PRESETS[0].id);
  const [angles, setAngles] = useState<Angles[]>(START_ANGLES);
  const [active, setActive] = useState(0);
  const [globalAngle, setGlobalAngle] = useState(0);

  const preset = PRESETS.find((p) => p.id === presetId)!;
  const lengths = useMemo(() => preset.spins.map(casimirLength), [preset.spins]);

  const closurePossible = useMemo(() => {
    const total = lengths.reduce((a, b) => a + b, 0);
    return lengths.every((l) => l <= total - l + 1e-9);
  }, [lengths]);

  const config = useMemo<Configuration>(() => {
    const vectors = angles.map((a, i) =>
      scale(rotateAbout(directionFrom(a), GLOBAL_AXIS, globalAngle), lengths[i])
    );
    const residual = vectors.reduce(add, vec(0, 0, 0));
    const defect = closureDefect(vectors);
    const closed = defect < CLOSED_TOLERANCE;
    const vertices = closed ? tetrahedronVertices(vectors) : null;
    return {
      vectors,
      residual,
      defect,
      closed,
      vertices,
      volume: closed ? tetrahedronVolumeFromAreas(vectors) : 0,
    };
  }, [angles, globalAngle, lengths]);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const setActiveAngle = (key: keyof Angles, value: number) => {
    setAngles((current) =>
      current.map((a, i) => (i === active ? { ...a, [key]: value } : a))
    );
  };

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);

    const camera = new THREE.PerspectiveCamera(44, width / HEIGHT, 0.1, 200);
    camera.position.set(1.2, 4.2, 9.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, HEIGHT);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 6;
    controls.maxDistance = 22;

    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 0.75);
    key.position.set(3, 5, 4);
    scene.add(key);

    const arrows = FACE_COLORS.map((colour) => {
      const arrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, 1, 0),
        VECTOR_ORIGIN,
        1,
        colour,
        0.26,
        0.14
      );
      scene.add(arrow);
      return arrow;
    });

    // The tip-to-tail chain: where the four vectors take you if you walk them.
    const chainGeometry = new THREE.BufferGeometry();
    chainGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(15), 3)
    );
    const chain = new THREE.Line(
      chainGeometry,
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.75 })
    );
    scene.add(chain);

    const residualArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 1, 0),
      VECTOR_ORIGIN,
      1,
      0xf87171,
      0.3,
      0.16
    );
    scene.add(residualArrow);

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

    const faceMaterial = new THREE.MeshPhongMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      flatShading: true,
      shininess: 30,
    });
    const faceMesh = new THREE.Mesh(faceGeometry, faceMaterial);
    scene.add(faceMesh);

    const edgeGeometry = new THREE.BufferGeometry();
    edgeGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(36), 3)
    );
    const edgeMaterial = new THREE.LineBasicMaterial({
      color: 0xd1fae5,
      transparent: true,
      opacity: 0,
    });
    const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial);
    scene.add(edges);

    const state = { animationId: 0, fade: 0 };

    const handleResize = () => {
      const w = container.clientWidth;
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
      renderer.setSize(w, HEIGHT);
    };
    window.addEventListener('resize', handleResize);

    const chainAttr = chainGeometry.attributes.position as THREE.BufferAttribute;
    const positionAttr = faceGeometry.attributes.position as THREE.BufferAttribute;
    const edgeAttr = edgeGeometry.attributes.position as THREE.BufferAttribute;
    const edgePairs: [number, number][] = [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 3],
    ];

    const animate = () => {
      state.animationId = requestAnimationFrame(animate);
      const current = configRef.current;

      if (current) {
        const longest = Math.max(...current.vectors.map(norm), 1e-6);
        const s = 1.8 / longest;

        current.vectors.forEach((v, i) => {
          arrows[i].position.copy(VECTOR_ORIGIN);
          arrows[i].setDirection(new THREE.Vector3(v.x, v.y, v.z).normalize());
          arrows[i].setLength(norm(v) * s, 0.26, 0.14);
        });

        let walk = vec(0, 0, 0);
        chainAttr.setXYZ(0, VECTOR_ORIGIN.x, VECTOR_ORIGIN.y, VECTOR_ORIGIN.z);
        current.vectors.forEach((v, i) => {
          walk = add(walk, v);
          chainAttr.setXYZ(
            i + 1,
            VECTOR_ORIGIN.x + walk.x * s,
            VECTOR_ORIGIN.y + walk.y * s,
            VECTOR_ORIGIN.z + walk.z * s
          );
        });
        chainAttr.needsUpdate = true;
        chainGeometry.computeBoundingSphere();

        const residualLength = norm(current.residual) * s;
        if (residualLength > 1e-3) {
          residualArrow.visible = true;
          residualArrow.position.set(
            VECTOR_ORIGIN.x + walk.x * s,
            VECTOR_ORIGIN.y + walk.y * s,
            VECTOR_ORIGIN.z + walk.z * s
          );
          residualArrow.setDirection(
            new THREE.Vector3(-current.residual.x, -current.residual.y, -current.residual.z)
              .normalize()
          );
          residualArrow.setLength(residualLength, Math.min(0.3, residualLength * 0.4), 0.16);
        } else {
          residualArrow.visible = false;
        }

        const target = current.vertices ? 1 : 0;
        state.fade += (target - state.fade) * 0.12;

        if (current.vertices) {
          const spread = Math.max(...current.vertices.map(norm), 1e-6);
          const vs = 1.7 / spread;
          const points = current.vertices.map(
            (v) =>
              new THREE.Vector3(
                SOLID_ORIGIN.x + v.x * vs,
                SOLID_ORIGIN.y + v.y * vs,
                SOLID_ORIGIN.z + v.z * vs
              )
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

          edgePairs.forEach(([a, b], i) => {
            edgeAttr.setXYZ(i * 2, points[a].x, points[a].y, points[a].z);
            edgeAttr.setXYZ(i * 2 + 1, points[b].x, points[b].y, points[b].z);
          });
          edgeAttr.needsUpdate = true;
          edgeGeometry.computeBoundingSphere();
        }

        faceMaterial.opacity = 0.55 * state.fade;
        edgeMaterial.opacity = 0.9 * state.fade;
        faceMesh.visible = state.fade > 0.01;
        edges.visible = state.fade > 0.01;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(state.animationId);
      [...arrows, residualArrow].forEach((arrow) => {
        arrow.line.geometry.dispose();
        (arrow.line.material as THREE.Material).dispose();
        arrow.cone.geometry.dispose();
        (arrow.cone.material as THREE.Material).dispose();
        scene.remove(arrow);
      });
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.LineSegments ||
          obj instanceof THREE.Line
        ) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
      });
      controls.dispose();
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  const residualLength = norm(config.residual);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={presetId === p.id}
            onPressedChange={() => setPresetId(p.id)}
            key={p.id}
          >
            {p.label}
          </ToggleButton>
        ))}
        <ActionButton
          primary
          onClick={() => setAngles(snapToClosure(angles, lengths))}
          disabled={!closurePossible}
          className="ml-auto"
        >
          snap to closure
        </ActionButton>
        <ActionButton
          onClick={() =>
            setAngles(
              START_ANGLES.map((a, i) => ({
                theta: (a.theta + 0.7 * (i + 1)) % Math.PI,
                phi: (a.phi + 1.9 * (i + 1)) % (2 * Math.PI),
              }))
            )
          }
        >
          scramble
        </ActionButton>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="text-xs text-gray-400">turn vector</span>
        {preset.spins.map((j, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
              active === i
                ? 'border-transparent text-gray-900 font-semibold'
                : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
            }`}
            style={active === i ? { backgroundColor: FACE_CSS[i] } : undefined}
          >
            A{i + 1} &nbsp;j = {formatSpin(j)}
          </button>
        ))}
        <span className="font-mono text-[11px] text-gray-500">
          |A<sub>{active + 1}</sub>| = {punctureArea(preset.spins[active]).toFixed(2)} ℓ
          <sub>P</sub>²
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-400 w-4" htmlFor="closure-theta">
            θ
          </label>
          <RangeInput
            id="closure-theta"
            min={0.02}
            max={Math.PI - 0.02}
            step={0.01}
            value={angles[active].theta}
            onChange={(e) => setActiveAngle('theta', Number(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono text-[11px] text-gray-500 w-10 text-right">
            {((angles[active].theta * 180) / Math.PI).toFixed(0)}°
          </span>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-400 w-4" htmlFor="closure-phi">
            φ
          </label>
          <RangeInput
            id="closure-phi"
            min={0}
            max={Math.PI * 2}
            step={0.01}
            value={angles[active].phi}
            onChange={(e) => setActiveAngle('phi', Number(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono text-[11px] text-gray-500 w-10 text-right">
            {((angles[active].phi * 180) / Math.PI).toFixed(0)}°
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <label className="text-xs text-gray-400 shrink-0" htmlFor="closure-global">
          rotate all four together
        </label>
        <RangeInput
          id="closure-global"
          min={0}
          max={Math.PI * 2}
          step={0.01}
          value={globalAngle}
          onChange={(e) => setGlobalAngle(Number(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono text-[11px] text-gray-500 w-10 text-right">
          {((globalAngle * 180) / Math.PI).toFixed(0)}°
        </span>
      </div>

      <div ref={containerRef} className="w-full rounded-md overflow-hidden" />

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            closure defect
          </div>
          <div className={config.closed ? 'font-mono text-emerald-300' : 'font-mono text-red-400'}>
            {config.defect.toExponential(2)}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            residual |ΣA<sub>i</sub>|
          </div>
          <div className={config.closed ? 'font-mono text-emerald-300' : 'font-mono text-red-400'}>
            {residualLength.toFixed(4)}
          </div>
        </div>
        <div className="bg-gray-800/60 rounded-md px-3 py-2">
          <div className="text-gray-500 text-[10px] uppercase tracking-wide mb-0.5">
            grain of space
          </div>
          <div className={config.vertices ? 'text-emerald-300' : 'text-red-400'}>
            {config.vertices
              ? `volume ${nodeVolume(config.volume).toFixed(3)} ℓP³`
              : 'no polyhedron exists'}
          </div>
        </div>
      </div>

      {!closurePossible && (
        <div className="mt-3 rounded-lg border border-amber-900/60 bg-amber-950/30 px-3 py-2 text-xs text-amber-300">
          One of these four areas is larger than the other three put together, so no
          arrangement of directions can close. There is no polyhedron with these faces, and
          correspondingly no invariant tensor: the geometric obstruction and the
          representation-theoretic one are the same obstruction.
        </div>
      )}

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Watch the red residual, not the arrows. While it is nonzero the four faces refuse to
        shut and the right-hand pane stays empty; the moment it vanishes a tetrahedron appears,
        and by Minkowski&rsquo;s theorem it is the only one with these four face-area vectors.
        Then drag the last slider: rotating all four vectors together leaves the defect and the
        volume untouched. That leftover global SU(2) is exactly what the Gauss constraint quotients
        out, which is why a node carries a shape and no orientation. Drag to orbit.
      </p>
    </div>
  );
}
