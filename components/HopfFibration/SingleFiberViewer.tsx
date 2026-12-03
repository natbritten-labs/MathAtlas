'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateFiberPoints, basePointToColor, FIBER_PRESETS } from '@/lib/hopf-fibration/geometry';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface SingleFiberViewerProps {
  className?: string;
}

const PRESETS = Object.entries(FIBER_PRESETS).map(([key, val]) => ({
  key,
  ...val,
}));

export function SingleFiberViewer({ className = '' }: SingleFiberViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fiberGroup: THREE.Group;
    animationId: number | null;
  } | null>(null);

  const [selectedPreset, setSelectedPreset] = useState(0);
  const [isRotating, setIsRotating] = useState(true);

  const buildFiber = useCallback((fiberGroup: THREE.Group, presetIndex: number) => {
    // Clear old fibers
    while (fiberGroup.children.length > 0) {
      const child = fiberGroup.children[0];
      fiberGroup.remove(child);
      if (child instanceof THREE.Line) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }

    const preset = PRESETS[presetIndex];
    const points = generateFiberPoints(preset.theta, preset.phi, 256);
    const [h, s, l] = basePointToColor(preset.theta, preset.phi);

    // Create tube-like line
    const positions = new Float32Array(points.length * 3);
    let maxR = 0;
    for (let i = 0; i < points.length; i++) {
      positions[i * 3] = points[i].x;
      positions[i * 3 + 1] = points[i].y;
      positions[i * 3 + 2] = points[i].z;
      const r = Math.sqrt(points[i].x ** 2 + points[i].y ** 2 + points[i].z ** 2);
      if (r > maxR) maxR = r;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.LineBasicMaterial({
      color: new THREE.Color(`hsl(${h}, ${s}%, ${l}%)`),
      linewidth: 2,
    });

    const line = new THREE.Line(geometry, material);
    fiberGroup.add(line);

    // Add a small sphere at the base point on S²
    const baseX = Math.sin(preset.theta) * Math.cos(preset.phi) * 1.5;
    const baseY = Math.sin(preset.theta) * Math.sin(preset.phi) * 1.5;
    const baseZ = Math.cos(preset.theta) * 1.5;
    const dotGeom = new THREE.SphereGeometry(0.08, 16, 16);
    const dotMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(`hsl(${h}, ${s}%, ${l}%)`),
      emissive: new THREE.Color(`hsl(${h}, ${s}%, ${l}%)`),
      emissiveIntensity: 0.5,
    });
    const dot = new THREE.Mesh(dotGeom, dotMat);
    dot.position.set(baseX, baseZ, baseY); // swap y/z for conventional orientation
    fiberGroup.add(dot);

    // Add transparent reference sphere
    const sphereGeom = new THREE.SphereGeometry(1.5, 32, 32);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: 0x8888ff,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
    });
    const sphere = new THREE.Mesh(sphereGeom, sphereMat);
    fiberGroup.add(sphere);

    // Add wireframe for reference sphere
    const wireGeom = new THREE.SphereGeometry(1.5, 16, 12);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x8888ff,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
    });
    const wireframe = new THREE.Mesh(wireGeom, wireMat);
    fiberGroup.add(wireframe);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(4, 3, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight1.position.set(5, 5, 5);
    scene.add(dirLight1);
    const dirLight2 = new THREE.DirectionalLight(0x8888ff, 0.3);
    dirLight2.position.set(-5, -5, 5);
    scene.add(dirLight2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;

    // Axes helper (subtle)
    const axes = new THREE.AxesHelper(2);
    axes.material = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.15 });
    scene.add(axes);

    const fiberGroup = new THREE.Group();
    scene.add(fiberGroup);

    sceneRef.current = { scene, camera, renderer, controls, fiberGroup, animationId: null };

    buildFiber(fiberGroup, selectedPreset);

    const animate = () => {
      if (!sceneRef.current) return;
      sceneRef.current.animationId = requestAnimationFrame(animate);
      sceneRef.current.controls.autoRotate = isRotating;
      sceneRef.current.controls.update();
      sceneRef.current.renderer.render(sceneRef.current.scene, sceneRef.current.camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      sceneRef.current.camera.aspect = w / height;
      sceneRef.current.camera.updateProjectionMatrix();
      sceneRef.current.renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current?.animationId) cancelAnimationFrame(sceneRef.current.animationId);
      mount.removeChild(renderer.domElement);
      renderer.dispose();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!sceneRef.current) return;
    buildFiber(sceneRef.current.fiberGroup, selectedPreset);
  }, [selectedPreset, buildFiber]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.controls.autoRotate = isRotating;
  }, [isRotating]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div
        ref={containerRef}
        className="w-full rounded-lg border border-gray-700 overflow-hidden"
        style={{ height: 420 }}
      />
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Base Point on S²
          </label>
          <select
            value={selectedPreset}
            onChange={(e) => setSelectedPreset(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-600 rounded-lg bg-gray-800 text-white text-sm"
          >
            {PRESETS.map((p, i) => (
              <option key={p.key} value={i}>{p.label}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 pt-5">
          <ActionButton
            primary
            onClick={() => setIsRotating(!isRotating)}
            title={isRotating ? 'Pause rotation' : 'Resume rotation'}
          >
            {isRotating ? <Pause size={18} /> : <Play size={18} />}
          </ActionButton>
          <ActionButton
            onClick={() => {
              if (sceneRef.current) {
                sceneRef.current.camera.position.set(4, 3, 5);
                sceneRef.current.controls.reset();
              }
            }}
            title="Reset camera"
          >
            <RotateCcw size={18} />
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
