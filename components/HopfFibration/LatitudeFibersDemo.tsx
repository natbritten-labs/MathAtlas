'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateFiberPoints, basePointToColor } from '@/lib/hopf-fibration/geometry';
import { Pause, Play } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * Shows all fibers for a given latitude circle on S².
 * As theta changes, the torus of fibers morphs from a tight
 * bundle near the north pole to the Clifford torus at the equator
 * to a wide ring near the south pole.
 */
export function LatitudeFibersDemo({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fiberGroup: THREE.Group;
    animationId: number | null;
  } | null>(null);

  const [theta, setTheta] = useState(Math.PI / 2);
  const [nFibers, setNFibers] = useState(16);
  const [isRotating, setIsRotating] = useState(true);

  const buildLatitudeFibers = useCallback((fiberGroup: THREE.Group, thetaVal: number, count: number) => {
    while (fiberGroup.children.length > 0) {
      const child = fiberGroup.children[0];
      fiberGroup.remove(child);
      if (child instanceof THREE.Line) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }

    for (let j = 0; j < count; j++) {
      const phi = (j / count) * 2 * Math.PI;
      const points = generateFiberPoints(thetaVal, phi, 192);
      const [h, s, l] = basePointToColor(thetaVal, phi);

      const positions = new Float32Array(points.length * 3);
      for (let i = 0; i < points.length; i++) {
        let { x, y, z } = points[i];
        const r = Math.sqrt(x * x + y * y + z * z);
        if (r > 12) {
          const scale = 12 / r;
          x *= scale; y *= scale; z *= scale;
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
        opacity: 0.8,
      });
      fiberGroup.add(new THREE.Line(geometry, material));
    }
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);
    scene.fog = new THREE.FogExp2(0x050510, 0.035);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(6, 4, 8);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.3));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;

    const fiberGroup = new THREE.Group();
    scene.add(fiberGroup);

    sceneRef.current = { scene, camera, renderer, controls, fiberGroup, animationId: null };
    buildLatitudeFibers(fiberGroup, theta, nFibers);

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
    buildLatitudeFibers(sceneRef.current.fiberGroup, theta, nFibers);
  }, [theta, nFibers, buildLatitudeFibers]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.controls.autoRotate = isRotating;
  }, [isRotating]);

  const thetaDegrees = (theta * 180 / Math.PI).toFixed(0);
  const latLabel = theta < Math.PI / 2 ? 'northern hemisphere' : theta > Math.PI / 2 ? 'southern hemisphere' : 'equator (Clifford torus)';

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
            Latitude: {thetaDegrees}° ({latLabel})
          </label>
          <RangeInput
            min={0.15}
            max={2.99}
            step={0.02}
            value={theta}
            onChange={(e) => setTheta(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="min-w-[120px]">
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Fibers: {nFibers}
          </label>
          <RangeInput
            min={4}
            max={32}
            step={2}
            value={nFibers}
            onChange={(e) => setNFibers(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <ActionButton primary onClick={() => setIsRotating(!isRotating)} className="mt-4">
          {isRotating ? <Pause size={18} /> : <Play size={18} />}
        </ActionButton>
      </div>
    </div>
  );
}
