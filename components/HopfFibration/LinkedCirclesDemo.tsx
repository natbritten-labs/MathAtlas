'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateFiberPoints, basePointToColor, computeLinkingNumber } from '@/lib/hopf-fibration/geometry';
import { RangeInput } from '@/components/shared/DemoControls';

export function LinkedCirclesDemo({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fiberGroup: THREE.Group;
    animationId: number | null;
  } | null>(null);

  const [phi2, setPhi2] = useState(Math.PI / 2);
  const [linkingNum, setLinkingNum] = useState<number | null>(null);

  const buildLinkedFibers = useCallback((fiberGroup: THREE.Group, phi2Val: number) => {
    while (fiberGroup.children.length > 0) {
      const child = fiberGroup.children[0];
      fiberGroup.remove(child);
      if (child instanceof THREE.Line || child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    // Two fibers at the same latitude but different longitudes
    const theta1 = Math.PI / 2;
    const phi1 = 0;
    const theta2 = Math.PI / 2;

    const fibers = [
      { theta: theta1, phi: phi1, label: 'Fiber A' },
      { theta: theta2, phi: phi2Val, label: 'Fiber B' },
    ];

    const fiberPointArrays: ReturnType<typeof generateFiberPoints>[] = [];

    for (const fiber of fibers) {
      const points = generateFiberPoints(fiber.theta, fiber.phi, 256);
      fiberPointArrays.push(points);

      const [h, s, l] = basePointToColor(fiber.theta, fiber.phi);
      const color = new THREE.Color(`hsl(${h}, ${s}%, ${l}%)`);

      const positions = new Float32Array(points.length * 3);
      for (let i = 0; i < points.length; i++) {
        let { x, y, z } = points[i];
        const r = Math.sqrt(x * x + y * y + z * z);
        if (r > 15) {
          const scale = 15 / r;
          x *= scale; y *= scale; z *= scale;
        }
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.LineBasicMaterial({ color, linewidth: 2 });
      fiberGroup.add(new THREE.Line(geometry, material));

      // Glow effect - second pass with larger opacity
      const glowMat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.3,
        linewidth: 4,
      });
      fiberGroup.add(new THREE.Line(geometry.clone(), glowMat));
    }

    // Compute linking number
    if (fiberPointArrays.length === 2) {
      const ln = computeLinkingNumber(fiberPointArrays[0], fiberPointArrays[1]);
      setLinkingNum(ln);
    }
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(5, 3, 6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dl = new THREE.DirectionalLight(0xffffff, 0.8);
    dl.position.set(5, 5, 5);
    scene.add(dl);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;

    const fiberGroup = new THREE.Group();
    scene.add(fiberGroup);

    sceneRef.current = { scene, camera, renderer, controls, fiberGroup, animationId: null };

    buildLinkedFibers(fiberGroup, phi2);

    const animate = () => {
      if (!sceneRef.current) return;
      sceneRef.current.animationId = requestAnimationFrame(animate);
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
    buildLinkedFibers(sceneRef.current.fiberGroup, phi2);
  }, [phi2, buildLinkedFibers]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div
        ref={containerRef}
        className="w-full rounded-lg border border-gray-700 overflow-hidden"
        style={{ height: 420 }}
      />
      <div className="flex items-center gap-6 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Fiber B longitude: {(phi2 * 180 / Math.PI).toFixed(0)}°
          </label>
          <RangeInput
            min={0.1}
            max={6.18}
            step={0.05}
            value={phi2}
            onChange={(e) => setPhi2(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="text-center px-4 py-2 bg-gray-800 rounded-lg border border-gray-700">
          <div className="text-xs text-gray-400">Linking Number</div>
          <div className="text-2xl font-bold text-fuchsia-400">
            {linkingNum !== null ? linkingNum : '...'}
          </div>
        </div>
      </div>
    </div>
  );
}
