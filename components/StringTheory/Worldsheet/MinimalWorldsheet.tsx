'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Minimal Worldsheet (Soap Film)
// ---------------------------------------------------------------------------
// A surface stretched between two boundary rings relaxes toward minimal area,
// like a soap film — the geometric content of the Nambu–Goto action. Move the
// rings, perturb the surface, and watch it settle into a catenoid-like neck
// while the area readout drops.
// ---------------------------------------------------------------------------

const ROWS = 42; // along the axis (between the rings)
const COLS = 48; // around the circumference

export function MinimalWorldsheet() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [separation, setSeparation] = useState(2.2);
  const [radius, setRadius] = useState(1.5);
  const [isRelaxing, setIsRelaxing] = useState(true);
  const [area, setArea] = useState(0);

  const separationRef = useRef(separation);
  const radiusRef = useRef(radius);
  const isRelaxingRef = useRef(isRelaxing);
  const reinitFlagRef = useRef(0);
  const perturbFlagRef = useRef(0);

  useEffect(() => {
    separationRef.current = separation;
    radiusRef.current = radius;
    reinitFlagRef.current++;
  }, [separation, radius]);
  useEffect(() => { isRelaxingRef.current = isRelaxing; }, [isRelaxing]);

  const handlePerturb = useCallback(() => {
    perturbFlagRef.current++;
  }, []);
  const handleReset = useCallback(() => {
    reinitFlagRef.current++;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 460;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 200);
    camera.position.set(5.5, 3, 6.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3;
    controls.maxDistance = 30;

    const ambient = new THREE.AmbientLight(0x404040, 0.9);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(6, 10, 8);
    scene.add(dirLight);
    const fill = new THREE.PointLight(0x818cf8, 0.7, 40);
    fill.position.set(-6, -3, -6);
    scene.add(fill);

    // ---- Surface mesh: ROWS x COLS grid, seam duplicated at COLS ----
    const vertsPerRow = COLS + 1;
    const vertexCount = ROWS * vertsPerRow;
    const positions = new Float32Array(vertexCount * 3);

    const idx = (r: number, c: number) => r * vertsPerRow + (((c % COLS) + COLS) % COLS);

    const indices: number[] = [];
    for (let r = 0; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS; c++) {
        const a = r * vertsPerRow + c;
        const b = r * vertsPerRow + c + 1;
        const d = (r + 1) * vertsPerRow + c;
        const e = (r + 1) * vertsPerRow + c + 1;
        indices.push(a, d, b, b, d, e);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);

    const mat = new THREE.MeshPhongMaterial({
      color: 0x6366f1,
      emissive: 0x312e81,
      emissiveIntensity: 0.5,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      shininess: 90,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    const wireMesh = new THREE.Mesh(geo, wireMat);
    scene.add(wireMesh);

    // ---- Boundary rings ----
    const ringGeo = new THREE.TorusGeometry(1, 0.035, 12, 64);
    const ringMat = new THREE.MeshPhongMaterial({
      color: 0xc7d2fe,
      emissive: 0x818cf8,
      emissiveIntensity: 0.6,
    });
    const ringTop = new THREE.Mesh(ringGeo, ringMat);
    const ringBottom = new THREE.Mesh(ringGeo, ringMat);
    ringTop.rotation.x = Math.PI / 2;
    ringBottom.rotation.x = Math.PI / 2;
    scene.add(ringTop);
    scene.add(ringBottom);

    // Working copy of vertex positions for relaxation
    const work = new Float32Array(vertexCount * 3);

    const initSurface = () => {
      const sep = separationRef.current;
      const rad = radiusRef.current;
      for (let r = 0; r < ROWS; r++) {
        const y = -sep / 2 + (sep * r) / (ROWS - 1);
        for (let c = 0; c <= COLS; c++) {
          const ang = ((c % COLS) / COLS) * Math.PI * 2;
          const i = (r * vertsPerRow + c) * 3;
          positions[i] = rad * Math.cos(ang);
          positions[i + 1] = y;
          positions[i + 2] = rad * Math.sin(ang);
        }
      }
      ringTop.position.y = sep / 2;
      ringBottom.position.y = -sep / 2;
      ringTop.scale.set(rad, rad, 1);
      ringBottom.scale.set(rad, rad, 1);
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
    };

    const perturbSurface = () => {
      for (let r = 1; r < ROWS - 1; r++) {
        for (let c = 0; c < COLS; c++) {
          const i = (r * vertsPerRow + c) * 3;
          positions[i] += (Math.random() - 0.5) * 0.45;
          positions[i + 1] += (Math.random() - 0.5) * 0.25;
          positions[i + 2] += (Math.random() - 0.5) * 0.45;
        }
        // keep seam consistent
        const seam = (r * vertsPerRow + COLS) * 3;
        const first = (r * vertsPerRow) * 3;
        positions[seam] = positions[first];
        positions[seam + 1] = positions[first + 1];
        positions[seam + 2] = positions[first + 2];
      }
      geo.attributes.position.needsUpdate = true;
    };

    /** One Laplacian relaxation sweep — boundaries stay pinned. */
    const relaxStep = (lambda: number) => {
      work.set(positions);
      for (let r = 1; r < ROWS - 1; r++) {
        for (let c = 0; c < COLS; c++) {
          const i = (r * vertsPerRow + c) * 3;
          const up = idx(r + 1, c) * 3;
          const dn = idx(r - 1, c) * 3;
          const lf = idx(r, c - 1) * 3;
          const rt = idx(r, c + 1) * 3;
          for (let k = 0; k < 3; k++) {
            const avg = (work[up + k] + work[dn + k] + work[lf + k] + work[rt + k]) / 4;
            positions[i + k] = work[i + k] + lambda * (avg - work[i + k]);
          }
        }
        const seam = (r * vertsPerRow + COLS) * 3;
        const first = (r * vertsPerRow) * 3;
        positions[seam] = positions[first];
        positions[seam + 1] = positions[first + 1];
        positions[seam + 2] = positions[first + 2];
      }
    };

    const computeArea = (): number => {
      let total = 0;
      const vA = new THREE.Vector3();
      const vB = new THREE.Vector3();
      const vC = new THREE.Vector3();
      const e1 = new THREE.Vector3();
      const e2 = new THREE.Vector3();
      for (let t = 0; t < indices.length; t += 3) {
        vA.fromArray(positions, indices[t] * 3);
        vB.fromArray(positions, indices[t + 1] * 3);
        vC.fromArray(positions, indices[t + 2] * 3);
        e1.subVectors(vB, vA);
        e2.subVectors(vC, vA);
        total += e1.cross(e2).length() / 2;
      }
      return total;
    };

    initSurface();
    let lastReinit = reinitFlagRef.current;
    let lastPerturb = perturbFlagRef.current;
    let frameCount = 0;

    const animate = () => {
      if (reinitFlagRef.current !== lastReinit) {
        lastReinit = reinitFlagRef.current;
        initSurface();
      }
      if (perturbFlagRef.current !== lastPerturb) {
        lastPerturb = perturbFlagRef.current;
        perturbSurface();
      }

      if (isRelaxingRef.current) {
        for (let s = 0; s < 3; s++) relaxStep(0.6);
        geo.attributes.position.needsUpdate = true;
        geo.computeVertexNormals();
      }

      frameCount++;
      if (frameCount % 15 === 0) {
        setArea(computeArea());
      }

      controls.update();
      renderer.render(scene, camera);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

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
      renderer.dispose();
      geo.dispose();
      mat.dispose();
      wireMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const cylinderArea = 2 * Math.PI * radius * separation;

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Minimal-Area Worldsheet</span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          {isRelaxing ? 'relaxing' : 'frozen'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 460 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-indigo-400">Area: {area.toFixed(2)}</span>
          <span className="text-gray-400">Straight cylinder: {cylinderArea.toFixed(2)}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Ring separation: {separation.toFixed(2)}
            </label>
            <RangeInput
              min={0.6}
              max={3.2}
              step={0.05}
              value={separation}
              onChange={(e) => setSeparation(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Ring radius: {radius.toFixed(2)}
            </label>
            <RangeInput
              min={0.8}
              max={2.2}
              step={0.05}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={isRelaxing}
            onPressedChange={() => setIsRelaxing(!isRelaxing)}
            size="default"
          >
            {isRelaxing ? 'Pause relaxation' : 'Resume relaxation'}
          </ToggleButton>
          <ActionButton primary tone="purple" size="default" onClick={handlePerturb}>
            Perturb
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset surface
          </ActionButton>
        </div>

        <p className="text-sm text-gray-500">
          A surface pinned to two rings relaxes like a soap film, pulling itself toward
          <strong className="text-gray-400"> minimal area</strong> and forming a
          catenoid-like neck. Watch the area readout fall below the straight-cylinder
          value. This is exactly what the Nambu–Goto action asks of a string&apos;s
          worldsheet: among all surfaces with the same boundary, nature picks the one
          of extremal area. Hit <strong className="text-gray-400">Perturb</strong> and
          watch it heal.
        </p>
      </div>
    </div>
  );
}
