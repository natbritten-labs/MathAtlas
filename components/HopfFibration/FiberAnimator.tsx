'use client';

import React, { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateFiberPoints, basePointToColor } from '@/lib/hopf-fibration/geometry';

/**
 * Animates a point traveling along a latitude circle on S²,
 * showing the corresponding fiber continuously updating in 3D.
 */
export function FiberAnimator({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    fiberGroup: THREE.Group;
    trailGroup: THREE.Group;
    animationId: number | null;
    phi: number;
  } | null>(null);

  const buildCurrentFiber = useCallback((fiberGroup: THREE.Group, trailGroup: THREE.Group, phi: number) => {
    // Clear current fiber
    while (fiberGroup.children.length > 0) {
      const child = fiberGroup.children[0];
      fiberGroup.remove(child);
      if (child instanceof THREE.Line) {
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }
    }

    const theta = Math.PI / 2; // equator
    const points = generateFiberPoints(theta, phi, 192);
    const [h, s, l] = basePointToColor(theta, phi);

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
      linewidth: 2,
    });
    fiberGroup.add(new THREE.Line(geometry, material));

    // Add a trail fiber every ~30 degrees
    const trailInterval = Math.PI / 6;
    const nearestTrail = Math.round(phi / trailInterval) * trailInterval;
    if (Math.abs(phi - nearestTrail) < 0.02 && trailGroup.children.length < 13) {
      // Check if we already have this trail
      const existing = trailGroup.children.some(
        (c) => Math.abs((c.userData.phi ?? -999) - nearestTrail) < 0.05
      );
      if (!existing) {
        const trailGeom = geometry.clone();
        const trailMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(`hsl(${h}, ${s}%, ${l}%)`),
          transparent: true,
          opacity: 0.25,
        });
        const trailLine = new THREE.Line(trailGeom, trailMat);
        trailLine.userData.phi = nearestTrail;
        trailGroup.add(trailLine);
      }
    }
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050510);
    scene.fog = new THREE.FogExp2(0x050510, 0.04);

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
    controls.autoRotateSpeed = 0.3;

    const fiberGroup = new THREE.Group();
    const trailGroup = new THREE.Group();
    scene.add(fiberGroup);
    scene.add(trailGroup);

    sceneRef.current = {
      scene, camera, renderer, controls, fiberGroup, trailGroup,
      animationId: null, phi: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      sceneRef.current.animationId = requestAnimationFrame(animate);

      // Advance phi
      sceneRef.current.phi += 0.008;
      if (sceneRef.current.phi > 2 * Math.PI) {
        sceneRef.current.phi -= 2 * Math.PI;
        // Clear trails for next cycle
        while (sceneRef.current.trailGroup.children.length > 0) {
          const child = sceneRef.current.trailGroup.children[0];
          sceneRef.current.trailGroup.remove(child);
          if (child instanceof THREE.Line) {
            child.geometry.dispose();
            (child.material as THREE.Material).dispose();
          }
        }
      }

      buildCurrentFiber(sceneRef.current.fiberGroup, sceneRef.current.trailGroup, sceneRef.current.phi);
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
  }, [buildCurrentFiber]);

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        ref={containerRef}
        className="w-full rounded-lg border border-gray-700 overflow-hidden"
        style={{ height: 420 }}
      />
      <p className="text-xs text-gray-500">
        Watch a point sweep around the equator of S² — its fiber rotates continuously through 3-space. Ghost trails show previously visited fibers.
      </p>
    </div>
  );
}
