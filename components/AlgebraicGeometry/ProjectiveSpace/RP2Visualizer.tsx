'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Generate a set of lines through the origin in R^3.
 * Each line is represented by a direction vector on the upper hemisphere.
 */
function generateDirections(count: number): THREE.Vector3[] {
  const dirs: THREE.Vector3[] = [];
  // Golden spiral distribution on hemisphere
  const phi = (1 + Math.sqrt(5)) / 2;
  for (let i = 0; i < count; i++) {
    const theta = Math.acos(1 - (2 * (i + 0.5)) / (count * 2));
    const angle = 2 * Math.PI * i / phi;
    const x = Math.sin(theta) * Math.cos(angle);
    const y = Math.sin(theta) * Math.sin(angle);
    const z = Math.cos(theta);
    dirs.push(new THREE.Vector3(x, y, z).normalize());
  }
  return dirs;
}

export function RP2Visualizer({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    animationId: number;
  } | null>(null);

  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 550;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(4, 3, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;

    // Ambient + directional light
    scene.add(new THREE.AmbientLight(0x404060, 0.6));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 5, 5);
    scene.add(dirLight);

    // Origin marker
    const originGeom = new THREE.SphereGeometry(0.08, 16, 16);
    const originMat = new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0x444444 });
    scene.add(new THREE.Mesh(originGeom, originMat));

    // The affine chart plane at z=1
    const planeGeom = new THREE.PlaneGeometry(6, 6);
    const planeMat = new THREE.MeshPhongMaterial({
      color: 0x8b5cf6,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    });
    const planeMesh = new THREE.Mesh(planeGeom, planeMat);
    planeMesh.position.set(0, 0, 1);
    scene.add(planeMesh);

    // Plane border
    const borderGeom = new THREE.EdgesGeometry(planeGeom);
    const borderMat = new THREE.LineBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.4 });
    const border = new THREE.LineSegments(borderGeom, borderMat);
    border.position.set(0, 0, 1);
    scene.add(border);

    // Plane label sprite
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 128;
    labelCanvas.height = 32;
    const lctx = labelCanvas.getContext('2d')!;
    lctx.fillStyle = '#8b5cf6';
    lctx.font = 'bold 20px monospace';
    lctx.fillText('z = 1', 4, 22);
    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    const labelMat = new THREE.SpriteMaterial({ map: labelTexture, transparent: true });
    const labelSprite = new THREE.Sprite(labelMat);
    labelSprite.position.set(-3.3, 3.3, 1);
    labelSprite.scale.set(1.5, 0.4, 1);
    scene.add(labelSprite);

    // Generate lines through origin
    const directions = generateDirections(20);
    const lineLength = 5;
    const colors = [
      0x22d3ee, 0x34d399, 0x818cf8, 0xa78bfa, 0xf472b6,
      0xfbbf24, 0x38bdf8, 0x4ade80, 0xc084fc, 0xf87171,
      0x67e8f9, 0x6ee7b7, 0xa5b4fc, 0xd8b4fe, 0xfda4af,
      0xfde68a, 0x7dd3fc, 0x86efac, 0xe9d5ff, 0xfca5a5,
    ];

    // Sphere geometry for intersection points
    const sphereGeom = new THREE.SphereGeometry(0.07, 12, 12);

    for (let i = 0; i < directions.length; i++) {
      const dir = directions[i];
      const color = colors[i % colors.length];

      // Create cylinder along the line
      const cylGeom = new THREE.CylinderGeometry(0.015, 0.015, lineLength * 2, 6);
      const cylMat = new THREE.MeshPhongMaterial({
        color,
        emissive: new THREE.Color(color).multiplyScalar(0.3),
        transparent: true,
        opacity: 0.7,
      });
      const cyl = new THREE.Mesh(cylGeom, cylMat);

      // Orient cylinder along direction
      const axis = new THREE.Vector3(0, 1, 0);
      const quat = new THREE.Quaternion().setFromUnitVectors(axis, dir);
      cyl.quaternion.copy(quat);

      scene.add(cyl);

      // Find intersection with z=1 plane
      if (Math.abs(dir.z) > 0.01) {
        const t = 1 / dir.z;
        const ix = dir.x * t;
        const iy = dir.y * t;

        if (Math.abs(ix) < 3 && Math.abs(iy) < 3) {
          const sphereMat = new THREE.MeshPhongMaterial({
            color,
            emissive: new THREE.Color(color).multiplyScalar(0.5),
          });
          const sphere = new THREE.Mesh(sphereGeom, sphereMat);
          sphere.position.set(ix, iy, 1);
          scene.add(sphere);
        }
      }
    }

    // One line parallel to z=1 (in the z=0 plane) - "point at infinity"
    const infDir = new THREE.Vector3(1, 0.5, 0).normalize();
    const infCylGeom = new THREE.CylinderGeometry(0.025, 0.025, lineLength * 2, 6);
    const infCylMat = new THREE.MeshPhongMaterial({
      color: 0xef4444,
      emissive: 0x991b1b,
      transparent: true,
      opacity: 0.9,
    });
    const infCyl = new THREE.Mesh(infCylGeom, infCylMat);
    const infQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      infDir
    );
    infCyl.quaternion.copy(infQuat);
    scene.add(infCyl);

    // Label for "point at infinity"
    const infLabelCanvas = document.createElement('canvas');
    infLabelCanvas.width = 256;
    infLabelCanvas.height = 32;
    const ictx = infLabelCanvas.getContext('2d')!;
    ictx.fillStyle = '#ef4444';
    ictx.font = 'bold 18px monospace';
    ictx.fillText('point at infinity', 4, 22);
    const infLabelTexture = new THREE.CanvasTexture(infLabelCanvas);
    const infLabelMat = new THREE.SpriteMaterial({ map: infLabelTexture, transparent: true });
    const infLabelSprite = new THREE.Sprite(infLabelMat);
    infLabelSprite.position.set(2.5, 1.5, 0);
    infLabelSprite.scale.set(2.5, 0.35, 1);
    scene.add(infLabelSprite);

    // Coordinate axes (faint)
    const axesMat = new THREE.LineBasicMaterial({ color: 0x334155 });
    const axisLen = 4;
    const xAxisGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-axisLen, 0, 0), new THREE.Vector3(axisLen, 0, 0),
    ]);
    const yAxisGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -axisLen, 0), new THREE.Vector3(0, axisLen, 0),
    ]);
    const zAxisGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, -axisLen), new THREE.Vector3(0, 0, axisLen),
    ]);
    scene.add(new THREE.Line(xAxisGeom, axesMat));
    scene.add(new THREE.Line(yAxisGeom, axesMat));
    scene.add(new THREE.Line(zAxisGeom, axesMat));

    sceneRef.current = {
      scene, camera, renderer, controls, animationId: 0,
    };

    const animate = () => {
      if (!sceneRef.current) return;
      controls.update();
      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneRef.current) return;
      const w = containerRef.current.clientWidth;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        renderer.dispose();
        container.removeChild(renderer.domElement);
        sceneRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.controls.autoRotate = autoRotate;
  }, [autoRotate]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          <input
            type="checkbox" checked={autoRotate}
            onChange={(e) => setAutoRotate(e.target.checked)}
            className="rounded border-gray-300 text-violet-600 focus:ring-violet-500"
          />
          Auto-rotate
        </label>
      </div>

      <div
        ref={containerRef}
        className="w-full h-[550px] rounded-lg overflow-hidden border border-border"
      />

      <div className="flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-cyan-400" />
          <span className="text-muted-foreground">Lines through origin (points of RP&sup2;)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <span className="text-muted-foreground">Line in z=0 plane (point at infinity)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-violet-500 opacity-30" />
          <span className="text-muted-foreground">Affine chart z=1</span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Each colored line through the origin represents a point of RP&sup2;. Where a line pierces the translucent z=1 plane, it gives an affine coordinate. The red line lies in z=0 and never meets the plane — it is a &quot;point at infinity.&quot;
      </p>
    </div>
  );
}
