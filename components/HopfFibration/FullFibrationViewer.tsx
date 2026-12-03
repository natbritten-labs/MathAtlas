'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateFiberPoints, generateBasePoints, basePointToColor } from '@/lib/hopf-fibration/geometry';
import { Pause, Play } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

export function FullFibrationViewer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fiberGroup: THREE.Group;
    animationId: number | null;
  } | null>(null);

  const [density, setDensity] = useState<'sparse' | 'medium' | 'dense'>('medium');
  const [isRotating, setIsRotating] = useState(true);

  const densityConfig = {
    sparse: { nTheta: 4, nPhi: 8 },
    medium: { nTheta: 6, nPhi: 12 },
    dense: { nTheta: 8, nPhi: 16 },
  };

  const buildFibration = useCallback((fiberGroup: THREE.Group, dens: 'sparse' | 'medium' | 'dense') => {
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

    const config = densityConfig[dens];
    const basePoints = generateBasePoints(config.nTheta, config.nPhi);

    for (const { theta, phi } of basePoints) {
      const points = generateFiberPoints(theta, phi, 192);
      const [h, s, l] = basePointToColor(theta, phi);

      // Clamp points
      const positions = new Float32Array(points.length * 3);
      for (let i = 0; i < points.length; i++) {
        let { x, y, z } = points[i];
        const r = Math.sqrt(x * x + y * y + z * z);
        if (r > 12) {
          const scale = 12 / r;
          x *= scale;
          y *= scale;
          z *= scale;
        }
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const material = new THREE.LineBasicMaterial({
        color: new THREE.Color(`hsl(${h}, ${s}%, ${l}%)`),
        transparent: true,
        opacity: 0.7,
      });

      fiberGroup.add(new THREE.Line(geometry, material));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);
    scene.fog = new THREE.FogExp2(0x050510, 0.04);

    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 1000);
    camera.position.set(8, 5, 10);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.3));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.4;

    const fiberGroup = new THREE.Group();
    scene.add(fiberGroup);

    sceneRef.current = { scene, camera, renderer, controls, fiberGroup, animationId: null };

    buildFibration(fiberGroup, density);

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
    buildFibration(sceneRef.current.fiberGroup, density);
  }, [density, buildFibration]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.controls.autoRotate = isRotating;
  }, [isRotating]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div
        ref={containerRef}
        className="w-full rounded-lg border border-gray-700 overflow-hidden"
        style={{ height: 500 }}
      />
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex gap-2">
          {(['sparse', 'medium', 'dense'] as const).map((d) => (
            <ToggleButton
              pressed={density === d}
              onPressedChange={() => setDensity(d)}
              size="default"
              key={d}
            >
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </ToggleButton>
          ))}
        </div>
        <span className="text-xs text-gray-500">
          {densityConfig[density].nTheta * densityConfig[density].nPhi - densityConfig[density].nPhi} fibers
        </span>
        <ActionButton primary onClick={() => setIsRotating(!isRotating)} className="ml-auto">
          {isRotating ? <Pause size={18} /> : <Play size={18} />}
        </ActionButton>
      </div>
    </div>
  );
}
