'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { hopfFiber, stereographicProject, basePointToColor } from '@/lib/hopf-fibration/geometry';
import { RangeInput } from '@/components/shared/DemoControls';

export function StereographicProjectionDemo({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fiberGroup: THREE.Group;
    animationId: number | null;
    time: number;
  } | null>(null);

  const [showProjection, setShowProjection] = useState(true);
  const [theta, setTheta] = useState(Math.PI / 3);

  const buildVisualization = useCallback((fiberGroup: THREE.Group, thetaVal: number, projected: boolean) => {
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

    const nPhi = 8;
    for (let j = 0; j < nPhi; j++) {
      const phi = (j / nPhi) * 2 * Math.PI;
      const [h, s, l] = basePointToColor(thetaVal, phi);
      const color = new THREE.Color(`hsl(${h}, ${s}%, ${l}%)`);

      const segments = 192;
      const positions = new Float32Array((segments + 1) * 3);

      for (let i = 0; i <= segments; i++) {
        const t = (i / segments) * 2 * Math.PI;
        const p4 = hopfFiber(thetaVal, phi, t);

        let p3;
        if (projected) {
          p3 = stereographicProject(p4);
          // Clamp for visualization
          const r = Math.sqrt(p3.x ** 2 + p3.y ** 2 + p3.z ** 2);
          if (r > 15) {
            const scale = 15 / r;
            p3.x *= scale;
            p3.y *= scale;
            p3.z *= scale;
          }
        } else {
          // Show the x, y, z components of the S³ point (drop w for 3D view)
          p3 = { x: p4.x * 3, y: p4.y * 3, z: p4.z * 3 };
        }

        positions[i * 3] = p3.x;
        positions[i * 3 + 1] = p3.y;
        positions[i * 3 + 2] = p3.z;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.LineBasicMaterial({ color, linewidth: 2 });
      fiberGroup.add(new THREE.Line(geometry, material));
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
    camera.position.set(6, 4, 8);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dl = new THREE.DirectionalLight(0xffffff, 0.7);
    dl.position.set(5, 5, 5);
    scene.add(dl);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;

    // Grid helper
    const grid = new THREE.GridHelper(10, 20, 0x222244, 0x111133);
    grid.position.y = -3;
    scene.add(grid);

    const fiberGroup = new THREE.Group();
    scene.add(fiberGroup);

    sceneRef.current = { scene, camera, renderer, controls, fiberGroup, animationId: null, time: 0 };

    buildVisualization(fiberGroup, theta, showProjection);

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
    buildVisualization(sceneRef.current.fiberGroup, theta, showProjection);
  }, [theta, showProjection, buildVisualization]);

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
            Latitude (theta): {(theta * 180 / Math.PI).toFixed(0)}°
          </label>
          <RangeInput
            min={0.05}
            max={3.09}
            step={0.05}
            value={theta}
            onChange={(e) => setTheta(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <label className="flex items-center gap-2 cursor-pointer pt-3">
          <input
            type="checkbox"
            checked={showProjection}
            onChange={(e) => setShowProjection(e.target.checked)}
            className="accent-primary w-4 h-4"
          />
          <span className="text-sm text-gray-300">Stereographic projection</span>
        </label>
      </div>
    </div>
  );
}
