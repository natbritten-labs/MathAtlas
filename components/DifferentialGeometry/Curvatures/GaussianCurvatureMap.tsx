'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FAMOUS_SURFACES } from '@/lib/differential-geometry/surfaces';
import { ParametricSurface } from '@/lib/differential-geometry/types';
import {
  computeFundamentalForms,
  gaussianCurvature,
} from '@/lib/differential-geometry/curvature';
import {
  divergingCurvatureColor,
} from '@/lib/differential-geometry/visualization';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { disposeObject3D } from '@/components/shared/disposeThree';

interface GaussianCurvatureMapProps {
  className?: string;
}

const SURFACE_OPTIONS = [
  { key: 'sphere', label: 'Sphere', description: 'K > 0 everywhere' },
  { key: 'torus', label: 'Torus', description: 'K varies: positive outside, negative inside' },
  { key: 'saddle', label: 'Saddle', description: 'K < 0 (hyperbolic)' },
  { key: 'paraboloid', label: 'Paraboloid', description: 'K > 0 (elliptic)' },
  { key: 'monkeySaddle', label: 'Monkey Saddle', description: 'K < 0 with 3-fold symmetry' },
  { key: 'enneper', label: 'Enneper', description: 'Minimal surface: K ≤ 0' },
  { key: 'cylinder', label: 'Cylinder', description: 'K = 0 everywhere' },
];

export function GaussianCurvatureMap({ className = '' }: GaussianCurvatureMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mesh: THREE.Mesh | null;
    animationId: number;
  } | null>(null);

  const [selectedSurface, setSelectedSurface] = useState('torus');
  const [resolution, setResolution] = useState(64);
  const [isRotating, setIsRotating] = useState(true);
  const isRotatingRef = useRef(isRotating);
  useEffect(() => { isRotatingRef.current = isRotating; }, [isRotating]);
  const [curvatureStats, setCurvatureStats] = useState({ min: 0, max: 0 });

  const createSurfaceMesh = useCallback(
    (surface: ParametricSurface, uSegments: number, vSegments: number) => {
      const [uMin, uMax] = surface.uDomain;
      const [vMin, vMax] = surface.vDomain;

      const geometry = new THREE.BufferGeometry();
      const numVertices = (uSegments + 1) * (vSegments + 1);

      const positions = new Float32Array(numVertices * 3);
      const normals = new Float32Array(numVertices * 3);
      const colors = new Float32Array(numVertices * 3);

      // First pass: compute positions and curvatures
      const curvatures: number[] = [];
      const tempPositions: THREE.Vector3[] = [];
      const tempNormals: THREE.Vector3[] = [];

      for (let i = 0; i <= uSegments; i++) {
        const u = uMin + (i / uSegments) * (uMax - uMin);

        for (let j = 0; j <= vSegments; j++) {
          const v = vMin + (j / vSegments) * (vMax - vMin);
          const pos = surface.position(u, v);
          tempPositions.push(new THREE.Vector3(pos.x, pos.y, pos.z));

          // Compute normal
          const h = 0.001;
          const pu = surface.position(u + h, v);
          const pmu = surface.position(u - h, v);
          const pv = surface.position(u, v + h);
          const pmv = surface.position(u, v - h);

          const Su = new THREE.Vector3(
            (pu.x - pmu.x) / (2 * h),
            (pu.y - pmu.y) / (2 * h),
            (pu.z - pmu.z) / (2 * h)
          );
          const Sv = new THREE.Vector3(
            (pv.x - pmv.x) / (2 * h),
            (pv.y - pmv.y) / (2 * h),
            (pv.z - pmv.z) / (2 * h)
          );
          const normal = new THREE.Vector3().crossVectors(Su, Sv).normalize();
          tempNormals.push(normal);

          // Compute Gaussian curvature
          const forms = computeFundamentalForms(surface, u, v);
          const K = gaussianCurvature(forms);
          curvatures.push(isFinite(K) ? Math.max(-10, Math.min(10, K)) : 0);
        }
      }

      // Find min/max for color scaling
      const validCurvatures = curvatures.filter(
        (k) => isFinite(k) && Math.abs(k) < 100
      );
      const minK = Math.min(...validCurvatures, -0.01);
      const maxK = Math.max(...validCurvatures, 0.01);
      setCurvatureStats({ min: minK, max: maxK });

      // Second pass: assign colors based on curvature
      for (let i = 0; i < numVertices; i++) {
        positions[i * 3] = tempPositions[i].x;
        positions[i * 3 + 1] = tempPositions[i].y;
        positions[i * 3 + 2] = tempPositions[i].z;

        normals[i * 3] = tempNormals[i].x;
        normals[i * 3 + 1] = tempNormals[i].y;
        normals[i * 3 + 2] = tempNormals[i].z;

        const color = divergingCurvatureColor(curvatures[i], minK, maxK);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }

      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      // Generate indices
      const indices: number[] = [];
      for (let i = 0; i < uSegments; i++) {
        for (let j = 0; j < vSegments; j++) {
          const a = i * (vSegments + 1) + j;
          const b = a + 1;
          const c = a + (vSegments + 1);
          const d = c + 1;

          indices.push(a, b, c);
          indices.push(b, d, c);
        }
      }
      geometry.setIndex(indices);

      const material = new THREE.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.3,
        roughness: 0.5,
        side: THREE.DoubleSide,
      });

      return new THREE.Mesh(geometry, material);
    },
    []
  );

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = 400;

    // Setup scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);

    // Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(3, 2, 3);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 1.5;
    controls.maxDistance = 10;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight1.position.set(5, 5, 5);
    scene.add(directionalLight1);

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
    directionalLight2.position.set(-5, -3, -5);
    scene.add(directionalLight2);

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      mesh: null,
      animationId: 0,
    };

    // Animation loop
    const animate = () => {
      if (!sceneRef.current) return;

      controls.update();

      if (isRotatingRef.current && sceneRef.current.mesh) {
        sceneRef.current.mesh.rotation.y += 0.003;
      }

      renderer.render(scene, camera);
      sceneRef.current.animationId = requestAnimationFrame(animate);
    };

    animate();

    // Handle resize
    const handleResize = () => {
      if (!sceneRef.current || !containerRef.current) return;
      const newWidth = containerRef.current.clientWidth;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);
        sceneRef.current = null;
      }
      controls.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  // Update mesh when surface or resolution changes
  useEffect(() => {
    if (!sceneRef.current) return;

    const { scene, mesh: oldMesh } = sceneRef.current;

    // Remove old mesh
    if (oldMesh) {
      scene.remove(oldMesh);
      oldMesh.geometry.dispose();
      if (oldMesh.material instanceof THREE.Material) {
        oldMesh.material.dispose();
      }
    }

    // Create new mesh
    const surface = FAMOUS_SURFACES[selectedSurface];
    if (surface) {
      const newMesh = createSurfaceMesh(surface, resolution, resolution);

      // Center the mesh
      const box = new THREE.Box3().setFromObject(newMesh);
      const center = box.getCenter(new THREE.Vector3());
      newMesh.position.sub(center);

      // Scale to fit
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 3) {
        newMesh.scale.multiplyScalar(3 / maxDim);
      }

      scene.add(newMesh);
      sceneRef.current.mesh = newMesh;
    }
  }, [selectedSurface, resolution, createSurfaceMesh]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Surface
          </label>
          <select
            value={selectedSurface}
            onChange={(e) => setSelectedSurface(e.target.value)}
            className="w-full px-3 py-2 bg-card border border-border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {SURFACE_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[150px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Resolution: {resolution}
          </label>
          <RangeInput
            min={16}
            max={128}
            step={8}
            value={resolution}
            onChange={(e) => setResolution(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <ToggleButton
          pressed={isRotating}
          onPressedChange={() => setIsRotating(!isRotating)}
          size="default"
        >
          {isRotating ? 'Pause' : 'Rotate'}
        </ToggleButton>
      </div>

      {/* 3D Viewer */}
      <div
        ref={containerRef}
        className="w-full h-[400px] rounded-lg overflow-hidden border border-border"
      />

      {/* Legend and Info */}
      <div className="flex flex-wrap gap-6 items-start">
        {/* Color legend */}
        <div className="flex-1 min-w-[200px]">
          <div className="text-sm font-medium text-foreground/80 mb-2">
            Gaussian Curvature K
          </div>
          <div className="flex items-center gap-2">
            <div
              className="w-4 h-4 rounded"
              style={{ backgroundColor: 'rgb(51, 102, 204)' }}
            />
            <span className="text-sm text-muted-foreground">
              K &lt; 0 (Saddle)
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div className="w-4 h-4 rounded bg-white border border-gray-300" />
            <span className="text-sm text-muted-foreground">
              K = 0 (Flat/Cylindrical)
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <div
              className="w-4 h-4 rounded"
              style={{ backgroundColor: 'rgb(255, 102, 51)' }}
            />
            <span className="text-sm text-muted-foreground">
              K &gt; 0 (Bowl/Sphere)
            </span>
          </div>
        </div>

        {/* Surface info */}
        <div className="flex-1 min-w-[200px]">
          <div className="text-sm font-medium text-foreground/80 mb-2">
            {SURFACE_OPTIONS.find((s) => s.key === selectedSurface)?.label}
          </div>
          <p className="text-sm text-muted-foreground">
            {SURFACE_OPTIONS.find((s) => s.key === selectedSurface)?.description}
          </p>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-500">
            K range: [{curvatureStats.min.toFixed(3)}, {curvatureStats.max.toFixed(3)}]
          </div>
        </div>

        {/* Formula */}
        <div className="flex-1 min-w-[200px] bg-muted/50 p-3 rounded-md">
          <div className="text-sm font-medium text-foreground/80 mb-1">
            Gaussian Curvature
          </div>
          <div className="font-mono text-sm text-muted-foreground">
            K = k₁ · k₂
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
            Product of principal curvatures
          </div>
        </div>
      </div>
    </div>
  );
}
