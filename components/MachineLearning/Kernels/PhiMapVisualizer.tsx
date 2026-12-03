'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { concentricCircles } from '@/lib/machine-learning/kernels';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Visualize the explicit feature map φ(x, y) = (x, y, x² + y²).
 * The two concentric-circle classes are inseparable in 2D; lift via φ and
 * they live at different heights along the new axis, so a horizontal plane
 * cleanly separates them. This is exactly the geometric content of a
 * polynomial kernel of degree 2 — but here we can see the lifted space.
 */
export function PhiMapVisualizer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    pointsGroup: THREE.Group;
    plane: THREE.Mesh;
    animationId: number | null;
  } | null>(null);

  const [lift, setLift] = useState(1); // 0 = raw 2D layout, 1 = full lift to 3D
  const [showPlane, setShowPlane] = useState(true);
  const [planeHeight, setPlaneHeight] = useState(1.5);

  // Cached dataset so the visual is stable across renders
  const dataRef = useRef(concentricCircles(30, 0.6, 1.6, 0.06, 11));

  const buildPoints = useCallback((group: THREE.Group, t: number) => {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }
    const sphereGeom = new THREE.SphereGeometry(0.06, 16, 12);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x0f766e,
      emissiveIntensity: 0.4,
      roughness: 0.4,
    });
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0x9f1239,
      emissiveIntensity: 0.4,
      roughness: 0.4,
    });
    for (const pt of dataRef.current) {
      const z = (pt.x[0] * pt.x[0] + pt.x[1] * pt.x[1]) * t;
      const m = new THREE.Mesh(sphereGeom, pt.y > 0 ? outerMat : innerMat);
      m.position.set(pt.x[0], z, pt.x[1]);
      group.add(m);
    }
  }, []);

  // Mount Three.js scene once
  useEffect(() => {
    if (!containerRef.current) return;
    const mount = containerRef.current;
    const width = mount.clientWidth;
    const height = 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(3.5, 3.0, 4.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dl = new THREE.DirectionalLight(0xffffff, 0.8);
    dl.position.set(5, 8, 4);
    scene.add(dl);

    const grid = new THREE.GridHelper(6, 12, 0x1f2937, 0x111827);
    grid.position.y = 0;
    scene.add(grid);

    // Axis helpers in subtle colour
    const axes = new THREE.AxesHelper(2.5);
    (axes.material as THREE.LineBasicMaterial).transparent = true;
    (axes.material as THREE.LineBasicMaterial).opacity = 0.5;
    scene.add(axes);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = false;
    controls.target.set(0, 1.2, 0);

    const pointsGroup = new THREE.Group();
    scene.add(pointsGroup);

    // Separating plane at y = planeHeight
    const planeGeom = new THREE.PlaneGeometry(5, 5);
    const planeMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xa16207,
      emissiveIntensity: 0.15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.25,
    });
    const plane = new THREE.Mesh(planeGeom, planeMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = planeHeight;
    scene.add(plane);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      pointsGroup,
      plane,
      animationId: null,
    };

    buildPoints(pointsGroup, lift);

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
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update points when lift changes
  useEffect(() => {
    if (!sceneRef.current) return;
    buildPoints(sceneRef.current.pointsGroup, lift);
  }, [lift, buildPoints]);

  // Update plane visibility / height
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.plane.visible = showPlane && lift > 0.05;
    sceneRef.current.plane.position.y = planeHeight;
  }, [showPlane, planeHeight, lift]);

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div
        ref={containerRef}
        className="w-full rounded-md overflow-hidden border border-gray-800"
        style={{ height: 420 }}
      />

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-300">
        <label className="flex items-center gap-2">
          <span className="font-mono w-24">lift t</span>
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={lift}
            onChange={(e) => setLift(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono w-12 text-right">{lift.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2">
          <span className="font-mono w-24">plane height</span>
          <RangeInput
            min={0}
            max={3}
            step={0.05}
            value={planeHeight}
            onChange={(e) => setPlaneHeight(parseFloat(e.target.value))}
            className="flex-1"
            disabled={!showPlane}
          />
          <span className="font-mono w-12 text-right">{planeHeight.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showPlane}
            onChange={(e) => setShowPlane(e.target.checked)}
            className="accent-primary w-4 h-4"
          />
          <span>Show separating plane</span>
        </label>
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Slide <strong>lift</strong> from 0 to 1 to apply the explicit feature
        map φ(x, y) = (x, y, x² + y²). At t = 0 the two concentric-circle
        classes lie flat and overlap radially — no straight line in 2D
        separates them. At t = 1 they sit at different heights, and a
        horizontal plane (the linear classifier in the lifted space) cleanly
        slices them apart. This is the geometric content of the kernel trick:
        nonlinear in 2D = linear in 3D.
      </p>
    </div>
  );
}
