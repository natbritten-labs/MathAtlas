'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  buildCalabiYau,
  updateCalabiYauProjection,
  disposeCalabiYau,
  CalabiYauData,
} from './calabiYauGeometry';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Euler characteristic of a degree-n hypersurface in CP^4 (a threefold):
 * χ = n(10 − 10n + 5n² − n³). At n = 5 (the quintic, the Calabi–Yau case)
 * this gives χ = −200.
 */
function eulerCharacteristic(n: number): number {
  return n * (10 - 10 * n + 5 * n * n - n * n * n);
}

/** Small horizontal meter bar for the schematic readout */
function ReadoutBar({ label, value, display, accent }: {
  label: string;
  value: number; // 0..1
  display: string;
  accent: string;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-400 mb-1">
        <span>{label}</span>
        <span className="font-mono text-gray-300">{display}</span>
      </div>
      <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${accent}`}
          style={{ width: `${Math.min(100, Math.max(2, value * 100))}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Moduli explorer: deform the shape (degree n and a deformation term ε·z1·z2
 * added to the defining equation) and watch a schematic low-energy physics
 * readout respond. Changing ε moves through moduli space — couplings and
 * masses shift, but the topology (and hence χ and the generation count)
 * does not.
 */
export function ModuliExplorer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [n, setN] = useState(5);
  const [epsilon, setEpsilon] = useState(0);

  const nRef = useRef(n);
  const epsilonRef = useRef(epsilon);
  useEffect(() => { nRef.current = n; }, [n]);
  useEffect(() => { epsilonRef.current = epsilon; }, [epsilon]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 420;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3.4, 2.2, 3.4);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;
    controls.minDistance = 2;
    controls.maxDistance = 12;

    scene.add(new THREE.AmbientLight(0x404060, 0.75));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
    dirLight.position.set(6, 8, 4);
    scene.add(dirLight);
    const violetLight = new THREE.PointLight(0x8b5cf6, 12, 30);
    violetLight.position.set(-3, 3, 3);
    scene.add(violetLight);

    const material = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      shininess: 80,
      specular: new THREE.Color(0x8899ff),
      emissive: new THREE.Color(0x1e1b4b),
      emissiveIntensity: 0.3,
    });

    let surface: CalabiYauData = buildCalabiYau({ n: nRef.current, scale: 1.25 });
    updateCalabiYauProjection(surface, 0.9, epsilonRef.current);
    const mesh = new THREE.Mesh(surface.geometry, material);
    scene.add(mesh);

    let builtN = nRef.current;
    let appliedEpsilon = epsilonRef.current;
    // ε eases toward its target so the deformation feels physical
    let smoothEpsilon = appliedEpsilon;

    const animate = () => {
      if (nRef.current !== builtN) {
        builtN = nRef.current;
        mesh.geometry = new THREE.BufferGeometry();
        disposeCalabiYau(surface);
        surface = buildCalabiYau({ n: builtN, scale: 1.25 });
        updateCalabiYauProjection(surface, 0.9, smoothEpsilon);
        mesh.geometry = surface.geometry;
        appliedEpsilon = smoothEpsilon;
      }

      smoothEpsilon += (epsilonRef.current - smoothEpsilon) * 0.12;
      if (Math.abs(smoothEpsilon - appliedEpsilon) > 0.0015) {
        appliedEpsilon = smoothEpsilon;
        updateCalabiYauProjection(surface, 0.9, appliedEpsilon);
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
      controls.dispose();
      disposeCalabiYau(surface);
      material.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const chi = eulerCharacteristic(n);
  const generations = Math.abs(chi) / 2;
  const isCalabiYau = n === 5;

  // Schematic moduli-dependent quantities — illustrative only
  const yukawa = 0.62 + 0.45 * epsilon + 0.02 * (n - 5);
  const massScale = 1.0 + 0.8 * epsilon * epsilon + 0.6 * Math.abs(epsilon);
  const gaugeCoupling = 1 / (23 + 5 * epsilon + 0.8 * (n - 5));

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          Shape in &rarr; physics out
        </span>
        <span
          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
            isCalabiYau
              ? 'bg-indigo-600 text-indigo-100'
              : 'bg-gray-700 text-gray-300'
          }`}
        >
          {isCalabiYau ? 'Calabi–Yau (Ricci-flat) ✓' : 'not Ricci-flat'}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 420 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Degree n: {n} <span className="text-gray-500">(discrete — changes topology)</span>
            </label>
            <RangeInput
              min={2}
              max={8}
              step={1}
              value={n}
              onChange={(e) => setN(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Deformation &epsilon;: {epsilon.toFixed(2)}{' '}
              <span className="text-gray-500">(continuous — a modulus)</span>
            </label>
            <RangeInput
              min={-0.6}
              max={0.6}
              step={0.01}
              value={epsilon}
              onChange={(e) => setEpsilon(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* Schematic low-energy physics readout */}
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-300">
              Low-energy physics readout
            </span>
            <span className="text-xs text-gray-500 italic">
              schematic — illustrative, not a real computation
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="bg-gray-950 rounded-md p-3">
              <div className="text-2xl font-mono text-indigo-400">{chi}</div>
              <div className="text-xs text-gray-500 mt-1">
                Euler characteristic &chi; = n(10 &minus; 10n + 5n&sup2; &minus; n&sup3;)
              </div>
            </div>
            <div className="bg-gray-950 rounded-md p-3">
              <div className="text-2xl font-mono text-violet-400">{generations}</div>
              <div className="text-xs text-gray-500 mt-1">
                particle generations = |&chi;| / 2
              </div>
            </div>
          </div>

          <ReadoutBar
            label="Yukawa coupling (sets fermion masses)"
            value={(yukawa - 0.2) / 1.0}
            display={yukawa.toFixed(3)}
            accent="bg-indigo-500"
          />
          <ReadoutBar
            label="Kaluza–Klein mass scale"
            value={(massScale - 0.8) / 1.2}
            display={`${massScale.toFixed(2)} × M₀`}
            accent="bg-violet-500"
          />
          <ReadoutBar
            label="Unified gauge coupling"
            value={(gaugeCoupling - 0.03) / 0.03}
            display={`1/${(1 / gaugeCoupling).toFixed(1)}`}
            accent="bg-cyan-500"
          />

          <p className="text-xs text-gray-500">
            Slide &epsilon; and watch the couplings drift while &chi; and the generation
            count stay frozen: continuous deformations (moduli) change masses and
            couplings, but only a discrete change of topology &mdash; a different n
            &mdash; can change the number of generations. Only n = 5 satisfies the
            Calabi&ndash;Yau condition here; the other degrees are shown for contrast.
          </p>
        </div>
      </div>
    </div>
  );
}
