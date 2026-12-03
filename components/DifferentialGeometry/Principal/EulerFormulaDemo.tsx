'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { disposeObject3D } from '@/components/shared/disposeThree';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { computeFundamentalForms, principalCurvatures, principalDirections } from '@/lib/differential-geometry/curvature';
import { vec3 } from '@/lib/differential-geometry/types';
import type { ParametricSurface } from '@/lib/differential-geometry/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface SurfaceOption {
  name: string;
  surface: ParametricSurface;
  defaultU: number;
  defaultV: number;
}

const SURFACES: SurfaceOption[] = [
  { name: 'Torus', surface: FAMOUS_SURFACES.torus, defaultU: 1.0, defaultV: 0.5 },
  { name: 'Saddle', surface: FAMOUS_SURFACES.saddle, defaultU: 0, defaultV: 0 },
  { name: 'Paraboloid', surface: FAMOUS_SURFACES.paraboloid, defaultU: 0.5, defaultV: 0.5 },
  { name: 'Sphere', surface: FAMOUS_SURFACES.sphere, defaultU: Math.PI / 4, defaultV: Math.PI / 2 },
];

export function EulerFormulaDemo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const frameRef = useRef<number>(0);

  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const [theta, setTheta] = useState(0);

  const currentSurface = SURFACES[surfaceIndex];

  // Compute curvature data at the default point
  const curvatureData = useMemo(() => {
    const { surface, defaultU, defaultV } = currentSurface;
    const forms = computeFundamentalForms(surface, defaultU, defaultV);
    const [k1, k2] = principalCurvatures(forms);

    // Compute normal curvature for all angles
    const angles: number[] = [];
    const curvatures: number[] = [];
    const numSamples = 72;

    for (let i = 0; i <= numSamples; i++) {
      const angle = (i / numSamples) * 2 * Math.PI;
      angles.push(angle);
      // Euler's formula: κ(θ) = k1·cos²θ + k2·sin²θ
      const kappa = k1 * Math.cos(angle) ** 2 + k2 * Math.sin(angle) ** 2;
      curvatures.push(kappa);
    }

    // Current normal curvature
    const currentKappa = k1 * Math.cos(theta) ** 2 + k2 * Math.sin(theta) ** 2;

    return { k1, k2, angles, curvatures, currentKappa };
  }, [currentSurface, theta]);

  // Draw polar plot on 2D canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.min(width, height) / 2 - 30;

    // Clear
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, width, height);

    const { k1, k2, angles, curvatures, currentKappa } = curvatureData;

    // Find max absolute curvature for scaling
    const maxK = Math.max(Math.abs(k1), Math.abs(k2), 0.001);
    const scale = maxRadius / maxK;

    // Draw circular grid
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    for (let r = 0.25; r <= 1; r += 0.25) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, r * maxRadius, 0, 2 * Math.PI);
      ctx.stroke();
    }

    // Draw radial lines
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(
        centerX + maxRadius * Math.cos(angle),
        centerY + maxRadius * Math.sin(angle)
      );
      ctx.stroke();
    }

    // Draw k1, k2 reference circles
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(centerX, centerY, Math.abs(k1) * scale, 0, 2 * Math.PI);
    ctx.stroke();

    ctx.strokeStyle = '#4444ff';
    ctx.beginPath();
    ctx.arc(centerX, centerY, Math.abs(k2) * scale, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw curvature curve
    ctx.beginPath();
    ctx.strokeStyle = '#00cccc';
    ctx.lineWidth = 2;

    for (let i = 0; i < angles.length; i++) {
      const angle = angles[i];
      const r = Math.abs(curvatures[i]) * scale;
      const x = centerX + r * Math.cos(angle);
      const y = centerY - r * Math.sin(angle); // Flip y for canvas coords

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Fill positive and negative regions differently
    // Just draw the closed curve filled
    ctx.beginPath();
    ctx.fillStyle = 'rgba(0, 200, 200, 0.2)';
    for (let i = 0; i < angles.length; i++) {
      const angle = angles[i];
      const r = Math.abs(curvatures[i]) * scale;
      const x = centerX + r * Math.cos(angle);
      const y = centerY - r * Math.sin(angle);

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.closePath();
    ctx.fill();

    // Draw current direction line
    const currentR = Math.abs(currentKappa) * scale;
    ctx.beginPath();
    ctx.strokeStyle = '#ffff00';
    ctx.lineWidth = 3;
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
      centerX + currentR * Math.cos(theta),
      centerY - currentR * Math.sin(theta)
    );
    ctx.stroke();

    // Draw current point
    ctx.beginPath();
    ctx.fillStyle = '#ffff00';
    ctx.arc(
      centerX + currentR * Math.cos(theta),
      centerY - currentR * Math.sin(theta),
      6,
      0,
      2 * Math.PI
    );
    ctx.fill();

    // Draw principal direction markers
    // k1 at θ=0
    ctx.beginPath();
    ctx.fillStyle = '#ff4444';
    ctx.arc(centerX + Math.abs(k1) * scale, centerY, 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.font = '12px sans-serif';
    ctx.fillText('k₁', centerX + Math.abs(k1) * scale + 10, centerY + 4);

    // k2 at θ=π/2
    ctx.beginPath();
    ctx.fillStyle = '#4444ff';
    ctx.arc(centerX, centerY - Math.abs(k2) * scale, 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillText('k₂', centerX + 8, centerY - Math.abs(k2) * scale);

    // Labels
    ctx.fillStyle = '#aaa';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('θ = 0°', centerX + maxRadius + 15, centerY);
    ctx.fillText('θ = 90°', centerX, centerY - maxRadius - 10);
  }, [curvatureData, theta]);

  // Setup Three.js scene for 3D surface view
  const setupScene = useCallback((container: HTMLDivElement) => {
    if (rendererRef.current) {
      rendererRef.current.dispose();
    }
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }

    const width = container.clientWidth;
    const height = 350;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(2.5, 1.5, 2.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      const newWidth = container.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameRef.current);
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
      rendererRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Update 3D scene
  const updateScene = useCallback(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear existing (lights stay)
    const toRemove = scene.children.filter(
      (obj) => obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.ArrowHelper
    );
    toRemove.forEach((obj) => {
      scene.remove(obj);
      disposeObject3D(obj);
    });

    const { surface, defaultU, defaultV } = currentSurface;
    const { uDomain, vDomain } = surface;

    // Surface mesh
    const resolution = 40;
    const positions: number[] = [];
    const indices: number[] = [];
    const colors: number[] = [];

    const uStep = (uDomain[1] - uDomain[0]) / resolution;
    const vStep = (vDomain[1] - vDomain[0]) / resolution;

    for (let i = 0; i <= resolution; i++) {
      for (let j = 0; j <= resolution; j++) {
        const u = uDomain[0] + i * uStep;
        const v = vDomain[0] + j * vStep;
        const pos = surface.position(u, v);
        positions.push(pos.x, pos.y, pos.z);
        colors.push(0.7, 0.7, 0.8);
      }
    }

    for (let i = 0; i < resolution; i++) {
      for (let j = 0; j < resolution; j++) {
        const a = i * (resolution + 1) + j;
        const b = a + 1;
        const c = a + resolution + 1;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const surfaceGeom = new THREE.BufferGeometry();
    surfaceGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    surfaceGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    surfaceGeom.setIndex(indices);
    surfaceGeom.computeVertexNormals();

    const surfaceMaterial = new THREE.MeshPhongMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    });
    const surfaceMesh = new THREE.Mesh(surfaceGeom, surfaceMaterial);
    scene.add(surfaceMesh);

    // Mark the selected point
    const pos = surface.position(defaultU, defaultV);
    const pointGeom = new THREE.SphereGeometry(0.05, 16, 16);
    const pointMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    const pointMesh = new THREE.Mesh(pointGeom, pointMat);
    pointMesh.position.set(pos.x, pos.y, pos.z);
    scene.add(pointMesh);

    // Get tangent basis at the point
    const h = 0.001;
    const Su = vec3.scale(
      vec3.sub(surface.position(defaultU + h, defaultV), surface.position(defaultU - h, defaultV)),
      0.5 / h
    );
    const Sv = vec3.scale(
      vec3.sub(surface.position(defaultU, defaultV + h), surface.position(defaultU, defaultV - h)),
      0.5 / h
    );

    // Principal directions in world space: Euler's formula measures θ from e1,
    // which is generally not the Su coordinate direction
    const forms = computeFundamentalForms(surface, defaultU, defaultV);
    const [pd1, pd2] = principalDirections(forms);
    const e1 = vec3.normalize(
      vec3.add(vec3.scale(Su, pd1.u), vec3.scale(Sv, pd1.v))
    );
    const e2 = vec3.normalize(
      vec3.add(vec3.scale(Su, pd2.u), vec3.scale(Sv, pd2.v))
    );

    // Draw direction arrow in the tangent plane: angle θ from e1 toward e2
    const dirWorld = vec3.normalize(
      vec3.add(vec3.scale(e1, Math.cos(theta)), vec3.scale(e2, Math.sin(theta)))
    );

    const arrowDir = new THREE.Vector3(dirWorld.x, dirWorld.y, dirWorld.z);
    const arrowOrigin = new THREE.Vector3(pos.x, pos.y, pos.z);
    const arrowHelper = new THREE.ArrowHelper(arrowDir, arrowOrigin, 0.5, 0xffff00, 0.1, 0.05);
    scene.add(arrowHelper);

    // Also draw principal directions
    const arrow1 = new THREE.ArrowHelper(
      new THREE.Vector3(e1.x, e1.y, e1.z),
      arrowOrigin,
      0.4,
      0xff4444,
      0.08,
      0.04
    );
    scene.add(arrow1);

    const arrow2 = new THREE.ArrowHelper(
      new THREE.Vector3(e2.x, e2.y, e2.z),
      arrowOrigin,
      0.4,
      0x4444ff,
      0.08,
      0.04
    );
    scene.add(arrow2);
  }, [currentSurface, theta]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    return setupScene(container);
  }, [setupScene]);

  useEffect(() => {
    updateScene();
  }, [updateScene]);

  const { k1, k2, currentKappa } = curvatureData;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
        {/* 3D View */}
        <div ref={containerRef} className="w-full" style={{ height: 350 }} />

        {/* Polar Plot */}
        <div className="flex items-center justify-center bg-gray-900 p-4">
          <canvas
            ref={canvasRef}
            width={320}
            height={320}
            className="rounded"
          />
        </div>
      </div>

      <div className="p-4 border-t border-border space-y-4">
        {/* Surface selector */}
        <div className="flex flex-wrap gap-2">
          {SURFACES.map((s, idx) => (
            <ToggleButton
              pressed={idx === surfaceIndex}
              onPressedChange={() => setSurfaceIndex(idx)}
              size="default"
              key={s.name}
            >
              {s.name}
            </ToggleButton>
          ))}
        </div>

        {/* Direction slider */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Direction θ: {((theta * 180) / Math.PI).toFixed(0)}°
          </label>
          <RangeInput
            min={0}
            max={2 * Math.PI}
            step={0.01}
            value={theta}
            onChange={(e) => setTheta(Number(e.target.value))}
            className="w-full"
          />
        </div>

        {/* Curvature info */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-red-50 dark:bg-red-900/30 rounded-lg p-3 text-center">
            <div className="text-sm text-red-600 dark:text-red-400">k₁ (max)</div>
            <div className="font-mono text-lg text-red-700 dark:text-red-300">{k1.toFixed(4)}</div>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/30 rounded-lg p-3 text-center">
            <div className="text-sm text-blue-600 dark:text-blue-400">k₂ (min)</div>
            <div className="font-mono text-lg text-blue-700 dark:text-blue-300">{k2.toFixed(4)}</div>
          </div>
          <div className="bg-yellow-50 dark:bg-yellow-900/30 rounded-lg p-3 text-center">
            <div className="text-sm text-yellow-600 dark:text-yellow-400">κ(θ)</div>
            <div className="font-mono text-lg text-yellow-700 dark:text-yellow-300">{currentKappa.toFixed(4)}</div>
          </div>
        </div>

        {/* Formula */}
        <div className="bg-muted/50 rounded-lg p-4 text-center">
          <div className="font-mono text-foreground/80">
            κ(θ) = k₁·cos²θ + k₂·sin²θ
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            Euler&apos;s formula: normal curvature in any direction is a weighted average of the principal curvatures
          </p>
        </div>
      </div>
    </div>
  );
}
