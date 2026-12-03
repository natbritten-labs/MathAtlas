'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  projectOntoPlane3,
  type V3,
} from '@/lib/machine-learning/regression';
import { ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_H = 460;

interface DesignPreset {
  key: string;
  label: string;
  c1: V3;
  c2: V3;
  description: string;
}

const PRESETS: DesignPreset[] = [
  {
    key: 'xy',
    label: 'Design A: x and y axes',
    c1: [1, 0, 0],
    c2: [0, 1, 0],
    description:
      'Column space is the standard xy-plane. The projection of y is just (y₁, y₂, 0).',
  },
  {
    key: 'tilt',
    label: 'Design B: two tilted columns',
    c1: [1, 0.4, 0.5],
    c2: [0.2, 1, -0.3],
    description:
      'A tilted plane through the origin. Same y vector, different column space, different projection.',
  },
];

const Y_VECTOR: V3 = [1.6, 1.4, 2.2];

export function ProjectionVisualizer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const frameRef = useRef<number>(0);

  const [presetIndex, setPresetIndex] = useState(0);
  const [showResidual, setShowResidual] = useState(true);
  const [showPlane, setShowPlane] = useState(true);

  const preset = PRESETS[presetIndex];

  const projection = useMemo(
    () => projectOntoPlane3(preset.c1, preset.c2, Y_VECTOR),
    [preset]
  );

  // Scene setup
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = CANVAS_H;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(4.5, 3.5, 5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0.5, 0.7, 0.5);
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
    dirLight.position.set(5, 6, 4);
    scene.add(dirLight);

    // Coordinate axes
    const axes = new THREE.AxesHelper(2.6);
    scene.add(axes);

    // Group that we will repopulate when the preset changes
    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const newW = containerRef.current.clientWidth;
      camera.aspect = newW / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameRef.current);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update geometry when projection / toggles change
  const updateScene = useCallback(() => {
    const group = groupRef.current;
    if (!group) return;

    // Clear group children
    while (group.children.length > 0) {
      const obj = group.children.pop()!;
      obj.traverse?.((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
        if (child instanceof THREE.Line) {
          child.geometry.dispose();
          (child.material as THREE.Material).dispose();
        }
      });
    }

    const origin = new THREE.Vector3(0, 0, 0);

    const makeArrow = (
      v: V3,
      color: number,
      headLength = 0.18,
      headWidth = 0.11
    ) => {
      const dir = new THREE.Vector3(v[0], v[1], v[2]);
      const length = dir.length();
      if (length < 1e-9) return null;
      return new THREE.ArrowHelper(
        dir.clone().normalize(),
        origin.clone(),
        length,
        color,
        headLength,
        headWidth
      );
    };

    // y vector (the data) — bright white
    const yArrow = makeArrow(Y_VECTOR, 0xffffff);
    if (yArrow) group.add(yArrow);

    // Column vectors — emerald hues
    const c1Arrow = makeArrow(preset.c1, 0x34d399);
    const c2Arrow = makeArrow(preset.c2, 0x10b981);
    if (c1Arrow) group.add(c1Arrow);
    if (c2Arrow) group.add(c2Arrow);

    // Column-space plane
    if (showPlane) {
      const [u1, u2] = projection.basis;
      const planeSize = 3;
      const planeGeom = new THREE.PlaneGeometry(planeSize, planeSize, 1, 1);
      // Orient the plane so its normal points along the column-space normal
      const normal = new THREE.Vector3(
        projection.normal[0],
        projection.normal[1],
        projection.normal[2]
      );
      // Build a basis matrix [u1 u2 normal] and apply it
      const m = new THREE.Matrix4();
      m.makeBasis(
        new THREE.Vector3(u1[0], u1[1], u1[2]),
        new THREE.Vector3(u2[0], u2[1], u2[2]),
        normal
      );
      planeGeom.applyMatrix4(m);
      const planeMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        opacity: 0.18,
        transparent: true,
        side: THREE.DoubleSide,
      });
      const planeMesh = new THREE.Mesh(planeGeom, planeMat);
      group.add(planeMesh);

      // Plane edges for clarity
      const edges = new THREE.EdgesGeometry(planeGeom);
      const edgeMat = new THREE.LineBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.6,
      });
      group.add(new THREE.LineSegments(edges, edgeMat));
    }

    // Projection ŷ — amber arrow
    const yhatArrow = makeArrow(projection.yhat, 0xfbbf24, 0.16, 0.1);
    if (yhatArrow) group.add(yhatArrow);

    // Residual segment from ŷ to y — pink dashed
    if (showResidual) {
      const start = new THREE.Vector3(
        projection.yhat[0],
        projection.yhat[1],
        projection.yhat[2]
      );
      const end = new THREE.Vector3(Y_VECTOR[0], Y_VECTOR[1], Y_VECTOR[2]);
      const geom = new THREE.BufferGeometry().setFromPoints([start, end]);
      const mat = new THREE.LineDashedMaterial({
        color: 0xf472b6,
        dashSize: 0.1,
        gapSize: 0.06,
        linewidth: 2,
      });
      const line = new THREE.Line(geom, mat);
      line.computeLineDistances();
      group.add(line);

      // Right-angle marker (small square) at ŷ
      const u = new THREE.Vector3().subVectors(end, start).normalize();
      // pick any vector in the plane perpendicular to u
      const inPlane1 = new THREE.Vector3(
        projection.basis[0][0],
        projection.basis[0][1],
        projection.basis[0][2]
      );
      const inPlane2 = new THREE.Vector3(
        projection.basis[1][0],
        projection.basis[1][1],
        projection.basis[1][2]
      );
      // project inPlane1 perpendicular to u and renormalize for an in-plane direction
      let v = inPlane1.clone().sub(u.clone().multiplyScalar(inPlane1.dot(u)));
      if (v.length() < 1e-6) {
        v = inPlane2.clone().sub(u.clone().multiplyScalar(inPlane2.dot(u)));
      }
      v.normalize().multiplyScalar(0.18);
      const along = u.clone().multiplyScalar(0.18);
      const p0 = start.clone();
      const p1 = start.clone().add(v);
      const p2 = start.clone().add(v).add(along);
      const p3 = start.clone().add(along);
      const sqGeom = new THREE.BufferGeometry().setFromPoints([p0, p1, p2, p3, p0]);
      const sqMat = new THREE.LineBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.7,
      });
      group.add(new THREE.Line(sqGeom, sqMat));
    }
  }, [preset, projection, showResidual, showPlane]);

  useEffect(() => {
    updateScene();
  }, [updateScene]);

  const yNorm = Math.hypot(Y_VECTOR[0], Y_VECTOR[1], Y_VECTOR[2]);
  const yhatNorm = Math.hypot(
    projection.yhat[0],
    projection.yhat[1],
    projection.yhat[2]
  );
  const rNorm = Math.hypot(
    projection.residual[0],
    projection.residual[1],
    projection.residual[2]
  );

  // Inner product residual · column should be ~0 for both columns
  const rDotC1 =
    projection.residual[0] * preset.c1[0] +
    projection.residual[1] * preset.c1[1] +
    projection.residual[2] * preset.c1[2];
  const rDotC2 =
    projection.residual[0] * preset.c2[0] +
    projection.residual[1] * preset.c2[1] +
    projection.residual[2] * preset.c2[2];

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap gap-2 mb-3">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={i === presetIndex}
            onPressedChange={() => setPresetIndex(i)}
            key={p.key}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>
      <p className="text-xs text-gray-400 mb-3 italic">{preset.description}</p>

      <div
        ref={containerRef}
        className="w-full rounded-md overflow-hidden bg-gray-950"
        style={{ height: CANVAS_H }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <input
            type="checkbox"
            checked={showPlane}
            onChange={(e) => setShowPlane(e.target.checked)}
            className="accent-primary"
          />
          Show column-space plane
        </label>
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <input
            type="checkbox"
            checked={showResidual}
            onChange={(e) => setShowResidual(e.target.checked)}
            className="accent-primary"
          />
          Show residual
        </label>
        <span className="ml-auto text-xs text-gray-500">drag to rotate, scroll to zoom</span>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="bg-gray-800 rounded-md p-3 space-y-1 font-mono text-gray-300">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-white" />
            <span>y = ({Y_VECTOR[0].toFixed(2)}, {Y_VECTOR[1].toFixed(2)}, {Y_VECTOR[2].toFixed(2)})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-amber-400" />
            <span>
              ŷ = ({projection.yhat[0].toFixed(2)}, {projection.yhat[1].toFixed(2)}, {projection.yhat[2].toFixed(2)})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-pink-400" />
            <span>
              r = ({projection.residual[0].toFixed(2)}, {projection.residual[1].toFixed(2)}, {projection.residual[2].toFixed(2)})
            </span>
          </div>
        </div>
        <div className="bg-gray-800 rounded-md p-3 space-y-1 font-mono text-gray-300">
          <div>‖y‖ = {yNorm.toFixed(3)}</div>
          <div>‖ŷ‖ = {yhatNorm.toFixed(3)}</div>
          <div>‖r‖ = {rNorm.toFixed(3)}</div>
          <div className="text-emerald-400">
            r · c₁ = {rDotC1.toFixed(4)}, r · c₂ = {rDotC2.toFixed(4)}
          </div>
          <div className="text-gray-500 text-[10px]">
            (both should be ≈ 0 — that&apos;s orthogonality)
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        The white arrow is the data y. The two emerald arrows are the columns
        of X — they span the green plane. The amber arrow ŷ is the projection
        of y onto that plane; the pink dashed segment is the residual r = y − ŷ
        and meets the plane at a right angle. Notice ‖y‖² = ‖ŷ‖² + ‖r‖²,
        the Pythagorean theorem in disguise.
      </p>
    </div>
  );
}
