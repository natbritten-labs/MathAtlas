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
 * Interactive Calabi–Yau quintic cross-section.
 * The 2D slice z1^n + z2^n = 1 in C^2, projected from 4D into 3D,
 * with n·n patches colored by their (k1, k2) phase indices.
 */
export function QuinticExplorer() {
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const [n, setN] = useState(5);
  const [projAngle, setProjAngle] = useState(0.9);
  const [animateProjection, setAnimateProjection] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);

  // Mirror refs read inside the animation loop
  const nRef = useRef(n);
  const projAngleRef = useRef(projAngle);
  const animateProjectionRef = useRef(animateProjection);
  const autoRotateRef = useRef(autoRotate);

  useEffect(() => { nRef.current = n; }, [n]);
  useEffect(() => { projAngleRef.current = projAngle; }, [projAngle]);
  useEffect(() => { animateProjectionRef.current = animateProjection; }, [animateProjection]);
  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ---- Scene setup ----
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712);

    const width = container.clientWidth || 700;
    const height = 520;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3.2, 2.4, 3.6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0, 0);
    controls.minDistance = 2;
    controls.maxDistance = 14;
    controls.autoRotateSpeed = 1.1;

    // ---- Lighting: soft key light plus two orbiting colored lights for shimmer ----
    const ambientLight = new THREE.AmbientLight(0x404060, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.55);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    const indigoLight = new THREE.PointLight(0x6366f1, 14, 30);
    indigoLight.position.set(4, 2, 0);
    scene.add(indigoLight);

    const cyanLight = new THREE.PointLight(0x22d3ee, 10, 30);
    cyanLight.position.set(-4, -2, 2);
    scene.add(cyanLight);

    // ---- Surface material: vertex-colored, double-sided, subtle emissive ----
    const material = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      shininess: 90,
      specular: new THREE.Color(0x8899ff),
      emissive: new THREE.Color(0x1e1b4b),
      emissiveIntensity: 0.3,
    });

    let surface: CalabiYauData = buildCalabiYau({ n: nRef.current, scale: 1.35 });
    updateCalabiYauProjection(surface, projAngleRef.current);
    const mesh = new THREE.Mesh(surface.geometry, material);
    scene.add(mesh);

    let builtN = nRef.current;
    let lastProjectedAngle = projAngleRef.current;
    let elapsed = 0;
    let frame = 0;
    const dt = 1 / 60;

    // ---- Animation loop ----
    const animate = () => {
      elapsed += dt;

      // Rebuild the surface when n changes
      if (nRef.current !== builtN) {
        builtN = nRef.current;
        mesh.geometry = new THREE.BufferGeometry(); // detach before dispose
        disposeCalabiYau(surface);
        surface = buildCalabiYau({ n: builtN, scale: 1.35 });
        updateCalabiYauProjection(surface, projAngleRef.current);
        mesh.geometry = surface.geometry;
        lastProjectedAngle = projAngleRef.current;
      }

      // Animate or track the projection angle
      frame++;
      if (animateProjectionRef.current) {
        const next = (projAngleRef.current + dt * 0.35) % Math.PI;
        projAngleRef.current = next;
        if (frame % 6 === 0) setProjAngle(next); // throttled UI sync
      }
      if (projAngleRef.current !== lastProjectedAngle) {
        lastProjectedAngle = projAngleRef.current;
        updateCalabiYauProjection(surface, lastProjectedAngle);
      }

      // Shimmer: orbiting colored lights and a slow emissive pulse
      indigoLight.position.set(
        4.5 * Math.cos(elapsed * 0.6),
        2.5 * Math.sin(elapsed * 0.4),
        4.5 * Math.sin(elapsed * 0.6)
      );
      cyanLight.position.set(
        -4.5 * Math.cos(elapsed * 0.45),
        -2 * Math.sin(elapsed * 0.5),
        4.5 * Math.sin(elapsed * 0.45 + 1.7)
      );
      material.emissiveIntensity = 0.26 + 0.1 * Math.sin(elapsed * 0.8);

      controls.autoRotate = autoRotateRef.current;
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
      disposeCalabiYau(surface);
      material.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const angleDeg = Math.round((projAngle * 180) / Math.PI);

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          z&#8321;&#8319; + z&#8322;&#8319; = 1 &nbsp;in C&sup2;, projected 4D &rarr; 3D
        </span>
        <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-indigo-600 text-indigo-100">
          {n * n} patches
        </span>
      </div>

      {/* 3D viewport */}
      <div
        ref={containerRef}
        className="w-full cursor-grab active:cursor-grabbing"
        style={{ height: 520 }}
      />

      {/* Controls panel */}
      <div className="p-4 border-t border-gray-800 space-y-4">
        <div className="flex flex-wrap gap-4 text-sm font-mono">
          <span className="text-indigo-400">n = {n}{n === 5 ? ' (quintic)' : ''}</span>
          <span className="text-gray-400">Projection angle: {angleDeg}&deg;</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Degree n: {n}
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
              Projection angle: {angleDeg}&deg;
            </label>
            <RangeInput
              min={0}
              max={Math.PI}
              step={0.01}
              value={projAngle}
              onChange={(e) => {
                setAnimateProjection(false);
                setProjAngle(Number(e.target.value));
              }}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={animateProjection}
              onChange={(e) => setAnimateProjection(e.target.checked)}
              className="rounded accent-primary"
            />
            Animate projection
          </label>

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
          <strong className="text-gray-400">Drag</strong> to orbit,{' '}
          <strong className="text-gray-400">scroll</strong> to zoom.
          Each colored patch corresponds to one phase pair (k&#8321;, k&#8322;) in the
          Hanson parameterization. The projection angle rotates the 4D surface through
          the 3D slice you see &mdash; the shape morphs, but it is always the same surface.
          This is a 2D cross-section of the 6D manifold, not the manifold itself.
        </p>
      </div>
    </div>
  );
}
