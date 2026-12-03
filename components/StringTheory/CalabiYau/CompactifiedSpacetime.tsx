'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  buildCalabiYau,
  updateCalabiYauProjection,
  disposeCalabiYau,
} from './calabiYauGeometry';
import { RangeInput } from '@/components/shared/DemoControls';

const GRID = 5; // 5×5×5 lattice
const SPACING = 4;

/**
 * "A Calabi–Yau at every point": a coarse lattice of large-scale spacetime
 * where every grid point secretly carries a tiny curled-up Calabi–Yau shape.
 * One low-poly surface geometry is instanced across the whole lattice.
 * The zoom slider morphs between invisible dots and resolved shapes.
 */
export function CompactifiedSpacetime() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [zoom, setZoom] = useState(15);
  const [spin, setSpin] = useState(true);

  const zoomRef = useRef(zoom);
  const spinRef = useRef(spin);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { spinRef.current = spin; }, [spin]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ---- Scene setup ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 480;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 300);
    camera.position.set(24, 18, 30);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.enableZoom = false; // the slider drives the dolly
    controls.enablePan = false;

    // ---- Lighting ----
    scene.add(new THREE.AmbientLight(0x404060, 0.8));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight.position.set(10, 20, 10);
    scene.add(dirLight);
    const fillLight = new THREE.PointLight(0x6366f1, 30, 80);
    fillLight.position.set(0, 6, 0);
    scene.add(fillLight);

    // ---- Spacetime lattice lines ----
    const half = ((GRID - 1) * SPACING) / 2;
    const linePositions: number[] = [];
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const a = -half + i * SPACING;
        const b = -half + j * SPACING;
        linePositions.push(-half, a, b, half, a, b); // along x
        linePositions.push(a, -half, b, a, half, b); // along y
        linePositions.push(a, b, -half, a, b, half); // along z
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(linePositions), 3)
    );
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.35,
    });
    const lattice = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(lattice);

    // ---- Instance grid data ----
    const count = GRID * GRID * GRID;
    const instancePositions: THREE.Vector3[] = [];
    const spinAxes: THREE.Vector3[] = [];
    const spinPhases: number[] = [];
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        for (let k = 0; k < GRID; k++) {
          instancePositions.push(
            new THREE.Vector3(
              -half + i * SPACING,
              -half + j * SPACING,
              -half + k * SPACING
            )
          );
          spinAxes.push(
            new THREE.Vector3(
              Math.sin(i * 2.1 + k),
              Math.cos(j * 1.7 + i),
              Math.sin(k * 1.3 + j)
            ).normalize()
          );
          spinPhases.push((i * 7 + j * 3 + k) * 0.61);
        }
      }
    }

    // ---- Dots: point-like spacetime events ----
    const dotGeo = new THREE.SphereGeometry(0.14, 10, 10);
    const dotMat = new THREE.MeshPhongMaterial({
      color: 0x818cf8,
      emissive: 0x6366f1,
      emissiveIntensity: 0.8,
    });
    const dots = new THREE.InstancedMesh(dotGeo, dotMat, count);
    scene.add(dots);

    // ---- Tiny Calabi–Yaus: one low-poly geometry, instanced everywhere ----
    const surface = buildCalabiYau({ n: 3, resolution: 10, scale: 1 });
    updateCalabiYauProjection(surface, 0.8);
    const cyMat = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      shininess: 60,
      emissive: new THREE.Color(0x1e1b4b),
      emissiveIntensity: 0.35,
    });
    const cys = new THREE.InstancedMesh(surface.geometry, cyMat, count);
    scene.add(cys);

    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const scaleVec = new THREE.Vector3();

    let spinTime = 0;
    const dt = 1 / 60;

    // ---- Animation loop ----
    const animate = () => {
      if (spinRef.current) spinTime += dt;

      const t = zoomRef.current / 100;
      // Shapes resolve past ~25% zoom; smoothstep for a gentle morph
      const raw = Math.min(1, Math.max(0, (t - 0.22) / 0.55));
      const resolve = raw * raw * (3 - 2 * raw);
      const cyScale = 1.15 * resolve;
      const dotScale = Math.max(0.001, 1.2 * (1 - resolve) + 0.12);

      for (let idx = 0; idx < count; idx++) {
        const p = instancePositions[idx];

        quat.setFromAxisAngle(spinAxes[idx], spinTime * 0.5 + spinPhases[idx]);
        scaleVec.setScalar(Math.max(0.001, cyScale));
        matrix.compose(p, quat, scaleVec);
        cys.setMatrixAt(idx, matrix);

        quat.identity();
        scaleVec.setScalar(dotScale);
        matrix.compose(p, quat, scaleVec);
        dots.setMatrixAt(idx, matrix);
      }
      cys.instanceMatrix.needsUpdate = true;
      dots.instanceMatrix.needsUpdate = true;
      cys.visible = cyScale > 0.005;

      // Slider drives the camera dolly along its current orbit direction
      const desired = 46 - 34 * t;
      const offset = camera.position.clone().sub(controls.target);
      const newLen = offset.length() + (desired - offset.length()) * 0.08;
      camera.position.copy(controls.target).add(offset.setLength(newLen));

      lineMat.opacity = 0.35 - 0.18 * resolve;

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);

    // ---- Resize handler ----
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      dotGeo.dispose();
      dotMat.dispose();
      dots.dispose();
      disposeCalabiYau(surface);
      cyMat.dispose();
      cys.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Fun schematic length-scale readout: from atomic nuclei down toward the Planck length
  const exponent = Math.round(15 + (zoom / 100) * 20);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          Spacetime lattice &times; hidden dimensions
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          Probing ~10<sup>&#8722;{exponent}</sup> m
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 480 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Zoom into the fabric: {zoom}%
          </label>
          <RangeInput
            min={0}
            max={100}
            step={1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={spin}
              onChange={(e) => setSpin(e.target.checked)}
              className="rounded accent-primary"
            />
            Spin the hidden dimensions
          </label>
        </div>

        <p className="text-sm text-gray-500">
          <strong className="text-gray-400">Drag</strong> to orbit; use the{' '}
          <strong className="text-gray-400">slider</strong> to zoom.
          From far away every point of spacetime looks like a featureless dot.
          Zoom in far enough &mdash; toward the Planck length, around 10<sup>&#8722;35</sup>{' '}
          meters &mdash; and each point resolves into a tiny six-dimensional Calabi&ndash;Yau
          shape (drawn here as its 2D cross-section). The scale readout is schematic.
        </p>
      </div>
    </div>
  );
}
