'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RangeInput } from '@/components/shared/DemoControls';

// ---------------------------------------------------------------------------
// Genus Expansion Gallery
// ---------------------------------------------------------------------------
// Sphere, torus, and genus-2 surfaces side by side — the string version of the
// Feynman loop expansion. A coupling-constant slider weights each topology's
// contribution (relative weight g^{2h} for genus h); the surfaces brighten or
// fade accordingly.
// ---------------------------------------------------------------------------

interface GenusEntry {
  label: string;
  order: string;
  genus: number;
}

const ENTRIES: GenusEntry[] = [
  { label: 'Sphere', order: 'tree level (g⁰)', genus: 0 },
  { label: 'Torus', order: 'one loop (g²)', genus: 1 },
  { label: 'Genus 2', order: 'two loops (g⁴)', genus: 2 },
];

export function GenusExpansion() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [coupling, setCoupling] = useState(0.6);
  const [autoRotate, setAutoRotate] = useState(true);

  const couplingRef = useRef(coupling);
  const autoRotateRef = useRef(autoRotate);
  useEffect(() => { couplingRef.current = coupling; }, [coupling]);
  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 420;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(0, 3, 12.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5;
    controls.maxDistance = 30;

    const ambient = new THREE.AmbientLight(0x404040, 0.9);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(6, 10, 8);
    scene.add(dirLight);
    const fill = new THREE.PointLight(0x818cf8, 0.6, 60);
    fill.position.set(-8, -4, 6);
    scene.add(fill);

    const makeMat = () =>
      new THREE.MeshPhongMaterial({
        color: 0x6366f1,
        emissive: 0x4338ca,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.95,
        shininess: 70,
      });

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.MeshPhongMaterial[] = [];
    const groups: THREE.Group[] = [];

    // ---- Sphere (genus 0) ----
    const sphereGroup = new THREE.Group();
    const sphereGeo = new THREE.SphereGeometry(1.25, 40, 28);
    const sphereMat = makeMat();
    sphereGroup.add(new THREE.Mesh(sphereGeo, sphereMat));
    sphereGroup.position.x = -4.2;
    geometries.push(sphereGeo);
    materials.push(sphereMat);

    // ---- Torus (genus 1) ----
    const torusGroup = new THREE.Group();
    const torusGeo = new THREE.TorusGeometry(0.95, 0.42, 24, 48);
    const torusMat = makeMat();
    torusGroup.add(new THREE.Mesh(torusGeo, torusMat));
    geometries.push(torusGeo);
    materials.push(torusMat);

    // ---- Genus 2: two fused tori ----
    const genus2Group = new THREE.Group();
    const g2Mat = makeMat();
    const g2GeoA = new THREE.TorusGeometry(0.72, 0.34, 22, 44);
    const g2GeoB = new THREE.TorusGeometry(0.72, 0.34, 22, 44);
    const g2a = new THREE.Mesh(g2GeoA, g2Mat);
    const g2b = new THREE.Mesh(g2GeoB, g2Mat);
    g2a.position.x = -0.88;
    g2b.position.x = 0.88;
    genus2Group.add(g2a);
    genus2Group.add(g2b);
    genus2Group.position.x = 4.2;
    geometries.push(g2GeoA, g2GeoB);
    materials.push(g2Mat);

    groups.push(sphereGroup, torusGroup, genus2Group);
    groups.forEach((g) => scene.add(g));

    // Wireframe overlays so the holes read clearly
    const wireMats: THREE.MeshBasicMaterial[] = [];
    groups.forEach((g) => {
      const overlays: THREE.Mesh[] = [];
      g.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const wm = new THREE.MeshBasicMaterial({
            color: 0xa5b4fc,
            wireframe: true,
            transparent: true,
            opacity: 0.12,
          });
          const wireMesh = new THREE.Mesh(obj.geometry as THREE.BufferGeometry, wm);
          wireMesh.position.copy(obj.position);
          wireMesh.scale.setScalar(1.002);
          wireMats.push(wm);
          overlays.push(wireMesh);
        }
      });
      overlays.forEach((m) => g.add(m));
    });

    const animate = () => {
      if (autoRotateRef.current) {
        groups.forEach((g, i) => {
          g.rotation.y += 0.004 + i * 0.001;
          g.rotation.x = Math.sin(Date.now() * 0.0002 + i) * 0.25;
        });
      }

      // Weight each topology by g^{2h}, normalized to the tree-level term
      const g = couplingRef.current;
      const weights = ENTRIES.map((e) => Math.pow(g, 2 * e.genus));
      materials[0].opacity = 0.55 + 0.4 * Math.min(1, weights[0]);
      materials[1].opacity = 0.15 + 0.8 * Math.min(1, weights[1]);
      materials[2].opacity = 0.15 + 0.8 * Math.min(1, weights[2]);
      materials[0].emissiveIntensity = 0.25 + 0.5 * Math.min(1, weights[0]);
      materials[1].emissiveIntensity = 0.1 + 0.65 * Math.min(1, weights[1]);
      materials[2].emissiveIntensity = 0.1 + 0.65 * Math.min(1, weights[2]);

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
      geometries.forEach((geo) => geo.dispose());
      materials.forEach((m) => m.dispose());
      wireMats.forEach((m) => m.dispose());
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const weights = ENTRIES.map((e) => Math.pow(coupling, 2 * e.genus));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">Genus Expansion</span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          g = {coupling.toFixed(2)}
        </span>
      </div>

      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 420 }}
      />

      <div className="p-4 border-t border-gray-800 space-y-4">
        {/* Contribution bars */}
        <div className="grid grid-cols-3 gap-3">
          {ENTRIES.map((entry, i) => (
            <div key={entry.label} className="space-y-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-indigo-300">{entry.label}</span>
                <span className="text-gray-500">{entry.order}</span>
              </div>
              <div className="h-2 bg-gray-800 rounded overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded transition-all duration-150"
                  style={{ width: `${(weights[i] / totalWeight) * 100}%` }}
                />
              </div>
              <div className="text-xs font-mono text-gray-500">
                {((weights[i] / totalWeight) * 100).toFixed(1)}%
              </div>
            </div>
          ))}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            String coupling g: {coupling.toFixed(2)}
          </label>
          <RangeInput
            min={0.1}
            max={1.4}
            step={0.01}
            value={coupling}
            onChange={(e) => setCoupling(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRotate}
              onChange={(e) => setAutoRotate(e.target.checked)}
              className="rounded accent-primary"
            />
            Auto-rotate
          </label>
        </div>

        <p className="text-sm text-gray-500">
          Each closed-string amplitude is a sum over worldsheet topologies: the{' '}
          <strong className="text-gray-400">sphere</strong> is tree level, the{' '}
          <strong className="text-gray-400">torus</strong> is one loop, and each extra
          handle adds a factor of g&sup2;. At weak coupling the sphere dominates and
          higher genus surfaces fade; crank g toward 1 and the loops matter as much as
          the tree — one surface per order, instead of hundreds of Feynman diagrams.
        </p>
      </div>
    </div>
  );
}
